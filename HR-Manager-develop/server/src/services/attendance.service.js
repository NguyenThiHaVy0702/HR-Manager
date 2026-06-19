import AttendanceRepository from "../repositories/attendance.repository.js";
import UserRepository from "../repositories/user.repository.js";
import { getRequiredHours } from "../config/employment.config.js";
import NotificationService from "./notification.service.js";

const attendanceRepository = new AttendanceRepository();
const userRepository = new UserRepository();
const notificationService = new NotificationService();

const formatHM = (decimalHours) => {
  if (decimalHours === null || decimalHours === undefined) return "0h 0m";
  const totalMinutes = Math.max(0, Math.round(decimalHours * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${m}m`;
};

const formatTime = (hms) => (hms ? hms.slice(0, 5) : null);

class AttendanceService {
  /**
   * Resolve the unified status payload + a surface-specific message.
   * @param {{userId:number,date:string,time:string,surface:"auth"|"public"}} args
   * @returns {Promise<{action:"CHECK_IN"|"CHECK_OUT", data:Object, message:string}>}
   */
  async punch({ userId, date, time, surface }) {
    const employment = await userRepository.getEmploymentInfo(userId);
    const employmentType = employment?.employment_type || null;
    const requiredHours = getRequiredHours(employmentType);

    const { action, record } = await attendanceRepository.punch(userId, date, time);

    const workHours = record?.work_hours ? Number(record.work_hours) : null;
    const remainingHours =
      workHours !== null ? Math.max(0, requiredHours - workHours) : requiredHours;
    const completed = workHours !== null && workHours >= requiredHours;

    const data = {
      date: record?.date,
      check_in: record?.check_in || null,
      check_out: record?.check_out || null,
      work_hours: workHours,
      required_hours: requiredHours,
      remaining_hours: Number(remainingHours.toFixed(2)),
      completed,
      employment_type: employmentType,
      status: record?.status || null,
      late_minutes: record?.late_minutes ?? 0,
      early_minutes: record?.early_minutes ?? 0,
    };

    const message =
      surface === "public"
        ? this._publicMessage(action, data)
        : this._authMessage(action, data);

    if (action === "CHECK_IN") {
      try {
        const lateNote =
          data.late_minutes > 0 ? ` — ${data.late_minutes} min late` : "";
        const timeStr = formatTime(data.check_in) || "";
        await notificationService.notify({
          userId,
          title: "Checked in",
          message: `You checked in at ${timeStr}${lateNote}.`,
          type: "attendance",
          link: "/dashboard",
        });
      } catch (notifyErr) {
        console.error(
          "[attendance.punch] notify failed:",
          notifyErr?.message || notifyErr,
        );
      }
    }

    return { action, data, message };
  }

  /**
   * Returns today's enriched view (no punch). Same shape as punch() minus `action`.
   */
  async getMyToday({ userId, date }) {
    const employment = await userRepository.getEmploymentInfo(userId);
    const employmentType = employment?.employment_type || null;
    const requiredHours = getRequiredHours(employmentType);

    const record = await attendanceRepository.findByUserDate(userId, date);

    const workHours = record?.work_hours ? Number(record.work_hours) : null;
    const remainingHours =
      workHours !== null ? Math.max(0, requiredHours - workHours) : requiredHours;
    const completed = workHours !== null && workHours >= requiredHours;

    const data = {
      date,
      check_in: record?.check_in || null,
      check_out: record?.check_out || null,
      work_hours: workHours,
      required_hours: requiredHours,
      remaining_hours: Number(remainingHours.toFixed(2)),
      completed,
      employment_type: employmentType,
      status: record?.status || null,
      late_minutes: record?.late_minutes ?? 0,
      early_minutes: record?.early_minutes ?? 0,
    };

    const message = this._authMessage(record ? (record.check_out ? "CHECK_OUT" : "CHECK_IN") : null, data);
    return { data, message };
  }

  _publicMessage(action, data) {
    if (action === "CHECK_IN") {
      return `Checked in at ${formatTime(data.check_in)}.`;
    }
    if (data.completed) {
      return `Checked out at ${formatTime(data.check_out)}. Workday complete.`;
    }
    return `Checked out at ${formatTime(data.check_out)}. Need ${formatHM(data.remaining_hours)} more.`;
  }

  _authMessage(action, data) {
    if (!action) {
      return "No attendance recorded yet today.";
    }
    const worked = formatHM(data.work_hours);
    const required = formatHM(data.required_hours);
    const typeLabel = data.employment_type || "default";

    if (action === "CHECK_IN") {
      const lateNote =
        data.late_minutes > 0 ? ` Check-in was ${data.late_minutes} min late.` : "";
      return `Checked in at ${formatTime(data.check_in)} (required ${required} for ${typeLabel}).${lateNote}`;
    }

    const lateNote =
      data.late_minutes > 0 ? ` Check-in was ${data.late_minutes} min late.` : "";
    if (data.completed) {
      return `You worked ${worked} today (required ${required} for ${typeLabel}).${lateNote} Workday complete — well done!`;
    }
    return `You worked ${worked} today (required ${required} for ${typeLabel}).${lateNote} ${formatHM(data.remaining_hours)} remaining to complete your shift.`;
  }
}

export default AttendanceService;
