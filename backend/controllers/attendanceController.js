const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const User = require("../models/User");
const { getPagination, getPaginationMeta } = require("../utils/pagination");
const {
    getAttendancePolicy,
    getDateKeyInTimezone,
    getStoredDateKey,
    dateKeyToDate,
    addDateKeyDays,
    parseTimeToSeconds,
    getLocalSecondsOfDay,
    getLateMetrics,
    calculateWorkMetrics,
    getWorkdayStatus
} = require("../utils/attendancePolicy");

const VALID_STATUSES = ["PRESENT", "LATE", "ABSENT", "HALF_DAY", "ON_LEAVE", "HOLIDAY"];
const ATTENDANCE_LIST_PROJECTION =
    "_id employeeId attendanceDate checkIn checkOut workingMinutes workingHours overtimeMinutes overtimeHours isLate status lateMinutes earlyLeaveMinutes attendanceSource finalizedAt remarks markedBy approvalStatus correctionHistory createdAt updatedAt";

const validDateKey = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = dateKeyToDate(value);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const parseOptionalInstant = (value, field) => {
    if (value === undefined || value === null || value === "") return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        const error = new Error(`${field} must be a valid date and time.`);
        error.statusCode = 400;
        throw error;
    }
    return date;
};

const getDayMetrics = (checkIn, checkOut, policy) => {
    const work = calculateWorkMetrics(checkIn, checkOut, policy);
    const late = getLateMetrics(checkIn, policy);
    const officeEnd = parseTimeToSeconds(policy.officeEndTime);
    const checkOutSeconds = checkOut ? getLocalSecondsOfDay(checkOut, policy.timezone) : null;
    const sameLocalDay = checkIn && checkOut &&
        getDateKeyInTimezone(checkIn, policy.timezone) === getDateKeyInTimezone(checkOut, policy.timezone);
    const earlyLeaveMinutes = sameLocalDay && officeEnd !== null && checkOutSeconds < officeEnd
        ? Math.ceil((officeEnd - checkOutSeconds) / 60)
        : 0;
    return { ...work, ...late, earlyLeaveMinutes };
};

const populateAttendance = (query) => query
    .populate({
        path: "employeeId",
        select: "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode employmentInfo.departmentId employmentInfo.designation",
        populate: { path: "employmentInfo.departmentId", select: "departmentName code" }
    })
    .populate({
        path: "markedBy",
        select: "fullName email employeeId",
        populate: {
            path: "employeeId",
            select: "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode"
        }
    })
    .populate("correctionHistory.changedBy", "fullName email")
    .sort({ attendanceDate: -1 });

const buildAttendanceFilter = async (query = {}) => {
    const filter = { isDeleted: { $ne: true } };
    const range = {};

    if (query.date) {
        if (!validDateKey(query.date)) {
            const error = new Error("Date must use a valid YYYY-MM-DD value.");
            error.statusCode = 400;
            throw error;
        }
        range.$gte = dateKeyToDate(query.date);
        range.$lt = dateKeyToDate(addDateKeyDays(query.date, 1));
    } else if (query.month) {
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(query.month)) {
            const error = new Error("Month must use YYYY-MM format.");
            error.statusCode = 400;
            throw error;
        }
        const [year, month] = query.month.split("-").map(Number);
        const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
        const nextMonthStart = month === 12
            ? `${year + 1}-01-01`
            : `${year}-${String(month + 1).padStart(2, "0")}-01`;
        range.$gte = dateKeyToDate(monthStart);
        range.$lt = dateKeyToDate(nextMonthStart);
    }

    if (Object.keys(range).length) filter.attendanceDate = range;

    if (query.employeeId) {
        if (!mongoose.Types.ObjectId.isValid(query.employeeId)) {
            const error = new Error("Invalid employee ID.");
            error.statusCode = 400;
            throw error;
        }
        filter.employeeId = query.employeeId;
    }

    if (query.departmentId) {
        if (!mongoose.Types.ObjectId.isValid(query.departmentId)) {
            const error = new Error("Invalid department ID.");
            error.statusCode = 400;
            throw error;
        }
        const employeeIds = await Employee.distinct("_id", {
            "employmentInfo.departmentId": query.departmentId,
            isDeleted: { $ne: true }
        });
        filter.employeeId = { $in: employeeIds };
    }

    if (query.status) {
        const status = String(query.status).toUpperCase();
        if (!VALID_STATUSES.includes(status)) {
            const error = new Error("Please provide a valid attendance status.");
            error.statusCode = 400;
            throw error;
        }
        if (status === "LATE") {
            filter.$or = [{ isLate: true }, { status: "LATE" }];
        } else {
            filter.status = status;
        }
    }

    return filter;
};

