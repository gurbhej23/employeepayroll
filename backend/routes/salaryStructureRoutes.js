
const express = require("express");
const router = express.Router();

const {
    createSalaryStructure,
    getAllSalaryStructures,
    getSalaryStructureByEmployee,
    getMySalaryStructure,
    updateSalaryStructure,
    deactivateSalaryStructure
} = require("../controllers/salaryStrucutreController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const requirePasswordChange = require("../middlewares/requirePasswordChange");

// Admin and HR
router.post(
    "/salary-structures",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR"),
    createSalaryStructure
);

router.get(
    "/salary-structures",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN", "HR"),
    getAllSalaryStructures
);

router.get(
    "/salary-structures/employee/:employeeId",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN", "HR"),
    getSalaryStructureByEmployee
);

router.put(
    "/salary-structures/:id",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN", "HR"),
    updateSalaryStructure
);

router.patch(
    "/salary-structures/:id/deactivate",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN"),
    deactivateSalaryStructure
);

// Employee
router.get(
    "/salary-structures/my",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("EMPLOYEE"),
    getMySalaryStructure
);

module.exports = router;
