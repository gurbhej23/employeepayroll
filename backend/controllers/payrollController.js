
const mongoose = require("mongoose");

const Payroll = require("../models/Payroll");
const Employee = require("../models/Employee");
const SalaryStructure = require("../models/SalaryStructure");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const User = require("../models/User");
const Holiday = require("../models/Holiday");
const { getPagination, getPaginationMeta } = require("../utils/pagination");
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

const PAYROLL_LIST_PROJECTION =
    "_id employeeId month year basicSalary grossSalary totalDeductions netSalary totalWorkingDays presentDays halfDays absentDays unpaidAbsenceDays paidLeaveDays unpaidLeaveDays unpaidLeaveDeduction unpaidAbsenceDeduction status paymentMethod transactionReference paidAt approvedAt createdAt updatedAt";

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const buildMonthlyAttendanceSummary = ({
    year,
    month,
    employee,
    policy,
    attendanceRecords,
    approvedLeaves,
    holidayDates,
    now = new Date()
}) => {
    const monthStartKey = `${year}-${String(month).padStart(2, "0")}-01`;
    const monthEndExclusiveKey = month === 12
        ? `${year + 1}-01-01`
        : `${year}-${String(month + 1).padStart(2, "0")}-01`;
    const monthEndKey = addDateKeyDays(monthEndExclusiveKey, -1);
    const joiningDateKey = getStoredDateKey(employee.employmentInfo?.joiningDate);
    const firstPayrollDate = joiningDateKey && joiningDateKey > monthStartKey
        ? joiningDateKey
        : monthStartKey;
    const lastPayrollDate = monthEndKey;
    const todayKey = getDateKeyInTimezone(now, policy.timezone);
    const finalizationSeconds = parseTimeToSeconds(policy.attendanceFinalizationTime) ?? 18 * 3600 + 15 * 60;
    const isDayFinalized = (dateKey) =>
        dateKey < todayKey ||
        (dateKey === todayKey && getLocalSecondsOfDay(now, policy.timezone) >= finalizationSeconds);

    const holidays = new Set(holidayDates.map(getStoredDateKey).filter(Boolean));
    const leaveByDate = new Map();
    for (const leave of approvedLeaves) {
        const start = getStoredDateKey(leave.startDate);
        const end = getStoredDateKey(leave.endDate);
        if (!start || !end) continue;
        let dateKey = start < firstPayrollDate ? firstPayrollDate : start;
        const leaveEnd = end > lastPayrollDate ? lastPayrollDate : end;
        while (dateKey <= leaveEnd) {
            if (isScheduledWorkday(dateKey, policy.workingDays) && !holidays.has(dateKey)) {
                const existing = leaveByDate.get(dateKey);
                if (!existing || leave.leaveType === "UNPAID") leaveByDate.set(dateKey, leave);
            }
            dateKey = addDateKeyDays(dateKey, 1);
        }
    }

    const attendanceByDate = new Map();
    for (const record of attendanceRecords) {
        const dateKey = getStoredDateKey(record.attendanceDate);
        if (dateKey) attendanceByDate.set(dateKey, record);
    }

    const summary = {
        totalWorkingDays: 0,
        presentDays: 0,
        halfDays: 0,
        absentDays: 0,
        unpaidAbsenceDays: 0,
        paidLeaveDays: 0,
        unpaidLeaveDays: 0
    };

    let dateKey = firstPayrollDate;
    while (dateKey <= lastPayrollDate) {
        if (isScheduledWorkday(dateKey, policy.workingDays) && !holidays.has(dateKey)) {
            summary.totalWorkingDays += 1;
            const attendance = attendanceByDate.get(dateKey);
            const leave = leaveByDate.get(dateKey);
            const hasWorkAttendance = attendance && (
                ["PRESENT", "LATE", "HALF_DAY"].includes(attendance.status) ||
                Boolean(attendance.checkIn) && !["ABSENT", "ON_LEAVE", "HOLIDAY"].includes(attendance.status)
            );

            if (hasWorkAttendance) {
                if (attendance.status === "HALF_DAY") {
                    summary.presentDays += 0.5;
                    summary.halfDays += 1;
                    summary.unpaidAbsenceDays += 0.5;
                } else {
                    summary.presentDays += 1;
                }
            } else if (leave) {
                if (leave.leaveType === "UNPAID") summary.unpaidLeaveDays += 1;
                else summary.paidLeaveDays += 1;
            } else if (attendance?.status === "ON_LEAVE") {
                // Keep older ON_LEAVE records paid when their Leave record is no longer available.
                summary.paidLeaveDays += 1;
            } else if (attendance?.status === "ABSENT" || !attendance && isDayFinalized(dateKey)) {
                summary.absentDays += 1;
                summary.unpaidAbsenceDays += 1;
            }
        }
        dateKey = addDateKeyDays(dateKey, 1);
    }

    return summary;
};


