const User = require("../models/User");

const requireRole = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      const user = await User.findById(req.user._id);

      if (!user) {
        return res.status(401).json({ err: "User not found." });
      }

      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({ err: "Access denied." });
      }

      req.user.role = user.role;
      next();
    } catch (err) {
      res.status(500).json({ err: err.message });
    }
  };
};

module.exports = requireRole;