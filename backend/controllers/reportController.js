
const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Payroll = require("../models/Payroll");
const { getPagination, getPaginationMeta } = require("../utils/pagination");

// Helper: create a date range
const getDateRange = (startDate, endDate, field) => {
    const filter = {};

    if (startDate || endDate) {
        filter[field] = {};

        if (startDate) {
            const start = new Date(startDate);

            if (isNaN(start.getTime())) {
                throw new Error("Invalid start date");
            }

            filter[field].$gte = start;
        }

        if (endDate) {
            const end = new Date(endDate);

            if (isNaN(end.getTime())) {
                throw new Error("Invalid end date");
            }

            end.setHours(23, 59, 59, 999);
            filter[field].$lte = end;
        }
    }

    return filter;
};


// ======================================
// 1. EMPLOYEE REPORT
// ======================================

const getEmployeeReport = async (req, res) => {
    try {
        const { status } = req.query;

        const filter = {
            isDeleted: false,
            approvalStatus: "APPROVED"
        };

        if (status) {
            filter["employmentInfo.employmentStatus"] = status.toUpperCase();
        }

        const summaryOnly = req.query.view === "summary";
        const paginationRequested = req.query.page !== undefined || req.query.limit !== undefined;
        const { page, limit, skip } = getPagination(req.query);
        let employees = [];
        let totalRecords;

        if (summaryOnly) {
            totalRecords = await Employee.countDocuments(filter);
        } else {
            let employeeQuery = Employee.find(filter)
                .select("_id profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName personalInfo.workEmail employmentInfo.employeeCode employmentInfo.departmentId employmentInfo.designation employmentInfo.employmentType employmentInfo.employmentStatus employmentInfo.joiningDate employmentInfo.reportingManagerId")
                .populate("employmentInfo.departmentId", "departmentName code")
                .populate(
                    "employmentInfo.reportingManagerId",
                    "personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode"
                )
                .sort({ createdAt: -1 });
            if (paginationRequested) employeeQuery = employeeQuery.skip(skip).limit(limit);
            [employees, totalRecords] = await Promise.all([
                employeeQuery,
                Employee.countDocuments(filter)
            ]);
        }

        const summary = await Employee.aggregate([
            {
                $match: {
                    isDeleted: false,
                    approvalStatus: "APPROVED"
                }
            },
            {
                $group: {
                    _id: "$employmentInfo.employmentStatus",
                    count: { $sum: 1 }
                }
            }
        ]);

        const statusCounts = {
            ACTIVE: 0,
            INACTIVE: 0,
            RESIGNED: 0,
            TERMINATED: 0
        };

        summary.forEach(item => {
            statusCounts[item._id] = item.count;
        });

        res.status(200).json({
            success: true,
            message: "Employee report fetched successfully",
            summary: {
                totalEmployees: Object.values(statusCounts)
                    .reduce((total, count) => total + count, 0),
                ...statusCounts
            },
            totalRecords,
            employees,
            ...(paginationRequested ? { pagination: getPaginationMeta(page, limit, totalRecords) } : {})
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to generate employee report"
        });
    }
};


// ======================================
// 2. ATTENDANCE REPORT
// ======================================

