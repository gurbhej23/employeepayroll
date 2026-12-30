const express = require("express");
const router = express.Router();

const {
    getAdminDashboardSummary,
    getHrDashboardSummary,
    getEmployeeDashboardSummary
} = require("../controllers/dashboardController");
const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const requirePasswordChange = require("../middlewares/requirePasswordChange");

router.get(
    "/admin-summary",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    getAdminDashboardSummary
);

router.get(
    "/hr-summary",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getHrDashboardSummary
);

router.get(
    "/employee-summary",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE"),
    getEmployeeDashboardSummary
);

module.exports = router;
