
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const Role = require("./models/Role");
const User = require("./models/User");

const seedAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected");

        // Find ADMIN role or create it
        let adminRole = await Role.findOne({ name: "ADMIN" });

        if (!adminRole) {
            adminRole = await Role.create({
                name: "ADMIN",
                permissions: [
                    "MANAGE_USERS",
                    "MANAGE_HR",
                    "MANAGE_EMPLOYEES",
                    "MANAGE_DEPARTMENTS",
                    "MANAGE_SALARY",
                    "MANAGE_PAYROLL",
                    "MANAGE_ATTENDANCE",
                    "MANAGE_LEAVES",
                    "MANAGE_SETTINGS",
                    "VIEW_REPORTS",
                    "VIEW_AUDIT_LOGS"
                ],
                description: "System Administrator",
                isActive: true
            });

            console.log("ADMIN role created");
        } else {
            adminRole.isActive = true;
            await adminRole.save();

            console.log("Existing ADMIN role activated");
        }

        // Create or update Admin user
        const passwordHash = await bcrypt.hash("Admin@123", 12);

        let admin = await User.findOne({
            email: "admin@company.com"
        });

        if (!admin) {
            admin = await User.create({
                fullName: "System Administrator",
                email: "admin@company.com",
                passwordHash,
                roleId: adminRole._id,
                employeeId: null,
                accountStatus: "ACTIVE",
                emailVerified: true,
                mustChangePassword: false
            });

            console.log("Admin user created");
        } else {
            admin.fullName = "System Administrator";
            admin.passwordHash = passwordHash;
            admin.roleId = adminRole._id;
            admin.employeeId = null;
            admin.accountStatus = "ACTIVE";
            admin.emailVerified = true;
            admin.mustChangePassword = false;

            await admin.save();

            console.log("Admin user updated");
        }

        console.log("Admin email: admin@company.com");
        console.log("Admin password: Admin@123");

    } catch (error) {
        console.error("Admin seed error:", error);
    } finally {
        await mongoose.disconnect();
    }
};

seedAdmin();
