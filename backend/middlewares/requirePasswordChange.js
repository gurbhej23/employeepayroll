
const User = require("../models/User");

const requirePasswordChange = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user.mustChangePassword) {
            return res.status(403).json({
                success: false,
                mustChangePassword: true,
                message: "Please change your temporary password before accessing other features."
            });
        }

        next();

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = requirePasswordChange;
