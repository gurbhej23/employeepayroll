
const CompanySettings = require("../models/CompanySetting");

// 1. Get Company Settings
const getCompanySettings = async (req, res) => {
    try {
        const settings = await CompanySettings.findOne()
            .populate("updatedBy", "fullName email");

        if (!settings) {
            return res.status(404).json({
                success: false,
                message: "Company settings not configured yet"
            });
        }

        return res.status(200).json({
            success: true,
            settings
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// 2. Create or Update Company Settings
const saveCompanySettings = async (req, res) => {
    try {
        const allowedFields = [
            "companyName",
            "companyEmail",
            "companyPhone",
            "address",
            "workingDays",
            "officeStartTime",
            "officeEndTime",
            "timezone"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one setting to save"
            });
        }

        const existingSettings = await CompanySettings.findOne();

        if (!existingSettings) {
            if (!updates.companyName || !updates.companyEmail) {
                return res.status(400).json({
                    success: false,
                    message: "Company name and company email are required for initial setup"
                });
            }
        }

        if (updates.officeStartTime || updates.officeEndTime) {
            const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

            if (
                (updates.officeStartTime &&
                    !timePattern.test(updates.officeStartTime)) ||
                (updates.officeEndTime &&
                    !timePattern.test(updates.officeEndTime))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Office time must use HH:mm format"
                });
            }
        }

        if (updates.workingDays !== undefined) {
            if (
                !Array.isArray(updates.workingDays) ||
                updates.workingDays.length === 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Working days must be a non-empty array"
                });
            }
        }

        const settings = await CompanySettings.findOneAndUpdate(
            {},
            {
                $set: {
                    ...updates,
                    updatedBy: req.user.userId
                }
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        ).populate("updatedBy", "fullName email");

        return res.status(200).json({
            success: true,
            message: existingSettings
                ? "Company settings updated successfully"
                : "Company settings created successfully",
            settings
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


module.exports = {
    getCompanySettings,
    saveCompanySettings
};
