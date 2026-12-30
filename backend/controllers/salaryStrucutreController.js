
const mongoose = require("mongoose");
const SalaryStructure = require("../models/SalaryStructure");
const Employee = require("../models/Employee");
const User = require("../models/User");
const { getPagination, getPaginationMeta } = require("../utils/pagination");

// Salary fields
const salaryFields = [
    "basicSalary",
    "hra",
    "medicalAllowance",
    "transportAllowance",
    "otherAllowances",
    "pfDeduction",
    "esiDeduction",
    "otherDeductions"
];

// Calculate gross and net salary
const calculateSalary = (data) => {
    const values = {};

    for (const field of salaryFields) {
        const value = Number(data[field] ?? 0);

        if (!Number.isFinite(value) || value < 0) {
            return null;
        }

        values[field] = value;
    }

    const grossSalary =
        values.basicSalary +
        values.hra +
        values.medicalAllowance +
        values.transportAllowance +
        values.otherAllowances;

    const totalDeductions =
        values.pfDeduction +
        values.esiDeduction +
        values.otherDeductions;

    const netSalary = grossSalary - totalDeductions;

    if (netSalary < 0) {
        return null;
    }

    return {
        ...values,
        grossSalary,
        netSalary
    };
};


// 1. Create Salary Structure
const createSalaryStructure = async (req, res) => {
    try {
        const {
            employeeId,
            effectiveFrom,
            ...salaryData
        } = req.body;

        if (!employeeId || !effectiveFrom || salaryData.basicSalary === undefined) {
            return res.status(400).json({
                success: false,
                message: "Employee ID, basic salary and effective date are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const employee = await Employee.findOne({
            _id: employeeId,
            isDeleted: false
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        if (employee.approvalStatus !== "APPROVED") {
            return res.status(400).json({
                success: false,
                message: "Employee must be approved first"
            });
        }

        const existing = await SalaryStructure.findOne({
            employeeId,
            isActive: true
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Employee already has an active salary structure"
            });
        }

        const effectiveDate = new Date(effectiveFrom);

        if (isNaN(effectiveDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid effective date"
            });
        }

        const totals = calculateSalary(salaryData);

        if (!totals) {
            return res.status(400).json({
                success: false,
                message: "Invalid salary amounts or deductions exceed gross salary"
            });
        }

        const salaryStructure = await SalaryStructure.create({
            employeeId,
            ...totals,
            effectiveFrom: effectiveDate
        });

        return res.status(201).json({
            success: true,
            message: "Salary structure created successfully",
            salaryStructure
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. Get All Salary Structures
const getAllSalaryStructures = async (req, res) => {
    try {
        const filter = {
            isActive: true
        };
        const { page, limit, skip } = getPagination(req.query);
        const [salaryStructures, totalItems] = await Promise.all([
            SalaryStructure.find(filter)
                .populate("employeeId", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            SalaryStructure.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            salaryStructures,
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 3. Get Salary Structure By Employee
const getSalaryStructureByEmployee = async (req, res) => {
    try {
        const { employeeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const salaryStructure = await SalaryStructure.findOne({
            employeeId,
            isActive: true
        }).populate(
            "employeeId",
            "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode"
        );

        if (!salaryStructure) {
            return res.status(404).json({
                success: false,
                message: "Active salary structure not found"
            });
        }

        return res.status(200).json({
            success: true,
            salaryStructure
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 4. Get My Salary Structure
const getMySalaryStructure = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee account not found"
            });
        }

        const salaryStructure = await SalaryStructure.findOne({
            employeeId: user.employeeId,
            isActive: true
        });

        if (!salaryStructure) {
            return res.status(404).json({
                success: false,
                message: "Salary structure not found"
            });
        }

        return res.status(200).json({
            success: true,
            salaryStructure
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 5. Update Salary Structure
const updateSalaryStructure = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid salary structure ID"
            });
        }

        const salaryStructure = await SalaryStructure.findOne({
            _id: id,
            isActive: true
        });

        if (!salaryStructure) {
            return res.status(404).json({
                success: false,
                message: "Active salary structure not found"
            });
        }

        for (const field of salaryFields) {
            if (req.body[field] !== undefined) {
                salaryStructure[field] = req.body[field];
            }
        }

        if (req.body.effectiveFrom !== undefined) {
            const effectiveDate = new Date(req.body.effectiveFrom);

            if (isNaN(effectiveDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid effective date"
                });
            }

            salaryStructure.effectiveFrom = effectiveDate;
        }

        const totals = calculateSalary(salaryStructure);

        if (!totals) {
            return res.status(400).json({
                success: false,
                message: "Invalid salary amounts or deductions exceed gross salary"
            });
        }

        Object.assign(salaryStructure, totals);

        await salaryStructure.save();

        return res.status(200).json({
            success: true,
            message: "Salary structure updated successfully",
            salaryStructure
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 6. Deactivate Salary Structure
const deactivateSalaryStructure = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid salary structure ID"
            });
        }

        const salaryStructure = await SalaryStructure.findOne({
            _id: id,
            isActive: true
        });

        if (!salaryStructure) {
            return res.status(404).json({
                success: false,
                message: "Active salary structure not found"
            });
        }

        salaryStructure.isActive = false;

        await salaryStructure.save();

        return res.status(200).json({
            success: true,
            message: "Salary structure deactivated successfully",
            salaryStructure
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    createSalaryStructure,
    getAllSalaryStructures,
    getSalaryStructureByEmployee,
    getMySalaryStructure,
    updateSalaryStructure,
    deactivateSalaryStructure
};
