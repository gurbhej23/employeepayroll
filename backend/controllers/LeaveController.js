
const mongoose = require("mongoose");
const Leave = require("../models/Leave");
const User = require("../models/User");
const Attendance = require("../models/Attendance");
const Holiday = require("../models/Holiday");
const { getPagination, getPaginationMeta } = require("../utils/pagination");

const LEAVE_LIST_PROJECTION =
    "_id employeeId leaveType startDate endDate totalDays reason status rejectionReason createdAt";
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

// Helper: find logged-in user
const getLoggedInUser = async (req) => {
    return await User.findById(req.user.userId);
};

// 1. Apply for Leave
const applyLeave = async (req, res) => {
    try {
        const { leaveType, startDate, endDate, reason } = req.body;

        const user = await getLoggedInUser(req);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee account not found"
            });
        }

        if (!leaveType || !startDate || !endDate || !reason) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid leave dates"
            });
        }

        if (start > end) {
            return res.status(400).json({
                success: false,
                message: "End date cannot be before start date"
            });
        }

        const totalDays =
            Math.floor(
                (Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
                    Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
                (1000 * 60 * 60 * 24)
            ) + 1;

        const leave = await Leave.create({
            employeeId: user.employeeId,
            leaveType,
            startDate: start,
            endDate: end,
            totalDays,
            reason,
            status: "PENDING"
        });

        return res.status(201).json({
            success: true,
            message: "Leave application submitted successfully",
            leave
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. Get My Leaves
const getMyLeaves = async (req, res) => {
    try {
        const user = await getLoggedInUser(req);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee account not found"
            });
        }

        const filter = {
            employeeId: user.employeeId,
            isDeleted: false
        };
        const { page, limit, skip } = getPagination(req.query);
        const leaveQuery = Leave.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);
        if (req.query.view === "list") {
            leaveQuery.select("_id leaveType startDate endDate totalDays reason status rejectionReason createdAt updatedAt");
        }

        const [leaves, totalItems] = await Promise.all([
            leaveQuery,
            Leave.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            leaves,
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 3. Get All Leaves
const getAllLeaves = async (req, res) => {
    try {
        const filter = {
            isDeleted: false
        };
        const { page, limit, skip } = getPagination(req.query);
        const leaveQuery = Leave.find(filter);
        if (req.query.view === "list") {
            leaveQuery.select(LEAVE_LIST_PROJECTION);
        } else {
            leaveQuery.populate("approvedBy", "fullName email");
        }

        const [leaves, totalItems] = await Promise.all([
            leaveQuery
                .populate("employeeId", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Leave.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            leaves,
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 4. Get Pending Leaves
const getPendingLeaves = async (req, res) => {
    try {
        const filter = {
            status: "PENDING",
            isDeleted: false
        };
        const { page, limit, skip } = getPagination(req.query);
        const [leaves, totalItems] = await Promise.all([
            Leave.find(filter)
                .populate("employeeId", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            Leave.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            leaves,
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 5. Get Leave By ID
const getLeaveById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid leave ID"
            });
        }

        const leave = await Leave.findOne({
            _id: id,
            isDeleted: false
        })
            .populate("employeeId", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
            .populate("approvedBy", "fullName email");

        if (!leave) {
            return res.status(404).json({
                success: false,
                message: "Leave application not found"
            });
        }

        return res.status(200).json({
            success: true,
            leave
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 6. Get Leaves By Employee
const getLeavesByEmployee = async (req, res) => {
    try {
        const { employeeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const leaves = await Leave.find({
            employeeId,
            isDeleted: false
        })
            .populate("employeeId", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: leaves.length,
            leaves
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 7. Approve Leave
const approveLeave = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid leave ID"
            });
        }

        const leave = await Leave.findOne({
            _id: id,
            isDeleted: false
        });

        if (!leave) {
            return res.status(404).json({
                success: false,
                message: "Leave application not found"
            });
        }

        if (leave.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending leave applications can be approved"
            });
        }

        leave.status = "APPROVED";
        leave.approvedBy = req.user.userId;
        leave.approvedAt = new Date();

        await leave.save();

        try {
            const policy = await getAttendancePolicy();
            const startKey = getStoredDateKey(leave.startDate);
            const endKey = getStoredDateKey(leave.endDate);
            const todayKey = getDateKeyInTimezone(new Date(), policy.timezone);
            const now = new Date();
            const finalizationSeconds = parseTimeToSeconds(policy.attendanceFinalizationTime) ?? 18 * 3600 + 15 * 60;
            const latestAttendanceDay = getLocalSecondsOfDay(now, policy.timezone) >= finalizationSeconds
                ? todayKey
                : addDateKeyDays(todayKey, -1);
            const holidays = await Holiday.find({ isActive: true }).select("date");
            const holidayKeys = new Set(holidays.map((holiday) => getStoredDateKey(holiday.date)));
            let dateKey = startKey;

            while (dateKey && dateKey <= endKey && dateKey <= latestAttendanceDay) {
                if (isScheduledWorkday(dateKey, policy.workingDays) && !holidayKeys.has(dateKey)) {
                    const attendanceDate = dateKeyToDate(dateKey);
                    const existing = await Attendance.findOne({
                        employeeId: leave.employeeId,
                        attendanceDate
                    });

                    if (existing) {
                        if (existing.status === "ABSENT" && existing.attendanceSource === "AUTO" && !existing.checkIn) {
                            existing.status = "ON_LEAVE";
                            existing.leaveId = leave._id;
                            existing.remarks = `Automatically marked from approved ${leave.leaveType.toLowerCase()} leave.`;
                            await existing.save();
                        }
                    } else {
                        await Attendance.create({
                            employeeId: leave.employeeId,
                            attendanceDate,
                            status: "ON_LEAVE",
                            leaveId: leave._id,
                            attendanceSource: "AUTO",
                            finalizedAt: new Date(),
                            remarks: `Automatically marked from approved ${leave.leaveType.toLowerCase()} leave.`
                        });
                    }
                }
                dateKey = addDateKeyDays(dateKey, 1);
            }
        } catch (syncError) {
            console.error("Approved leave attendance sync failed:", syncError);
        }

        return res.status(200).json({
            success: true,
            message: "Leave approved successfully",
            leave
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 8. Reject Leave
const rejectLeave = async (req, res) => {
    try {
        const { id } = req.params;
        const { rejectionReason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid leave ID"
            });
        }

        if (!rejectionReason || !rejectionReason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required"
            });
        }

        const leave = await Leave.findOne({
            _id: id,
            isDeleted: false
        });

        if (!leave) {
            return res.status(404).json({
                success: false,
                message: "Leave application not found"
            });
        }

        if (leave.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending leave applications can be rejected"
            });
        }

        leave.status = "REJECTED";
        leave.rejectionReason = rejectionReason;
        leave.approvedBy = req.user.userId;
        leave.approvedAt = new Date();

        await leave.save();

        return res.status(200).json({
            success: true,
            message: "Leave rejected successfully",
            leave
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 9. Cancel My Leave
const cancelMyLeave = async (req, res) => {
    try {
        const user = await getLoggedInUser(req);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee account not found"
            });
        }

        const leave = await Leave.findOne({
            _id: req.params.id,
            employeeId: user.employeeId,
            isDeleted: false
        });

        if (!leave) {
            return res.status(404).json({
                success: false,
                message: "Leave application not found"
            });
        }

        if (leave.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending leaves can be cancelled"
            });
        }

        leave.status = "CANCELLED";
        await leave.save();

        return res.status(200).json({
            success: true,
            message: "Leave cancelled successfully",
            leave
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 10. Update My Pending Leave
const updateMyLeave = async (req, res) => {
    try {
        const user = await getLoggedInUser(req);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee account not found"
            });
        }

        const leave = await Leave.findOne({
            _id: req.params.id,
            employeeId: user.employeeId,
            isDeleted: false
        });

        if (!leave) {
            return res.status(404).json({
                success: false,
                message: "Leave application not found"
            });
        }
        console.log("Leave status:", leave.status);
        console.log("Leave ID:", leave._id);
        console.log("Employee ID:", leave.employeeId);

        if (leave.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending leaves can be updated"
            });
        }

        const { leaveType, startDate, endDate, reason } = req.body;

        if (leaveType !== undefined) leave.leaveType = leaveType;
        if (reason !== undefined) leave.reason = reason;

        if (startDate !== undefined) {
            const start = new Date(startDate);

            if (isNaN(start.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid start date"
                });
            }

            leave.startDate = start;
        }

        if (endDate !== undefined) {
            const end = new Date(endDate);

            if (isNaN(end.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid end date"
                });
            }

            leave.endDate = end;
        }

        if (leave.startDate > leave.endDate) {
            return res.status(400).json({
                success: false,
                message: "End date cannot be before start date"
            });
        }

        leave.totalDays =
            Math.floor(
                (Date.UTC(leave.endDate.getFullYear(), leave.endDate.getMonth(), leave.endDate.getDate()) -
                    Date.UTC(leave.startDate.getFullYear(), leave.startDate.getMonth(), leave.startDate.getDate())) /
                (1000 * 60 * 60 * 24)
            ) + 1;

        await leave.save();

        return res.status(200).json({
            success: true,
            message: "Leave updated successfully",
            leave
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 11. Delete Leave (Soft Delete)
const deleteLeave = async (req, res) => {
    try {
        const leave = await Leave.findOne({
            _id: req.params.id,
            isDeleted: false
        });

        if (!leave) {
            return res.status(404).json({
                success: false,
                message: "Leave application not found"
            });
        }

        leave.isDeleted = true;
        await leave.save();

        return res.status(200).json({
            success: true,
            message: "Leave deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 12. Get Leave Summary
const getLeaveSummary = async (req, res) => {
    try {
        const summary = await Leave.aggregate([
            {
                $match: {
                    isDeleted: false
                }
            },
            {
                $group: {
                    _id: "$status",
                    total: { $sum: 1 },
                    totalDays: { $sum: "$totalDays" }
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            summary
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    applyLeave,
    getMyLeaves,
    getAllLeaves,
    getPendingLeaves,
    getLeaveById,
    getLeavesByEmployee,
    approveLeave,
    rejectLeave,
    cancelMyLeave,
    updateMyLeave,
    deleteLeave,
    getLeaveSummary
};
