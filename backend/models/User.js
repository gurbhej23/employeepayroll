
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        unique: true
    },

    passwordHash: {
        type: String,
        required: true
    },

    roleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Role",
        required: true
    },

    employeeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Employee",
        default: null
    },

    accountStatus: {
        type: String,
        enum: ["ACTIVE", "INACTIVE", "BLOCKED"],
        default: "ACTIVE"
    },

    emailVerified: {
        type: Boolean,
        default: true
    },

    mustChangePassword: {
        type: Boolean,
        default: false
    },

    passwordResetTokenHash: {
        type: String,
        default: null,
        select: false
    },

    passwordResetExpiresAt: {
        type: Date,
        default: null,
        select: false
    },

    lastLoginAt: {
        type: Date,
        default: null
    }

}, {
    collection: "users",
    timestamps: true
});

const User = mongoose.model("User", userSchema);

module.exports = User;
