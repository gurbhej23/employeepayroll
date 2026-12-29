const mongoose = require("mongoose");

const attendanceFinalizationStateSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            default: "daily",
            unique: true,
            immutable: true
        },
        lastFinalizedDate: {
            type: String,
            default: null
        }
    },
    {
        collection: "attendanceFinalizationState",
        timestamps: true
    }
);

module.exports = mongoose.model(
    "AttendanceFinalizationState",
    attendanceFinalizationStateSchema
);
