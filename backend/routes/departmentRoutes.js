
const express = require("express");
const router = express.Router();

const {
    createDepartment,
    getAllDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment,
    getDeletedDepartments,
    restoreDepartment
} = require("../controllers/departmentController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");

// All department routes require authentication
router.use(authMiddleware);

// Create department
router.post(
    "/",
    authorizeRoles("ADMIN", "HR"),
    createDepartment
);

// Get all departments
router.get(
    "/",
    authorizeRoles("ADMIN", "HR"),
    getAllDepartments
);

// Get deleted departments (ADMIN only)
router.get(
    "/deleted",
    authorizeRoles("ADMIN"),
    getDeletedDepartments
);

// Restore department (ADMIN only)
router.patch(
    "/restore/:id",
    authorizeRoles("ADMIN"),
    restoreDepartment
);

// Get department by ID
router.get(
    "/:id",
    authorizeRoles("ADMIN", "HR"),
    getDepartmentById
);

// Update department
router.put(
    "/:id",
    authorizeRoles("ADMIN", "HR"),
    updateDepartment
);

// Delete department (ADMIN only)
router.delete(
    "/:id",
    authorizeRoles("ADMIN"),
    deleteDepartment
);

module.exports = router;
