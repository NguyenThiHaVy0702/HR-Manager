import CalendarRepository from "../repositories/calendar.repository.js";
import UserRepository from "../repositories/user.repository.js";
import NotificationService from "../services/notification.service.js";

const calendarRepository = new CalendarRepository();
const userRepository = new UserRepository();
const notificationService = new NotificationService();

class CalendarHandler {
  createConflictError(message) {
    const err = new Error(message);
    err.httpStatus = 409;
    err.code = "SCHEDULE_CONFLICT";
    return err;
  }

  getRoleFlags(user) {
    const roles = user?.roles || [];
    return {
      isAdmin: roles.includes("ADMIN"),
      isManager: roles.includes("MANAGER") || roles.includes("HR"),
      isEmployee: roles.includes("EMPLOYEE"),
    };
  }

  normalizeEventPayload(eventData, userId, fallbackEvent = null) {
    const nextType =
      eventData.department_id && eventData.type !== "task"
        ? "department"
        : (eventData.type || fallbackEvent?.type);

    let assigned = eventData.assigned_to || fallbackEvent?.assigned_to || null;
    if (nextType === "task" && !assigned) {
      assigned = [userId];
    }
    // Ensure it is an array if not null
    if (assigned && !Array.isArray(assigned)) {
      try {
        assigned = typeof assigned === 'string' ? JSON.parse(assigned) : [assigned];
      } catch (e) {
        assigned = [assigned];
      }
    }

    return {
      ...eventData,
      created_by: fallbackEvent?.created_by || userId,
      assigned_to: assigned,
      category:
        eventData.category ||
        fallbackEvent?.category ||
        (nextType === "task" ? "Personal" : "Meeting"),
      type: nextType,
      department_id: eventData.department_id || fallbackEvent?.department_id || null,
    };
  }

  async validateEventConflicts(payload, user, options = {}) {
    const { excludeEventId = null } = options;
    const { isAdmin, isManager, isEmployee } = this.getRoleFlags(user);

    if (payload.type === "company") {
      const conflicts = await calendarRepository.findCompanyOverlaps(
        payload.start_time,
        payload.end_time,
        excludeEventId,
      );
      if (conflicts.length > 0) {
        throw this.createConflictError(
          "This company schedule overlaps with another company schedule.",
        );
      }
    }

    if (payload.type === "department") {
      const conflicts = await calendarRepository.findDepartmentOverlaps(
        payload.start_time,
        payload.end_time,
        payload.department_id,
        excludeEventId,
      );
      if (conflicts.length > 0) {
        throw this.createConflictError(
          "This department schedule overlaps with another schedule in the same department.",
        );
      }
    }

    if (payload.type === "task") {
      const conflicts = await calendarRepository.findTaskOverlaps(
        payload.start_time,
        payload.end_time,
        payload.assigned_to,
        excludeEventId,
      );
      if (conflicts.length > 0) {
        throw this.createConflictError(
          "This personal schedule overlaps with another personal schedule in the same time range.",
        );
      }
    }

    const isHR = user?.roles?.includes("HR");

    if (isManager && ["department", "task"].includes(payload.type)) {
      // If user is HR, they are only blocked by ADMIN. 
      // If user is regular MANAGER, they are blocked by ADMIN and HR.
      const rolesToBlock = isHR ? ["ADMIN"] : ["ADMIN", "HR"];
      
      const superiorConflicts = await calendarRepository.findCreatorRoleOverlaps(
        payload.start_time,
        payload.end_time,
        rolesToBlock,
        excludeEventId,
      );

      if (superiorConflicts.length > 0) {
        const superiorLabel = isHR ? "Admin" : "Admin or HR";
        throw this.createConflictError(
          `Your schedule overlaps with an existing ${superiorLabel} schedule. Please choose a different time.`,
        );
      }
    }

    if (isEmployee && payload.type === "task") {
      const superiorConflicts = await calendarRepository.findCreatorRoleOverlaps(
        payload.start_time,
        payload.end_time,
        ["ADMIN", "HR", "MANAGER"],
        excludeEventId,
      );
      if (superiorConflicts.length > 0) {
        throw this.createConflictError(
          "Employee cannot create a personal schedule that overlaps with an Admin, HR, or Manager schedule.",
        );
      }
    }

    if (isAdmin) {
      return;
    }
  }

  /**
   * Get all visible events for a user
   */
  async getMyEvents(user) {
    const { user_id, roles } = user;
    
    // Ensure roles is at least an empty array and get a fallback role
    const userRoles = roles || [];
    const primaryRole = userRoles.length > 0 ? userRoles[0] : 'EMPLOYEE';

    // We need department_id for filtering. Let's fetch it if not in token.
    const fullUser = await userRepository.getUserById(user_id);
    const departmentId = fullUser ? fullUser.department_id : null;

    const events = await calendarRepository.getEventsForUser(user_id, primaryRole, departmentId);
    return events;
  }

  /**
   * Create a new event with permission checks
   */
  async createEvent(eventData, user) {
    const { user_id } = user;

    // 1. Time restriction: Prevent scheduling in the past
    if (!eventData.is_completed && new Date(eventData.start_time) < new Date()) {
        throw new Error("Cannot schedule events in the past.");
    }

    const payload = this.normalizeEventPayload(eventData, user_id);
    const { isAdmin } = this.getRoleFlags(user);

    // 2. Role restriction: Only ADMIN can create company events
    if (payload.type === "company" && !isAdmin) {
      throw new Error("Only Administrators can create company-wide events.");
    }

    await this.validateEventConflicts(payload, user);

    const createdId = await calendarRepository.createOne(payload);

    try {
      const recipients = await this.resolveEventRecipients(payload, user_id);
      if (recipients.length) {
        const { title, message } = this.buildEventNotificationCopy(payload);
        await notificationService.notifyMany(recipients, {
          title,
          message,
          type: "calendar",
          link: "/calendar",
        });
      }
    } catch (notifyErr) {
      // Notification failures must never break event creation.
      console.error("[calendar.createEvent] notify failed:", notifyErr?.message || notifyErr);
    }

    return createdId;
  }

