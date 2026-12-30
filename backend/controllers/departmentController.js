
const Department = require("../models/Departments");
const Employee = require("../models/Employee");
const { getPagination, getPaginationMeta } = require("../utils/pagination");

const DEPARTMENT_LIST_PROJECTION =
    "_id departmentName code description location departmentHead status";

// 1. Create Department
const createDepartment = async (req, res) => {
    try {
        const {
            departmentName,
            code,
            description,
            location,
            departmentHead
        } = req.body;

        if (!departmentName || !code) {
            return res.status(400).json({
                success: false,
                message: "Department name and code are required"
            });
        }

        const existingDepartment = await Department.findOne({
            $or: [
                { departmentName: departmentName.trim() },
                { code: code.trim().toUpperCase() }
            ]
        });

        if (existingDepartment) {
            return res.status(409).json({
                success: false,
                message:
                    existingDepartment.departmentName.toLowerCase() === departmentName.trim().toLowerCase()
                        ? "Department name already exists"
                        : "Department code already exists"
            });
        }

        const department = await Department.create({
            departmentName,
            code,
            description,
            location,
            departmentHead: departmentHead || null,
            createdBy: req.user.userId
        });

        return res.status(201).json({
            success: true,
            message: "Department created successfully",
            department
        });

    } catch (error) {
        console.error("Create department error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create department",
            error: error.message
        });
    }
};


// 2. Get All Departments
const getAllDepartments = async (req, res) => {
    try {
        const { search, status } = req.query;

        const query = {
            isDeleted: false
        };

        if (search) {
            query.$or = [
                { departmentName: { $regex: search, $options: "i" } },
                { code: { $regex: search, $options: "i" } },
                { location: { $regex: search, $options: "i" } }
            ];
        }

        if (status) {
            query.status = status.toUpperCase();
        }

        const { page: currentPage, limit: pageLimit, skip } = getPagination(req.query);

        const totalDepartments = await Department.countDocuments(query);

        const departmentQuery = Department.find(query);
        if (req.query.view === "list") {
            departmentQuery.select(DEPARTMENT_LIST_PROJECTION);
        }
        departmentQuery
            .populate("departmentHead", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode");
        if (req.query.view !== "list") {
            departmentQuery.populate("createdBy", "fullName email");
        }

        const departments = await departmentQuery
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(pageLimit);

        return res.status(200).json({
            success: true,
            currentPage,
            totalPages: Math.ceil(totalDepartments / pageLimit),
            totalDepartments,
            departments,
            pagination: getPaginationMeta(currentPage, pageLimit, totalDepartments)
        });

    } catch (error) {
        console.error("Get departments error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch departments",
            error: error.message
        });
    }
};


// 3. Get Department By ID
const getDepartmentById = async (req, res) => {
    try {
        const department = await Department.findOne({
            _id: req.params.id,
            isDeleted: false
        })
            .populate("departmentHead", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
            .populate("createdBy", "fullName email")
            .populate("updatedBy", "fullName email");

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        return res.status(200).json({
            success: true,
            department
        });

    } catch (error) {
        console.error("Get department error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch department",
            error: error.message
        });
    }
};


// 4. Update Department
const updateDepartment = async (req, res) => {
    try {
        const {
            departmentName,
            code,
            description,
            location,
            departmentHead,
            status
        } = req.body;

        const department = await Department.findOne({
            _id: req.params.id,
            isDeleted: false
        });

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        if (code) {
            const duplicateCode = await Department.findOne({
                code: code.trim().toUpperCase(),
                _id: { $ne: department._id }
            });

            if (duplicateCode) {
                return res.status(409).json({
                    success: false,
                    message: "Department code already exists"
                });
            }

            department.code = code;
        }

        if (departmentHead) {
            const employee = await Employee.findOne({
                _id: departmentHead,
                isDeleted: false,
                approvalStatus: "APPROVED"
            });

            if (!employee) {
                return res.status(404).json({
                    success: false,
                    message: "Department head not found or not approved"
                });
            }

            department.departmentHead = departmentHead;
        } else if (departmentHead === null || departmentHead === "") {
            department.departmentHead = null;
        }

        if (departmentName !== undefined) department.departmentName = departmentName;
        if (description !== undefined) department.description = description;
        if (location !== undefined) department.location = location;

        if (status !== undefined) {
            if (!["ACTIVE", "INACTIVE"].includes(status.toUpperCase())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid department status"
                });
            }

            department.status = status.toUpperCase();
        }

        department.updatedBy = req.user.userId;

        await department.save();

        return res.status(200).json({
            success: true,
            message: "Department updated successfully",
            department
        });

    } catch (error) {
        console.error("Update department error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update department",
            error: error.message
        });
    }
};


// 5. Soft Delete Department
const deleteDepartment = async (req, res) => {
    try {
        const department = await Department.findOne({
            _id: req.params.id,
            isDeleted: false
        });

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found"
            });
        }

        const employeeExists = await Employee.exists({
            "employmentInfo.departmentId": department._id,
            isDeleted: false
        });

        if (employeeExists) {
            return res.status(400).json({
                success: false,
                message: "Cannot delete department while employees are assigned to it"
            });
        }

        department.isDeleted = true;
        department.updatedBy = req.user.userId;

        await department.save();

        return res.status(200).json({
            success: true,
            message: "Department deleted successfully"
        });

    } catch (error) {
        console.error("Delete department error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete department",
            error: error.message
        });
    }
};


// 6. Get Deleted Departments
const getDeletedDepartments = async (req, res) => {
    try {
        const filter = {
            isDeleted: true
        };
        const { page, limit, skip } = getPagination(req.query);
        const departmentQuery = Department.find(filter);
        if (req.query.view === "list") {
            departmentQuery.select(DEPARTMENT_LIST_PROJECTION);
        }

        const [departments, totalDepartments] = await Promise.all([
            departmentQuery
                .populate("departmentHead", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
                .sort({ updatedAt: -1 })
                .skip(skip)
                .limit(limit),
            Department.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            totalDepartments,
            departments,
            pagination: getPaginationMeta(page, limit, totalDepartments)
        });

    } catch (error) {
        console.error("Get deleted departments error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch deleted departments",
            error: error.message
        });
    }
};


// 7. Restore Department
const restoreDepartment = async (req, res) => {
    try {
        const department = await Department.findOne({
            _id: req.params.id,
            isDeleted: true
        });

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Deleted department not found"
            });
        }

        department.isDeleted = false;
        department.updatedBy = req.user.userId;

        await department.save();

        return res.status(200).json({
            success: true,
            message: "Department restored successfully",
            department
        });

    } catch (error) {
        console.error("Restore department error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to restore department",
            error: error.message
        });
    }
};


module.exports = {
    createDepartment,
    getAllDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment,
    getDeletedDepartments,
    restoreDepartment
};
