import LeaveRepository from "../repositories/leave.repository.js";
import UserRepository from "../repositories/user.repository.js";
import LeaveBalanceRepository from "../repositories/leave_balance.repository.js";
import NotificationService from "./notification.service.js";

const leaveRepository = new LeaveRepository();
const userRepository = new UserRepository();
const leaveBalanceRepository = new LeaveBalanceRepository();
const notificationService = new NotificationService();

// Recipient chain by submitter role. Each step is [role, departmentScoped].
// Iteration stops at the first step that yields at least one recipient, so a
// dept with no MANAGER falls through to HR/ADMIN/SUPER_ADMIN.
const REVIEWER_CHAIN = {
  EMPLOYEE: [
    ["MANAGER", true],
    ["HR", true],
    ["ADMIN", false],
    ["SUPER_ADMIN", false],
  ],
  MANAGER: [
    ["HR", true],
    ["ADMIN", false],
    ["SUPER_ADMIN", false],
  ],
  HR: [
    ["ADMIN", false],
    ["SUPER_ADMIN", false],
  ],
};

function formatLeaveDateRange(startDate, endDate) {
  const start = startDate ? String(startDate).slice(0, 10) : "";
  const end = endDate ? String(endDate).slice(0, 10) : start;
  return start === end ? start : `${start} → ${end}`;
}