const getAttendanceReport = async (req, res) => {
    try {
        const { startDate, endDate, status } = req.query;

        const filter = {
            isDeleted: false,
            ...getDateRange(startDate, endDate, "attendanceDate")
        };

        if (status) {
            if (status.toUpperCase() === "LATE") {
                filter.$or = [{ isLate: true }, { status: "LATE" }];
            } else {
                filter.status = status.toUpperCase();
            }
        }

        const summaryOnly = req.query.view === "summary";
        const paginationRequested = req.query.page !== undefined || req.query.limit !== undefined;
        const { page, limit, skip } = getPagination(req.query);
        let attendance = [];
        let totalRecords;

        if (summaryOnly) {
            totalRecords = await Attendance.countDocuments(filter);
        } else {
            let attendanceQuery = Attendance.find(filter)
                .select("_id employeeId attendanceDate checkIn checkOut status isLate lateMinutes workingHours overtimeHours")
                .populate({
                    path: "employeeId",
                    select: "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode employmentInfo.departmentId"
                })
                .sort({ attendanceDate: -1 });
            if (paginationRequested) attendanceQuery = attendanceQuery.skip(skip).limit(limit);
            [attendance, totalRecords] = await Promise.all([
                attendanceQuery,
                Attendance.countDocuments(filter)
            ]);
        }

        const [attendanceSummary] = await Attendance.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: null,
                    PRESENT: { $sum: { $cond: [{ $eq: ["$status", "PRESENT"] }, 1, 0] } },
                    ABSENT: { $sum: { $cond: [{ $eq: ["$status", "ABSENT"] }, 1, 0] } },
                    HALF_DAY: { $sum: { $cond: [{ $eq: ["$status", "HALF_DAY"] }, 1, 0] } },
                    LATE: {
                        $sum: {
                            $cond: [
                                { $or: [{ $eq: ["$isLate", true] }, { $eq: ["$status", "LATE"] }] },
                                1,
                                0
                            ]
                        }
                    },
                    ON_LEAVE: { $sum: { $cond: [{ $eq: ["$status", "ON_LEAVE"] }, 1, 0] } },
                    HOLIDAY: { $sum: { $cond: [{ $eq: ["$status", "HOLIDAY"] }, 1, 0] } },
                    totalWorkingHours: { $sum: { $ifNull: ["$workingHours", 0] } },
                    totalOvertimeHours: { $sum: { $ifNull: ["$overtimeHours", 0] } }
                }
            }
        ]);
        const statusCounts = {
            PRESENT: attendanceSummary?.PRESENT || 0,
            ABSENT: attendanceSummary?.ABSENT || 0,
            HALF_DAY: attendanceSummary?.HALF_DAY || 0,
            LATE: attendanceSummary?.LATE || 0,
            ON_LEAVE: attendanceSummary?.ON_LEAVE || 0,
            HOLIDAY: attendanceSummary?.HOLIDAY || 0
        };
        const totalWorkingHours = attendanceSummary?.totalWorkingHours || 0;
        const totalOvertimeHours = attendanceSummary?.totalOvertimeHours || 0;

        res.status(200).json({
            success: true,
            message: "Attendance report fetched successfully",
            summary: {
                totalRecords,
                ...statusCounts,
                totalWorkingHours,
                totalOvertimeHours
            },
            totalRecords,
            attendance,
            ...(paginationRequested ? { pagination: getPaginationMeta(page, limit, totalRecords) } : {})
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to generate attendance report"
        });
    }
};


// ======================================
// 3. LEAVE REPORT
// ======================================

const getLeaveReport = async (req, res) => {
    try {
        const { startDate, endDate, status, leaveType } = req.query;

        const filter = {
            isDeleted: false,
            ...getDateRange(startDate, endDate, "startDate")
        };

        if (status) {
            filter.status = status.toUpperCase();
        }

        if (leaveType) {
            filter.leaveType = leaveType.toUpperCase();
        }

        const summaryOnly = req.query.view === "summary";
        const paginationRequested = req.query.page !== undefined || req.query.limit !== undefined;
        const { page, limit, skip } = getPagination(req.query);
        let leaves = [];
        let totalRecords;

        if (summaryOnly) {
            totalRecords = await Leave.countDocuments(filter);
        } else {
            let leaveQuery = Leave.find(filter)
                .select("_id employeeId leaveType startDate endDate totalDays reason status rejectionReason createdAt updatedAt")
                .populate({
                    path: "employeeId",
                    select: "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode"
                })
                .sort({ startDate: -1 });
            if (paginationRequested) leaveQuery = leaveQuery.skip(skip).limit(limit);
            [leaves, totalRecords] = await Promise.all([
                leaveQuery,
                Leave.countDocuments(filter)
            ]);
        }

        const summary = await Leave.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                    totalLeaveDays: { $sum: "$totalDays" }
                }
            }
        ]);

        const statusCounts = {
            PENDING: 0,
            APPROVED: 0,
            REJECTED: 0,
            CANCELLED: 0
        };

        let totalLeaveDays = 0;

        summary.forEach(item => {
            statusCounts[item._id] = item.count;
            totalLeaveDays += item.totalLeaveDays;
        });

        res.status(200).json({
            success: true,
            message: "Leave report fetched successfully",
            summary: {
                totalLeaves: totalRecords,
                ...statusCounts,
                totalLeaveDays
            },
            totalRecords,
            leaves,
            ...(paginationRequested ? { pagination: getPaginationMeta(page, limit, totalRecords) } : {})
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to generate leave report"
        });
    }
};


// ======================================
// 4. PAYROLL REPORT
// ======================================

