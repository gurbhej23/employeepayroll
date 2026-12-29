
const express = require("express");
const router = express.Router();

const {
    checkIn,
    checkOut,
    getMyAttendance,
    getAllAttendance,
    getAttendanceByDate,
    getAttendanceByEmployee,
    getAttendanceSummary,
    getAttendanceByStatus,
    updateAttendance,
    createManualAttendance,
    deleteAttendance
} = require("../controllers/attendanceController");
const {
    getAttendanceSettings,
    getPublicAttendancePolicy,
    updateAttendanceSettings
} = require("../controllers/attendancePolicyController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const requirePasswordChange = require("../middlewares/requirePasswordChange");

router.get(
    "/attendance/policy",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR", "EMPLOYEE"),
    getPublicAttendancePolicy
);

router.get(
    "/attendance/settings",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    getAttendanceSettings
);

router.put(
    "/attendance/settings",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    updateAttendanceSettings
);

// Employee check-in
router.post(
    "/attendance/check-in",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE","HR"),
    checkIn
);

// Employee check-out
router.post(
    "/attendance/check-out",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE", "HR"),
    checkOut
);

// Employee views their own attendance
router.get(
    "/attendance/my-attendance",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE", "HR"),
    getMyAttendance
);

// Admin and HR view all attendance
router.get(
    "/attendance/all-attendance",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getAllAttendance
);

router.get(
    "/attendance/by-date",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN", "HR"),
    getAttendanceByDate
);

router.get(
    "/attendance/summary",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN", "HR"),
    getAttendanceSummary
);

router.get(
    "/attendance/employee/:employeeId",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN", "HR"),
    getAttendanceByEmployee
);

router.get(
    "/attendance/by-status",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN", "HR"),
    getAttendanceByStatus
)

router.post(
    "/attendance/manual",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    createManualAttendance
);

router.put(
    "/attendance/:id",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN", "HR"),
    updateAttendance
)

router.delete(
    "/attendance/:id",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN", "HR"),
    deleteAttendance
)
module.exports = router;
