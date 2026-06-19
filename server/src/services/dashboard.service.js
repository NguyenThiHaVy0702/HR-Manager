import AttendanceRepository from "../repositories/attendance.repository.js";
import LeaveBalanceRepository from "../repositories/leave_balance.repository.js";
import ProjectRepository from "../repositories/project.repository.js";
import UserRepository from "../repositories/user.repository.js";
import TaskRepository from "../repositories/task.repository.js";
import TaskProgressRepository from "../repositories/task_progress.repository.js";
import DashboardRepository from "../repositories/dashboard.repository.js";
import { formatDateFull, formatTime12hr } from "../utils/date_format.utils.js";

/**
 * Dashboard service handling user dashboard data aggregation
 */
class DashboardService {
  constructor() {
    this.attendanceRepo = new AttendanceRepository();
    this.leaveRepo = new LeaveBalanceRepository();
    this.projectRepo = new ProjectRepository();
    this.userRepo = new UserRepository();
    this.taskRepo = new TaskRepository();
    this.taskProgressRepo = new TaskProgressRepository();
    this.dashboardRepo = new DashboardRepository();
  }

  /**
   * Get dashboard data for user
   * @param {number} userId
   * @returns {Promise<Object>} Dashboard data
   */
  async getDashBoardByUser(userId) {
    if (!userId) throw new Error(`User with ID ${userId} not found`);

    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      .toISOString()
      .split("T")[0];
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
      .toISOString()
      .split("T")[0];

    const userNameRaw = await this.userRepo.getNameById(userId);
    if (!userNameRaw?.name) {
      throw new Error(`User with ID ${userId} not found`);
    }
    const userName = String(userNameRaw.name).split(" ")[0];

    const todayAttendance = (await this.attendanceRepo.findByUserDate(
      userId,
      today,
    )) || { check_in: null, check_out: null, status: "ABSENT" };

    const shiftStatus = {
      checkedIn: !!todayAttendance.check_in,
      checkedOut: !!todayAttendance.check_out,
      checkInTime: formatTime12hr(todayAttendance.check_in),
      checkOutTime: formatTime12hr(todayAttendance.check_out),
      status: todayAttendance.status,
    };

    const summary30 = await this.attendanceRepo.getAttendanceSummary(
      userId,
      thirtyDaysAgo,
      today,
    );
    const attendanceRate = Math.round(
      (summary30?.present_days / (summary30?.total_days || 1)) * 100,
    );

    const summaryLastMonth = await this.attendanceRepo.getAttendanceSummary(
      userId,
      lastMonthStart,
      lastMonthEnd,
    );
    const lastMonthRate = Math.round(
      (summaryLastMonth?.present_days / (summaryLastMonth?.total_days || 1)) *
        100,
    );
    const rawAttendanceChange = attendanceRate - lastMonthRate;
    const attendanceChange =
      rawAttendanceChange > 0
        ? `+${rawAttendanceChange}`
        : rawAttendanceChange.toString();

    const totalProjects = await this.projectRepo.countUserProjects(userId);
    const leaveRemain = Number(
      (await this.leaveRepo.getLeaveRemain(userId)) || 0,
    ).toFixed(1);

    const remainTask = Number((await this.taskRepo.getRemainTask(userId)) || 0);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split("T")[0];
    const monthEnd = today;

    const eightWeeksAgo = new Date(now.getTime() - 56 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];

    const [attendanceScore, taskScore, progressScore, taskCompletionHistory] =
      await Promise.all([
        this.attendanceRepo.getAttendanceScore(userId, monthStart, monthEnd),
        this.taskRepo.getTaskCompletionScore(userId, monthStart, monthEnd),
        this.taskProgressRepo.getProgressScore(userId, monthStart, monthEnd),
        this.taskRepo.getTaskCompletionHistory(userId, eightWeeksAgo, today),
      ]);

    const performanceRate = Math.round(
      attendanceScore * 0.2 + taskScore * 0.4 + progressScore * 0.4,
    );

    return {
      userName,
      leaveRemain,
      remainTask,
      performanceRate,
      taskCompletionHistory,
      currentDate: formatDateFull(now),
      shiftStatus,
      attendanceRate,
      attendanceChange,
      totalProjects,
    };
  }

