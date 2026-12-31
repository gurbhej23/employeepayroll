const express = require('express');
const router = express.Router(); 

const {
    login,
    changePassword,
    requestPasswordReset,
    resetPassword
} = require("../controllers/authController");
const authMiddleware = require('../middlewares/authMiddleware');

router.post("/login", login)
router.post("/forgot-password", requestPasswordReset)
router.post("/reset-password/:token", resetPassword)

router.patch(
    "/change-password",
    authMiddleware,
    changePassword
);
module.exports = router