class LeaveService {
  /**
   * Helper: Calculate number of leave days between two dates (inclusive).
   * Business rule (per product requirement): Same-day leave counts as 1 day;
   * range is inclusive (e.g. 2→3 counts as 2 days).
   */
  calculateLeaveDays(startDate, endDate) {
    const parseDate = (dStr) => {
      if (!dStr) return new Date(NaN);
      if (typeof dStr !== "string") return new Date(dStr);
      // Robust parsing for YYYY-MM-DD to avoid timezone shifts
      const parts = dStr.split("-");
      if (parts.length !== 3) return new Date(dStr);
      return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    };

    const start = parseDate(startDate);
    const end = parseDate(endDate || startDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;

    // Normalize time to midnight to avoid time-of-day edge cases
    const normalizedStart = new Date(start);
    normalizedStart.setHours(0, 0, 0, 0);
    const normalizedEnd = new Date(end);
    normalizedEnd.setHours(0, 0, 0, 0);

    const diffMs = normalizedEnd.getTime() - normalizedStart.getTime();
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
    return diffDays >= 0 ? diffDays + 1 : 0;
  }

  /**
   * Get list of leaves.
   * @param {Object} query       - Pagination / filter query from req.query
   * @param {Object} requestUser - Authenticated user (from req.user)
   */
  async getLeaves(query, requestUser) {
    const roles = (requestUser.roles || []).map((r) =>
      (typeof r === "string" ? r : r.name || r.role || "").toUpperCase()
    );

    const isAdmin = roles.includes("ADMIN");
    const isManager = roles.includes("MANAGER") || roles.includes("HR");

    if (isAdmin) {
      return leaveRepository.getLeaveList(query);
    }

    if (isManager) {
      const user = await userRepository.getUserInfo(requestUser.user_id);
      return leaveRepository.getLeaveList(query, null, user?.department_id);
    }

    // Default: EMPLOYEE sees own only
    return leaveRepository.getLeaveList(query, requestUser.user_id);
  }

  /**
   * Get a single leave by ID.
   * RBAC:
   *  ADMIN, HR → any leave
   *  MANAGER   → same-department only
   *  EMPLOYEE  → own only
   */
  async getLeaveById(id, requestUser) {
    const roles = (requestUser.roles || []).map((r) =>
      (typeof r === "string" ? r : r.name || r.role || "").toUpperCase()
    );
    const isAdmin = roles.includes("ADMIN");
    const isHR    = roles.includes("HR");
    const isManager = roles.includes("MANAGER");

    const leave = await leaveRepository.findLeaveById(id);
    if (!leave) {
      throw Object.assign(new Error("Leave request not found"), { statusCode: 404 });
    }

    if (isAdmin || isHR) {
      return leave;
    }

    if (isManager) {
      const manager = await userRepository.getUserInfo(requestUser.user_id);
      if (leave.worker_department_id !== manager.department_id) {
        throw Object.assign(new Error("Forbidden"), { statusCode: 403 });
      }
      return leave;
    }

    // EMPLOYEE — own only
    if (leave.worker_id !== requestUser.user_id) {
      throw Object.assign(new Error("Forbidden"), { statusCode: 403 });
    }
    return leave;
  }

  /**
   * Get personal leave balance for current user
   */
  async getPersonalBalance(userId) {
    return await leaveBalanceRepository.getFullBalance(userId);
  }

  /**
   * Submit a new leave request.
   * Includes balance validation.
   */
  async createLeave(requestUser, body) {
    const roles = (requestUser.roles || []).map((r) =>
      (typeof r === "string" ? r : r.name || r.role || "").toUpperCase()
    );
    const isAdmin = roles.includes("ADMIN");

    if (isAdmin) {
      throw Object.assign(new Error("Administrators are not allowed to submit leave requests."), { statusCode: 403 });
    }

    const { start_date, end_date, leave_type, reason } = body;
    
    if (!start_date || !end_date) {
      throw Object.assign(new Error("Start date and end date are required"), { statusCode: 400 });
    }

    const leaveDays = this.calculateLeaveDays(start_date, end_date);
    if (leaveDays <= 0) {
      throw Object.assign(new Error("Invalid date range"), { statusCode: 400 });
    }

    // Check for overlapping leaves
    const overlap = await leaveRepository.findOverlappingLeave(requestUser.user_id, start_date, end_date);
    if (overlap) {
      throw Object.assign(
        new Error("You already have a pending or approved leave request during this period."),
        { statusCode: 400 }
      );
    }

    // Employee/Manager/HR cannot submit leaves in the past.
    const isAdminPastCheck = roles.includes("ADMIN");
    const isManagerOrHR = roles.includes("MANAGER") || roles.includes("HR");
    const isEmployee = roles.includes("EMPLOYEE");
    if (!isAdminPastCheck && (isManagerOrHR || isEmployee)) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const leaveStart = new Date(start_date);
      leaveStart.setHours(0, 0, 0, 0);
      const leaveEnd = new Date(end_date || start_date);
      leaveEnd.setHours(0, 0, 0, 0);
      if (leaveStart < today || leaveEnd < today) {
        throw Object.assign(
          new Error("Past dates are not allowed when submitting leave."),
          { statusCode: 400 },
        );
      }
    }

    // Check balance
    const availableTotal = await leaveBalanceRepository.getLeaveRemain(requestUser.user_id);
    if (availableTotal < leaveDays) {
      throw Object.assign(
        new Error(`Insufficient leave balance. You have ${availableTotal} days remaining, but requested ${leaveDays} days.`),
        { statusCode: 400 }
      );
    }

    const leaveData = {
      worker_id: requestUser.user_id,
      leave_type: (leave_type || "ANNUAL").toUpperCase(),
      reason: reason || null,
      start_date,
      end_date,
      status: "PENDING",
    };

    const created = await leaveRepository.create(leaveData);

    try {
      await this._notifyReviewers(requestUser.user_id, roles, leaveData);
    } catch (notifyErr) {
      console.error(
        "[leave.createLeave] notify reviewers failed:",
        notifyErr?.message || notifyErr,
      );
    }

    return created;
  }

  /**
   * Resolve and notify the next-up reviewers for a newly created leave.
   * Walks the role chain (next role up, with fallback if that role is empty)
   * and notifies the first non-empty group.
   */
  async _notifyReviewers(submitterId, normalizedRoles, leaveData) {
    const submitter = await userRepository.getUserInfo(submitterId);
    if (!submitter) return;

    let chainKey = "EMPLOYEE";
    if (normalizedRoles.includes("HR")) chainKey = "HR";
    else if (normalizedRoles.includes("MANAGER")) chainKey = "MANAGER";

    const chain = REVIEWER_CHAIN[chainKey] || [];

    let recipients = [];
    for (const [roleName, deptScoped] of chain) {
      const ids = deptScoped
        ? await userRepository.getUsersByRoleAndDepartment(
            roleName,
            submitter.department_id,
          )
        : await userRepository.getUsersByRole(roleName);
      const filtered = (ids || []).filter((id) => id !== submitterId);
      if (filtered.length > 0) {
        recipients = filtered;
        break;
      }
    }

    if (recipients.length === 0) return;

    const range = formatLeaveDateRange(leaveData.start_date, leaveData.end_date);
    const message = `${submitter.name} requested ${leaveData.leave_type} leave (${range}).`;

    await notificationService.notifyMany(recipients, {
      title: "New leave request",
      message,
      type: "leave",
      link: "/leaves",
    });
  }

