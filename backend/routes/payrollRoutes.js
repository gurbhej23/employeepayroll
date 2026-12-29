const express = require("express");
const router = express.Router();

const {
    generatePayroll,
    getAllPayrolls,
    getMyPayslips,
    getPayrollById,
    getPayrollByEmployee,
    approvePayroll,
    markPayrollAsPaid,
    getPayrollSummary,
    cancelPayroll,
    deletePayroll
} = require("../controllers/payrollController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const requirePasswordChange = require("../middlewares/requirePasswordChange");

// Generate payroll - Admin and HR
router.post(
    "/payroll/generate",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    generatePayroll
);

// Employee gets own payslips
router.get(
    "/payroll/my",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE"),
    getMyPayslips
);

// Payroll summary - Admin and HR
router.get(
    "/payroll/summary",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getPayrollSummary
);

// Get all payrolls - Admin and HR
router.get(
    "/payroll",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getAllPayrolls
);

// Get payroll by employee - Admin and HR
router.get(
    "/payroll/employee/:employeeId",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getPayrollByEmployee
);

// Approve payroll - Admin only
router.patch(
    "/payroll/:id/approve",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    approvePayroll
);

// Mark payroll as paid - Admin only
router.patch(
    "/payroll/:id/pay",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    markPayrollAsPaid
);

// Cancel payroll - Admin only
router.patch(
    "/payroll/:id/cancel",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    cancelPayroll
);

// Delete payroll - Admin only
router.delete(
    "/payroll/:id",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    deletePayroll
);

// Get payroll by ID - Admin and HR
router.get(
    "/payroll/:id",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getPayrollById
);

module.exports = router;
