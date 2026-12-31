const mongoose = require("mongoose");

const attendancePolicySchema = new mongoose.Schema(
    {
        key: {
            type: String,
            default: "global",
            unique: true,
            immutable: true
        },
        officeStartTime: {
            type: String,
            default: "09:00"
        },
        officeEndTime: {
            type: String,
            default: "18:00"
        },
        gracePeriodMinutes: {
            type: Number,
            default: 15,
            min: 0,
            max: 240
        },
        requiredDailyWorkingHours: {
            type: Number,
            default: 9,
            min: 1,
            max: 24
        },
        halfDayMinimumHours: {
            type: Number,
            default: 4.5,
            min: 0.5,
            max: 23.99
        },
        halfDayCheckInCutoff: {
            type: String,
            default: "13:00"
        },
        timezone: {
            type: String,
            default: "Asia/Kolkata",
            trim: true
        },
        attendanceFinalizationTime: {
            type: String,
            default: "18:15"
        },
        workingDays: {
            type: [String],
            enum: [
                "MONDAY",
                "TUESDAY",
                "WEDNESDAY",
                "THURSDAY",
                "FRIDAY",
                "SATURDAY",
                "SUNDAY"
            ],
            default: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"]
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        collection: "attendancePolicies",
        timestamps: true
    }
);

module.exports = mongoose.model("AttendancePolicy", attendancePolicySchema);
