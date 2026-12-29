
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const generateTokens = require("../utils/generateToken");
const Role = require("../models/Role")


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

module.exports = { login, changePassword };
