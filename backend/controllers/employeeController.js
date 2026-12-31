const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Employee = require("../models/Employee");
const Role = require("../models/Role");
const User = require("../models/User");
const { sendEmail } = require("../config/mailer");
const { getPagination, getPaginationMeta } = require("../utils/pagination");

const EMPLOYEE_DIRECTORY_PROJECTION =
    "personalInfo.firstName personalInfo.middleName personalInfo.lastName personalInfo.workEmail employmentInfo.employeeCode employmentInfo.departmentId employmentInfo.designation employmentInfo.employmentStatus profileImage approvalStatus";
const EMPLOYEE_LIST_PROJECTION =
    "personalInfo.firstName personalInfo.middleName personalInfo.lastName personalInfo.workEmail personalInfo.phone employmentInfo.employeeCode employmentInfo.departmentId employmentInfo.designation employmentInfo.employmentType employmentInfo.employmentStatus employmentInfo.joiningDate profileImage approvalStatus";
const EMPLOYEE_APPROVAL_PROJECTION =
    "personalInfo.firstName personalInfo.middleName personalInfo.lastName personalInfo.workEmail personalInfo.phone employmentInfo.employeeCode employmentInfo.departmentId employmentInfo.designation employmentInfo.employmentType employmentInfo.employmentStatus employmentInfo.joiningDate profileImage approvalStatus approvalRemarks createdAt";
// ==================================
// CREATE EMPLOYEE
// ==================================


const createEmployee = async (req, res) => {
    try {
        // Support both flat and nested request data
        const personalInfo = req.body.personalInfo || req.body;
        const employmentInfo = req.body.employmentInfo || req.body;

        const {
            firstName,
            middleName,
            lastName,
            workEmail,
            phone
        } = personalInfo;

        const {
            employeeCode,
            departmentId,
            designation,
            employmentType,
            joiningDate,
            reportingManagerId
        } = employmentInfo;

        // 1. Validate required fields
        if (!firstName?.trim() || !lastName?.trim() || !employeeCode?.trim()) {
            return res.status(400).json({
                success: false,
                message: "First name, last name and employee code are required"
            });
        }

        // 2. Check duplicate employee code
        const existingEmployee = await Employee.findOne({
            "employmentInfo.employeeCode": employeeCode.trim()
        });

        if (existingEmployee) {
            return res.status(409).json({
                success: false,
                message: "Employee code already exists"
            });
        }

        // 3. Get logged-in user's role
        const userRole = await Role.findById(req.user.roleId);

        if (!userRole || !userRole.isActive) {
            return res.status(403).json({
                success: false,
                message: "Invalid or inactive user role"
            });
        }

        // 4. Only ADMIN and HR can create employees
        if (!["ADMIN", "HR"].includes(userRole.name)) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to create employees"
            });
        }

        // 5. Create employee profile
        const newEmployee = await Employee.create({
            personalInfo: {
                firstName: firstName.trim(),
                middleName: middleName?.trim() || null,
                lastName: lastName.trim(),
                workEmail,
                phone
            },

            employmentInfo: {
                employeeCode: employeeCode.trim(),
                departmentId,
                designation,
                employmentType,
                joiningDate,
                reportingManagerId
            },

            userId: null,
            approvalStatus: "PENDING_APPROVAL",
            approvalRemarks: null,
            approvedBy: null,
            approvedAt: null
        });

        return res.status(201).json({
            success: true,
            message: "Employee created successfully. Waiting for Admin approval.",
            employee: newEmployee
        });

    } catch (error) {
        console.error("Create Employee Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==================================
// GET ALL EMPLOYEES
// ==================================





const getAllEmployees = async (req, res) => {
    try {
        // 1. Pagination
        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const skip = (page - 1) * limit;

        // 2. Base filter
        const filter = {
            approvalStatus: "APPROVED",
            isDeleted: false
        };

        // 3. Read query parameters
        const {
            departmentId,
            employmentStatus,
            employmentType,
            search
        } = req.query;

        // 4. Department validation
        if (departmentId) {
            if (!mongoose.Types.ObjectId.isValid(departmentId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid department ID"
                });
            }

            filter["employmentInfo.departmentId"] = departmentId;
        }

        // 5. Employment status validation
        const allowedStatuses = [
            "ACTIVE",
            "INACTIVE",
            "ON_LEAVE",
            "TERMINATED"
        ];

        if (employmentStatus) {
            if (!allowedStatuses.includes(employmentStatus)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid employment status"
                });
            }

            filter["employmentInfo.employmentStatus"] =
                employmentStatus;
        }

        // 6. Employment type validation
        const allowedTypes = [
            "FULL_TIME",
            "PART_TIME",
            "CONTRACT",
            "INTERN"
        ];

        if (employmentType) {
            if (!allowedTypes.includes(employmentType)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid employment type"
                });
            }

            filter["employmentInfo.employmentType"] =
                employmentType;
        }

        // 7. Search
        if (search && search.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const searchRegex = {
                $regex: escapedSearch,
                $options: "i"
            };

            filter.$or = [
                {
                    "personalInfo.firstName": searchRegex
                },
                {
                    "personalInfo.lastName": searchRegex
                },
                {
                    "personalInfo.workEmail": searchRegex
                },
                {
                    "employmentInfo.employeeCode": searchRegex
                }
            ];
        }

        // 8. Fetch employees and total count
        const projection = req.query.view === "directory"
            ? EMPLOYEE_DIRECTORY_PROJECTION
            : EMPLOYEE_LIST_PROJECTION;
        const [employees, totalEmployees] = await Promise.all([
            Employee.find(filter)
                .select(projection)
                .populate(
                    "employmentInfo.departmentId",
                    "departmentName code"
                )
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(limit)
                .lean(),

            Employee.countDocuments(filter)
        ]);

        // 9. Pagination calculations
        const totalPages = Math.ceil(totalEmployees / limit);

        return res.status(200).json({
            success: true,
            data: employees,
            pagination: {
                currentPage: page,
                limit,
                totalEmployees,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        });

    } catch (error) {
        console.error("Get All Employees Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch employees",
            error: error.message
        });
    }
};



