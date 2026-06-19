import DashboardService from "../services/dashboard.service.js";

/**
 * Controller for handling dashboard-related HTTP requests
 */
const dashboardService = new DashboardService();

class DashboardController {
  /**
   * Get dashboard data for authenticated user
   * Requires authentication middleware
   * @param {Object} req - Express request object (req.user from auth middleware)
   * @param {Object} res - Express response object
   * @returns {Promise<Object>} JSON response with dashboard data
   */
  async getDashboard(req, res) {
    // console.log("Getting Dashboard", req.user);
    try {
      const userId = req.user.user_id;

      const dashboardData = await dashboardService.getDashBoardByUser(userId);

      return res.status(200).json({
        message: "Dashboard data retrieved successfully",
        data: dashboardData,
      });
    } catch (err) {
      // Handles user not found error from service
      if (err.message.includes("User with ID")) {
        return res.status(404).json({
          message: err.message,
        });
      }

      return res.status(500).json({
        message: err.message || "Failed to retrieve dashboard data",
      });
    }
  }

  /**
   * Get manager department dashboard
   * @param {Object} req - Express request with params.managerId
   * @param {Object} res - Express response object
   */
  async getManagerDashboard(req, res) {
    try {
      const managerId = req.user.user_id;

      const dashboardData =
        await dashboardService.getDashBoardByManager(managerId);

      return res.status(200).json({
        message: "Manager department dashboard data retrieved successfully",
        data: dashboardData,
      });
    } catch (err) {
      if (
        err.message.includes("not a manager") ||
        err.message.includes("not found") ||
        err.message.includes("department")
      ) {
        return res.status(404).json({ message: err.message });
      }
      return res.status(500).json({
        message: err.message || "Failed to retrieve manager dashboard data",
      });
    }
  }

  /**
   * Get company dashboard for admin (all non-admin employees)
   * @param {Object} req - Express request
   * @param {Object} res - Express response object
   */
  async getAdminDashboard(req, res) {
    try {
      const adminId = req.user.user_id;

      const dashboardData = await dashboardService.getDashBoardByAdmin(adminId);

      return res.status(200).json({
        message: "Company-wide dashboard data retrieved successfully",
        data: dashboardData,
      });
    } catch (err) {
      if (err.message.includes("admin") || err.message.includes("not found")) {
        return res.status(404).json({ message: err.message });
      }
      return res.status(500).json({
        message: err.message || "Failed to retrieve admin dashboard data",
      });
    }
  }

  async getFullDashboard(req, res) {
    try {
      const userId = req.user.user_id;
      const dashboardData = await dashboardService.getFullDashboardData(userId);

      return res.status(200).json({
        message: "Full dashboard data retrieved successfully",
        data: dashboardData,
      });
    } catch (err) {
      return res.status(500).json({
        message: err.message || "Failed to retrieve full dashboard data",
      });
    }
  }
}

export default DashboardController;
