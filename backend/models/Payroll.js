const mongoose = require('mongoose')

const payrollschema = new mongoose.Schema({
    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        required: true
    },
    salaryStructureId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SalaryStructure",
        required: true
    },
    month: {
        type: Number,
        required: true,
        min: 1,
        max: 12
    },
    year: {
        type: Number,
        required: true
    },
    basicSalary: {
        type: Number,
        required: true
    },

    grossSalary: {
        type: Number,
        required: true
    },

    totalDeductions: {
        type: Number,
        default: 0
    },

    netSalary: {
        type: Number,
        required: true
    },

    // Attendance information
    totalWorkingDays: {
        type: Number,
        default: 0
    },

    presentDays: {
        type: Number,
        default: 0
    },

    halfDays: {
        type: Number,
        default: 0
    },

    absentDays: {
        type: Number,
        default: 0
    },

    unpaidAbsenceDays: {
        type: Number,
        default: 0
    },

    paidLeaveDays: {
        type: Number,
        default: 0
    },

    unpaidLeaveDays: {
        type: Number,
        default: 0
    },

    unpaidLeaveDeduction: {
        type: Number,
        default: 0
    },

    attendanceDeduction: {
        type: Number,
        default: 0
    },

    unpaidAbsenceDeduction: {
        type: Number,
        default: 0
    },

    // Payroll status
    status: {
        type: String,
        enum: [
            "DRAFT",
            "PENDING_APPROVAL",
            "APPROVED",
            "PAID",
            "CANCELLED"
        ],
        default: "DRAFT"
    },

    generatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    approvedAt: {
        type: Date,
        default: null
    },

    paidAt: {
        type: Date,
        default: null
    },

    paymentMethod: {
        type: String,
        enum: ["BANK_TRANSFER", "CASH", "CHEQUE"],
        default: null
    },

    transactionReference: {
        type: String,
        default: null,
        trim: true
    },

    isDeleted: {
        type: Boolean,
        default: false
    }
},
    {
        collection: "payrolls",
        timestamps: true
    }
)

payrollschema.index(
    { employeeId: 1, month: 1, year: 1 },
    { unique: true }
);

const Payroll = mongoose.model("Payroll", payrollschema);

module.exports = Payroll;
