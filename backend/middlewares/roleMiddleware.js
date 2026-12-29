const Role = require("../models/Role");

const authorizeRoles = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      const role = await Role.findById(req.user.roleId);

      console.log("Logged-in user role:", role?.name);
      console.log("Allowed roles:", allowedRoles);

      if (!role || !role.isActive) {
        return res.status(403).json({
          success: false,
          message: "Your role is not active or does not exist"
        });
      }

      if (!allowedRoles.includes(role.name)) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to access this resource"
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
};

module.exports = authorizeRoles;