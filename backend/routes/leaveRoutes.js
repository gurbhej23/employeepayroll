
const express = require("express");
const router = express.Router();

const {
    applyLeave,
    getMyLeaves,
    getAllLeaves,
    getPendingLeaves,
    getLeaveById,
    getLeavesByEmployee,
    approveLeave,
    rejectLeave,
    cancelMyLeave,
    updateMyLeave,
    deleteLeave,
    getLeaveSummary
} = require("../controllers/LeaveController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const requirePasswordChange = require("../middlewares/requirePasswordChange");

// Employee routes

router.post(
    "/leaves/apply",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE"),
    applyLeave
);

router.get(
    "/leaves/my",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE"),
    getMyLeaves
);

router.patch(
    "/leaves/:id/cancel",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE"),
    cancelMyLeave
);

router.put(
    "/leaves/:id/my",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE"),
    updateMyLeave
);

// Admin and HR routes

router.get(
    "/leaves",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getAllLeaves
);

router.get(
    "/leaves/pending",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getPendingLeaves
);

router.get(
    "/leaves/summary",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getLeaveSummary
);

router.get(
    "/leaves/employee/:employeeId",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getLeavesByEmployee
);

router.get(
    "/leaves/:id",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getLeaveById
);

router.patch(
    "/leaves/:id/approve",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    approveLeave
);

router.patch(
    "/leaves/:id/reject",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    rejectLeave
);

router.delete(
    "/leaves/:id",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    deleteLeave
);

module.exports = router;
