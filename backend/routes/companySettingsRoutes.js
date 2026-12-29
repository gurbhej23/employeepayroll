
const express = require("express");
const router = express.Router();

const {
    getCompanySettings,
    saveCompanySettings
} = require("../controllers/companySettingsController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const requirePasswordChange = require("../middlewares/requirePasswordChange");

// Admin: Get company settings
router.get(
    "/company-settings",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    getCompanySettings
);

// Admin: Create or update company settings
router.put(
    "/company-settings",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    saveCompanySettings
);

module.exports = router;
