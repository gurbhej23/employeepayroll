
const mongoose = require("mongoose");

const EmployeeDocument = require("../models/EmploymentDocument");
const Employee = require("../models/Employee");
const User = require("../models/User")
const path = require("path");
const fs = require("fs");
const { getPagination, getPaginationMeta } = require("../utils/pagination");

const DOCUMENT_LIST_PROJECTION =
    "_id employeeId documentType documentName fileName fileType fileSize uploadedBy verificationStatus verifiedBy verifiedAt remarks createdAt updatedAt isDeleted";

// Helper: format document response
const formatDocument = (document) => {
    if (!document) return null;
    return document.toObject();
};
// View or download document
const viewDocumentFile = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const document = await EmployeeDocument.findOne({
            _id: id,
            isDeleted: false
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        const filePath = path.resolve(
            __dirname,
            "..",
            document.fileUrl
        );

        const uploadDirectory = path.resolve(
            __dirname,
            "../uploads/employee-documents"
        );

        if (
            !filePath.startsWith(uploadDirectory + path.sep) ||
            !fs.existsSync(filePath)
        ) {
            return res.status(404).json({
                success: false,
                message: "Document file not found"
            });
        }

        const download = req.query.download === "true";

        res.setHeader("X-Content-Type-Options", "nosniff");

        if (download) {
            return res.download(filePath, document.fileName);
        }

        res.setHeader("Content-Type", document.fileType);
        res.setHeader(
            "Content-Disposition",
            "inline; filename*=UTF-8''" +
            encodeURIComponent(document.fileName)
        );

        return res.sendFile(filePath);

    } catch (error) {
        console.error("View document error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to access document"
        });
    }
};



// 1. Upload employee document
const uploadDocument = async (req, res) => {
    try {
        const {
            employeeId,
            documentType,
            documentName
        } = req.body;

        if (!employeeId || !documentType || !documentName) {
            return res.status(400).json({
                success: false,
                message: "Employee, document type and document name are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a document file"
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

        const fileUrl = req.file.path.replace(/\\/g, "/");

        const document = await EmployeeDocument.create({
            employeeId,
            documentType,
            documentName,
            fileName: req.file.originalname,
            fileUrl,
            fileType: req.file.mimetype,
            fileSize: req.file.size,
            uploadedBy: req.user.userId
        });

        return res.status(201).json({
            success: true,
            message: "Document uploaded successfully",
            document
        });

    } catch (error) {
        console.error("Upload document error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to upload document",
            error: error.message
        });
    }
};


// 2. Get all active documents
const getAllDocuments = async (req, res) => {
    try {
        const filter = {
            isDeleted: false
        };
        const { page, limit, skip } = getPagination(req.query);
        const documentQuery = EmployeeDocument.find(filter);
        if (req.query.view === "list") {
            documentQuery.select(DOCUMENT_LIST_PROJECTION);
        }
        const [documents, totalItems] = await Promise.all([
            documentQuery
                .populate("employeeId", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
                .populate("uploadedBy", "fullName email")
                .populate("verifiedBy", "fullName email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            EmployeeDocument.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            documents: documents.map(formatDocument),
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        console.error("Get all documents error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch documents",
            error: error.message
        });
    }
};


// 3. Get documents by employee
const getDocumentsByEmployee = async (req, res) => {
    try {
        const { employeeId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(employeeId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID"
            });
        }

        const documents = await EmployeeDocument.find({
            employeeId,
            isDeleted: false
        })
            .populate("uploadedBy", "fullName email")
            .populate("verifiedBy", "fullName email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: documents.length,
            documents
        });

    } catch (error) {
        console.error("Get employee documents error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch employee documents",
            error: error.message
        });
    }
};


// 4. Get document by ID
const getDocumentById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const document = await EmployeeDocument.findOne({
            _id: id,
            isDeleted: false
        })
            .populate(
                "employeeId",
                "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode"
            )
            .populate("uploadedBy", "fullName email")
            .populate("verifiedBy", "fullName email");

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        return res.status(200).json({
            success: true,
            document
        });

    } catch (error) {
        console.error("Get document by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch document",
            error: error.message
        });
    }
};


// 5. Verify or reject document
const updateDocumentVerification = async (req, res) => {
    try {
        const { id } = req.params;
        const { verificationStatus, remarks } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        if (!["VERIFIED", "REJECTED"].includes(verificationStatus)) {
            return res.status(400).json({
                success: false,
                message: "Status must be VERIFIED or REJECTED"
            });
        }

        if (
            verificationStatus === "REJECTED" &&
            !remarks?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Remarks are required when rejecting a document"
            });
        }

        const document = await EmployeeDocument.findOne({
            _id: id,
            isDeleted: false
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        document.verificationStatus = verificationStatus;
        document.verifiedBy = req.user.userId;
        document.verifiedAt = new Date();
        document.remarks = remarks?.trim() || "";

        await document.save();

        return res.status(200).json({
            success: true,
            message: `Document ${verificationStatus.toLowerCase()} successfully`,
            document
        });

    } catch (error) {
        console.error("Document verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update document verification",
            error: error.message
        });
    }
};