  async getDashBoardByManager(managerId) {
    const manager = await this.userRepo.getUserDepartment(managerId);
    if (!manager) throw new Error("Manager not found");
    if (!manager.department_id)
      throw new Error("Manager not assigned to department");

    const members = await this.userRepo.getUsersByDepartment(
      manager.department_id,
    );
    if (members.length === 0) throw new Error("No team members in department");

    const memberIds = members;
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    const todayProductivityRate = await this._getTodayProductivityRate(
      memberIds,
      todayStr,
    );
    const attendanceHistory = await this._getAttendanceHistory(memberIds, now);
    const productivityHistory =
      await this._getWeeklyProductivityHistory(memberIds);

    return {
      managerName: manager.name,
      departmentName: manager.department_name || "Unknown",
      totalMembers: members.length,
      todayProductivityRate,
      attendanceHistoryLast7Days: attendanceHistory,
      weeklyProductivityHistoryLast5Days: productivityHistory,
    };
  }

  async getDashBoardByAdmin(adminId) {
    const admin = await this.userRepo.getUserInfo(adminId);
    if (
      !admin ||
      !Array.isArray(admin.roles) ||
      !admin.roles.some((role) => role.trim().toUpperCase() === "ADMIN")
    ) {
      throw new Error("Admin not found or unauthorized");
    }

    const memberIds = await this.userRepo.getAllNonAdminUserIds();
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    const todayProductivityRate = await this._getTodayProductivityRate(
      memberIds,
      todayStr,
    );
    const attendanceHistory = await this._getAttendanceHistory(memberIds, now);
    const productivityHistory =
      await this._getWeeklyProductivityHistory(memberIds);

    return {
      adminName: admin.name,
      scope: "company",
      totalMembers: memberIds.length,
      todayProductivityRate,
      attendanceHistoryLast7Days: attendanceHistory,
      weeklyProductivityHistoryLast5Days: productivityHistory,
    };
  }

  // ─── Private Helpers ────────────────────────────────────────────────────────

  /**
   * Fetches attendance records for a list of member IDs on a given date.
   * @param {number[]} memberIds
   * @param {string} dateStr - YYYY-MM-DD
   * @returns {Promise<Object[]>}
   */
  async _getAttendanceRecords(memberIds, dateStr) {
    return Promise.all(
      memberIds.map((id) => this.attendanceRepo.findByUserDate(id, dateStr)),
    );
  }

  /**
   * Calculates today's productivity rate (0 on weekends).
   * @param {number[]} memberIds
   * @param {string} todayStr - YYYY-MM-DD
   * @returns {Promise<number>} percentage 0–100
   */
  async _getTodayProductivityRate(memberIds, todayStr) {
    if (!this.isWeekday(todayStr)) return 0;

    const records = await this._getAttendanceRecords(memberIds, todayStr);
    const totalHours = records.reduce(
      (sum, att) => sum + parseFloat(att?.work_hours || 0),
      0,
    );
    return Math.round((totalHours / (memberIds.length * 8)) * 100);
  }

  /**
   * Builds attendance rate history for the last 7 weekdays.
   * @param {number[]} memberIds
   * @param {Date} now
   * @returns {Promise<{date: string, rate: number}[]>}
   */
  async _getAttendanceHistory(memberIds, now) {
    const last7Days = this._getRecentWeekdays(7, now);
    return Promise.all(
      last7Days.map(async (dateStr) => {
        const records = await this._getAttendanceRecords(memberIds, dateStr);
        const present = records.filter((att) => att?.check_in).length;
        return {
          date: dateStr,
          rate: Math.round((present / memberIds.length) * 100),
        };
      }),
    );
  }

