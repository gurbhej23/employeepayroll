
const User = require("../models/User");
const Role = require("../models/Role");

// Get all roles
const getRoles = async (req, res) => {
    try {
        const roles = await Role.find();

        res.status(200).json({
            success: true,
            count: roles.length,
            roles
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get all users
const getUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("-passwordHash")
            .populate("roleId", "name permissions");

        res.status(200).json({
            success: true,
            count: users.length,
            users
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = { getRoles, getUsers };
