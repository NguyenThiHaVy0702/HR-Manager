/**
 * Global error handling middleware
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
export default function (err, req, res, next) {
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
}
