
const mongoose = require("mongoose");

const EmployeeBankDetails = require("../models/EmployeeBankDetails");
const Employee = require("../models/Employee");
const User = require("../models/User");
const { getPagination, getPaginationMeta } = require("../utils/pagination");

const BANK_DETAILS_LIST_PROJECTION =
    "_id employeeId accountHolderName accountNumber bankName branchName ifscCode accountType isVerified";

// Hide account number in API responses
const formatBankDetails = (details) => {
    const data = details.toObject();

    return {
        ...data,
        accountNumber: data.accountNumber
            ? `XXXXXX${data.accountNumber.slice(-4)}`
            : ""
    };
};


// ========================================
// 1. ADD BANK DETAILS
// ========================================
const addBankDetails = async (req, res) => {
    try {
        const {
            employeeId,
            accountHolderName,
            accountNumber,
            bankName,
            branchName,
            ifscCode,
            accountType
        } = req.body;

        if (
            !employeeId ||
            !accountHolderName ||
            !accountNumber ||
            !bankName ||
            !ifscCode
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required bank details"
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

        // Check whether bank details already exist
        const existingDetails = await EmployeeBankDetails.findOne({
            employeeId
        });

        if (existingDetails) {
            return res.status(400).json({
                success: false,
                message: existingDetails.isDeleted
                    ? "Bank details already exist but are deleted. Restore them instead."
                    : "Bank details already exist for this employee"
            });
        }

        const bankDetails = await EmployeeBankDetails.create({
            employeeId,
            accountHolderName,
            accountNumber,
            bankName,
            branchName,
            ifscCode,
            accountType
        });

        return res.status(201).json({
            success: true,
            message: "Bank details added successfully",
            bankDetails: formatBankDetails(bankDetails)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Bank details already exist for this employee"
            });
        }

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// 2. GET ALL BANK DETAILS
// ========================================
const getAllBankDetails = async (req, res) => {
    try {
        const filter = {
            isDeleted: false
        };
        const { page, limit, skip } = getPagination(req.query);
        const bankDetailsQuery = EmployeeBankDetails.find(filter);
        if (req.query.view === "list") {
            bankDetailsQuery.select(BANK_DETAILS_LIST_PROJECTION);
        } else {
            bankDetailsQuery.populate("verifiedBy", "fullName email");
        }
        const [bankDetails, totalItems] = await Promise.all([
            bankDetailsQuery
                .populate("employeeId", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            EmployeeBankDetails.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            bankDetails: bankDetails.map(formatBankDetails),
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// 3. GET BANK DETAILS BY EMPLOYEE ID
// ========================================
const getBankDetailsByEmployee = async (req, res) => {
    try {
        const { employeeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const bankDetails = await EmployeeBankDetails.findOne({
            employeeId,
            isDeleted: false
        })
            .populate(
                "employeeId",
                "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode"
            )
            .populate(
                "verifiedBy",
                "fullName email"
            );

        if (!bankDetails) {
            return res.status(404).json({
                success: false,
                message: "Bank details not found for this employee"
            });
        }

        return res.status(200).json({
            success: true,
            bankDetails: formatBankDetails(bankDetails)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// 4. GET BANK DETAILS BY ID
// ========================================
const getBankDetailsById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid bank details ID"
            });
        }

        const bankDetails = await EmployeeBankDetails.findOne({
            _id: id,
            isDeleted: false
        })
            .populate(
                "employeeId",
                "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode"
            )
            .populate(
                "verifiedBy",
                "fullName email"
            );

        if (!bankDetails) {
            return res.status(404).json({
                success: false,
                message: "Bank details not found"
            });
        }

        return res.status(200).json({
            success: true,
            bankDetails: formatBankDetails(bankDetails)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// 5. UPDATE BANK DETAILS
// ========================================
const updateBankDetails = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid bank details ID"
            });
        }

        const bankDetails = await EmployeeBankDetails.findOne({
            _id: id,
            isDeleted: false
        });

        if (!bankDetails) {
            return res.status(404).json({
                success: false,
                message: "Bank details not found"
            });
        }

        const allowedFields = [
            "accountHolderName",
            "accountNumber",
            "bankName",
            "branchName",
            "ifscCode",
            "accountType"
        ];

        let hasChanges = false;

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                bankDetails[field] = req.body[field];
                hasChanges = true;
            }
        });

        if (!hasChanges) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update"
            });
        }

        // Validate required fields
        if (
            !bankDetails.accountHolderName ||
            !bankDetails.accountNumber ||
            !bankDetails.bankName ||
            !bankDetails.ifscCode
        ) {
            return res.status(400).json({
                success: false,
                message: "Required bank details cannot be empty"
            });
        }

        // Validate account type
        if (!["SAVINGS", "CURRENT"].includes(bankDetails.accountType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid account type"
            });
        }

        // Updated details must be verified again
        bankDetails.isVerified = false;
        bankDetails.verifiedBy = null;
        bankDetails.verifiedAt = null;

        await bankDetails.save();

        return res.status(200).json({
            success: true,
            message: "Bank details updated successfully. Verification is required again.",
            bankDetails: formatBankDetails(bankDetails)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// 6. VERIFY BANK DETAILS
// ========================================
const verifyBankDetails = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid bank details ID"
            });
        }

        const bankDetails = await EmployeeBankDetails.findOne({
            _id: id,
            isDeleted: false
        });

        if (!bankDetails) {
            return res.status(404).json({
                success: false,
                message: "Bank details not found"
            });
        }

        if (bankDetails.isVerified) {
            return res.status(400).json({
                success: false,
                message: "Bank details are already verified"
            });
        }

        bankDetails.isVerified = true;
        bankDetails.verifiedBy = req.user.userId;
        bankDetails.verifiedAt = new Date();

        await bankDetails.save();

        return res.status(200).json({
            success: true,
            message: "Bank details verified successfully",
            bankDetails: formatBankDetails(bankDetails)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// 7. DELETE BANK DETAILS (SOFT DELETE)
// ========================================
const deleteBankDetails = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid bank details ID"
            });
        }

        const bankDetails = await EmployeeBankDetails.findOne({
            _id: id,
            isDeleted: false
        });

        if (!bankDetails) {
            return res.status(404).json({
                success: false,
                message: "Bank details not found"
            });
        }

        bankDetails.isDeleted = true;

        await bankDetails.save();

        return res.status(200).json({
            success: true,
            message: "Bank details deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ========================================
// 8. GET DELETED BANK DETAILS
// ========================================
const getDeletedBankDetails = async (req, res) => {
    try {
        const filter = {
            isDeleted: true
        };
        const { page, limit, skip } = getPagination(req.query);
        const bankDetailsQuery = EmployeeBankDetails.find(filter);
        if (req.query.view === "list") {
            bankDetailsQuery.select(BANK_DETAILS_LIST_PROJECTION);
        } else {
            bankDetailsQuery.populate("verifiedBy", "fullName email");
        }
        const [bankDetails, totalItems] = await Promise.all([
            bankDetailsQuery
                .populate("employeeId", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
                .sort({ updatedAt: -1 })
                .skip(skip)
                .limit(limit),
            EmployeeBankDetails.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            bankDetails: bankDetails.map(formatBankDetails),
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// 9. RESTORE BANK DETAILS
// ========================================
const restoreBankDetails = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid bank details ID"
            });
        }

        const bankDetails = await EmployeeBankDetails.findOne({
            _id: id,
            isDeleted: true
        });

        if (!bankDetails) {
            return res.status(404).json({
                success: false,
                message: "Deleted bank details not found"
            });
        }

        // Check whether the employee still exists and is active
        const employee = await Employee.findOne({
            _id: bankDetails.employeeId,
            isDeleted: false
        });

        if (!employee) {
            return res.status(400).json({
                success: false,
                message: "Cannot restore bank details because the employee is deleted"
            });
        }

        bankDetails.isDeleted = false;

        await bankDetails.save();

        return res.status(200).json({
            success: true,
            message: "Bank details restored successfully",
            bankDetails: formatBankDetails(bankDetails)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// EMPLOYEE: GET MY BANK DETAILS
// ========================================
const getMyBankDetails = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee profile not found"
            });
        }

        const bankDetails = await EmployeeBankDetails.findOne({
            employeeId: user.employeeId,
            isDeleted: false
        }).populate("verifiedBy", "fullName email");

        if (!bankDetails) {
            return res.status(404).json({
                success: false,
                message: "Bank details not found"
            });
        }

        return res.status(200).json({
            success: true,
            bankDetails: formatBankDetails(bankDetails)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// EMPLOYEE: ADD MY BANK DETAILS
// ========================================
const addMyBankDetails = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee profile not found"
            });
        }

        const {
            accountHolderName,
            accountNumber,
            bankName,
            branchName,
            ifscCode,
            accountType
        } = req.body;

        if (
            !accountHolderName ||
            !accountNumber ||
            !bankName ||
            !ifscCode
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required bank details"
            });
        }

        const existing = await EmployeeBankDetails.findOne({
            employeeId: user.employeeId
        });

        if (existing) {
            return res.status(400).json({
                success: false,
                message: existing.isDeleted
                    ? "Bank details exist but are deleted. Contact Admin to restore them."
                    : "Bank details already exist"
            });
        }

        const bankDetails = await EmployeeBankDetails.create({
            employeeId: user.employeeId,
            accountHolderName,
            accountNumber,
            bankName,
            branchName,
            ifscCode,
            accountType: accountType || "SAVINGS"
        });

        return res.status(201).json({
            success: true,
            message: "Bank details added successfully",
            bankDetails: formatBankDetails(bankDetails)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// ========================================
// EMPLOYEE: UPDATE MY BANK DETAILS
// ========================================
const updateMyBankDetails = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee profile not found"
            });
        }

        const bankDetails = await EmployeeBankDetails.findOne({
            employeeId: user.employeeId,
            isDeleted: false
        });

        if (!bankDetails) {
            return res.status(404).json({
                success: false,
                message: "Bank details not found"
            });
        }

        const allowedFields = [
            "accountHolderName",
            "accountNumber",
            "bankName",
            "branchName",
            "ifscCode",
            "accountType"
        ];

        let hasChanges = false;

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined && req.body[field] !== "") {
                bankDetails[field] = req.body[field];
                hasChanges = true;
            }
        });

        if (!hasChanges) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update"
            });
        }

        if (
            !bankDetails.accountHolderName ||
            !bankDetails.accountNumber ||
            !bankDetails.bankName ||
            !bankDetails.ifscCode
        ) {
            return res.status(400).json({
                success: false,
                message: "Required bank details cannot be empty"
            });
        }

        if (!["SAVINGS", "CURRENT"].includes(bankDetails.accountType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid account type"
            });
        }

        // Any update requires verification again
        bankDetails.isVerified = false;
        bankDetails.verifiedBy = null;
        bankDetails.verifiedAt = null;

        await bankDetails.save();

        return res.status(200).json({
            success: true,
            message: "Bank details updated. Verification is required again.",
            bankDetails: formatBankDetails(bankDetails)
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ========================================
// EXPORT ALL FUNCTIONS
// ========================================
module.exports = {
    addBankDetails,
    getAllBankDetails,
    getBankDetailsByEmployee,
    getBankDetailsById,
    updateBankDetails,
    verifyBankDetails,
    deleteBankDetails,
    getDeletedBankDetails,
    restoreBankDetails,
    getMyBankDetails,
    addMyBankDetails,
    updateMyBankDetails
};
