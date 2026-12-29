const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
    {
        employeeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true
        },

        attendanceDate: {
            type: Date,
            required: true
        },

        checkIn: {
            type: Date,
            default: null
        },

        checkOut: {
            type: Date,
            default: null
        },

        workingHours: {
            type: Number,
            default: 0,
            min: 0
        },

        workingMinutes: {
            type: Number,
            default: 0,
            min: 0
        },

        overtimeHours: {
            type: Number,
            default: 0,
            min: 0
        },

        overtimeMinutes: {
            type: Number,
            default: 0,
            min: 0
        },

        isLate: {
            type: Boolean,
            default: false
        },

        status: {
            type: String,
            enum: [
                "PRESENT",
                "ABSENT",
                "HALF_DAY",
                "LATE",
                "ON_LEAVE",
                "HOLIDAY"
            ],
            default: "PRESENT"
        },

        leaveId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Leave",
            default: null
        },

        lateMinutes: {
            type: Number,
            default: 0,
            min: 0
        },

        earlyLeaveMinutes: {
            type: Number,
            default: 0,
            min: 0
        },

        attendanceSource: {
            type: String,
            enum: ["MANUAL", "SYSTEM", "AUTO"],
            default: "SYSTEM"
        },

        finalizedAt: {
            type: Date,
            default: null
        },

        remarks: {
            type: String,
            default: null,
            trim: true
        },

        markedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        approvalStatus: {
            type: String,
            enum: ["NOT_REQUIRED", "PENDING", "APPROVED", "REJECTED"],
            default: "NOT_REQUIRED"
        },

        correctionHistory: [{
            changedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                required: true
            },
            changedAt: {
                type: Date,
                default: Date.now,
                required: true
            },
            reason: {
                type: String,
                required: true,
                trim: true
            },
            oldValues: {
                type: mongoose.Schema.Types.Mixed,
                default: {}
            },
            newValues: {
                type: mongoose.Schema.Types.Mixed,
                default: {}
            }
        }],
        isDeleted: {
            type: Boolean,
            default: false
        },
    },
    {
        collection: "attendances",
        timestamps: true
    }
);

// One attendance record per employee per day
attendanceSchema.index(
    {
        employeeId: 1,
        attendanceDate: 1
    },
    {
        unique: true
    }
);

const Attendance = mongoose.model(
    "Attendance",
    attendanceSchema
);

module.exports = Attendance;
