
const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Payroll = require("../models/Payroll");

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

        const employees = await Employee.find(filter)
            .populate("employmentInfo.departmentId")
            .populate("employmentInfo.reportingManagerId")
            .sort({ createdAt: -1 });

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
            totalRecords: employees.length,
            employees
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

        const attendance = await Attendance.find(filter)
            .populate({
                path: "employeeId",
                select: "profileImage personalInfo employmentInfo"
            })
            .sort({ attendanceDate: -1 });

        const statusCounts = {
            PRESENT: 0,
            ABSENT: 0,
            HALF_DAY: 0,
            LATE: 0,
            ON_LEAVE: 0,
            HOLIDAY: 0
        };

        let totalWorkingHours = 0;
        let totalOvertimeHours = 0;

        attendance.forEach(record => {
            if (record.status !== "LATE" && statusCounts[record.status] !== undefined) {
                statusCounts[record.status] += 1;
            }
            if (record.isLate || record.status === "LATE") statusCounts.LATE += 1;
            totalWorkingHours += Number(record.workingHours || 0);
            totalOvertimeHours += Number(record.overtimeHours || 0);
        });

        res.status(200).json({
            success: true,
            message: "Attendance report fetched successfully",
            summary: {
                totalRecords: attendance.length,
                ...statusCounts,
                totalWorkingHours,
                totalOvertimeHours
            },
            totalRecords: attendance.length,
            attendance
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

        const leaves = await Leave.find(filter)
            .populate({
                path: "employeeId",
                select: "profileImage personalInfo employmentInfo"
            })
            .populate("approvedBy", "fullName email")
            .sort({ startDate: -1 });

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
                totalLeaves: leaves.length,
                ...statusCounts,
                totalLeaveDays
            },
            totalRecords: leaves.length,
            leaves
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

        const payrolls = await Payroll.find(filter)
            .populate({
                path: "employeeId",
                select: "profileImage personalInfo employmentInfo"
            })
            .populate("salaryStructureId")
            .populate("generatedBy", "fullName email")
            .populate("approvedBy", "fullName email")
            .sort({ year: -1, month: -1 });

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
                totalPayrolls: payrolls.length,
                ...statusCounts,
                grossSalary,
                totalDeductions,
                netSalary
            },
            totalRecords: payrolls.length,
            payrolls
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
        }).populate("employmentInfo.departmentId");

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

        const departments = Object.values(departmentMap);

        res.status(200).json({
            success: true,
            message: "Department report fetched successfully",
            summary: {
                totalDepartments: departments.length,
                totalEmployees: employees.length
            },
            departments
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
