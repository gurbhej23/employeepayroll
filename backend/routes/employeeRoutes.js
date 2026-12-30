
const express = require("express");
const router = express.Router();

const {
    createEmployee,
    getAllEmployees,
    getEmployeeById,
    updateEmployee,
    deleteEmployee,
    restoreEmployee,
    getDeletedEmployees,
    searchEmployees,
    filterEmployees,
    getPendingEmployees,
    approveEmployee,
    rejectEmployee,
    getMyEmployeeProfile,
    updateMyEmployeeProfile
} = require("../controllers/employeeController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const requirePasswordChange = require("../middlewares/requirePasswordChange");
const upload = require("../middlewares/upload");
const {
    uploadProfileImage,
    uploadMyProfileImage
} = require("../controllers/profileImageController");
// POST - Create Employee
router.post(
    "/employees",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    createEmployee
);

// GET - Get All Employees
router.get(
    "/employees",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getAllEmployees
);

// GET - Get Deleted Employees
router.get(
    "/employees/deleted",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getDeletedEmployees
);

// GET - Search Employees
router.get(
    "/employees/search",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    searchEmployees
);

// GET - Filter Employees
router.get(
    "/employees/filter",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    filterEmployees
);

// GET - Pending Employees
router.get(
    "/employees/pending",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getPendingEmployees
);


// GET - Logged-in Employee Profile
router.get(
    "/employees/me",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE"),
    getMyEmployeeProfile
);

router.patch(
    "/employees/me",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE"),
    updateMyEmployeeProfile
);

// GET - Get Employee By ID
router.get(
    "/employees/:id",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    getEmployeeById
);

// PUT - Update Employee
router.put(
    "/employees/:id",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    updateEmployee
);

// DELETE - Delete Employee
router.delete(
    "/employees/:id",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    deleteEmployee
);

// PATCH - Restore Employee
router.patch(
    "/employees/:id/restore",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    restoreEmployee
);

// PATCH - Approve Employee
router.patch(
    "/employees/:id/approve",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    approveEmployee
);

// PATCH - Reject Employee
router.patch(
    "/employees/:id/reject",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    rejectEmployee
);

// Employee uploads their own profile image
router.patch(
    "/employees/me/profile-image",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("EMPLOYEE"),
    upload.single("profileImage"),
    uploadMyProfileImage
);
// PATCH - Upload / Update Profile Image 
router.patch(
    "/employees/:employeeId/profile-image",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR", "EMPLOYEE"),
    upload.single("profileImage"),
    uploadProfileImage
);

module.exports = router;