const checkIn = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user?.employeeId) {
            return res.status(404).json({ success: false, message: "Employee account not found." });
        }

        const policy = await getAttendancePolicy();
        const now = new Date();
        const attendanceDate = dateKeyToDate(getDateKeyInTimezone(now, policy.timezone));
        const existingAttendance = await Attendance.findOne({ employeeId: user.employeeId, attendanceDate });
        if (existingAttendance) {
            return res.status(409).json({
                success: false,
                message: existingAttendance.checkIn
                    ? "You have already checked in for this attendance day."
                    : "Attendance for today has already been finalized. Ask HR or Admin to correct it."
            });
        }

        const late = getLateMetrics(now, policy);
        const attendance = await Attendance.create({
            employeeId: user.employeeId,
            attendanceDate,
            checkIn: now,
            status: "PRESENT",
            isLate: late.isLate,
            lateMinutes: late.lateMinutes,
            attendanceSource: "SYSTEM",
            markedBy: user._id,
            approvalStatus: "NOT_REQUIRED"
        });

        return res.status(201).json({ success: true, message: "Check-in successful.", attendance });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "Attendance for today already exists." });
        }
        return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const checkOut = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user?.employeeId) {
            return res.status(404).json({ success: false, message: "Employee account not found." });
        }

        const openAttendance = await Attendance.findOne({
            employeeId: user.employeeId,
            checkIn: { $ne: null },
            checkOut: null,
            isDeleted: { $ne: true }
        }).sort({ attendanceDate: -1 });

        if (!openAttendance) {
            return res.status(404).json({ success: false, message: "No open check-in was found." });
        }

        const now = new Date();
        if (now <= openAttendance.checkIn) {
            return res.status(400).json({ success: false, message: "Check-out must be after check-in." });
        }

        const policy = await getAttendancePolicy();
        const metrics = getDayMetrics(openAttendance.checkIn, now, policy);
        const attendance = await Attendance.findOneAndUpdate(
            { _id: openAttendance._id, checkOut: null },
            {
                $set: {
                    checkOut: now,
                    workingMinutes: metrics.workingMinutes,
                    workingHours: metrics.workingHours,
                    overtimeMinutes: metrics.overtimeMinutes,
                    overtimeHours: metrics.overtimeHours,
                    earlyLeaveMinutes: metrics.earlyLeaveMinutes,
                    isLate: metrics.isLate,
                    lateMinutes: metrics.lateMinutes,
                    status: getWorkdayStatus(
                        metrics.workingMinutes,
                        metrics.isLate,
                        policy,
                        openAttendance.checkIn
                    )
                }
            },
            { new: true, runValidators: true }
        );

        if (!attendance) {
            return res.status(409).json({ success: false, message: "You have already checked out." });
        }

        return res.status(200).json({ success: true, message: "Check-out successful.", attendance });
    } catch (error) {
        return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const getMyAttendance = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user?.employeeId) {
            return res.status(404).json({ success: false, message: "Employee account not found." });
        }
        const filter = { employeeId: user.employeeId, isDeleted: { $ne: true } };
        const { page, limit, skip } = getPagination(req.query);
        const attendanceQuery = Attendance.find(filter)
            .sort({ attendanceDate: -1 })
            .skip(skip)
            .limit(limit);
        if (req.query.view === "list") {
            attendanceQuery.select("_id attendanceDate checkIn checkOut workingMinutes workingHours overtimeMinutes overtimeHours earlyLeaveMinutes status isLate lateMinutes attendanceSource remarks createdAt updatedAt");
        }

        const [attendance, totalItems] = await Promise.all([
            attendanceQuery,
            Attendance.countDocuments(filter)
        ]);
        return res.status(200).json({
            success: true,
            count: totalItems,
            attendance,
            pagination: getPaginationMeta(page, limit, totalItems)
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const getAllAttendance = async (req, res) => {
    try {
        const filter = await buildAttendanceFilter(req.query);
        const { page, limit, skip } = getPagination(req.query);
        const attendanceQuery = populateAttendance(Attendance.find(filter));
        if (req.query.view === "list") {
            attendanceQuery.select(ATTENDANCE_LIST_PROJECTION);
        }

        const [attendance, totalItems] = await Promise.all([
            attendanceQuery.skip(skip).limit(limit),
            Attendance.countDocuments(filter)
        ]);
        return res.status(200).json({
            success: true,
            count: totalItems,
            attendance,
            pagination: getPaginationMeta(page, limit, totalItems)
        });
    } catch (error) {
        return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const getAttendanceByDate = async (req, res) => {
    try {
        const filter = await buildAttendanceFilter(req.query);
        if (!req.query.date) {
            return res.status(400).json({ success: false, message: "Please provide date in YYYY-MM-DD format." });
        }
        const attendance = await populateAttendance(Attendance.find(filter));
        return res.status(200).json({ success: true, date: req.query.date, count: attendance.length, attendance });
    } catch (error) {
        return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const getAttendanceByEmployee = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.employeeId)) {
            return res.status(400).json({ success: false, message: "Invalid employee ID." });
        }
        const attendance = await populateAttendance(Attendance.find({
            employeeId: req.params.employeeId,
            isDeleted: { $ne: true }
        }));
        return res.status(200).json({ success: true, count: attendance.length, attendance });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const getAttendanceSummary = async (req, res) => {
    try {
        const [summary] = await Attendance.aggregate([
            { $match: { isDeleted: { $ne: true } } },
            {
                $group: {
                    _id: null,
                    totalRecords: { $sum: 1 },
                    present: { $sum: { $cond: [{ $eq: ["$status", "PRESENT"] }, 1, 0] } },
                    absent: { $sum: { $cond: [{ $eq: ["$status", "ABSENT"] }, 1, 0] } },
                    late: {
                        $sum: {
                            $cond: [
                                { $or: [{ $eq: ["$isLate", true] }, { $eq: ["$status", "LATE"] }] },
                                1,
                                0
                            ]
                        }
                    },
                    halfDay: { $sum: { $cond: [{ $eq: ["$status", "HALF_DAY"] }, 1, 0] } },
                    onLeave: { $sum: { $cond: [{ $eq: ["$status", "ON_LEAVE"] }, 1, 0] } },
                    holiday: { $sum: { $cond: [{ $eq: ["$status", "HOLIDAY"] }, 1, 0] } }
                }
            },
            { $project: { _id: 0 } }
        ]);
        return res.status(200).json({
            success: true,
            summary: summary || {
                totalRecords: 0,
                present: 0,
                absent: 0,
                late: 0,
                halfDay: 0,
                onLeave: 0,
                holiday: 0
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

const getAttendanceByStatus = async (req, res) => {
    try {
        if (!req.query.status) {
            return res.status(400).json({ success: false, message: "Please provide an attendance status." });
        }
        const filter = await buildAttendanceFilter(req.query);
        const attendance = await populateAttendance(Attendance.find(filter));
        return res.status(200).json({ success: true, status: req.query.status.toUpperCase(), count: attendance.length, attendance });
    } catch (error) {
        return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const correctionValues = (attendance) => ({
    attendanceDate: attendance.attendanceDate,
    checkIn: attendance.checkIn,
    checkOut: attendance.checkOut,
    status: attendance.status,
    isLate: attendance.isLate,
    lateMinutes: attendance.lateMinutes,
    workingMinutes: attendance.workingMinutes,
    workingHours: attendance.workingHours,
    overtimeMinutes: attendance.overtimeMinutes,
    overtimeHours: attendance.overtimeHours,
    earlyLeaveMinutes: attendance.earlyLeaveMinutes,
    remarks: attendance.remarks
});

const updateAttendance = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid attendance ID." });
        }
        const { checkIn, checkOut, status, remarks, isLate, lateMinutes } = req.body;
        if (typeof remarks !== "string" || !remarks.trim()) {
            return res.status(400).json({ success: false, message: "A correction remark is required." });
        }
        if (status !== undefined && !VALID_STATUSES.includes(String(status).toUpperCase())) {
            return res.status(400).json({ success: false, message: "Invalid attendance status." });
        }
        if (isLate !== undefined && typeof isLate !== "boolean") {
            return res.status(400).json({ success: false, message: "isLate must be a boolean." });
        }
        if (lateMinutes !== undefined && (!Number.isInteger(Number(lateMinutes)) || Number(lateMinutes) < 0)) {
            return res.status(400).json({ success: false, message: "lateMinutes must be a non-negative whole number." });
        }

        const attendance = await Attendance.findOne({ _id: id, isDeleted: { $ne: true } });
        if (!attendance) return res.status(404).json({ success: false, message: "Attendance record not found." });
        const oldValues = correctionValues(attendance);
        const nextCheckIn = checkIn === undefined ? attendance.checkIn : parseOptionalInstant(checkIn, "checkIn");
        const nextCheckOut = checkOut === undefined ? attendance.checkOut : parseOptionalInstant(checkOut, "checkOut");
        if (nextCheckIn && nextCheckOut && nextCheckOut <= nextCheckIn) {
            return res.status(400).json({ success: false, message: "Check-out must be after check-in." });
        }
        if (!nextCheckIn && nextCheckOut) {
            return res.status(400).json({ success: false, message: "A check-out requires a check-in." });
        }

        const policy = await getAttendancePolicy();
        const nextAttendanceDate = nextCheckIn
            ? dateKeyToDate(getDateKeyInTimezone(nextCheckIn, policy.timezone))
            : attendance.attendanceDate;
        const duplicate = await Attendance.findOne({
            _id: { $ne: attendance._id },
            employeeId: attendance.employeeId,
            attendanceDate: nextAttendanceDate
        });
        if (duplicate) {
            return res.status(409).json({ success: false, message: "This employee already has an attendance record for that date." });
        }

        const metrics = getDayMetrics(nextCheckIn, nextCheckOut, policy);
        const requestedStatus = status === undefined ? null : String(status).toUpperCase();
        attendance.attendanceDate = nextAttendanceDate;
        attendance.checkIn = nextCheckIn;
        attendance.checkOut = nextCheckOut;
        attendance.workingMinutes = metrics.workingMinutes;
        attendance.workingHours = metrics.workingHours;
        attendance.overtimeMinutes = metrics.overtimeMinutes;
        attendance.overtimeHours = metrics.overtimeHours;
        attendance.earlyLeaveMinutes = metrics.earlyLeaveMinutes;
        attendance.isLate = requestedStatus === "LATE" ? true : (isLate ?? metrics.isLate);
        attendance.lateMinutes = attendance.isLate
            ? lateMinutes !== undefined
                ? Number(lateMinutes)
                : metrics.lateMinutes || attendance.lateMinutes || 0
            : 0;
        if (requestedStatus === "LATE") attendance.status = "PRESENT";
        else if (requestedStatus) attendance.status = requestedStatus;
        else if (nextCheckIn && nextCheckOut && !["ON_LEAVE", "HOLIDAY"].includes(attendance.status)) {
            attendance.status = getWorkdayStatus(
                metrics.workingMinutes,
                metrics.isLate,
                policy,
                nextCheckIn
            );
        }
        attendance.remarks = remarks.trim();
        attendance.attendanceSource = "MANUAL";
        attendance.markedBy = req.user.userId;
        const newValues = correctionValues(attendance);
        attendance.correctionHistory.push({
            changedBy: req.user.userId,
            changedAt: new Date(),
            reason: remarks.trim(),
            oldValues,
            newValues
        });

        await attendance.save();
        return res.status(200).json({ success: true, message: "Attendance corrected successfully.", attendance });
    } catch (error) {
        return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const createManualAttendance = async (req, res) => {
    try {
        const { employeeId, attendanceDate, checkIn, checkOut, status, remarks, isLate } = req.body;
        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({ success: false, message: "A valid employee ID is required." });
        }
        if (!validDateKey(attendanceDate)) {
            return res.status(400).json({ success: false, message: "Attendance date must use a valid YYYY-MM-DD value." });
        }
        if (typeof remarks !== "string" || !remarks.trim()) {
            return res.status(400).json({ success: false, message: "A correction remark is required." });
        }
        if (status !== undefined && !VALID_STATUSES.includes(String(status).toUpperCase())) {
            return res.status(400).json({ success: false, message: "Invalid attendance status." });
        }
        if (isLate !== undefined && typeof isLate !== "boolean") {
            return res.status(400).json({ success: false, message: "isLate must be a boolean." });
        }
        const employee = await Employee.findOne({ _id: employeeId, isDeleted: { $ne: true } });
        if (!employee) return res.status(404).json({ success: false, message: "Employee not found." });

        const policy = await getAttendancePolicy();
        const nextCheckIn = parseOptionalInstant(checkIn, "checkIn");
        const nextCheckOut = parseOptionalInstant(checkOut, "checkOut");
        if (nextCheckOut && (!nextCheckIn || nextCheckOut <= nextCheckIn)) {
            return res.status(400).json({ success: false, message: "Check-out must be after a valid check-in." });
        }
        if (nextCheckIn && getDateKeyInTimezone(nextCheckIn, policy.timezone) !== attendanceDate) {
            return res.status(400).json({ success: false, message: "Attendance date must match the check-in date in the configured timezone." });
        }

        const metrics = getDayMetrics(nextCheckIn, nextCheckOut, policy);
        const requestedStatus = status ? String(status).toUpperCase() : null;
        const recordStatus = requestedStatus === "LATE"
            ? "PRESENT"
            : requestedStatus || (
                nextCheckOut
                    ? getWorkdayStatus(
                        metrics.workingMinutes,
                        metrics.isLate,
                        policy,
                        nextCheckIn
                    )
                    : "ABSENT"
            );
        const record = await Attendance.create({
            employeeId,
            attendanceDate: dateKeyToDate(attendanceDate),
            checkIn: nextCheckIn,
            checkOut: nextCheckOut,
            status: recordStatus,
            isLate: requestedStatus === "LATE" || (isLate ?? metrics.isLate),
            lateMinutes: metrics.lateMinutes,
            workingMinutes: metrics.workingMinutes,
            workingHours: metrics.workingHours,
            overtimeMinutes: metrics.overtimeMinutes,
            overtimeHours: metrics.overtimeHours,
            earlyLeaveMinutes: metrics.earlyLeaveMinutes,
            attendanceSource: "MANUAL",
            markedBy: req.user.userId,
            remarks: remarks.trim(),
            correctionHistory: [{
                changedBy: req.user.userId,
                changedAt: new Date(),
                reason: remarks.trim(),
                oldValues: {},
                newValues: {
                    attendanceDate,
                    checkIn: nextCheckIn,
                    checkOut: nextCheckOut,
                    status: recordStatus,
                    isLate: requestedStatus === "LATE" || (isLate ?? metrics.isLate),
                    workingHours: metrics.workingHours,
                    overtimeHours: metrics.overtimeHours
                }
            }]
        });
        return res.status(201).json({ success: true, message: "Manual attendance added.", attendance: record });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "Attendance for this employee and date already exists." });
        }
        return res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const deleteAttendance = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid attendance ID." });
        }
        const attendance = await Attendance.findOne({ _id: req.params.id, isDeleted: { $ne: true } });
        if (!attendance) return res.status(404).json({ success: false, message: "Attendance record not found." });
        attendance.isDeleted = true;
        attendance.markedBy = req.user.userId;
        await attendance.save();
        return res.status(200).json({ success: true, message: "Attendance deleted successfully." });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    checkIn,
    checkOut,
    getMyAttendance,
    getAllAttendance,
    getAttendanceByDate,
    getAttendanceByEmployee,
    getAttendanceSummary,
    getAttendanceByStatus,
    updateAttendance,
    createManualAttendance,
    deleteAttendance
};