// 6. Soft-delete document
const deleteDocument = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const document = await EmployeeDocument.findOne({
            _id: id,
            isDeleted: false
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        document.isDeleted = true;
        await document.save();

        return res.status(200).json({
            success: true,
            message: "Document deleted successfully"
        });

    } catch (error) {
        console.error("Delete document error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete document",
            error: error.message
        });
    }
};


// 7. Get deleted documents
const getDeletedDocuments = async (req, res) => {
    try {
        const filter = {
            isDeleted: true
        };
        const { page, limit, skip } = getPagination(req.query);
        const documentQuery = EmployeeDocument.find(filter);
        if (req.query.view === "list") {
            documentQuery.select(DOCUMENT_LIST_PROJECTION);
        }
        const [documents, totalItems] = await Promise.all([
            documentQuery
                .populate("employeeId", "profileImage personalInfo.firstName personalInfo.middleName personalInfo.lastName employmentInfo.employeeCode")
                .populate("uploadedBy", "fullName email")
                .populate("verifiedBy", "fullName email")
                .sort({ updatedAt: -1 })
                .skip(skip)
                .limit(limit),
            EmployeeDocument.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            documents: documents.map(formatDocument),
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        console.error("Get deleted documents error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch deleted documents",
            error: error.message
        });
    }
};


// 8. Restore deleted document
const restoreDocument = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const document = await EmployeeDocument.findOne({
            _id: id,
            isDeleted: true
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Deleted document not found"
            });
        }

        const employee = await Employee.findOne({
            _id: document.employeeId,
            isDeleted: false
        });

        if (!employee) {
            return res.status(400).json({
                success: false,
                message: "Cannot restore document because employee is deleted"
            });
        }

        document.isDeleted = false;
        await document.save();

        return res.status(200).json({
            success: true,
            message: "Document restored successfully",
            document
        });

    } catch (error) {
        console.error("Restore document error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to restore document",
            error: error.message
        });
    }
};

// ==========================================
// GET LOGGED-IN EMPLOYEE DOCUMENTS
// ==========================================
const getMyDocuments = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee profile not found"
            });
        }

        const filter = {
            employeeId: user.employeeId,
            isDeleted: false
        };
        const { page, limit, skip } = getPagination(req.query);
        const documentQuery = EmployeeDocument.find(filter);
        if (req.query.view === "list") {
            documentQuery.select(DOCUMENT_LIST_PROJECTION);
        }
        const [documents, totalItems] = await Promise.all([
            documentQuery
                .populate("uploadedBy", "fullName email")
                .populate("verifiedBy", "fullName email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit),
            EmployeeDocument.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            count: totalItems,
            documents,
            pagination: getPaginationMeta(page, limit, totalItems)
        });

    } catch (error) {
        console.error("Get my documents error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch your documents"
        });
    }
};


// ==========================================
// UPLOAD LOGGED-IN EMPLOYEE DOCUMENT
// ==========================================
const uploadMyDocument = async (req, res) => {
    try {
        const { documentType, documentName } = req.body;

        if (!documentType || !documentName?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Document type and document name are required"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a document file"
            });
        }

        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee profile not found"
            });
        }

        const employee = await Employee.findOne({
            _id: user.employeeId,
            isDeleted: false
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found"
            });
        }

        const fileUrl = req.file.path.replace(/\\/g, "/");

        const document = await EmployeeDocument.create({
            employeeId: user.employeeId,
            documentType,
            documentName: documentName.trim(),
            fileName: req.file.originalname,
            fileUrl,
            fileType: req.file.mimetype,
            fileSize: req.file.size,
            uploadedBy: user._id
        });

        return res.status(201).json({
            success: true,
            message: "Document uploaded successfully",
            document
        });

    } catch (error) {
        console.error("Upload my document error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to upload document",
            error: error.message
        });
    }
};

// ==========================================
// VIEW / DOWNLOAD OWN DOCUMENT FILE
// ==========================================
const viewMyDocumentFile = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid document ID"
            });
        }

        const user = await User.findById(req.user.userId);

        if (!user || !user.employeeId) {
            return res.status(404).json({
                success: false,
                message: "Employee profile not found"
            });
        }

        const document = await EmployeeDocument.findOne({
            _id: id,
            employeeId: user.employeeId,
            isDeleted: false
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        const filePath = path.resolve(__dirname, "..", document.fileUrl);
        const uploadDirectory = path.resolve(
            __dirname,
            "../uploads/employee-documents"
        );

        if (
            !filePath.startsWith(uploadDirectory + path.sep) ||
            !fs.existsSync(filePath)
        ) {
            return res.status(404).json({
                success: false,
                message: "Document file not found"
            });
        }

        res.setHeader("X-Content-Type-Options", "nosniff");

        if (req.query.download === "true") {
            return res.download(filePath, document.fileName);
        }

        res.setHeader("Content-Type", document.fileType);
        res.setHeader(
            "Content-Disposition",
            "inline; filename*=UTF-8''" +
            encodeURIComponent(document.fileName)
        );

        return res.sendFile(filePath);

    } catch (error) {
        console.error("View my document error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to access document"
        });
    }
};

module.exports = {
    uploadDocument,
    getAllDocuments,
    getDocumentsByEmployee,
    getDocumentById,
    updateDocumentVerification,
    deleteDocument,
    getDeletedDocuments,
    restoreDocument,
    viewDocumentFile,
    getMyDocuments,
    uploadMyDocument,
    viewMyDocumentFile
};
