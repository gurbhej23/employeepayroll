
const mongoose = require("mongoose");

const companySettingsSchema = new mongoose.Schema(
    {
        companyName: {
            type: String,
            required: true,
            trim: true
        },

        companyEmail: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },

        companyPhone: {
            type: String,
            default: null,
            trim: true
        },

        address: {
            street: {
                type: String,
                default: null
            },
            city: {
                type: String,
                default: null
            },
            state: {
                type: String,
                default: null
            },
            country: {
                type: String,
                default: "India"
            },
            postalCode: {
                type: String,
                default: null
            }
        },

        workingDays: {
            type: [String],
            enum: [
                "MONDAY",
                "TUESDAY",
                "WEDNESDAY",
                "THURSDAY",
                "FRIDAY",
                "SATURDAY",
                "SUNDAY"
            ],
            default: [
                "MONDAY",
                "TUESDAY",
                "WEDNESDAY",
                "THURSDAY",
                "FRIDAY"
            ]
        },

        officeStartTime: {
            type: String,
            default: "09:00"
        },

        officeEndTime: {
            type: String,
            default: "18:00"
        },

        timezone: {
            type: String,
            default: "Asia/Kolkata"
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        collection: "companySettings",
        timestamps: true
    }
);

const CompanySettings = mongoose.model(
    "CompanySettings",
    companySettingsSchema
);

module.exports = CompanySettings;