const getPayrollReport = async (req, res) => {
    try {
        const { month, year, status } = req.query;

        const filter = {
            isDeleted: false
        };

        if (month !== undefined) {
            const monthNumber = Number(month);

            if (!Number.isInteger(monthNumber) ||
                monthNumber < 1 || monthNumber > 12) {
                return res.status(400).json({
                    success: false,
                    message: "Month must be between 1 and 12"
                });
            }

            filter.month = monthNumber;
        }

        if (year !== undefined) {
            const yearNumber = Number(year);

            if (!Number.isInteger(yearNumber) || yearNumber < 2000) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid year"
                });
            }

            filter.year = yearNumber;
        }

        if (status) {
            filter.status = status.toUpperCase();
        }

        const summaryOnly = req.query.view === "summary";
        const paginationRequested = req.query.page !== undefined || req.query.limit !== undefined;
        const { page, limit, skip } = getPagination(req.query);
        let payrolls = [];
        let totalRecords;
        let payrollQuery;

        if (summaryOnly) {
            payrollQuery = Payroll.find(filter)
                .select("_id employeeId grossSalary netSalary")
                .populate({
                    path: "employeeId",
                    select: "personalInfo.firstName personalInfo.middleName personalInfo.lastName"
                })
                .sort({ year: -1, month: -1 });
        } else {
            payrollQuery = Payroll.find(filter)
                .select("_id employeeId month year basicSalary grossSalary totalDeductions netSalary status createdAt")
                .populate({
                    path: "employeeId",
                    select: "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode"
                })
                .sort({ year: -1, month: -1 });
            if (paginationRequested) payrollQuery = payrollQuery.skip(skip).limit(limit);
        }

        [payrolls, totalRecords] = await Promise.all([
            payrollQuery,
            Payroll.countDocuments(filter)
        ]);

        const summary = await Payroll.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                    grossSalary: { $sum: "$grossSalary" },
                    totalDeductions: { $sum: "$totalDeductions" },
                    netSalary: { $sum: "$netSalary" }
                }
            }
        ]);

        const statusCounts = {
            DRAFT: 0,
            PENDING_APPROVAL: 0,
            APPROVED: 0,
            PAID: 0,
            CANCELLED: 0
        };

        let grossSalary = 0;
        let totalDeductions = 0;
        let netSalary = 0;

        summary.forEach(item => {
            statusCounts[item._id] = item.count;
            grossSalary += item.grossSalary;
            totalDeductions += item.totalDeductions;
            netSalary += item.netSalary;
        });

        res.status(200).json({
            success: true,
            message: "Payroll report fetched successfully",
            summary: {
                totalPayrolls: totalRecords,
                ...statusCounts,
                grossSalary,
                totalDeductions,
                netSalary
            },
            totalRecords,
            payrolls,
            ...(paginationRequested ? { pagination: getPaginationMeta(page, limit, totalRecords) } : {})
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to generate payroll report"
        });
    }
};


// ======================================
// 5. DEPARTMENT REPORT
// ======================================

const getDepartmentReport = async (req, res) => {
    try {
        const employees = await Employee.find({
            isDeleted: false,
            approvalStatus: "APPROVED"
        })
            .select("employmentInfo.departmentId employmentInfo.employmentStatus")
            .populate("employmentInfo.departmentId", "departmentName name code");

        const departmentMap = {};

        employees.forEach(employee => {
            const department = employee.employmentInfo?.departmentId;

            const departmentId = department?._id?.toString() || "UNASSIGNED";

            const departmentName = department
                ? department.departmentName ||
                department.name ||
                department.code ||
                "Unnamed Department"
                : "Unassigned";

            if (!departmentMap[departmentId]) {
                departmentMap[departmentId] = {
                    departmentId,
                    departmentName,
                    totalEmployees: 0,
                    ACTIVE: 0,
                    INACTIVE: 0,
                    RESIGNED: 0,
                    TERMINATED: 0
                };
            }

            departmentMap[departmentId].totalEmployees += 1;

            const employmentStatus =
                employee.employmentInfo?.employmentStatus;

            if (departmentMap[departmentId][employmentStatus] !== undefined) {
                departmentMap[departmentId][employmentStatus] += 1;
            }
        });

        const allDepartments = Object.values(departmentMap);
        const paginationRequested = req.query.page !== undefined || req.query.limit !== undefined;
        const { page, limit, skip } = getPagination(req.query);
        const departments = paginationRequested
            ? allDepartments.slice(skip, skip + limit)
            : allDepartments;

        res.status(200).json({
            success: true,
            message: "Department report fetched successfully",
            summary: {
                totalDepartments: allDepartments.length,
                totalEmployees: employees.length
            },
            departments,
            totalRecords: allDepartments.length,
            ...(paginationRequested ? { pagination: getPaginationMeta(page, limit, allDepartments.length) } : {})
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message || "Failed to generate department report"
        });
    }
};


module.exports = {
    getEmployeeReport,
    getAttendanceReport,
    getLeaveReport,
    getPayrollReport,
    getDepartmentReport
};
