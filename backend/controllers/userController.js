
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Employee = require("../models/Employee");
const Role = require("../models/Role");


const createUser = async (req, res) => {
    try {
        const {
            fullName,
            email,
            password,
            roleName,
            employeeId
        } = req.body;

        // 1. Validate required fields
        if (!fullName || !email || !password || !roleName) {
            return res.status(400).json({
                success: false,
                message: "Full name, email, password and role are required"
            });
        }

        // 2. Check duplicate email
        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists"
            });
        }

        // 3. Find requested role
        const role = await Role.findOne({
            name: roleName.toUpperCase(),
            isActive: true
        });

        if (!role) {
            return res.status(400).json({
                success: false,
                message: "Invalid or inactive role"
            });
        }

        // 4. Check creator's role
        const creatorRole = await Role.findById(req.user.roleId);

        if (!creatorRole || !creatorRole.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your role is not active"
            });
        }

        // 5. Check account creation permissions
        if (
            (creatorRole.name === "ADMIN" &&
                !["HR", "EMPLOYEE"].includes(role.name)) ||
            (creatorRole.name === "HR" && role.name !== "EMPLOYEE")
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to create this role"
            });
        }

        // 6. Find employee profile
        let employee = null;

        if (role.name === "EMPLOYEE" || role.name === "HR") {
            if (!employeeId) {
                return res.status(400).json({
                    success: false,
                    message: "Employee ID is required for this role"
                });
            }

            employee = await Employee.findById(employeeId);

            if (!employee || employee.isDeleted) {
                return res.status(404).json({
                    success: false,
                    message: "Employee profile not found"
                });
            }

            if (employee.userId) {
                return res.status(409).json({
                    success: false,
                    message: "This employee already has a user account"
                });
            }

            // 7. Check employee approval
            if (employee.approvalStatus !== "APPROVED") {
                return res.status(403).json({
                    success: false,
                    message: "Employee profile must be approved by Admin before creating a login account"
                });
            }
        }

        // 8. Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // 9. Create user
        const newUser = await User.create({
            fullName,
            email,
            passwordHash,
            roleId: role._id,
            employeeId: employee._id,
            accountStatus: "ACTIVE"
        });

        // 10. Link employee with user
        if (employee) {
            employee.userId = newUser._id;
            await employee.save();
        }

        return res.status(201).json({
            success: true,
            message: "User account created successfully",
            user: {
                id: newUser._id,
                fullName: newUser.fullName,
                email: newUser.email,
                role: role.name,
                employeeId: newUser.employeeId
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = { createUser };
