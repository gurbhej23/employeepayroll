
const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema(
    {
        personalInfo: {
            firstName: {
                type: String,
                required: true,
                trim: true
            },
            middleName: {
                type: String,
                default: null
            },
            lastName: {
                type: String,
                required: true,
                trim: true
            },
            workEmail: {
                type: String,
                lowercase: true,
                trim: true
            },
            phone: {
                type: String,
                default: null
            }
        },

        employmentInfo: {
            employeeCode: {
                type: String,
                required: true,
                unique: true
            },
            departmentId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Department"
            },
            designation: {
                type: String,
                default: null
            },
            employmentType: {
                type: String,
                enum: ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"],
                default: null
            },
            joiningDate: {
                type: Date,
                default: null
            },
            employmentStatus: {
                type: String,
                enum: ["ACTIVE", "INACTIVE", "RESIGNED", "TERMINATED"],
                default: "ACTIVE"
            },
            reportingManagerId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Employee",
                default: null
            }
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        approvalStatus: {
            type: String,
            enum: ["PENDING_APPROVAL", "APPROVED", "REJECTED"],
            default: "PENDING_APPROVAL"
        },

        approvalRemarks: {
            type: String,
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

        profileImage: {
            type: String,
            default: null
        },
        
        isDeleted: {
            type: Boolean,
            default: false
        }
    },
    {
        collection: "employees",
        timestamps: true
    }
);

const Employee = mongoose.model("Employee", employeeSchema);

module.exports = Employee;