  /**
   * Builds productivity rate history for the current Mon–Fri week.
   * @param {number[]} memberIds
   * @returns {Promise<{date: string, rate: number}[]>}
   */
  async _getWeeklyProductivityHistory(memberIds) {
    return Promise.all(
      this.getCurrentWeekDays().map(async ({ date: dateStr }) => {
        const records = await this._getAttendanceRecords(memberIds, dateStr);
        const totalHours = records.reduce(
          (sum, att) => sum + parseFloat(att?.work_hours || 0),
          0,
        );
        return {
          date: dateStr,
          rate: Math.round((totalHours / (memberIds.length * 8)) * 100),
        };
      }),
    );
  }

  /**
   * Returns the last N weekday date strings (oldest → newest).
   * @param {number} n
   * @param {Date} now
   * @returns {string[]}
   */
  _getRecentWeekdays(n, now) {
    const days = [];
    const date = new Date(now);
    date.setHours(23, 59, 59, 999);
    while (days.length < n) {
      date.setDate(date.getDate() - 1);
      const dateStr = date.toISOString().split("T")[0];
      if (this.isWeekday(dateStr)) days.push(dateStr);
    }
    return days.reverse();
  }

  isWeekday(dateStr) {
    const day = new Date(dateStr + "T00:00:00").getDay();
    return day >= 1 && day <= 5;
  }

  getCurrentWeekDays() {
    const now = new Date();
    let day = now.getDay();
    if (day === 0) day = 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - (day - 1));
    monday.setHours(0, 0, 0, 0);

    return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(
      (weekday, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        return { weekday, date: d.toISOString().split("T")[0] };
      },
    );
  }

  async getFullDashboardData(userId) {
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];

    // Get user info and role
    const userInfo = await this.userRepo.getUserInfo(userId);
    const roles = userInfo?.roles || [];
    const deptId = userInfo?.department_id;
    const isAdmin = roles.includes("ADMIN") || roles.includes("HR");
    const isManager = roles.includes("MANAGER");

    let totalEmployees = 0;
    let attendanceRate = 0;
    let pendingLeaves = 0;
    let approvedLeaves = 0;
    let jobApplicantsOrTasks = 0;
    let employmentStatus = { fullTime: 0, partTime: 0, freelance: 0, internship: 0 };
    let attendanceReport = [];
    let leaveBalance = null;

    // Determine scope for queries
    let scope = isAdmin ? "company" : (isManager ? "department" : "personal");

    if (isAdmin) {
      // Company-level data using dashboard repository
      totalEmployees = await this.dashboardRepo.getTotalEmployees();
      const leaveStats = await this.dashboardRepo.getCompanyLeaveStats();
      pendingLeaves = leaveStats.pending;
      approvedLeaves = leaveStats.approved;
      const todayPresent = await this.dashboardRepo.getTodayAttendanceCount();
      attendanceRate = totalEmployees > 0 ? Math.round((todayPresent / totalEmployees) * 100) : 0;
      jobApplicantsOrTasks = await this.dashboardRepo.getTotalJobApplicants();
      employmentStatus = await this.dashboardRepo.getCompanyEmploymentStatus();
      attendanceReport = await this.dashboardRepo.getAttendanceReport(totalEmployees);
    } else if (isManager && deptId) {
      // Department-level data using dashboard repository
      totalEmployees = await this.dashboardRepo.getTotalEmployeesByDepartment(deptId);
      const leaveStats = await this.dashboardRepo.getDepartmentLeaveStats(deptId);
      pendingLeaves = leaveStats.pending;
      approvedLeaves = leaveStats.approved;
      const todayPresent = await this.dashboardRepo.getTodayAttendanceCountByDepartment(deptId);
      attendanceRate = totalEmployees > 0 ? Math.round((todayPresent / totalEmployees) * 100) : 0;
      jobApplicantsOrTasks = await this.dashboardRepo.getJobApplicantsByDepartment(deptId);
      employmentStatus = await this.dashboardRepo.getDepartmentEmploymentStatus(deptId);
      attendanceReport = await this.dashboardRepo.getAttendanceReport(totalEmployees, deptId);
    } else {
      // Personal/Employee data
      leaveBalance = await this.leaveRepo.getFullBalance(userId);
      totalEmployees = Number(leaveBalance?.available_days || 0);

      // My Attendance (Personal Rate this month)
      const summaryMonth = await this.attendanceRepo.getAttendanceSummary(userId, monthStart, today);
      attendanceRate = Math.round((summaryMonth?.present_days / (summaryMonth?.total_days || 1)) * 100);

      const leaveStats = await this.dashboardRepo.getEmployeeLeaveStats(userId);
      pendingLeaves = leaveStats.pending;
      approvedLeaves = leaveStats.approved;

      // My Pending Tasks
      jobApplicantsOrTasks = await this.dashboardRepo.getPendingPersonalTasks(userId);

      // Personal Progress
      const taskProgress = await this.dashboardRepo.getPersonalTaskProgress(userId);
      employmentStatus = {
        fullTime: taskProgress.completed,
        partTime: taskProgress.total - taskProgress.completed,
        freelance: 0,
        internship: 0,
        isPersonal: true
      };

      // Personal Attendance Heatmap
      attendanceReport = await this.dashboardRepo.getAttendanceReport(1, null, userId);
    }