// 1. Generate monthly payroll
const generatePayroll = async (req, res) => {
    try {
        const { employeeId, month, year } = req.body;

        if (!employeeId || !month || !year) {
            return res.status(400).json({
                success: false,
                message: "Employee ID, month and year are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const monthNumber = Number(month);
        const yearNumber = Number(year);

        if (
            !Number.isInteger(monthNumber) ||
            monthNumber < 1 ||
            monthNumber > 12 ||
            !Number.isInteger(yearNumber) ||
            yearNumber < 2000
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid month or year"
            });
        }

        const employee = await Employee.findOne({
            _id: employeeId,
            isDeleted: { $ne: true },
            approvalStatus: "APPROVED"
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Approved employee not found"
            });
        }

        const monthStartKey = `${yearNumber}-${String(monthNumber).padStart(2, "0")}-01`;
        const monthEndExclusiveKey = monthNumber === 12
            ? `${yearNumber + 1}-01-01`
            : `${yearNumber}-${String(monthNumber + 1).padStart(2, "0")}-01`;
        const monthStart = dateKeyToDate(monthStartKey);
        const monthEndExclusive = dateKeyToDate(monthEndExclusiveKey);
        const monthEnd = new Date(monthEndExclusive.getTime() - 1);

        const salaryStructure = await SalaryStructure.findOne({
            employeeId,
            isActive: true,
            effectiveFrom: { $lte: monthEnd }
        }).sort({ effectiveFrom: -1 });

        if (!salaryStructure) {
            return res.status(404).json({
                success: false,
                message: "No active salary structure found for this month"
            });
        }

        const existingPayroll = await Payroll.findOne({
            employeeId,
            month: monthNumber,
            year: yearNumber
        });

        if (existingPayroll) {
            return res.status(409).json({
                success: false,
                message: "Payroll already exists for this employee and month"
            });
        }

        const policy = await getAttendancePolicy();
        const now = new Date();
        const todayKey = getDateKeyInTimezone(now, policy.timezone);
        const finalizationSeconds = parseTimeToSeconds(policy.attendanceFinalizationTime) ?? 18 * 3600 + 15 * 60;
        const finalizedThroughDate = getLocalSecondsOfDay(now, policy.timezone) >= finalizationSeconds
            ? todayKey
            : addDateKeyDays(todayKey, -1);
        const monthEndKey = addDateKeyDays(monthEndExclusiveKey, -1);

        if (monthEndKey > finalizedThroughDate) {
            return res.status(400).json({
                success: false,
                message: "Payroll can only be generated after the month's final attendance day is complete."
            });
        }

        const [attendanceRecords, approvedLeaves, holidayRecords] = await Promise.all([
            Attendance.find({
                employeeId,
                attendanceDate: { $gte: monthStart, $lt: monthEndExclusive },
                isDeleted: { $ne: true }
            }),
            Leave.find({
                employeeId,
                status: "APPROVED",
                isDeleted: { $ne: true },
                startDate: { $lte: monthEnd },
                endDate: { $gte: monthStart }
            }),
            Holiday.find({
                isActive: true,
                date: { $gte: monthStart, $lt: monthEndExclusive }
            }).select("date")
        ]);

        const attendanceSummary = buildMonthlyAttendanceSummary({
            year: yearNumber,
            month: monthNumber,
            employee,
            policy,
            attendanceRecords,
            approvedLeaves,
            holidayDates: holidayRecords.map((holiday) => holiday.date)
        });

        const dailyRate = attendanceSummary.totalWorkingDays > 0
            ? Number(salaryStructure.grossSalary) / attendanceSummary.totalWorkingDays
            : 0;
        const unpaidLeaveDeduction = roundMoney(dailyRate * attendanceSummary.unpaidLeaveDays);
        const unpaidAbsenceDeduction = roundMoney(dailyRate * attendanceSummary.unpaidAbsenceDays);
        const attendanceDeduction = roundMoney(unpaidLeaveDeduction + unpaidAbsenceDeduction);
        const salaryDeductions = Math.max(
            0,
            roundMoney(Number(salaryStructure.grossSalary) - Number(salaryStructure.netSalary))
        );
        const totalDeductions = Math.min(
            Number(salaryStructure.grossSalary),
            roundMoney(salaryDeductions + attendanceDeduction)
        );
        const netSalary = roundMoney(Math.max(0, Number(salaryStructure.grossSalary) - totalDeductions));

        const payroll = await Payroll.create({
            employeeId,
            salaryStructureId: salaryStructure._id,
            month: monthNumber,
            year: yearNumber,
            basicSalary: salaryStructure.basicSalary,
            grossSalary: salaryStructure.grossSalary,
            totalDeductions,
            netSalary,
            totalWorkingDays: attendanceSummary.totalWorkingDays,
            presentDays: attendanceSummary.presentDays,
            halfDays: attendanceSummary.halfDays,
            absentDays: attendanceSummary.absentDays,
            unpaidAbsenceDays: attendanceSummary.unpaidAbsenceDays,
            paidLeaveDays: attendanceSummary.paidLeaveDays,
            unpaidLeaveDays: attendanceSummary.unpaidLeaveDays,
            unpaidLeaveDeduction,
            unpaidAbsenceDeduction,
            attendanceDeduction,
            status: "PENDING_APPROVAL",
            generatedBy: req.user.userId
        });

        return res.status(201).json({
            success: true,
            message: "Payroll generated successfully",
            payroll
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Payroll already exists for this employee and month"
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. Get all payroll records
const getAllPayrolls = async (req, res) => {
    try {
        const filter = {
            isDeleted: { $ne: true }
        };
        const { page, limit, skip } = getPagination(req.query);
        const payrollQuery = Payroll.find(filter)
            .sort({ year: -1, month: -1 })
            .skip(skip)
            .limit(limit);

        if (req.query.view === "list") {
            payrollQuery
                .select(PAYROLL_LIST_PROJECTION)
                .populate(
                    "employeeId",
                    "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode"
                );
        } else {
            payrollQuery
                .populate("employeeId")
                .populate("salaryStructureId");
        }

        const [payrolls, totalItems] = await Promise.all([
            payrollQuery,
            Payroll.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            payrolls,
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 3. Get logged-in employee's payslips
const getMyPayslips = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee account not found"
            });
        }

        const filter = {
            employeeId: user.employeeId,
            status: { $in: ["APPROVED", "PAID"] },
            isDeleted: { $ne: true }
        };
        const { page, limit, skip } = getPagination(req.query);
        const payrollQuery = Payroll.find(filter)
            .sort({ year: -1, month: -1 })
            .skip(skip)
            .limit(limit);
        if (req.query.view === "list") {
            payrollQuery.select(PAYROLL_LIST_PROJECTION);
        }

        const [payrolls, totalItems] = await Promise.all([
            payrollQuery,
            Payroll.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            payslips: payrolls,
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 4. Get payroll by ID
const getPayrollById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payroll ID"
            });
        }

        const payroll = await Payroll.findOne({
            _id: id,
            isDeleted: { $ne: true }
        })
            .populate("employeeId")
            .populate("salaryStructureId");

        if (!payroll) {
            return res.status(404).json({
                success: false,
                message: "Payroll not found"
            });
        }

        return res.status(200).json({
            success: true,
            payroll
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 5. Get payroll by employee
const getPayrollByEmployee = async (req, res) => {
    try {
        const { employeeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const payrolls = await Payroll.find({
            employeeId,
            isDeleted: { $ne: true }
        }).sort({ year: -1, month: -1 });

        return res.status(200).json({
            success: true,
            count: payrolls.length,
            payrolls
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 6. Approve payroll
const approvePayroll = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payroll ID"
            });
        }

        const payroll = await Payroll.findOne({
            _id: id,
            isDeleted: { $ne: true }
        });

        if (!payroll) {
            return res.status(404).json({
                success: false,
                message: "Payroll not found"
            });
        }

        if (payroll.status !== "PENDING_APPROVAL") {
            return res.status(400).json({
                success: false,
                message: "Only pending payroll can be approved"
            });
        }

        payroll.status = "APPROVED";
        payroll.approvedBy = req.user.userId;
        payroll.approvedAt = new Date();

        await payroll.save();

        return res.status(200).json({
            success: true,
            message: "Payroll approved successfully",
            payroll
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 7. Mark payroll as paid
const markPayrollAsPaid = async (req, res) => {
    try {
        const { id } = req.params;
        const { paymentMethod, transactionReference } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payroll ID"
            });
        }

        if (!["BANK_TRANSFER", "CASH", "CHEQUE"].includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: "Valid payment method is required"
            });
        }

        const payroll = await Payroll.findOne({
            _id: id,
            isDeleted: { $ne: true }
        });

        if (!payroll) {
            return res.status(404).json({
                success: false,
                message: "Payroll not found"
            });
        }

        if (payroll.status !== "APPROVED") {
            return res.status(400).json({
                success: false,
                message: "Only approved payroll can be marked as paid"
            });
        }

        payroll.status = "PAID";
        payroll.paymentMethod = paymentMethod;
        payroll.transactionReference = transactionReference || null;
        payroll.paidAt = new Date();

        await payroll.save();

        return res.status(200).json({
            success: true,
            message: "Payroll marked as paid successfully",
            payroll
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 8. Get payroll summary
const getPayrollSummary = async (req, res) => {
    try {
        const summary = await Payroll.aggregate([
            { $match: { isDeleted: { $ne: true } } },
            {
                $group: {
                    _id: "$status",
                    totalEmployees: { $sum: 1 },
                    totalGrossSalary: { $sum: "$grossSalary" },
                    totalNetSalary: { $sum: "$netSalary" }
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


// 9. Cancel payroll
const cancelPayroll = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payroll ID"
            });
        }

        const payroll = await Payroll.findOne({
            _id: id,
            isDeleted: { $ne: true }
        });

        if (!payroll) {
            return res.status(404).json({
                success: false,
                message: "Payroll not found"
            });
        }

        if (["PAID", "CANCELLED"].includes(payroll.status)) {
            return res.status(400).json({
                success: false,
                message: "Paid or cancelled payroll cannot be cancelled"
            });
        }

        payroll.status = "CANCELLED";
        await payroll.save();

        return res.status(200).json({
            success: true,
            message: "Payroll cancelled successfully",
            payroll
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 10. Soft delete payroll
const deletePayroll = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payroll ID"
            });
        }

        const payroll = await Payroll.findOne({
            _id: id,
            isDeleted: { $ne: true }
        });

        if (!payroll) {
            return res.status(404).json({
                success: false,
                message: "Payroll not found"
            });
        }

        if (payroll.status === "PAID") {
            return res.status(400).json({
                success: false,
                message: "Paid payroll cannot be deleted"
            });
        }

        payroll.isDeleted = true;
        await payroll.save();

        return res.status(200).json({
            success: true,
            message: "Payroll deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    generatePayroll,
    getAllPayrolls,
    getMyPayslips,
    getPayrollById,
    getPayrollByEmployee,
    approvePayroll,
    markPayrollAsPaid,
    getPayrollSummary,
    cancelPayroll,
    deletePayroll
};
