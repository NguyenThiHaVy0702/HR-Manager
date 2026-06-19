import leaveService from "../services/leave.service.js";
import { STATUS_CODES } from "../consts/httpConsts.js";

class LeaveController {
  /**
   * GET /leaves
   * ADMIN → all leaves | MANAGER / EMPLOYEE → own leaves only
   */
  async getLeaves(req, res, next) {
    try {
      const result = await leaveService.getLeaves(req.query, req.user);
      return res.status(STATUS_CODES.OK).json({
        message: "Leave requests retrieved successfully",
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /leaves/balance
   */
  async getBalance(req, res, next) {
    try {
      const balance = await leaveService.getPersonalBalance(req.user.user_id);
      return res.status(STATUS_CODES.OK).json({
        message: "Leave balance retrieved successfully",
        data: balance,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /leaves/:id
   * ADMIN/HR → any | MANAGER → same-dept | EMPLOYEE → own
   */
  async getLeaveById(req, res, next) {
    try {
      const leaveId = parseInt(req.params.id, 10);
      const leave = await leaveService.getLeaveById(leaveId, req.user);
      return res.status(STATUS_CODES.OK).json({
        message: "Leave request retrieved successfully",
        data: leave,
      });
    } catch (error) {
      const msg = error.message || "";
      const code = error.statusCode ||
        (msg.toLowerCase().includes("not found") ? 404 :
         msg.toLowerCase().includes("forbidden") ? 403 : 400);
      if (code !== 500) return res.status(code).json({ message: error.message });
      next(error);
    }
  }

  /**
   * POST /leaves
   * Any authenticated user (ADMIN, MANAGER, EMPLOYEE) may submit a leave.
   * worker_id is always taken from the JWT — no body override.
   */
  async createLeave(req, res, next) {
    try {
      const newLeave = await leaveService.createLeave(req.user, req.body);
      return res.status(STATUS_CODES.CREATED).json({
        message: "Leave request submitted successfully",
        data: newLeave,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /leaves/:id/review
   * ADMIN only — approve or reject.
   */
  async reviewLeave(req, res, next) {
    try {
      const leaveId = parseInt(req.params.id, 10);
      const { status } = req.body;
      await leaveService.reviewLeave(leaveId, status, req.user.user_id, req.user.roles);
      return res.status(STATUS_CODES.OK).json({
        message: `Leave request ${status.toLowerCase()} successfully`,
      });
    } catch (error) {
      const code = error.statusCode || 500;
      if (code !== 500) return res.status(code).json({ message: error.message });
      next(error);
    }
  }

  /**
   * PATCH /leaves/:id
   * EMPLOYEE / MANAGER → edit own PENDING leave (no status change)
   * ADMIN → edit any field except status (use /review for that)
   */
  async updateLeave(req, res, next) {
    try {
      const leaveId = parseInt(req.params.id, 10);
      await leaveService.updateLeave(leaveId, req.user, req.body);
      return res.status(STATUS_CODES.OK).json({
        message: "Leave request updated successfully",
      });
    } catch (error) {
      const code = error.statusCode || 500;
      if (code !== 500) return res.status(code).json({ message: error.message });
      next(error);
    }
  }

  /**
   * DELETE /leaves/:id
   * EMPLOYEE / MANAGER → delete own PENDING leave
   * ADMIN → delete any leave
   */
  async deleteLeave(req, res, next) {
    try {
      const leaveId = parseInt(req.params.id, 10);
      await leaveService.deleteLeave(leaveId, req.user);
      return res.status(STATUS_CODES.OK).json({
        message: "Leave request deleted successfully",
      });
    } catch (error) {
      const code = error.statusCode || 500;
      if (code !== 500) return res.status(code).json({ message: error.message });
      next(error);
    }
  }

  /**
   * PATCH /leaves/:id/undo-review
   * Revert APPROVED/REJECTED → PENDING (only if leave hasn't started)
   * ADMIN → undo all | MANAGER → same-dept employees only
   */
  async undoReview(req, res, next) {
    try {
      const leaveId = parseInt(req.params.id, 10);
      await leaveService.undoReview(leaveId, req.user);
      return res.status(STATUS_CODES.OK).json({
        message: "Leave review undone successfully. Status reverted to PENDING.",
      });
    } catch (error) {
      const code = error.statusCode || 500;
      if (code !== 500) return res.status(code).json({ message: error.message });
      next(error);
    }
  }
}

export default new LeaveController();
