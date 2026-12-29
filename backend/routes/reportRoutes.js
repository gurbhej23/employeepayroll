
const express = require("express");
const router = express.Router();

const {
    getEmployeeReport,
    getAttendanceReport,
    getLeaveReport,
    getPayrollReport,
    getDepartmentReport
} = require("../controllers/reportController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const requirePasswordChange = require("../middlewares/requirePasswordChange");

// All report routes require authentication
router.use(authMiddleware);
router.use(requirePasswordChange);

// Admin and HR can access reports
router.use(authorizeRoles("ADMIN", "HR"));

router.get("/employees", getEmployeeReport);
router.get("/attendance", getAttendanceReport);
router.get("/leaves", getLeaveReport);
router.get("/payroll", getPayrollReport);
router.get("/departments", getDepartmentReport);

module.exports = router;
