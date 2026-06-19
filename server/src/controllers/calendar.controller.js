import CalendarHandler from "../handlers/calendar.handler.js";

const calendarHandler = new CalendarHandler();

class CalendarController {
  constructor() {
    this.getMyEvents = this.getMyEvents.bind(this);
    this.createEvent = this.createEvent.bind(this);
    this.updateEvent = this.updateEvent.bind(this);
    this.deleteEvent = this.deleteEvent.bind(this);
    this.toggleTask = this.toggleTask.bind(this);
  }

  getRoleFlags(user) {
    const roles = user?.roles || [];
    return {
      isAdmin: roles.includes("ADMIN"),
      isManager: roles.includes("MANAGER") || roles.includes("HR"),
    };
  }

  canCreateEventType(eventType, user) {
    const { isAdmin, isManager } = this.getRoleFlags(user);
    if (eventType === "company" && !isAdmin) return false;
    if (eventType === "department" && !isAdmin && !isManager) return false;
    return true;
  }

  canManageEvent(existingEvent, user) {
    const { isAdmin, isManager } = this.getRoleFlags(user);
    if (isAdmin) return true;
    
    // Manager cannot manage Admin/HR events
    if (isManager) {
      const isCreatorAdmin = ["ADMIN", "HR"].includes(existingEvent.creator_role);
      if (isCreatorAdmin) return false;
      return true;
    }

    // Employee can only manage their own events
    return Number(existingEvent.created_by) === Number(user.user_id);
  }

  /**
   * Get events for the authenticated user
   */
  async getMyEvents(req, res) {
    try {
      const events = await calendarHandler.getMyEvents(req.user);
      return res.status(200).json(events);
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  }

  /**
   * Create a new calendar event
   */
  async createEvent(req, res) {
    try {
      if (!this.canCreateEventType(req.body.type, req.user)) {
        return res.status(403).json({ message: "You don't have permission to create this agenda type." });
      }
      const result = await calendarHandler.createEvent(req.body, req.user);
      return res.status(201).json({ 
        message: "Event created successfully", 
        eventId: result 
      });
    } catch (err) {
      const statusCode = err.httpStatus || 400;
      const payload = { message: err.message };
      if (err.code) {
        payload.code = err.code;
      }
      return res.status(statusCode).json(payload);
    }
  }

  /**
   * Update an existing event
   */
  async updateEvent(req, res) {
    try {
      const { id } = req.params;
      const existingEvent = await calendarHandler.getEventById(id);
      if (!existingEvent) {
        return res.status(404).json({ message: "Event not found" });
      }
      if (!this.canManageEvent(existingEvent, req.user)) {
        return res.status(403).json({ message: "You don't have permission to edit this agenda." });
      }
      const result = await calendarHandler.updateEvent(id, req.body, req.user, existingEvent);
      return res.status(200).json({ 
        message: "Event updated successfully", 
        result 
      });
    } catch (err) {
      const statusCode = err.message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({ message: err.message });
    }
  }

  /**
   * Delete an event
   */
  async deleteEvent(req, res) {
    try {
      const { id } = req.params;
      const existingEvent = await calendarHandler.getEventById(id);
      if (!existingEvent) {
        return res.status(404).json({ message: "Event not found" });
      }
      if (!this.canManageEvent(existingEvent, req.user)) {
        return res.status(403).json({ message: "You don't have permission to delete this agenda." });
      }
      await calendarHandler.deleteEvent(id, existingEvent);
      return res.status(200).json({ message: "Event deleted successfully" });
    } catch (err) {
      const statusCode = err.message.includes("not found") ? 404 : 400;
      return res.status(statusCode).json({ message: err.message });
    }
  }

  /**
   * Toggle completion status of a task
   */
  async toggleTask(req, res) {
    try {
      const { id } = req.params;
      const { is_completed } = req.body;
      const result = await calendarHandler.toggleTask(id, is_completed, req.user);
      
      if (!result) {
        return res.status(400).json({ message: "Failed to update task status" });
      }
      
      return res.status(200).json({ message: "Task status updated" });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  }
}

export default CalendarController;