// Shared queries using dashboard repository
    const schedules = await this.dashboardRepo.getTodaySchedules(userId, deptId);
    const attendanceList = await this.dashboardRepo.getAttendanceList(today, scope, deptId, userId);
    const tasks = await this.dashboardRepo.getPersonalTasks(userId);

    // Calculate attendance change comparing current week vs previous week
    const previousWeekReport = await this.dashboardRepo.getAttendanceReportPreviousWeek(totalEmployees, deptId, userId);
    const currentWeekAvg = attendanceReport.length > 0 
      ? Math.round(attendanceReport.reduce((sum, d) => sum + d.present, 0) / attendanceReport.length) 
      : 0;
    const previousWeekAvg = previousWeekReport.length > 0 
      ? Math.round(previousWeekReport.reduce((sum, d) => sum + d.present, 0) / previousWeekReport.length) 
      : 0;
    const attendanceChange = currentWeekAvg - previousWeekAvg;
    const attendanceChangeFormatted = attendanceChange > 0 
      ? `+${attendanceChange}%` 
      : `${attendanceChange}%`;

    const personalLeaveBalance =
      !isAdmin && !isManager
        ? {
            total_days: Number(leaveBalance?.total_days || 0),
            used_days: Number(leaveBalance?.used_days || 0),
            available_days: Number(leaveBalance?.available_days || 0),
            year: leaveBalance?.year,
          }
        : undefined;

    return {
      role: isAdmin ? "ADMIN" : (isManager ? "MANAGER" : "EMPLOYEE"),
      summary: {
        totalEmployees,
        leaveBalance: personalLeaveBalance,
        attendanceRate,
        leaveRequests: { pending: pendingLeaves, approved: approvedLeaves },
        jobApplicants: jobApplicantsOrTasks,
      },
      schedules,
      attendanceList,
      tasks,
      attendanceReport,
      attendanceChange: attendanceChangeFormatted,
      employmentStatus,
      // employeeSatisfaction: { score: 73, breakdown: { compensation: 4.5, workCulture: 4.3, workLifeBalance: 4.1, careerGrowth: 3.8 } },
      recentActivities: [
        { id: 1, user: 'Mia Torres', action: 'approved 2 pending leave requests', time: '10:52 AM', date: '19 June 2035' },
        { id: 2, user: 'Ethan Ray', action: 'updated the emergency contact details', time: '09:40 AM', date: '19 June 2035' }
      ]
    };
  }

}

export default DashboardService;
