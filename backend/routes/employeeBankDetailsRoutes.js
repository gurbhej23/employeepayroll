
const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/emloyeeBankDetailsController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");


// Add bank details
// Add bank details
router.post(
    "/bank-details",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    addBankDetails
);

// Get all active bank details
router.get(
    "/bank-details",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    getAllBankDetails
);

// Get deleted bank details - MUST BE BEFORE /:id
router.get(
    "/bank-details/deleted",
    authMiddleware,
    authorizeRoles("ADMIN"),
    getDeletedBankDetails
);
// Employee: own bank details
router.get(
    "/bank-details/my",
    authMiddleware,
    authorizeRoles("EMPLOYEE"),
    getMyBankDetails
);

router.post(
    "/bank-details/my",
    authMiddleware,
    authorizeRoles("EMPLOYEE"),
    addMyBankDetails
);

router.put(
    "/bank-details/my",
    authMiddleware,
    authorizeRoles("EMPLOYEE"),
    updateMyBankDetails
);
// Get bank details by employee
router.get(
    "/bank-details/employee/:employeeId",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    getBankDetailsByEmployee
);

// Restore bank details
router.patch(
    "/bank-details/:id/restore",
    authMiddleware,
    authorizeRoles("ADMIN"),
    restoreBankDetails
);

// Get bank details by ID
router.get(
    "/bank-details/:id",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    getBankDetailsById
);

// Update bank details
router.put(
    "/bank-details/:id",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    updateBankDetails
);

// Verify bank details
router.patch(
    "/bank-details/:id/verify",
    authMiddleware,
    authorizeRoles("ADMIN"),
    verifyBankDetails
);

// Delete bank details
router.delete(
    "/bank-details/:id",
    authMiddleware,
    authorizeRoles("ADMIN"),
    deleteBankDetails
);

module.exports = router;
