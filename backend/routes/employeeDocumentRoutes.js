
const express = require("express");
const router = express.Router();

const {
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
    viewMyDocumentFile,
    uploadMyDocument
} = require("../controllers/employeeDocumentController");

const upload = require("../config/multerConfig");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");


// Upload employee document
router.post(
    "/employee-documents",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    upload.single("document"),
    uploadDocument
);


// Get all active documents
router.get(
    "/employee-documents",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    getAllDocuments
);


// Get deleted documents
router.get(
    "/employee-documents/deleted",
    authMiddleware,
    authorizeRoles("ADMIN"),
    getDeletedDocuments
);


// Get documents by employee
router.get(
    "/employee-documents/employee/:employeeId",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    getDocumentsByEmployee
);

// Employee: get own documents
router.get(
    "/employee-documents/my",
    authMiddleware,
    authorizeRoles("EMPLOYEE"),
    getMyDocuments
);

// Employee: upload own document
router.post(
    "/employee-documents/my",
    authMiddleware,
    authorizeRoles("EMPLOYEE"),
    upload.single("document"),
    uploadMyDocument
);

router.get(
    "/employee-documents/:id/file",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    viewDocumentFile
);

router.get(
    "/employee-documents/my/:id/file",
    authMiddleware,
    authorizeRoles("EMPLOYEE"),
    viewMyDocumentFile
);

// Restore deleted document
router.patch(
    "/employee-documents/:id/restore",
    authMiddleware,
    authorizeRoles("ADMIN"),
    restoreDocument
);


// Verify or reject document
router.patch(
    "/employee-documents/:id/verify",
    authMiddleware,
    authorizeRoles("ADMIN"),
    updateDocumentVerification
);


// Delete document
router.delete(
    "/employee-documents/:id",
    authMiddleware,
    authorizeRoles("ADMIN"),
    deleteDocument
);


// Get document by ID
router.get(
    "/employee-documents/:id",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    getDocumentById
);


module.exports = router;