  /**
   * Build the recipient list for an event, deduped and with the creator removed.
   * - personal: nobody
   * - task:     payload.assigned_to (JSON array of user_ids)
   * - department: every user in that department
   * - company:  every user matching target_role (or every user if target_role is ALL)
   */
  async resolveEventRecipients(payload, creatorUserId) {
    const ids = new Set();

    if (payload.type === "task" && Array.isArray(payload.assigned_to)) {
      for (const id of payload.assigned_to) ids.add(Number(id));
    }

    if (payload.type === "department" && payload.department_id) {
      const deptIds = await userRepository.getUsersByDepartment(payload.department_id);
      for (const id of deptIds) ids.add(Number(id));
    }

    if (payload.type === "company") {
      const role = payload.target_role || "ALL";
      const roleIds = role === "ALL"
        ? await userRepository.getAllNonAdminUserIds()
        : await userRepository.getUsersByRole(role);
      for (const id of roleIds) ids.add(Number(id));
    }

    ids.delete(Number(creatorUserId));
    return [...ids].filter((id) => Number.isFinite(id) && id > 0);
  }

  buildEventNotificationCopy(payload) {
    const start = payload.start_time
      ? new Date(payload.start_time).toLocaleString()
      : null;
    const when = start ? ` on ${start}` : "";

    switch (payload.type) {
      case "task":
        return {
          title: "New Task Assigned",
          message: `You have been assigned to: ${payload.title}${when}`,
        };
      case "department":
        return {
          title: "New Department Event",
          message: `${payload.title}${when}`,
        };
      case "company":
        return {
          title: "New Company Event",
          message: `${payload.title}${when}`,
        };
      default:
        return {
          title: "New Event",
          message: `${payload.title}${when}`,
        };
    }
  }

  async getEventById(eventId) {
    return await calendarRepository.getById(eventId);
  }

  /**
   * Update an existing event with permission and notification logic
   */
  async updateEvent(eventId, eventData, user, existingEvent = null) {
    const { roles, user_id } = user;
    const isAdmin = roles.includes('ADMIN');
    const targetEvent = existingEvent || await calendarRepository.getById(eventId);
    if (!targetEvent) throw new Error("Event not found");

    // 1. Time restriction (Only future events can be edited)
    if (new Date(targetEvent.start_time) < new Date()) {
      throw new Error("Cannot edit events that have already started or passed.");
    }

    // Role-based field restrictions for non-admins
    const payload = { ...eventData };

    // Normalize foreign keys to null if empty
    if ('department_id' in payload) {
      payload.department_id = payload.department_id || null;
    }
    if ('assigned_to' in payload) {
      payload.assigned_to = payload.assigned_to || null;
    }

    const nextPayload = this.normalizeEventPayload(
      {
        ...targetEvent,
        ...payload,
        start_time: payload.start_time || targetEvent.start_time,
        end_time: payload.end_time || targetEvent.end_time,
      },
      user_id,
      targetEvent,
    );

    await this.validateEventConflicts(nextPayload, user, { excludeEventId: eventId });
    
    // Non-admins can't change type to 'company'
    if (payload.type === 'company' && !isAdmin) {
      delete payload.type; 
    }

    const updated = await calendarRepository.updateOne(eventId, payload);

    if (updated) {
      // Notification logic
      const eventTitle = payload.title || targetEvent.title;
      
      // Notify assigned users if 'assigned_to' changed
      // Comparison of arrays is tricky, let's just notify new ones or all if changed
      const oldAssigned = Array.isArray(targetEvent.assigned_to) ? targetEvent.assigned_to : [];
      const newAssigned = Array.isArray(payload.assigned_to) ? payload.assigned_to : [];
      
      const added = newAssigned.filter(id => !oldAssigned.includes(id));

      if (added.length > 0) {
        for (const targetId of added) {
          if (Number(targetId) === Number(user_id)) continue;
          await notificationService.notify({
            userId: targetId,
            title: "New Task Assigned",
            message: `You have been assigned to: ${eventTitle}`,
            type: "calendar",
            link: "/calendar",
          });
        }
      }

      // Notify department if 'department_id' changed or is newly set
      if (payload.department_id && payload.department_id !== targetEvent.department_id) {
        const deptUsers = await userRepository.getUsersByDepartment(payload.department_id);
        for (const targetUserId of deptUsers) {
          if (targetUserId === user_id) continue; // Don't notify self
          await notificationService.notify({
            userId: targetUserId,
            title: "Department Event Updated",
            message: `A new event for your department has been scheduled: ${eventTitle}`,
            type: "calendar",
            link: "/calendar",
          });
        }
      }
    }

    return updated;
  }

  async deleteEvent(eventId, existingEvent = null) {
    const targetEvent = existingEvent || await calendarRepository.getById(eventId);
    if (!targetEvent) throw new Error("Event not found");

    // Removed the restriction that prevented deleting past events
    return await calendarRepository.deleteOne(eventId);
  }

  /**
   * Toggle task completion
   */
  async toggleTask(eventId, isCompleted, user) {
    return await calendarRepository.toggleTaskCompletion(eventId, user.user_id, isCompleted);
  }
}

export default CalendarHandler;
