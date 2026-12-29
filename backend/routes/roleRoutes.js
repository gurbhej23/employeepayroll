
const express = require("express");
const router = express.Router();

const {
  getUsers,
  getRoles
} = require("../controllers/roleController");

const authMiddleware = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");

// ADMIN and HR can view all users
router.get(
  "/users",
  authMiddleware,
  authorizeRoles("ADMIN", "HR"),
  getUsers
);

// Only ADMIN can view system roles
router.get(
  "/roles",
  authMiddleware,
  authorizeRoles("ADMIN"),
  getRoles
);

module.exports = router;
