import AttendanceService from "../services/attendance.service.js";
import AttendanceRepository from "../repositories/attendance.repository.js";
import UserRepository from "../repositories/user.repository.js";

const attendanceService = new AttendanceService();
const attendanceRepository = new AttendanceRepository();
const userRepository = new UserRepository();

const hasRole = (user, roleName) =>
    Array.isArray(user?.roles) &&
    user.roles.some((role) => String(role).toUpperCase() === roleName.toUpperCase());

const todayISO = () => new Date().toISOString().slice(0, 10);
const nowTime = () => new Date().toTimeString().slice(0, 8);

class AttendanceController {
    checkIn = async (req, res) => {
        try {
            const userId = req.user.user_id;
            const date = req.body.date || todayISO();
            const time = req.body.check_in || nowTime();

            const result = await attendanceService.punch({
                userId,
                date,
                time,
                surface: "auth",
            });

            const status = result.action === "CHECK_IN" ? 201 : 200;
            return res.status(status).json(result);
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to record attendance"});
        }
    };

    getMyToday = async (req, res) => {
        try {
            const userId = req.user.user_id;
            const date = req.query.date || todayISO();
            const result = await attendanceService.getMyToday({userId, date});
            return res.status(200).json(result);
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to load attendance"});
        }
    };

    listAttendance = async (req, res) => {
        try {
            const isAdmin = hasRole(req.user, "ADMIN") || hasRole(req.user, "HR");
            const isManager = hasRole(req.user, "MANAGER");

            if (!isAdmin && !isManager) {
                return res.status(403).json({message: "Unauthorized"});
            }

            let departmentId = null;
            if (!isAdmin && isManager) {
                const profile = await userRepository.getUserInfo(req.user.user_id);
                if (!profile?.department_id) {
                    return res.status(403).json({
                        message: "Manager has no department assigned",
                    });
                }
                departmentId = profile.department_id;
            }

            const {sortBy, sortOrder, search, status, date, dateFrom, dateTo} = req.query;
            const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
            const page = Math.max(1, parseInt(req.query.page, 10) || 1);

            const result = await attendanceRepository.listPaginated({
                page,
                limit,
                sortBy,
                sortOrder,
                search: search || null,
                status: status || null,
                date: date || null,
                dateFrom: dateFrom || null,
                dateTo: dateTo || null,
                departmentId,
            });

            const summary = await attendanceRepository.getScopedSummary({
                departmentId,
                date: date || null,
                dateFrom: dateFrom || null,
                dateTo: dateTo || null,
            });

            return res.status(200).json({
                data: result.records,
                meta: {
                    ...result.meta,
                    summary,
                    scope: isAdmin ? "all" : "department",
                },
            });
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to list attendance"});
        }
    };

    updateStatus = async (req, res) => {
        try {
            const {userId, date} = req.params;
            const {status, note} = req.body;
            const ok = await attendanceRepository.updateStatus(userId, date, status, note ?? null);
            if (!ok) return res.status(404).json({message: "Record not found"});
            return res.status(200).json({message: "Updated"});
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to update"});
        }
    };
}

export default AttendanceController;
