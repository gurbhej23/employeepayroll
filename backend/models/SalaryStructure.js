
const mongoose = require("mongoose");

const salaryStructureSchema = new mongoose.Schema(
    {
        employeeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true, 
        },

        basicSalary: {
            type: Number,
            required: true,
            min: 0
        },

        hra: {
            type: Number,
            default: 0,
            min: 0
        },

        medicalAllowance: {
            type: Number,
            default: 0,
            min: 0
        },

        transportAllowance: {
            type: Number,
            default: 0,
            min: 0
        },

        otherAllowances: {
            type: Number,
            default: 0,
            min: 0
        },

        pfDeduction: {
            type: Number,
            default: 0,
            min: 0
        },

        esiDeduction: {
            type: Number,
            default: 0,
            min: 0
        },

        otherDeductions: {
            type: Number,
            default: 0,
            min: 0
        },

        grossSalary: {
            type: Number,
            required: true,
            min: 0
        },

        netSalary: {
            type: Number,
            required: true,
            min: 0
        },

        effectiveFrom: {
            type: Date,
            required: true
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        collection: "salaryStructures",
        timestamps: true
    }
);

const SalaryStructure = mongoose.model(
    "SalaryStructure",
    salaryStructureSchema
);

module.exports = SalaryStructure;
