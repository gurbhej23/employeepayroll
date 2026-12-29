const mongoose = require("mongoose");

const employeeDocumentSchema = new mongoose.Schema(
    {
        employeeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Employee",
            required: true
        },

        documentType: {
            type: String,
            enum: [
                "AADHAAR",
                "PAN",
                "PASSPORT",
                "RESUME",
                "EDUCATIONAL_CERTIFICATE",
                "EXPERIENCE_LETTER",
                "OFFER_LETTER",
                "OTHER"
            ],
            required: true
        },

        documentName: {
            type: String,
            required: true,
            trim: true
        },

        fileName: {
            type: String,
            required: true
        },

        fileUrl: {
            type: String,
            required: true
        },

        fileType: {
            type: String,
            required: true
        },

        fileSize: {
            type: Number,
            required: true
        },

        uploadedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        verificationStatus: {
            type: String,
            enum: ["PENDING", "VERIFIED", "REJECTED"],
            default: "PENDING"
        },

        verifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        verifiedAt: {
            type: Date,
            default: null
        },

        remarks: {
            type: String,
            trim: true,
            default: ""
        },

        isDeleted: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true,
        collection: "employee_documents"
    }
);

module.exports = mongoose.model(
    "EmployeeDocument",
    employeeDocumentSchema
);
