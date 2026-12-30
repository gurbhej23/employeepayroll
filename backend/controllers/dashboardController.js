const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const Holiday = require("../models/Holiday");
const Leave = require("../models/Leave");
const Payroll = require("../models/Payroll");
const User = require("../models/User");
const {
    addDateKeyDays,
    dateKeyToDate,
    getAttendancePolicy,
    getDateKeyInTimezone
} = require("../utils/attendancePolicy");

const getAdminDashboardSummary = async (req, res) => {
    try {
        const now = new Date();
        const policy = await getAttendancePolicy();
        const todayKey = getDateKeyInTimezone(now, policy.timezone);
        const [year, month] = todayKey.split("-").map(Number);
        const todayStart = dateKeyToDate(todayKey);
        const tomorrowStart = dateKeyToDate(addDateKeyDays(todayKey, 1));

        const [
            employeeCounts,
            pendingEmployees,
            payrollSummary,
            onLeaveToday,
            pendingLeave,
            attendanceRecords
        ] = await Promise.all([
            Employee.aggregate([
                {
                    $match: {
                        approvalStatus: "APPROVED",
                        isDeleted: false
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalEmployees: { $sum: 1 },
                        activeEmployee: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$employmentInfo.employmentStatus", "ACTIVE"] },
                                    1,
                                    0
                                ]
                            }
                        }
                    }
                },
                { $project: { _id: 0 } }
            ]),
            Employee.countDocuments({
                approvalStatus: "PENDING_APPROVAL",
                isDeleted: false
            }),
            Payroll.aggregate([
                { $match: { isDeleted: { $ne: true } } },
                {
                    $group: {
                        _id: null,
                        monthlyPayroll: {
                            $sum: {
                                $cond: [
                                    {
                                        $and: [
                                            { $eq: ["$month", month] },
                                            { $eq: ["$year", year] },
                                            { $ne: ["$status", "CANCELLED"] }
                                        ]
                                    },
                                    { $ifNull: ["$netSalary", 0] },
                                    0
                                ]
                            }
                        },
                        payrollPending: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$status", "PENDING_APPROVAL"] },
                                    1,
                                    0
                                ]
                            }
                        }
                    }
                },
                { $project: { _id: 0 } }
            ]),
            Leave.countDocuments({
                status: "APPROVED",
                isDeleted: false,
                startDate: { $lt: tomorrowStart },
                endDate: { $gte: todayStart }
            }),
            Leave.countDocuments({
                status: "PENDING",
                isDeleted: false
            }),
            Attendance.find({
                isDeleted: { $ne: true },
                attendanceDate: {
                    $gte: todayStart,
                    $lt: tomorrowStart
                }
            })
                .select("_id attendanceDate checkIn checkOut workingHours status isLate lateMinutes employeeId markedBy")
                .populate({
                    path: "employeeId",
                    select: "profileImage personalInfo.firstName personalInfo.lastName employmentInfo.employeeCode"
                })
                .populate({
                    path: "markedBy",
                    select: "fullName"
                })
                .sort({ attendanceDate: -1 })
                .lean()
        ]);

        const employeeSummary = employeeCounts[0] || {
            totalEmployees: 0,
            activeEmployee: 0
        };
        const payrollStats = payrollSummary[0] || {
            monthlyPayroll: 0,
            payrollPending: 0
        };
        const attendanceEmployee = attendanceRecords.filter(
            (record) => record.status === "PRESENT" || record.status === "LATE"
        ).length;

        return res.status(200).json({
            success: true,
            summary: {
                totalEmployees: employeeSummary.totalEmployees,
                activeEmployee: employeeSummary.activeEmployee,
                pendingEmployee: pendingEmployees,
                monthlyPayroll: payrollStats.monthlyPayroll,
                attendanceEmployee,
                leaveEmployee: onLeaveToday,
                pendingLeave,
                payrollPending: payrollStats.payrollPending,
                attendanceRecords
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getDashboardDateRange = (now, timezone) => {
    const todayKey = getDateKeyInTimezone(now, timezone);
    const [year, month] = todayKey.split("-").map(Number);
    const monthStartKey = `${todayKey.slice(0, 7)}-01`;
    const nextMonthKey = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);

    return {
        todayKey,
        todayStart: dateKeyToDate(todayKey),
        tomorrowStart: dateKeyToDate(addDateKeyDays(todayKey, 1)),
        monthStart: dateKeyToDate(monthStartKey),
        nextMonthStart: dateKeyToDate(nextMonthKey),
        year,
        month
    };
};

const employeeActivityProjection = "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName personalInfo.workEmail employmentInfo.employeeCode";

const getHrDashboardSummary = async (req, res) => {
    try {
        const policy = await getAttendancePolicy();
        const range = getDashboardDateRange(new Date(), policy.timezone);

        const [
            employeeCounts,
            pendingEmployees,
            attendanceCounts,
            attendance,
            pendingLeaves,
            leaves,
            monthlyPayroll,
            payrolls,
            holidays
        ] = await Promise.all([
            Employee.aggregate([
                { $match: { approvalStatus: "APPROVED", isDeleted: false } },
                {
                    $group: {
                        _id: null,
                        totalEmployees: { $sum: 1 },
                        activeEmployees: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$employmentInfo.employmentStatus", "ACTIVE"] },
                                    1,
                                    0
                                ]
                            }
                        },
                        inactiveEmployees: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$employmentInfo.employmentStatus", "INACTIVE"] },
                                    1,
                                    0
                                ]
                            }
                        }
                    }
                },
                { $project: { _id: 0 } }
            ]),
            Employee.countDocuments({
                approvalStatus: "PENDING_APPROVAL",
                isDeleted: false
            }),
            Attendance.aggregate([
                {
                    $match: {
                        isDeleted: { $ne: true },
                        attendanceDate: { $gte: range.todayStart, $lt: range.tomorrowStart }
                    }
                },
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ]),
            Attendance.find({ isDeleted: { $ne: true } })
                .select("_id attendanceDate status isLate lateMinutes createdAt updatedAt employeeId")
                .populate({ path: "employeeId", select: employeeActivityProjection })
                .sort({ updatedAt: -1, createdAt: -1 })
                .limit(8)
                .lean(),
            Leave.countDocuments({ status: "PENDING", isDeleted: false }),
            Leave.find({ isDeleted: false })
                .select("_id employeeId status startDate createdAt updatedAt")
                .populate({ path: "employeeId", select: employeeActivityProjection })
                .sort({ updatedAt: -1, createdAt: -1 })
                .limit(8)
                .lean(),
            Payroll.aggregate([
                {
                    $match: {
                        isDeleted: { $ne: true },
                        year: range.year,
                        month: range.month,
                        status: { $ne: "CANCELLED" }
                    }
                },
                { $group: { _id: null, total: { $sum: "$netSalary" } } }
            ]),
            Payroll.find({ isDeleted: { $ne: true } })
                .select("_id employeeId month year netSalary status createdAt updatedAt")
                .populate({ path: "employeeId", select: employeeActivityProjection })
                .sort({ updatedAt: -1, createdAt: -1 })
                .limit(8)
                .lean(),
            Holiday.find({ isActive: true, date: { $gte: range.todayStart } })
                .select("_id name date type description")
                .sort({ date: 1 })
                .limit(4)
                .lean()
        ]);

        const countsByStatus = new Map(
            attendanceCounts.map(({ _id, count }) => [_id, count])
        );
        const employeeSummary = employeeCounts[0] || {
            totalEmployees: 0,
            activeEmployees: 0,
            inactiveEmployees: 0
        };

        return res.status(200).json({
            success: true,
            summary: {
                ...employeeSummary,
                pendingEmployees,
                presentToday: ["PRESENT", "LATE", "HALF_DAY"].reduce(
                    (total, status) => total + (countsByStatus.get(status) || 0),
                    0
                ),
                absentToday: countsByStatus.get("ABSENT") || 0,
                pendingLeaves,
                monthlyPayroll: monthlyPayroll[0]?.total || 0,
                attendance,
                leaves,
                payrolls,
                holidays,
                timezone: policy.timezone
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getEmployeeDashboardSummary = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("employeeId").lean();
        if (!user?.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee account not found."
            });
        }

        const policy = await getAttendancePolicy();
        const range = getDashboardDateRange(new Date(), policy.timezone);
        const [
            employee,
            attendance,
            pendingLeaveCount,
            leaves,
            payslipCount,
            payslips,
            holidays
        ] = await Promise.all([
            Employee.findById(user.employeeId)
                .select("personalInfo.firstName personalInfo.middleName personalInfo.lastName personalInfo.workEmail profileImage employmentInfo.employmentStatus")
                .lean(),
            Attendance.find({
                employeeId: user.employeeId,
                isDeleted: { $ne: true },
                attendanceDate: { $gte: range.monthStart, $lt: range.nextMonthStart }
            })
                .select("_id attendanceDate status checkIn isLate lateMinutes createdAt updatedAt")
                .sort({ attendanceDate: -1 })
                .limit(31)
                .lean(),
            Leave.countDocuments({
                employeeId: user.employeeId,
                status: "PENDING",
                isDeleted: false
            }),
            Leave.find({ employeeId: user.employeeId, isDeleted: false })
                .select("_id status leaveType startDate totalDays createdAt updatedAt")
                .sort({ updatedAt: -1, createdAt: -1 })
                .limit(4)
                .lean(),
            Payroll.countDocuments({
                employeeId: user.employeeId,
                status: { $in: ["APPROVED", "PAID"] },
                isDeleted: { $ne: true }
            }),
            Payroll.find({
                employeeId: user.employeeId,
                status: { $in: ["APPROVED", "PAID"] },
                isDeleted: { $ne: true }
            })
                .select("_id month year netSalary status paidAt approvedAt createdAt updatedAt")
                .sort({ year: -1, month: -1 })
                .limit(4)
                .lean(),
            Holiday.find({ isActive: true, date: { $gte: range.todayStart } })
                .select("_id name date type description")
                .sort({ date: 1 })
                .limit(3)
                .lean()
        ]);

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee account not found."
            });
        }

        return res.status(200).json({
            success: true,
            summary: {
                employee,
                attendance,
                pendingLeaveCount,
                leaves,
                payslipCount,
                payslips,
                holidays,
                attendancePolicy: { timezone: policy.timezone }
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    getAdminDashboardSummary,
    getHrDashboardSummary,
    getEmployeeDashboardSummary
};
