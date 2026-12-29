
const express = require("express");
const router = express.Router();

const {
    createHoliday,
    getAllHolidays,
    getHolidayById,
    updateHoliday,
    deleteHoliday
} = require("../controllers/holidayController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const requirePasswordChange = require("../middlewares/requirePasswordChange");

// Admin: Create holiday
router.post(
    "/holidays",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    createHoliday
);

// Admin: Get all holidays
router.get(
    "/holidays",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR", "EMPLOYEE"),
    getAllHolidays
);

// Admin: Get holiday by ID
router.get(
    "/holidays/:id",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN", "HR", "EMPLOYEE"),
    getHolidayById
);

// Admin: Update holiday
router.put(
    "/holidays/:id",
    authMiddleware,
    requirePasswordChange,
    authorizeRoles("ADMIN"),
    updateHoliday
);

// Admin: Delete holiday
router.delete(
    "/holidays/:id",
    authMiddleware,
    requirePasswordChange, 
    authorizeRoles("ADMIN"),
    deleteHoliday
);

module.exports = router;
