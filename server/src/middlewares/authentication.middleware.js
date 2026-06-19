import dotenv from "dotenv";
import jwt from "jsonwebtoken";

dotenv.config();

/**
 * Middleware to authenticate users via JWT token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object|void} JSON response or calls next middleware
 */
const authenticate = (req, res, next) => {
    try {
        const token = req.cookies.access_token;
        if (!token) {
            return res.status(401).json({
                message: "Unauthenticated",
            });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = {
            user_id: decoded.user_id, roles: decoded.roles, status: decoded.status
        };
        next();
    } catch (err) {
        return res.status(401).json({
            message: "Invalid or expired token",
        });
    }
};

export {authenticate};