  /**
   * Approve or reject a leave request.
   * Includes balance deduction upon approval.
   */
  async reviewLeave(leaveId, status, reviewerId, userRoles) {
    const roles = (userRoles || []).map((r) =>
      (typeof r === "string" ? r : r.name || r.role || "").toUpperCase()
    );
    const isAdmin = roles.includes("ADMIN");
    const isManager = roles.includes("MANAGER") || roles.includes("HR");

    const leave = await leaveRepository.findLeaveById(leaveId);
    if (!leave) throw Object.assign(new Error("Leave request not found"), { statusCode: 404 });

    if (leave.status !== "PENDING") {
      throw Object.assign(
        new Error("Only PENDING leave requests can be reviewed"),
        { statusCode: 400 }
      );
    }

    // Manager department check
    if (!isAdmin && isManager) {
      if (leave.worker_id === reviewerId) {
        throw Object.assign(new Error("Managers cannot approve their own leave requests"), { statusCode: 403 });
      }
      
      const manager = await userRepository.getUserInfo(reviewerId);
      const requester = await userRepository.getUserInfo(leave.worker_id);
      const requesterRoles = (requester.roles || []).map(r => r.toUpperCase());

      // Rule: Manager's/HR's leave must be approved by Admin
      if (requesterRoles.includes("MANAGER") || requesterRoles.includes("HR") || requesterRoles.includes("ADMIN")) {
        throw Object.assign(new Error("Leave requests from Managers or HR/Admins must be reviewed by an Administrator"), { statusCode: 403 });
      }

      if (!manager.department_id || manager.department_id !== requester.department_id) {
        throw Object.assign(new Error("You can only review requests from your own department"), { statusCode: 403 });
      }
    }

    // Deduct balance if APPROVED
    if (status === "APPROVED") {
      const leaveDays = this.calculateLeaveDays(leave.start_date, leave.end_date);
      
      // Secondary check during approval just in case
      const availableTotal = await leaveBalanceRepository.getLeaveRemain(leave.worker_id);
      if (availableTotal < leaveDays) {
        throw Object.assign(
          new Error(`Cannot approve: User has insufficient balance (${availableTotal} days left, needs ${leaveDays}).`),
          { statusCode: 400 }
        );
      }

      const balanceUpdated = await leaveBalanceRepository.deductBalance(leave.worker_id, leaveDays);
      if (!balanceUpdated) {
        throw Object.assign(new Error("Failed to update leave balance"), { statusCode: 500 });
      }
    }

    const updated = await leaveRepository.updateLeave(leaveId, {
      status,
      approve_by: reviewerId,
    });

    if (!updated) throw Object.assign(new Error("Update failed"), { statusCode: 500 });

    try {
      const range = formatLeaveDateRange(leave.start_date, leave.end_date);
      const isApproved = status === "APPROVED";
      await notificationService.notify({
        userId: leave.worker_id,
        title: isApproved ? "Leave approved" : "Leave rejected",
        message: `Your ${leave.leave_type} leave (${range}) was ${isApproved ? "approved" : "rejected"}.`,
        type: "leave",
        link: "/leaves",
      });
    } catch (notifyErr) {
      console.error(
        "[leave.reviewLeave] notify worker failed:",
        notifyErr?.message || notifyErr,
      );
    }

    return true;
  }

