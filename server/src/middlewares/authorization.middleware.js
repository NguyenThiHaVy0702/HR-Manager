import jwt from "jsonwebtoken";

/**
 * Middleware to authorize users based on required roles
 * @param {...string} requiredRoles - Required role(s) for access
 * @returns {Function} Express middleware function
 */
const authorize = (...requiredRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthenticated" });
    }

    let userRoles = [];

    if (Array.isArray(req.user.roles)) {
      userRoles = req.user.roles.map((r) =>
        typeof r === "string"
          ? r.toUpperCase()
          : (r.name || r.role || "").toUpperCase(),
      );
    }

    if (userRoles.length === 0) {
      return res.status(403).json({
        message: "Unauthorized (roles not found)",
      });
    }

    const required = requiredRoles.map((r) => r.toUpperCase());

    const hasPermission = required.some((role) => userRoles.includes(role));

    if (!hasPermission) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    next();
  };
};

export { authorize };
