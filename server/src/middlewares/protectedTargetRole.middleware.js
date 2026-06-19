export const protectedTargetRoleMiddleware = (allowedRoles) => (req, res, next) => {
    try {
        const roles = req.user.roles;
        const hasAccess = allowedRoles.some(r => roles[0].includes(r));
        if (!hasAccess) {
            return res.status(403).json({message: "This role has no authority"});
        }
        next();
    } catch (e) {
        return res.status(500).json({message: "Internal server error: level middleware"});
    }
};