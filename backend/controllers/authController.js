
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/User");
const generateTokens = require("../utils/generateToken");
const Role = require("../models/Role")
const { sendEmail } = require("../config/mailer");

const DEFAULT_FRONTEND_URL = "https://frontend-lfl4.vercel.app";

const hashResetToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");

const requestPasswordReset = async (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "A valid email address is required"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If an account exists for that email, a reset link will be sent."
            });
        }

        const frontendUrl = process.env.FRONTEND_URL || DEFAULT_FRONTEND_URL;

        const token = crypto.randomBytes(32).toString("hex");
        user.passwordResetTokenHash = hashResetToken(token);
        user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
        await user.save();

        const resetUrl = `${frontendUrl.replace(/\/+$/, "")}/reset-password/${token}`;
        await sendEmail({
            to: user.email,
            subject: "Reset your PayrollPro password",
            html: `
                <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">
                    <h2 style="margin-bottom:8px">Reset your password</h2>
                    <p>We received a request to reset the password for your PayrollPro account.</p>
                    <p><a href="${resetUrl}" style="display:inline-block;padding:12px 20px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px">Choose a new password</a></p>
                    <p>This link expires in 1 hour and can only be used once. If you did not request a reset, you can ignore this email.</p>
                </div>
            `
        });

        return res.status(200).json({
            success: true,
            message: "If an account exists for that email, a reset link will be sent."
        });
    } catch (error) {
        console.error("Password reset request failed:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to send a password reset link right now. Please try again later."
        });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { newPassword, confirmPassword } = req.body;

        if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                success: false,
                message: "This password reset link is invalid or has expired."
            });
        }

        if (typeof newPassword !== "string" || newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters."
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match."
            });
        }

        const user = await User.findOne({
            passwordResetTokenHash: hashResetToken(token),
            passwordResetExpiresAt: { $gt: new Date() }
        }).select("+passwordResetTokenHash +passwordResetExpiresAt +passwordHash");

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "This password reset link is invalid or has expired."
            });
        }

        const isSamePassword = await bcrypt.compare(newPassword, user.passwordHash);
        if (isSamePassword) {
            return res.status(400).json({
                success: false,
                message: "Choose a password different from your current password."
            });
        }

        user.passwordHash = await bcrypt.hash(newPassword, 12);
        user.mustChangePassword = false;
        user.passwordResetTokenHash = null;
        user.passwordResetExpiresAt = null;
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. You can now sign in."
        });
    } catch (error) {
        console.error("Password reset failed:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to reset your password right now. Please try again later."
        });
    }
};


const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // 2. Find user
        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // 3. Check password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // 4. Check account status
        if (user.accountStatus !== "ACTIVE") {
            return res.status(403).json({
                success: false,
                message: "Your account is not active"
            });
        }

        // 5. Check role
        const role = await Role.findById(user.roleId);

        if (!role || !role.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your role is not active"
            });
        }

        // 6. Update last login
        user.lastLoginAt = new Date();
        await user.save();

        // 7. Generate JWT tokens
        const { accessToken, refreshToken } = generateTokens(user);

        // 8. Send login response
        return res.status(200).json({
            success: true,
            message: "Login successful",
            accessToken,
            refreshToken,

            mustChangePassword: user.mustChangePassword,

            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                roleId: user.roleId,
                roleName: role.name
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;

        // 1. Validate input
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All password fields are required"
            });
        }

        // 2. Check new password length
        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters"
            });
        }

        // 3. Check password confirmation
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "New password and confirm password do not match"
            });
        }

        // 4. Find logged-in user
        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // 5. Verify current password
        const isPasswordValid = await bcrypt.compare(
            currentPassword,
            user.passwordHash
        );

        if (!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        // 6. Prevent reusing the same password
        const isSamePassword = await bcrypt.compare(
            newPassword,
            user.passwordHash
        );

        if (isSamePassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different"
            });
        }

        // 7. Hash new password
        user.passwordHash = await bcrypt.hash(newPassword, 12);

        // 8. Update password status
        user.mustChangePassword = false;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password changed successfully. Please log in again."
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    login,
    changePassword,
    requestPasswordReset,
    resetPassword
};