  /**
   * Update own leave (non-status fields).
   */
  async updateLeave(leaveId, requestUser, body) {
    const roles = (requestUser.roles || []).map((r) =>
      (typeof r === "string" ? r : r.name || r.role || "").toUpperCase()
    );
    const isAdmin = roles.includes("ADMIN");

    const leave = await leaveRepository.findLeaveById(leaveId);
    if (!leave) throw Object.assign(new Error("Leave request not found"), { statusCode: 404 });

    if (!isAdmin) {
      if (leave.worker_id !== requestUser.user_id) {
        throw Object.assign(new Error("You can only edit your own leave requests"), { statusCode: 403 });
      }
      if (leave.status !== "PENDING") {
        throw Object.assign(new Error("Only PENDING leaves can be modified"), { statusCode: 400 });
      }
    }

    const updated = await leaveRepository.updateLeave(leaveId, {
      reason: body.reason,
      leave_type: body.leave_type?.toUpperCase(),
      start_date: body.start_date,
      end_date: body.end_date,
    });

    if (!updated) throw Object.assign(new Error("Nothing was updated"), { statusCode: 400 });
    return true;
  }

  /**
   * Delete own leave.
   */
  async deleteLeave(leaveId, requestUser) {
    const roles = (requestUser.roles || []).map((r) =>
      (typeof r === "string" ? r : r.name || r.role || "").toUpperCase()
    );
    const isAdmin = roles.includes("ADMIN");

    const leave = await leaveRepository.findLeaveById(leaveId);
    if (!leave) throw Object.assign(new Error("Leave request not found"), { statusCode: 404 });

    if (!isAdmin) {
      if (leave.worker_id !== requestUser.user_id) {
        throw Object.assign(new Error("You can only delete your own leave requests"), { statusCode: 403 });
      }
      if (leave.status !== "PENDING") {
        throw Object.assign(new Error("Only PENDING leaves can be deleted"), { statusCode: 400 });
      }
    }

    const deleted = await leaveRepository.deleteLeave(leaveId);
    if (!deleted) throw Object.assign(new Error("Delete failed"), { statusCode: 500 });
    return true;
  }

  /**
   * Undo a previously reviewed leave (APPROVED / REJECTED → PENDING).
   * Only allowed if the leave has not started yet.
   * RBAC rules mirror reviewLeave.
   */
  async undoReview(leaveId, requestUser) {
    const roles = (requestUser.roles || []).map((r) =>
      (typeof r === "string" ? r : r.name || r.role || "").toUpperCase()
    );
    const isAdmin = roles.includes("ADMIN");
    const isManager = roles.includes("MANAGER");

    const leave = await leaveRepository.findLeaveById(leaveId);
    if (!leave) throw Object.assign(new Error("Leave request not found"), { statusCode: 404 });

    // Only APPROVED or REJECTED can be undone
    if (leave.status === "PENDING") {
      throw Object.assign(new Error("This leave request is already PENDING"), { statusCode: 400 });
    }

    // Must be before the leave start date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const leaveStart = new Date(leave.start_date);
    leaveStart.setHours(0, 0, 0, 0);
    if (leaveStart <= today) {
      throw Object.assign(
        new Error("Cannot undo: the leave period has already started or passed"),
        { statusCode: 400 }
      );
    }

    // Manager department check (same rules as reviewLeave)
    if (!isAdmin && isManager) {
      const manager = await userRepository.getUserInfo(requestUser.user_id);
      const requester = await userRepository.getUserInfo(leave.worker_id);
      const requesterRoles = (requester.roles || []).map(r => r.toUpperCase());

      if (requesterRoles.includes("MANAGER") || requesterRoles.includes("HR") || requesterRoles.includes("ADMIN")) {
        throw Object.assign(new Error("Only an Administrator can undo reviews for Managers, HR or Admins"), { statusCode: 403 });
      }

      if (!manager.department_id || manager.department_id !== requester.department_id) {
        throw Object.assign(new Error("You can only undo reviews for employees in your own department"), { statusCode: 403 });
      }
    }

    // If it was APPROVED, we need to refund the balance
    if (leave.status === "APPROVED") {
      const leaveDays = this.calculateLeaveDays(leave.start_date, leave.end_date);
      await leaveBalanceRepository.deductBalance(leave.worker_id, -leaveDays);
    }

    // Revert to PENDING
    const updated = await leaveRepository.updateLeave(leaveId, {
      status: "PENDING",
      approve_by: null,
    });

    if (!updated) throw Object.assign(new Error("Undo failed"), { statusCode: 500 });
    return true;
  }
}

export default new LeaveService();