// ==================================
// GET ALL EMPLOYEES BY ID
// ==================================

const getEmployeeById = async (req, res) => {
    try {
        const { id } = req.params;

        // Check whether the ID is a valid MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const employee = await Employee.findOne({
            _id: id,
            approvalStatus: "APPROVED",
            isDeleted: false
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        return res.status(200).json({
            success: true,
            employee
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==================================
// UPDATE EMPLOYEES
// ==================================



const updateEmployee = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const departmentId = req.body.employmentInfo?.departmentId;
        if (departmentId && !mongoose.Types.ObjectId.isValid(departmentId)) {
            return res.status(400).json({
                success: false,
                message: "Select a valid department."
            });
        }

        const updatedEmployee = await Employee.findOneAndUpdate(
            {
                _id: id,
                approvalStatus: "APPROVED",
                isDeleted: false
            },
            {
                $set: {
                    personalInfo: req.body.personalInfo,
                    employmentInfo: req.body.employmentInfo
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedEmployee) {
            return res.status(404).json({
                success: false,
                message: "Approved employee not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Employee updated successfully",
            employee: updatedEmployee
        });

    } catch (error) {
        console.error("Update Employee Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An employee with this employee code already exists."
            });
        }

        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==================================
// DELETE EMPLOYEES
// ==================================



const deleteEmployee = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const employee = await Employee.findOneAndUpdate(
            {
                _id: id,
                approvalStatus: "APPROVED",
                isDeleted: false
            },
            {
                $set: {
                    isDeleted: true
                }
            },
            {
                new: true
            }
        );

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Approved employee not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Employee deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==================================
// RESTORE EMPLOYEES
// ==================================


const restoreEmployee = async (req, res) => {
    try {
        const { id } = req.params;

        const employee = await Employee.findOne({
            _id: id,
            isDeleted: true
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Deleted employee not found"
            });
        }

        employee.isDeleted = false;

        await employee.save();

        return res.status(200).json({
            success: true,
            message: "Employee restored successfully",
            employee
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==================================
// DELETED EMPLOYEES
// ==================================


const getDeletedEmployees = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);

        const filter = {
            approvalStatus: "APPROVED",
            isDeleted: true
        };

        const projection = req.query.view === "directory"
            ? EMPLOYEE_DIRECTORY_PROJECTION
            : null;
        let employeeQuery = Employee.find(filter);
        if (projection) employeeQuery = employeeQuery.select(projection);

        const employees = await employeeQuery
            .populate("employmentInfo.departmentId", "departmentName code")
            .skip(skip)
            .limit(limit);

        const totalEmployees = await Employee.countDocuments(filter);

        return res.status(200).json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(totalEmployees / limit),
            totalEmployees,
            employees,
            pagination: getPaginationMeta(page, limit, totalEmployees)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==================================
// SEARCH EMPLOYEES
// ==================================


const searchEmployees = async (req, res) => {
    try {
        const { search } = req.query;

        if (!search || !search.trim()) {
            return res.status(400).json({
                success: false,
                message: "Search value is required"
            });
        }

        const searchValue = search.trim();

        const employees = await Employee.find({
            approvalStatus: "APPROVED",
            isDeleted: false,
            $or: [
                {
                    "personalInfo.firstName": {
                        $regex: searchValue,
                        $options: "i"
                    }
                },
                {
                    "personalInfo.lastName": {
                        $regex: searchValue,
                        $options: "i"
                    }
                },
                {
                    "personalInfo.workEmail": {
                        $regex: searchValue,
                        $options: "i"
                    }
                },
                {
                    "employmentInfo.employeeCode": {
                        $regex: searchValue,
                        $options: "i"
                    }
                }
            ]
        });

        return res.status(200).json({
            success: true,
            count: employees.length,
            employees
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==================================
// FILTER EMPLOYEES
// ==================================


const filterEmployees = async (req, res) => {
    try {
        const {
            departmentId,
            employmentType,
            employmentStatus
        } = req.query;

        // Only approved and non-deleted employees
        const filter = {
            approvalStatus: "APPROVED",
            isDeleted: false
        };

        if (departmentId) {
            if (!mongoose.Types.ObjectId.isValid(departmentId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid department ID"
                });
            }

            filter["employmentInfo.departmentId"] = departmentId;
        }

        if (employmentType) {
            filter["employmentInfo.employmentType"] =
                employmentType.toUpperCase();
        }

        if (employmentStatus) {
            filter["employmentInfo.employmentStatus"] =
                employmentStatus.toUpperCase();
        }

        const employees = await Employee.find(filter);

        return res.status(200).json({
            success: true,
            count: employees.length,
            employees
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==================================
// Get Pending EMPLOYEES
// ==================================


const getPendingEmployees = async (req, res) => {
    try {
        const filter = {
            approvalStatus: "PENDING_APPROVAL",
            isDeleted: false
        };
        const { page, limit, skip } = getPagination(req.query);

        if (req.query.countOnly === "true") {
            const totalItems = await Employee.countDocuments(filter);

            return res.status(200).json({
                success: true,
                count: totalItems,
                pagination: getPaginationMeta(page, limit, totalItems)
            });
        }

        const employeeQuery = Employee.find(filter)
            .populate("employmentInfo.departmentId", "departmentName code")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);
        if (req.query.view === "approval") {
            employeeQuery.select(EMPLOYEE_APPROVAL_PROJECTION);
        }

        const [employees, totalItems] = await Promise.all([
            employeeQuery,
            Employee.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            employees,
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ==================================
// Approve EMPLOYEES
// ==================================




const approveEmployee = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. Find employee
        const employee = await Employee.findOne({
            _id: id,
            isDeleted: false
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        // 2. Check approval status
        if (employee.approvalStatus !== "PENDING_APPROVAL") {
            return res.status(400).json({
                success: false,
                message: "Employee is not pending approval"
            });
        }

        // 3. Get employee details
        const fullName = [
            employee.personalInfo.firstName,
            employee.personalInfo.middleName,
            employee.personalInfo.lastName
        ].filter(Boolean).join(" ");

        const email = employee.personalInfo.workEmail
            ?.trim()
            .toLowerCase();

        const employeeCode = employee.employmentInfo.employeeCode;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Employee work email is required"
            });
        }

        // 4. Find EMPLOYEE role
        const employeeRole = await Role.findOne({
            name: "EMPLOYEE",
            isActive: true
        });

        if (!employeeRole) {
            return res.status(404).json({
                success: false,
                message: "EMPLOYEE role not found or inactive"
            });
        }

        // 5. Check existing account
        const existingUser = await User.findOne({
            $or: [
                { email },
                { employeeId: employee._id }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account already exists for this employee"
            });
        }

        // 6. Generate temporary password
        const temporaryPassword = crypto
            .randomBytes(12)
            .toString("hex");

        // 7. Hash password
        const passwordHash = await bcrypt.hash(
            temporaryPassword,
            12
        );

        // 8. Create employee account
        const newUser = await User.create({
            fullName,
            email,
            passwordHash,
            roleId: employeeRole._id,
            employeeId: employee._id,
            accountStatus: "ACTIVE",
            emailVerified: false,
            mustChangePassword: true
        });

        // 9. Approve employee
        employee.approvalStatus = "APPROVED";
        employee.approvedBy = req.user.userId;
        employee.approvedAt = new Date();
        employee.approvalRemarks = req.body?.remarks || null;

        await employee.save();

        // 10. Send employee email
        try {
            await sendEmail({
                to: email,
                subject: "Welcome to Employee Payroll Management System",

                html: `
                    <div style="font-family: Arial; padding: 20px; color: #333;">
                        <h2>Welcome, ${fullName}!</h2>

                        <p>Your employee account has been approved successfully.</p>

                        <h3>Your Login Details</h3>

                        <p><strong>Employee ID:</strong> ${employeeCode}</p>
                        <p><strong>Email:</strong> ${email}</p>
                        <p><strong>Temporary Password:</strong> ${temporaryPassword}</p>
                        <p><strong>Role:</strong> EMPLOYEE</p>

                        <p>Please log in using these credentials and change your temporary password immediately.</p>

                        <p>Regards,<br/>
                        HR Administration</p>
                    </div>
                `
            });

        } catch (emailError) {
            console.error("Employee email failed:", emailError.message);

            return res.status(200).json({
                success: true,
                message: "Employee approved and account created, but email delivery failed.",
                emailSent: false,
                employee,
                account: {
                    email: newUser.email,
                    mustChangePassword: true
                }
            });
        }

        // 11. Final response
        return res.status(200).json({
            success: true,
            message: "Employee approved, account created and email sent successfully!",
            emailSent: true,
            employee,
            account: {
                userId: newUser._id,
                email: newUser.email,
                role: "EMPLOYEE",
                mustChangePassword: true
            }
        });

    } catch (error) {
        console.error("Approve Employee Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==================================
// Reject EMPLOYEES
// ==================================


const rejectEmployee = async (req, res) => {
    try {
        const { id } = req.params;
        const { remarks } = req.body || {};
        console.log("Request body:", req.body);
        console.log("Remarks:", remarks);

        // 1. Find employee
        const employee = await Employee.findOne({
            _id: id,
            isDeleted: false
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        // 2. Check pending status
        if (employee.approvalStatus !== "PENDING_APPROVAL") {
            return res.status(400).json({
                success: false,
                message: "Employee is not pending approval"
            });
        }

        // 3. Validate rejection remarks
        if (!remarks || !remarks.trim()) {
            return res.status(400).json({
                success: false,
                message: "Rejection remarks are required"
            });
        }

        // 4. Reject employee
        employee.approvalStatus = "REJECTED";
        employee.approvalRemarks = remarks.trim();
        employee.approvedBy = req.user.userId;
        employee.approvedAt = new Date();

        await employee.save();

        // 5. Send response
        return res.status(200).json({
            success: true,
            message: "Employee rejected successfully",
            employee
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ==================================
// GET MY EMPLOYEE PROFILE
// ==================================

const getMyEmployeeProfile = async (req, res) => {
    try {
        // Find logged-in user
        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found"
            });
        }

        // Check employee account linkage
        if (!user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "No employee profile linked to this account"
            });
        }

        // Fetch this employee's profile
        const employee = await Employee.findOne({
            _id: user.employeeId,
            approvalStatus: "APPROVED",
            isDeleted: false
        })
            .populate(
                "employmentInfo.departmentId",
                "departmentName code"
            )
            .populate({
                path: "employmentInfo.reportingManagerId",
                select: "personalInfo employmentInfo.employeeCode"
            });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee profile not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Employee profile fetched successfully",
            employee
        });

    } catch (error) {
        console.error("Get My Employee Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const updateMyEmployeeProfile = async (req, res) => {
    try {
        const allowedFields = new Set([
            "firstName",
            "middleName",
            "lastName",
            "phone"
        ]);
        const submittedFields = Object.keys(req.body || {});

        if (
            submittedFields.length === 0 ||
            submittedFields.some((field) => !allowedFields.has(field))
        ) {
            return res.status(400).json({
                success: false,
                message: "Only your name and phone number can be updated here."
            });
        }

        const { firstName, middleName = "", lastName, phone = "" } = req.body;

        if (
            typeof firstName !== "string" ||
            typeof middleName !== "string" ||
            typeof lastName !== "string" ||
            typeof phone !== "string" ||
            !firstName.trim() ||
            !lastName.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "First and last name are required."
            });
        }

        if (
            firstName.trim().length > 80 ||
            middleName.trim().length > 80 ||
            lastName.trim().length > 80 ||
            phone.trim().length > 32
        ) {
            return res.status(400).json({
                success: false,
                message: "Name or phone number exceeds the allowed length."
            });
        }

        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(403).json({
                success: false,
                message: "Employee profile is not linked to your account."
            });
        }

        const employee = await Employee.findOne({
            _id: user.employeeId,
            approvalStatus: "APPROVED",
            isDeleted: false
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee profile not found."
            });
        }

        employee.personalInfo.firstName = firstName.trim();
        employee.personalInfo.middleName = middleName.trim() || null;
        employee.personalInfo.lastName = lastName.trim();
        employee.personalInfo.phone = phone.trim() || null;
        await employee.save();

        user.fullName = [
            employee.personalInfo.firstName,
            employee.personalInfo.middleName,
            employee.personalInfo.lastName
        ]
            .filter(Boolean)
            .join(" ");
        await user.save();

        const updatedEmployee = await Employee.findById(employee._id)
            .populate("employmentInfo.departmentId", "departmentName code")
            .populate({
                path: "employmentInfo.reportingManagerId",
                select: "personalInfo employmentInfo.employeeCode"
            });

        return res.status(200).json({
            success: true,
            message: "Your profile was updated successfully.",
            employee: updatedEmployee,
            user: {
                fullName: user.fullName
            }
        });
    } catch (error) {
        console.error("Update My Employee Profile Error:", error);

        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update your profile."
        });
    }
};

// ==================================
// EXPORT CONTROLLERS
// ==================================

module.exports = {
    createEmployee,
    getAllEmployees,
    getEmployeeById,
    getMyEmployeeProfile,
    updateMyEmployeeProfile,
    updateEmployee,
    deleteEmployee,
    restoreEmployee,
    getDeletedEmployees,
    searchEmployees,
    filterEmployees,
    getPendingEmployees,
    approveEmployee,
    rejectEmployee
};
