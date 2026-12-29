
const express = require("express");
const router = express.Router();

const { createUser } = require("../controllers/userController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");

// Only ADMIN and HR can create user accounts
router.post(
    "/users",
    authMiddleware,
    authorizeRoles("ADMIN", "HR"),
    createUser
);

module.exports = router;
