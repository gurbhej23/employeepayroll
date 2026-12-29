const jwt = require("jsonwebtoken");

const generateTokens = (user) => {

    const payload = {
        userId: user._id,
        roleId: user.roleId
    };

    const accessToken = jwt.sign(
        payload,
        process.env.JWT_ACCESS_SECRET_KEY,
        { expiresIn: "1h" }
    );

    const refreshToken = jwt.sign(
        payload,
        process.env.JWT_REFRESH_SECRET_KEY,
        { expiresIn: "7d" }
    );

    return {
        accessToken,
        refreshToken
    };
};

module.exports = generateTokens;