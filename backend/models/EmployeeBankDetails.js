
const mongoose = require("mongoose");

const employeeBankDetailsSchema = new mongoose.Schema(
    {
        employeeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true,
            unique: true
        },

        accountHolderName: {
            type: String,
            required: true,
            trim: true
        },

        accountNumber: {
            type: String,
            required: true,
            trim: true
        },

        bankName: {
            type: String,
            required: true,
            trim: true
        },

        branchName: {
            type: String,
            trim: true,
            default: null
        },

        ifscCode: {
            type: String,
            required: true,
            uppercase: true,
            trim: true
        },

        accountType: {
            type: String,
            enum: ["SAVINGS", "CURRENT"],
            default: "SAVINGS"
        },

        isVerified: {
            type: Boolean,
            default: false
        },

        verifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        verifiedAt: {
            type: Date,
            default: null
        },

        isDeleted: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true,
        collection: "employeeBankDetails"
    }
);

module.exports = mongoose.model(
    "EmployeeBankDetails",
    employeeBankDetailsSchema
);
