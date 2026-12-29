const Attendance = require("../models/Attendance");
const AttendanceFinalizationState = require("../models/AttendanceFinalizationState");
const Employee = require("../models/Employee");
const Holiday = require("../models/Holiday");
const Leave = require("../models/Leave");
const {
    getAttendancePolicy,
    getDateKeyInTimezone,
    getStoredDateKey,
    dateKeyToDate,
    addDateKeyDays,
    isScheduledWorkday,
    parseTimeToSeconds,
    getLocalSecondsOfDay
} = require("../utils/attendancePolicy");

let running = false;
let interval = null;

const finalizeAttendanceForDate = async (dateKey, policy) => {
    if (!isScheduledWorkday(dateKey, policy.workingDays)) return { created: 0, skipped: true };

    const attendanceDate = dateKeyToDate(dateKey);
    const [employees, existingRecords, holidays, approvedLeaves] = await Promise.all([
        Employee.find({
            isDeleted: { $ne: true },
            approvalStatus: "APPROVED",
            "employmentInfo.employmentStatus": "ACTIVE"
        }).select("_id employmentInfo.joiningDate"),
        Attendance.find({ attendanceDate }).select("employeeId"),
        Holiday.find({ isActive: true }).select("date"),
        Leave.find({
            status: "APPROVED",
            isDeleted: { $ne: true },
            startDate: { $lte: attendanceDate },
            endDate: { $gte: attendanceDate }
        }).select("_id employeeId leaveType startDate endDate")
    ]);

    if (holidays.some((holiday) => getStoredDateKey(holiday.date) === dateKey)) {
        return { created: 0, skipped: true };
    }

    const existingIds = new Set(existingRecords.map((record) => String(record.employeeId)));
    const eligibleEmployees = employees.filter((employee) => {
        const joiningDate = getStoredDateKey(employee.employmentInfo?.joiningDate);
        return !joiningDate || joiningDate <= dateKey;
    });
    const leavesByEmployee = new Map();
    for (const leave of approvedLeaves) {
        const startKey = getStoredDateKey(leave.startDate);
        const endKey = getStoredDateKey(leave.endDate);
        if (startKey && endKey && startKey <= dateKey && endKey >= dateKey) {
            leavesByEmployee.set(String(leave.employeeId), leave);
        }
    }

    const operations = eligibleEmployees
        .filter((employee) => !existingIds.has(String(employee._id)))
        .map((employee) => {
            const leave = leavesByEmployee.get(String(employee._id));
            return {
                updateOne: {
                    filter: { employeeId: employee._id, attendanceDate },
                    update: {
                        $setOnInsert: {
                            employeeId: employee._id,
                            attendanceDate,
                            checkIn: null,
                            checkOut: null,
                            status: leave ? "ON_LEAVE" : "ABSENT",
                            leaveId: leave?._id || null,
                            lateMinutes: 0,
                            isLate: false,
                            workingMinutes: 0,
                            workingHours: 0,
                            overtimeMinutes: 0,
                            overtimeHours: 0,
                            attendanceSource: "AUTO",
                            finalizedAt: new Date(),
                            remarks: leave
                                ? `Automatically marked from approved ${leave.leaveType.toLowerCase()} leave.`
                                : "Automatically marked absent after attendance finalization."
                        }
                    },
                    upsert: true
                }
            };
        });

    if (operations.length) await Attendance.bulkWrite(operations, { ordered: false });
    return { created: operations.length, skipped: false };
};

const runAttendanceFinalization = async () => {
    if (running) return;
    running = true;
    try {
        const policy = await getAttendancePolicy();
        const now = new Date();
        const todayKey = getDateKeyInTimezone(now, policy.timezone);
        const finalizationSeconds = parseTimeToSeconds(policy.attendanceFinalizationTime) ?? 18 * 3600 + 15 * 60;
        const targetKey = getLocalSecondsOfDay(now, policy.timezone) >= finalizationSeconds
            ? todayKey
            : addDateKeyDays(todayKey, -1);

        const state = await AttendanceFinalizationState.findOne({ key: "daily" });
        const firstKey = state?.lastFinalizedDate
            ? addDateKeyDays(state.lastFinalizedDate, 1)
            : targetKey;
        let dateKey = firstKey;
        let processed = 0;

        while (dateKey <= targetKey && processed < 370) {
            await finalizeAttendanceForDate(dateKey, policy);
            await AttendanceFinalizationState.findOneAndUpdate(
                { key: "daily" },
                { $set: { lastFinalizedDate: dateKey } },
                { upsert: true, new: true, setDefaultsOnInsert: true }
            );
            dateKey = addDateKeyDays(dateKey, 1);
            processed += 1;
        }
    } catch (error) {
        console.error("Attendance finalization failed:", error);
    } finally {
        running = false;
    }
};

const startAttendanceFinalizer = () => {
    if (interval) return;
    void runAttendanceFinalization();
    interval = setInterval(() => void runAttendanceFinalization(), 60_000);
    interval.unref?.();
};

module.exports = { finalizeAttendanceForDate, runAttendanceFinalization, startAttendanceFinalizer };
