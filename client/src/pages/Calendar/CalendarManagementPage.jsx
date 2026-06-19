import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiCalendar,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiCheck,
  FiFilter,
  FiPlus,
  FiX,
} from "react-icons/fi";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import {
  createCalendarEvent,
  getMyEvents,
  toggleTaskStatus,
  updateCalendarEvent,
  deleteCalendarEvent,
} from "../../services/calendar.service";
import { getCurrentUserProfile } from "../../services/profile.service";
import { getAllDepartments } from "../../services/department.service";
import { getAllUsers } from "../../services/user.service";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";
import "./CalendarManagementPage.css";

const BASE_CATEGORY_MAP = {
  Meeting: {
    color: "#38c7ab",
    label: "Meeting",
    iconBg: "#e8f7dd",
  },
  Training: {
    color: "#f0b44c",
    label: "Training",
    iconBg: "#fcf3dc",
  },
  Interview: {
    color: "#7b8cff",
    label: "Interview",
    iconBg: "#eceeff",
  },
  Orientation: {
    color: "#ef7d90",
    label: "Orientation",
    iconBg: "#ffe9ee",
  },
  Personal: {
    color: "#6366f1",
    label: "Personal",
    iconBg: "#e0e7ff",
  },
};

const DEFAULT_COLOR = "#38c7ab";
const DEFAULT_ICON_BG = "#e8f7dd";
const AGENDA_TYPES = [
  { id: "company", label: "Company" },
  { id: "department", label: "Department" },
  { id: "task", label: "Personal" },
];

const HOURS_PER_SLOT = 3;
const SLOT_COUNT = 24 / HOURS_PER_SLOT;
const SLOT_HEIGHT = 54;
const DAY_HEIGHT = SLOT_COUNT * SLOT_HEIGHT;
const TIME_MARKERS = Array.from(
  { length: SLOT_COUNT },
  (_, i) => i * HOURS_PER_SLOT,
);
const MONTH_WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]; // Fallback, will be overridden by copy.daysShort if available

function getStartOfWeekMonday(dateLike) {
  const date = new Date(dateLike);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  return date;
}

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "Personal",
  type: "task",
  start_time: "",
  end_time: "",
  department_id: "",
  assigned_to: [],
};

function formatDateKey(dateLike) {
  const date = new Date(dateLike);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

function isSameMonth(dateLike, monthDate) {
  const date = new Date(dateLike);

  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === monthDate.getFullYear() &&
    date.getMonth() === monthDate.getMonth()
  );
}

function formatForLocalDateTimeInput(dateStr) {
  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function getDatePart(dateTimeValue) {
  return dateTimeValue?.slice(0, 10) || "";
}

function getTimePart(dateTimeValue) {
  return dateTimeValue?.slice(11, 16) || "";
}

function resolveSafeDate(dateLike, fallback = new Date()) {
  const candidate =
    dateLike instanceof Date
      ? new Date(dateLike)
      : typeof dateLike === "string" || typeof dateLike === "number"
        ? new Date(dateLike)
        : new Date(fallback);

  if (Number.isNaN(candidate.getTime())) {
    return new Date(fallback);
  }

  return candidate;
}

function buildFormStateForDate(selectedDate, isEmployeeOnly) {
  const baseDate = resolveSafeDate(selectedDate);
  const start = new Date(baseDate);
  const end = new Date(baseDate);

  start.setHours(9, 0, 0, 0);
  end.setHours(10, 0, 0, 0);

  return {
    ...EMPTY_FORM,
    type: isEmployeeOnly ? "task" : EMPTY_FORM.type,
    start_time: formatForLocalDateTimeInput(start),
    end_time: formatForLocalDateTimeInput(end),
  };
}
const MultiSelect = ({ selectedValues, onChange, options }) => {
  const values = Array.isArray(selectedValues) ? selectedValues : [];
  
  const toggleOption = (val) => {
    if (!val) return;
    const next = values.includes(val)
      ? values.filter((v) => v !== val)
      : [...values, val];
    onChange(next);
  };

  return (
    <div className="multi-select-container">
      {options.filter(opt => opt.value !== "").map((opt) => (
        <label key={opt.value} className="multi-select-item">
          <input
            type="checkbox"
            checked={values.includes(opt.value)}
            onChange={() => toggleOption(opt.value)}
          />
          <span>{opt.label}</span>
        </label>
      ))}
    </div>
  );
};

function FormSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const selectedOption =
    options.find((option) => String(option.value) === String(value)) || null;

  return (
    <div
      ref={containerRef}
      className={`calendar-custom-select ${isOpen ? "is-open" : ""} ${disabled ? "is-disabled" : ""}`}
    >
      <button
        type="button"
        className="calendar-custom-select-trigger"
        onClick={() => {
          if (!disabled) {
            setIsOpen((prev) => !prev);
          }
        }}
        aria-expanded={isOpen}
        disabled={disabled}
      >
        <span className={!selectedOption ? "is-placeholder" : ""}>
          {selectedOption?.label || placeholder}
        </span>
        <FiChevronDown size={16} />
      </button>

      {isOpen ? (
        <div className="calendar-custom-select-menu">
          {options.map((option) => {
            const isSelected = String(option.value) === String(value);

            return (
              <button
                key={`${option.value}-${option.label}`}
                type="button"
                className={`calendar-custom-select-option ${isSelected ? "is-selected" : ""}`}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
              >
                <span>{option.label}</span>
                {isSelected ? <FiCheck size={14} /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

const CalendarManagementPage = () => {
  const location = useLocation();
  const { language } = useAppPreferences();
  const { showError, showSuccess } = useToast();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].calendar;
  const today = useMemo(() => new Date(), []);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDate());
  const [filters, setFilters] = useState(["company", "department", "task"]);
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // const [pageError, setPageError] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingEventId, setEditingEventId] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [viewMode, setViewMode] = useState("Month");
  const [isViewDropdownOpen, setIsViewDropdownOpen] = useState(false);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isDetailsDrawerOpen, setIsDetailsDrawerOpen] = useState(false);
  // const [formError, setFormError] = useState("");
  const [conflictPopup, setConflictPopup] = useState({
    isOpen: false,
    message: "",
  });
  const [deletePopup, setDeletePopup] = useState({
    isOpen: false,
    eventId: null,
    message: "",
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const consumedCreateQueryRef = useRef(false);

  const categoryMap = useMemo(() => {
    const nextMap = { ...BASE_CATEGORY_MAP };

    events.forEach((event) => {
      if (event?.category && !nextMap[event.category]) {
        // Use the BASE_CATEGORY_MAP entry first, then fall back to event color
        nextMap[event.category] = {
          color: event.color || DEFAULT_COLOR,
          label: event.category,
          iconBg: event.color ? `${event.color}22` : DEFAULT_ICON_BG,
        };
      }
    });

    return nextMap;
  }, [events]);

  const availableCategories = useMemo(
    () =>
      Object.keys(categoryMap).filter((cat) => cat.toLowerCase() !== "holiday"),
    [categoryMap],
  );
  const [categoryFilters, setCategoryFilters] = useState(() =>
    Object.keys(BASE_CATEGORY_MAP),
  );

  const loadCalendarData = async () => {
    setLoading(true);
    // setPageError("");

    try {
      const [profileResult, eventsResult] = await Promise.allSettled([
        getCurrentUserProfile(),
        getMyEvents(),
      ]);

      if (profileResult.status === "fulfilled") {
        const user = profileResult.value;
        setCurrentUser(user);
        
        // Derive permissions directly from fetched user to avoid stale closure issues
        const userIsAdmin = user?.roles?.includes("ADMIN");
        const userIsManager = user?.roles?.includes("MANAGER") || user?.roles?.includes("HR");

        // Fetch metadata for assignments based on derived permissions
        if (userIsAdmin) {
          getAllDepartments().then(setDepartments).catch(console.error);
        }
        if (userIsAdmin || userIsManager) {
          getAllUsers().then(setUsers).catch(console.error);
        }
      } else {
        console.error("Failed to load profile:", profileResult.reason);
      }

      if (eventsResult.status === "fulfilled") {
        const nextEvents = Array.isArray(eventsResult.value)
          ? eventsResult.value
          : [];
        setEvents(nextEvents);

        if (
          nextEvents.length > 0 &&
          !nextEvents.some((event) =>
            isSameMonth(event.start_time, currentDate),
          )
        ) {
          const firstEventDate = new Date(nextEvents[0].start_time);
          if (!Number.isNaN(firstEventDate.getTime())) {
            setCurrentDate(firstEventDate);
            setSelectedDay(firstEventDate.getDate());
          }
        }
      } else {
        console.error("Failed to load calendar events:", eventsResult.reason);
        showError(copy.failedLoad);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCalendarData();
  }, []);

  useEffect(() => {
    setCategoryFilters((prev) => {
      const next = prev.filter((key) => availableCategories.includes(key));
      return next.length > 0 ? next : availableCategories;
    });
  }, [availableCategories]);

  const isAdmin = currentUser?.roles?.includes("ADMIN");
  const isManager = currentUser?.roles?.includes("MANAGER") || currentUser?.roles?.includes("HR");
  const canCreate =
    isAdmin || isManager || currentUser?.roles?.includes("EMPLOYEE");
  const agendaTypeOptions = useMemo(
    () =>
      AGENDA_TYPES.filter((item) => {
        if (isAdmin) return true;
        if (isManager) return item.id !== "company";
        return item.id === "task";
      }).map((item) => ({
        value: item.id,
        label: copy.agendaTypes[item.id] || item.label,
      })),
    [copy.agendaTypes, isAdmin, isManager],
  );
  const categoryOptions = useMemo(
    () =>
      availableCategories.map((category) => ({
        value: category,
        label: copy.categories[category] || category,
      })),
    [availableCategories, categoryMap],
  );
  const departmentOptions = useMemo(
    () => [
      { value: "", label: copy.none },
      ...departments.map((dept) => ({
        value: dept.department_id,
        label: dept.name,
      })),
    ],
    [copy.none, departments],
  );
  const userOptions = useMemo(
    () => {
      let filteredUsers = users;
      // Nếu là Manager (không phải Admin), chỉ hiển thị nhân viên cùng phòng ban
      if (isManager && !isAdmin && currentUser?.department_id) {
        filteredUsers = users.filter(u => u.department_id === currentUser.department_id);
      }

      return [
        { value: "", label: copy.none },
        ...filteredUsers.map((user) => ({
          value: user.user_id,
          label: `${user.name}${user.department_id ? ` (Dept ${user.department_id})` : ""}`,
        })),
      ];
    },
    [copy.none, users, isManager, isAdmin, currentUser?.department_id],
  );

  const monthYearLabel = useMemo(() => {
    if (viewMode === "Month") {
      return currentDate.toLocaleString("default", {
        month: "long",
        year: "numeric",
      });
    }
    if (viewMode === "Week") {
      const firstDay = getStartOfWeekMonday(
        new Date(
          currentDate.getFullYear(),
          currentDate.getMonth(),
          selectedDay,
        ),
      );
      const lastDay = new Date(firstDay);
      lastDay.setDate(firstDay.getDate() + 6);

      const format = { month: "short", day: "numeric" };
      return `${firstDay.toLocaleDateString(language, format)} - ${lastDay.toLocaleDateString(language, format)}, ${lastDay.getFullYear()}`;
    }
    return new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      selectedDay,
    ).toLocaleDateString("default", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, [currentDate, language, selectedDay, viewMode]);

  const daysInMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const date = new Date(year, month, 1);
    const days = [];
    const firstDay = date.getDay();
    const daysInPreviousMonth = new Date(year, month, 0).getDate();

    for (let index = 0; index < firstDay; index += 1) {
      const day = daysInPreviousMonth - firstDay + index + 1;
      days.push({
        day,
        date: new Date(year, month - 1, day),
        isOutsideMonth: true,
      });
    }

    while (date.getMonth() === month) {
      days.push({
        day: date.getDate(),
        date: new Date(date),
        isOutsideMonth: false,
      });
      date.setDate(date.getDate() + 1);
    }

    const trailingDays = (7 - (days.length % 7)) % 7;

    for (let index = 1; index <= trailingDays; index += 1) {
      days.push({
        day: index,
        date: new Date(year, month + 1, index),
        isOutsideMonth: true,
      });
    }

    return days;
  }, [currentDate]);

  const visibleEvents = useMemo(
    () =>
      events.filter(
        (event) =>
          filters.includes(event.type) &&
          categoryFilters.includes(event.category),
      ),
    [categoryFilters, events, filters],
  );

  const eventsByDate = useMemo(() => {
    return visibleEvents.reduce((accumulator, event) => {
      const key = formatDateKey(event.start_time);
      if (!key) {
        return accumulator;
      }

      if (!accumulator[key]) {
        accumulator[key] = [];
      }

      accumulator[key].push(event);
      return accumulator;
    }, {});
  }, [visibleEvents]);

  const getEventStyle = (event) => {
    const start = new Date(event.start_time);
    const end = new Date(event.end_time);

    const startMinutes = start.getHours() * 60 + start.getMinutes();
    const endMinutes = end.getHours() * 60 + end.getMinutes();
    const duration = Math.max(endMinutes - startMinutes, 30); // Min 30 mins

    const pixelsPerMinute = DAY_HEIGHT / (24 * 60);
    const top = startMinutes * pixelsPerMinute;
    const height = Math.max(duration * pixelsPerMinute, 22);

    return {
      top: `${top}px`,
      height: `${height}px`,
      backgroundColor: event.is_completed
        ? "#f1f5f9"
        : categoryMap[event.category]?.iconBg || DEFAULT_ICON_BG,
      borderLeft: `4px solid ${categoryMap[event.category]?.color || DEFAULT_COLOR}`,
    };
  };

  const getWeekDays = () => {
    const start = getStartOfWeekMonday(
      new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDay),
    );
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  };

  const getEventsForDay = (day) => {
    if (!day) {
      return [];
    }

    const key = formatDateKey(day);

    return eventsByDate[key] || [];
  };

  const selectedDate = useMemo(
    () =>
      new Date(currentDate.getFullYear(), currentDate.getMonth(), selectedDay),
    [currentDate, selectedDay],
  );
  const weekDays = useMemo(() => getWeekDays(), [currentDate, selectedDay]);

  const selectedEvents = useMemo(
    () => getEventsForDay(selectedDate),
    [eventsByDate, selectedDate],
  );

  const currentMonthEvents = useMemo(() => {
    return events.filter((event) => {
      const eventDate = new Date(event.start_time);
      return (
        eventDate.getMonth() === currentDate.getMonth() &&
        eventDate.getFullYear() === currentDate.getFullYear()
      );
    });
  }, [events, currentDate]);

  const upcomingMeetingsCount = useMemo(() => {
    const now = new Date();
    return events.filter(
      (event) =>
        event.category === "Meeting" && new Date(event.start_time) > now,
    ).length;
  }, [events]);

  const handleDateNavigation = (offset) => {
    if (viewMode === "Month") {
      setCurrentDate((prevDate) => {
        const nextDate = new Date(
          prevDate.getFullYear(),
          prevDate.getMonth() + offset,
          1,
        );
        const maxDays = new Date(
          nextDate.getFullYear(),
          nextDate.getMonth() + 1,
          0,
        ).getDate();
        setSelectedDay(Math.min(selectedDay, maxDays));
        return nextDate;
      });
    } else if (viewMode === "Week") {
      const current = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        selectedDay,
      );
      current.setDate(current.getDate() + offset * 7);
      setCurrentDate(new Date(current.getFullYear(), current.getMonth(), 1));
      setSelectedDay(current.getDate());
    } else if (viewMode === "Day") {
      const current = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        selectedDay,
      );
      current.setDate(current.getDate() + offset);
      setCurrentDate(new Date(current.getFullYear(), current.getMonth(), 1));
      setSelectedDay(current.getDate());
    }
  };

  const handleToggleTask = async (eventId, currentStatus) => {
    try {
      await toggleTaskStatus(eventId, !currentStatus);
      await loadCalendarData();
    } catch (error) {
      // window.alert(`${copy.failedUpdateTask}: ${error.message}`);
      showError(`${copy.failedUpdateTask}: ${error.message}`);
    }
  };

  const handleOpenCreateModal = (dateOverride = selectedDate) => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const sel = resolveSafeDate(dateOverride, selectedDate);
    sel.setHours(0, 0, 0, 0);

    if (sel < now) {
      sel.setTime(now.getTime());
    }

    const isEmpOnly = currentUser?.roles?.includes("EMPLOYEE") && !isAdmin && !isManager;

    setIsEditMode(false);
    setEditingEventId(null);
    setFormState(buildFormStateForDate(sel, isEmpOnly));
    // setFormError("");
    setIsCreateModalOpen(true);
  };

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    const searchParams = new URLSearchParams(location.search);
    const dateParam = searchParams.get("date");
    const shouldOpenCreate = searchParams.get("create") === "1";

    if (!dateParam) {
      return;
    }

    const targetDate = new Date(`${dateParam}T00:00:00`);
    if (Number.isNaN(targetDate.getTime())) {
      return;
    }

    setCurrentDate(new Date(targetDate.getFullYear(), targetDate.getMonth(), 1));
    setSelectedDay(targetDate.getDate());

    if (shouldOpenCreate && !consumedCreateQueryRef.current) {
      consumedCreateQueryRef.current = true;
      handleOpenCreateModal(targetDate);
      window.history.replaceState({}, "", location.pathname);
    }
  }, [currentUser, location.pathname, location.search]);

  const selectDate = (dateLike) => {
    const date = new Date(dateLike);
    if (Number.isNaN(date.getTime())) {
      return;
    }

    setCurrentDate(new Date(date.getFullYear(), date.getMonth(), 1));
    setSelectedDay(date.getDate());
  };

  const openDetailsForDate = (dateLike) => {
    const date = new Date(dateLike);
    if (Number.isNaN(date.getTime())) {
      return;
    }

    setCurrentDate(new Date(date.getFullYear(), date.getMonth(), 1));
    setSelectedDay(date.getDate());
    setIsDetailsDrawerOpen(true);
  };

  const detailsRailRef = useRef(null);

  useEffect(() => {
    if (!isDetailsDrawerOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (detailsRailRef.current?.contains(target)) return;
      if (
        target.closest(
          ".event-card-large, .event-card-grid, .time-event-card, .calendar-modal, .calendar-modal-backdrop, .calendar-confirm-modal, .calendar-confirm-backdrop",
        )
      ) {
        return;
      }
      setIsDetailsDrawerOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [isDetailsDrawerOpen]);

  const handleEventClick = (event) => {
    const isFuture = new Date(event.start_time) > new Date();
    
    // Parse assigned_to if it's a string from DB (though it should be parsed by repository/JSON column)
    let assigned = event.assigned_to;
    if (assigned && typeof assigned === 'string') {
      try { assigned = JSON.parse(assigned); } catch(e) { assigned = [assigned]; }
    }
    if (assigned && !Array.isArray(assigned)) assigned = [assigned];
    if (!assigned) assigned = [];

    const canEdit = isAdmin || 
      (isManager && ["department", "task"].includes(event.type) && Number(event.created_by) === Number(currentUser.user_id)) ||
      (Number(event.created_by) === Number(currentUser.user_id));

    setFormState({
      ...event,
      assigned_to: assigned,
    });
    if (!canEdit) {
      showError(copy.noPermissionEdit);
      return;
    }

    setIsEditMode(true);
    setEditingEventId(event.event_id);
    // setFormError("");

    setFormState({
      title: event.title,
      description: event.description || "",
      category: event.category,
      type: event.type,
      start_time: formatForLocalDateTimeInput(event.start_time),
      end_time: formatForLocalDateTimeInput(event.end_time),
      department_id: event.department_id || "",
      assigned_to: event.assigned_to || "",
    });
    setIsCreateModalOpen(true);
  };

  const updateDateTimeField = (field, part, nextValue) => {
    setFormState((prev) => {
      const currentValue = prev[field];
      const currentDate = getDatePart(currentValue);
      const currentTime = getTimePart(currentValue);
      const nextDate = part === "date" ? nextValue : currentDate;
      const nextTime = part === "time" ? nextValue : currentTime;

      return {
        ...prev,
        [field]:
          nextDate && nextTime
            ? `${nextDate}T${nextTime}`
            : nextDate
              ? `${nextDate}T${nextTime || "00:00"}`
              : "",
      };
    });
  };

  const handleSaveAgenda = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    // setFormError("");

    const start = new Date(formState.start_time);
    const now = new Date();
    
    // Validation: prevent creating new events in the past
    if (!isEditMode && start < now) {
      showError(
        copy.cannotSchedulePast || "Cannot schedule events in the past.",
      );
      setIsSubmitting(false);
      return;
    }

    try {
      const payload = {
        ...formState,
        color: categoryMap[formState.category]?.color || DEFAULT_COLOR,
      };

      if (isEditMode) {
        await updateCalendarEvent(editingEventId, payload);
        showSuccess(copy.successUpdateSchedule || "Schedule updated successfully");
      } else {
        await createCalendarEvent(payload);
        showSuccess(copy.successCreateSchedule || "Schedule created successfully");
      }

      setIsCreateModalOpen(false);
      setFormState(EMPTY_FORM);
      await loadCalendarData();
    } catch (error) {
      if (error?.code === "SCHEDULE_CONFLICT" || error?.status === 409) {
        setConflictPopup({
          isOpen: true,
          message:
            error?.message ||
            copy.scheduleConflict ||
            "This schedule overlaps with an existing schedule.",
        });
        return;
      }
      const msg = error?.message || copy.failedSaveAgenda;
      showError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletePopup.eventId) {
      setDeletePopup({ isOpen: false, eventId: null, message: "" });
      return;
    }

setIsDeleting(true);
    try {
      await deleteCalendarEvent(deletePopup.eventId);
      showSuccess(copy.successDeleteSchedule || "Schedule deleted successfully");
      setDeletePopup({ isOpen: false, eventId: null, message: "" });
      await loadCalendarData();
    } catch (error) {
      // window.alert(error?.message || copy.failedSaveAgenda);
      showError(error?.message || copy.failedSaveAgenda);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <PageLayout>
      <div className="calendar-container">
        <header className="calendar-header">
          <div className="calendar-title">
            <h1>{copy.title}</h1>
          </div>
        </header>

        <section className="calendar-stats-grid">
          {[
            {
              id: "total",
              label: copy.totalSchedules,
              value: currentMonthEvents.length,
              color: "#eaf7e4",
              iconBg: "#114e3f",
              iconColor: "#fff",
              active: true,
            },
            {
              id: "company",
              label: copy.companyEvents,
              value: currentMonthEvents.filter(
                (event) => event.type === "company",
              ).length,
              color: "#fff",
              iconBg: "#f8fafc",
              iconColor: "#38c1a8",
            },
            {
              id: "tasks",
              label: copy.myTasks || "My Personal",
              value: currentMonthEvents.filter((event) => event.type === "task")
                .length,
              color: "#fff",
              iconBg: "#f8fafc",
              iconColor: "#38c1a8",
            },
            {
              id: "upcoming",
              label: copy.upcomingMeetings,
              value: upcomingMeetingsCount,
              color: "#fff",
              iconBg: "#f8fafc",
              iconColor: "#38c1a8",
            },
          ].map((stat) => (
            <article
              key={stat.id}
              className={`stat-card ${stat.active ? "is-active" : ""}`}
              style={{ backgroundColor: stat.color }}
            >
              <div
                className="stat-icon-box"
                style={{ backgroundColor: stat.iconBg }}
              >
                <FiCalendar
                  className="stat-icon"
                  size={18}
                  color={stat.iconColor}
                />
              </div>
              <div className="stat-label-box">
                <span
                  className="stat-label"
                  style={{ color: stat.active ? "#114e3f" : "#718096" }}
                >
                  {stat.label}
                </span>
              </div>
              <strong
                className="stat-value"
                style={{ color: stat.active ? "#114e3f" : "#1a202c" }}
              >
                {stat.value}
              </strong>
            </article>
          ))}
        </section>

        {(isFilterDrawerOpen || isDetailsDrawerOpen) && (
          <div
            className="calendar-drawer-backdrop"
            onClick={() => {
              setIsFilterDrawerOpen(false);
              setIsDetailsDrawerOpen(false);
            }}
          />
        )}

        <main
          className={`calendar-main-content ${isDetailsDrawerOpen ? "has-details-open" : ""}`}
        >
          <aside
            className={`calendar-left-rail ${isFilterDrawerOpen ? "is-open" : ""}`}
          >
            <div className="drawer-header mobile-only">
              <h3>{copy.filter}</h3>
              <button onClick={() => setIsFilterDrawerOpen(false)}>
                <FiX size={20} />
              </button>
            </div>
            <div className="filter-section">
              <div className="filter-section-head">
                <h3>{copy.filter}</h3>
              </div>
              <div className="agenda-filter-block">
                <h4 className="filter-subtitle">{copy.agendaType}</h4>
                <div className="agenda-list">
                  {AGENDA_TYPES.map((item) => (
                    <label
                      key={item.id}
                      className="agenda-item"
                      onClick={() => {
                        setFilters((prev) =>
                          prev.includes(item.id)
                            ? prev.filter((current) => current !== item.id)
                            : [...prev, item.id],
                        );
                      }}
                    >
                      <div
                        className={`agenda-checkbox ${filters.includes(item.id) ? "is-checked" : ""}`}
                      >
                        {filters.includes(item.id) && <FiCheck size={12} />}
                      </div>
                      <span>{copy.agendaTypes[item.id] || item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="category-section">
              <h4 className="filter-subtitle">{copy.category}</h4>
              <div className="category-list">
                {Object.entries(categoryMap)
                  .filter(([key]) => key.toLowerCase() !== "holiday")
                  .map(([key, category]) => {
                    const isActive = categoryFilters.includes(key);

                    return (
                      <button
                        key={key}
                        type="button"
                        className={`category-item category-pill ${isActive ? "is-active" : ""}`}
                        onClick={() => {
                          setCategoryFilters((prev) =>
                            prev.includes(key)
                              ? prev.filter((current) => current !== key)
                              : [...prev, key],
                          );
                        }}
                      >
                        <span
                          className="category-dot"
                          style={{ backgroundColor: category.color }}
                        />
                        <span>{copy.categories[key] || category.label}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          </aside>

          <section className="calendar-center-area">
            <div className="calendar-grid-header">
              <div className="month-navigator">
                <button
                  type="button"
                  className="month-nav-btn"
                  aria-label={copy.previous}
                  onClick={() => handleDateNavigation(-1)}
                >
                  <FiChevronLeft size={18} />
                </button>
                <span>{monthYearLabel}</span>
                <button
                  type="button"
                  className="month-nav-btn"
                  aria-label={copy.next}
                  onClick={() => handleDateNavigation(1)}
                >
                  <FiChevronRight size={18} />
                </button>
              </div>
              <div className="month-actions">
                <button
                  type="button"
                  className="calendar-action-btn mobile-filter-btn"
                  onClick={() => setIsFilterDrawerOpen(true)}
                >
                  <FiFilter size={16} /> {copy.filter}
                </button>
                <div style={{ position: "relative" }}>
                  <button
                    type="button"
                    className="calendar-action-btn"
                    onClick={() => setIsViewDropdownOpen(!isViewDropdownOpen)}
                  >
                    {copy.viewModes[viewMode.toLowerCase()] || viewMode} <FiChevronDown size={14} />
                  </button>
                  {isViewDropdownOpen && (
                    <div
                      className="view-dropdown-menu"
                      style={{
                        position: "absolute",
                        top: "110%",
                        right: 0,
                        backgroundColor: "#fff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                        zIndex: 100,
                        minWidth: "120px",
                        overflow: "hidden",
                      }}
                    >
                      {["Month", "Week", "Day"].map((mode) => (
                        <div
                          key={mode}
                          className="view-dropdown-item"
                          style={{
                            padding: "10px 16px",
                            cursor: "pointer",
                            fontSize: "14px",
                            backgroundColor:
                              viewMode === mode ? "#f1f5f9" : "transparent",
                          }}
                          onClick={() => {
                            setViewMode(mode);
                            setIsViewDropdownOpen(false);
                          }}
                        >
                          {copy.viewModes[mode.toLowerCase()] || mode}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {canCreate && (
                  <button
                    type="button"
                    className="calendar-action-btn btn-primary"
                    onClick={() => navigate("/calendar/new")}
                  >
                    <FiPlus size={16} /> {currentUser?.roles?.includes("EMPLOYEE") && !isAdmin && !isManager ? copy.newTask : copy.newAgenda}
                  </button>
                )}
              </div>
            </div>

            {/* {pageError ? (
              <div className="calendar-error-banner">{pageError}</div>
            ) : null} */}

            {viewMode === "Month" ? (
              <div className="cal-grid-weekdays">
                {(copy.daysShort || MONTH_WEEKDAY_LABELS).map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>
            ) : null}

            <div
              className={`cal-grid-body ${viewMode !== "Month" ? "has-time-view" : ""}`}
            >
              {viewMode === "Month" ? (
                daysInMonth.map((dayItem, index) => {
                  const dayEvents = getEventsForDay(dayItem.date);
                  const isSelected =
                    !dayItem.isOutsideMonth && dayItem.day === selectedDay;
                  const isToday =
                    !dayItem.isOutsideMonth &&
                    dayItem.date &&
                    dayItem.date.getDate() === today.getDate() &&
                    dayItem.date.getMonth() === today.getMonth() &&
                    dayItem.date.getFullYear() === today.getFullYear();

                  return (
                    <div
                      key={`${dayItem.day ?? "empty"}-${index}`}
                      className={`cal-day-cell ${isSelected ? "is-current" : ""} ${isToday ? "is-today" : ""} ${dayItem.isOutsideMonth ? "is-outside-month" : ""}`}
                      onClick={() => {
                        if (!dayItem.date) return;
                        selectDate(dayItem.date);
                      }}
                    >
                      {dayItem.day && (
                        <span className="day-number">{dayItem.day}</span>
                      )}
                      {dayEvents.length === 1
                        ? dayEvents.map((event) => (
                            <div
                              key={event.event_id}
                              className={`event-card-large ${(event.type === "task" && event.is_completed) ? "is-completed" : ""}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                openDetailsForDate(event.start_time);
                              }}
                              style={{
                                backgroundColor: event.is_completed
                                  ? "#f1f5f9"
                                  : categoryMap[event.category]?.iconBg ||
                                    DEFAULT_ICON_BG,
                              }}
                            >
                              <span className="event-category-label">
                                {copy.categories[event.category] || event.category}
                              </span>
                              <strong
                                className={`event-title-large ${event.is_completed ? "is-completed" : ""}`}
                              >
                                {event.title}
                              </strong>
                              <div className="event-footer">
                                <span className="event-time">
                                  {new Date(
                                    event.start_time,
                                  ).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                                <span
                                  className="category-dot-indicator"
                                  style={{
                                    backgroundColor:
                                      categoryMap[event.category]?.color ||
                                      DEFAULT_COLOR,
                                  }}
                                />
                              </div>
                            </div>
                          ))
                        : dayEvents.map((event) => (
                            <div
                              key={event.event_id}
                              className={`event-card-grid ${(event.type === "task" && event.is_completed) ? "is-completed" : ""}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                openDetailsForDate(event.start_time);
                              }}
                              style={{
                                backgroundColor: event.is_completed
                                  ? "#f1f5f9"
                                  : categoryMap[event.category]?.iconBg ||
                                    DEFAULT_ICON_BG,
                              }}
                            >
                              <strong
                                className={`event-title-grid ${event.is_completed ? "is-completed" : ""}`}
                              >
                                {event.title}
                              </strong>
                              <div className="event-footer">
                                <span className="event-time">
                                  {new Date(
                                    event.start_time,
                                  ).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                                <span
                                  className="category-dot-indicator"
                                  style={{
                                    backgroundColor:
                                      categoryMap[event.category]?.color ||
                                      DEFAULT_COLOR,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                    </div>
                  );
                })
              ) : (
                <div className="time-view-shell">
                  {viewMode === "Week" ? (
                    <div className="time-weekday-row">
                      <div className="time-axis-spacer" />
                      <div className="time-weekday-grid">
                        {weekDays.map((day) => {
                          const isToday =
                            day.getDate() === today.getDate() &&
                            day.getMonth() === today.getMonth() &&
                            day.getFullYear() === today.getFullYear();

                          return (
                            <button
                              key={day.toISOString()}
                              type="button"
                              className={`time-weekday-cell ${isToday ? "is-today" : ""} ${selectedDay === day.getDate() && currentDate.getMonth() === day.getMonth() && currentDate.getFullYear() === day.getFullYear() ? "is-selected" : ""}`}
                              onClick={() => {
                                selectDate(day);
                              }}
                            >
                              <span>
                                {day.toLocaleDateString("default", {
                                  weekday: "short",
                                })}
                              </span>
                              <strong>{day.getDate()}</strong>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  <div className="time-slot-view">
                    <div className="time-axis">
                      {TIME_MARKERS.map((hour) => (
                        <div key={hour} className="time-label">
                          {hour}:00
                        </div>
                      ))}
                    </div>
                    <div
                      className="time-grid-container"
                      style={{
                        gridTemplateColumns:
                          viewMode === "Week"
                            ? "repeat(7, minmax(0, 1fr))"
                            : "1fr",
                      }}
                    >
                      {(viewMode === "Week"
                        ? weekDays
                        : [
                            new Date(
                              currentDate.getFullYear(),
                              currentDate.getMonth(),
                              selectedDay,
                            ),
                          ]
                      ).map((day, dIdx) => (
                        <div
                          key={dIdx}
                          className="time-day-column"
                          onClick={() => {
                            selectDate(day);
                          }}
                        >
                          <div className="hour-guide-container">
                            <div className="working-hours" />
                            {TIME_MARKERS.map((hour) => (
                              <div key={hour} className="hour-row" />
                            ))}
                            {getEventsForDay(day).map((event) => (
                              <div
                                key={event.event_id}
                                className={`time-event-card ${(event.type === "task" && event.is_completed) ? "is-completed" : ""}`}
                                style={{
                                  ...getEventStyle(event),
                                  backgroundColor: (event.type === "task" && event.is_completed)
                                    ? "#f1f5f9"
                                    : categoryMap[event.category]?.iconBg ||
                                      DEFAULT_ICON_BG,
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDetailsForDate(event.start_time);
                                }}
                              >
                                <span className="event-category-label">
                                  {copy.categories[event.category] || event.category}
                                </span>
                                <strong
                                  className={`time-event-title ${event.is_completed ? "is-completed" : ""}`}
                                >
                                  {event.title}
                                </strong>
                                <div className="event-footer">
                                  <span className="event-time">
                                    {new Date(
                                      event.start_time,
                                    ).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                  <span
                                    className="category-dot-indicator"
                                    style={{
                                      backgroundColor:
                                        categoryMap[event.category]?.color ||
                                        DEFAULT_COLOR,
                                    }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <aside
            ref={detailsRailRef}
            className={`calendar-right-rail ${isDetailsDrawerOpen ? "is-open" : ""}`}
          >
            <div className="detail-header-group">
              <div className="detail-title-block">
                <h3>{copy.detailsSchedule}</h3>
                <p className="detail-subtitle">
                  {selectedDay} {monthYearLabel}
                </p>
              </div>
              <button
                type="button"
                className="close-details-btn"
                onClick={() => setIsDetailsDrawerOpen(false)}
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="detail-items-list">
              {loading ? (
                <div className="calendar-empty-state">Loading calendar...</div>
              ) : selectedEvents.length > 0 ? (
                selectedEvents.map((event) => (
                  <div
                    key={event.event_id}
                    className={`detail-item-card ${(event.type === "task" && event.is_completed) ? "is-completed" : ""}`}
                    style={{
                      borderLeft: `4px solid ${categoryMap[event.category]?.color || DEFAULT_COLOR}`,
                      backgroundColor: (event.type === "task" && event.is_completed)
                        ? "#f1f5f9"
                        : categoryMap[event.category]?.iconBg ||
                          DEFAULT_ICON_BG,
                    }}
                  >
                    <div className="detail-item-header">
                      <span
                        className="detail-tag"
                        style={{
                          backgroundColor:
                            categoryMap[event.category]?.iconBg ||
                            DEFAULT_ICON_BG,
                          color:
                            categoryMap[event.category]?.color || DEFAULT_COLOR,
                        }}
                      >
                        {copy.categories[event.category] || event.category}
                      </span>
                    </div>
                    <h4
                      className={`detail-title ${event.is_completed ? "is-completed" : ""}`}
                    >
                      {event.title}
                    </h4>
                    <div className="detail-fields">
                      <div className="detail-row">
                        <label>{copy.time}</label>
                        <span>
                          {new Date(event.start_time).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {" - "}
                          {new Date(event.end_time).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {event.location ? (
                        <div className="detail-row">
                          <label>{copy.location}</label>
                          <span>{event.location}</span>
                        </div>
                      ) : null}
                      {event.description ? (
                        <div className="detail-row">
                          <label>{copy.note}</label>
                          <span>{event.description}</span>
                        </div>
                      ) : null}
                      {event.type === "task" ? (
                        <div
                          className="detail-row"
                          style={{ alignItems: "center" }}
                        >
                          <label>{copy.status}</label>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleTask(
                                event.event_id,
                                event.is_completed,
                              )
                            }
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              padding: 0,
                              fontFamily: "inherit",
                            }}
                            title={
                                event.is_completed
                                  ? copy.markAsTodo || "Mark as To Do"
                                  : copy.markAsDone || "Mark as Done"
                              }
                          >
                            <span
                              style={{
                                width: "18px",
                                height: "18px",
                                borderRadius: "50%",
                                border: event.is_completed
                                  ? "2px solid #10b981"
                                  : "2px solid #cbd5e1",
                                backgroundColor: event.is_completed
                                  ? "#10b981"
                                  : "transparent",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#fff",
                                fontSize: "10px",
                                flexShrink: 0,
                                transition: "all 0.2s ease",
                              }}
                            >
                              {event.is_completed && <FiCheck size={10} />}
                            </span>
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: "12px",
                                color: event.is_completed
                                  ? "#10b981"
                                  : "#f59e0b",
                              }}
                            >
                                {event.is_completed ? (copy.completed || "DONE") : (copy.pending || "TO DO")}
                              </span>
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {(isAdmin ||
                      (isManager && !["ADMIN", "HR"].includes(event.creator_role)) ||
                      event.created_by === currentUser?.user_id) && (
                      <div
                        className="detail-item-actions"
                        style={{
                          marginTop: "1rem",
                          display: "flex",
                          gap: "0.5rem",
                          justifyContent: "center",
                          alignItems: "center",
                        }}
                      >
                        {new Date(event.start_time) > new Date() && (
                          <button
                            className="calendar-action-btn"
                            style={{
                              padding: "4px 12px",
                              fontSize: "12px",
                              border: "1px solid #e2e8f0",
                            }}
                            onClick={() => handleEventClick(event)}
                          >
                             {copy.edit}
                          </button>
                        )}
                        <button
                          className="calendar-action-btn"
                          style={{
                            padding: "4px 12px",
                            fontSize: "12px",
                            backgroundColor: "#fff5f5",
                            color: "#e53e3e",
                            border: "1px solid #feb2b2",
                          }}
                          onClick={async () => {
                            setDeletePopup({
                              isOpen: true,
                              eventId: event.event_id,
                              message:
                                copy.deleteConfirm ||
                                "Are you sure you want to delete this event?",
                            });
                          }}
                        >
                           {copy.delete}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="calendar-empty-state">{copy.noAgenda}</div>
              )}
            </div>
          </aside>
        </main>
      </div>

      {isCreateModalOpen
        ? createPortal(
            <div
              className="calendar-modal-backdrop"
              onClick={() => setIsCreateModalOpen(false)}
            >
              <div
                className="calendar-modal"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="calendar-modal-header">
                  <h3>
                    {isEditMode
                      ? copy.editAgenda
                      : currentUser?.roles?.includes("EMPLOYEE") &&
                          !isAdmin &&
                          !isManager
                        ? copy.newTask
                        : copy.createAgenda}
                  </h3>
                  <button
                    type="button"
                    className="close-details-btn"
                    onClick={() => setIsCreateModalOpen(false)}
                  >
                    <FiX size={20} />
                  </button>
                </div>

                <form className="calendar-form" onSubmit={handleSaveAgenda}>
                  {/* {formError && (
                    <div
                      className="calendar-error-banner"
                      style={{ marginBottom: "16px" }}
                    >
                      {formError}
                    </div>
                  )} */}
                  <label className="calendar-form-field">
                    <span>{copy.titleField}</span>
                    <input
                      required
                      value={formState.title}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          title: event.target.value,
                        }))
                      }
                    />
                  </label>

                  {!(
                    currentUser?.roles?.includes("EMPLOYEE") &&
                    !isAdmin &&
                    !isManager
                  ) && (
                    <label className="calendar-form-field">
                      <span>{copy.agendaTypeField}</span>
                      <FormSelect
                        value={formState.type}
                        onChange={(newType) => {
                          setFormState((prev) => ({
                            ...prev,
                            type: newType,
                            category:
                              newType === "task"
                                ? "Personal"
                                : prev.category === "Personal"
                                  ? "Meeting"
                                  : prev.category,
                            // Reset gán nếu đổi loại hình
                            department_id:
                              newType === "department"
                                ? prev.department_id
                                : null,
                            assigned_to:
                              newType === "task" ? prev.assigned_to : null,
                          }));
                        }}
                        options={agendaTypeOptions}
                        placeholder={copy.agendaTypeField}
                      />
                    </label>
                  )}

                  {/* Ẩn các trường gán và danh mục nếu là Personal Agenda (task) */}
                  {formState.type !== "task" && (
                    <>
                      <label className="calendar-form-field">
                        <span>{copy.category}</span>
                        <FormSelect
                          value={formState.category}
                          onChange={(value) =>
                            setFormState((prev) => ({
                              ...prev,
                              category: value,
                            }))
                          }
                          options={categoryOptions}
                          placeholder={copy.category}
                        />
                      </label>

                      {isAdmin && formState.type === "department" && (
                        <label className="calendar-form-field">
                          <span>{copy.assignDepartment}</span>
                          <FormSelect
                            value={formState.department_id || ""}
                            onChange={(value) =>
                              setFormState((prev) => ({
                                ...prev,
                                department_id: value || null,
                                // Tự động chuyển type sang department nếu có chọn phòng ban
                                type: value ? "department" : prev.type,
                              }))
                            }
                            options={departmentOptions}
                            placeholder={copy.assignDepartment}
                          />
                        </label>
                      )}

                      {(isAdmin || isManager) && (
                        <label className="calendar-form-field full-width">
                          <span>{copy.assignEmployee}</span>
                          <MultiSelect
                            selectedValues={formState.assigned_to}
                            onChange={(values) =>
                              setFormState((prev) => ({
                                ...prev,
                                assigned_to: values,
                              }))
                            }
                            options={userOptions}
                          />
                        </label>
                      )}
                    </>
                  )}

                  <label className="calendar-form-field">
                    <span>{copy.start}</span>
                    <div className="calendar-date-time-group">
                      <input
                        required
                        type="date"
                        value={getDatePart(formState.start_time)}
                        onChange={(event) =>
                          updateDateTimeField(
                            "start_time",
                            "date",
                            event.target.value,
                          )
                        }
                      />
                      <input
                        required
                        type="time"
                        value={getTimePart(formState.start_time)}
                        onChange={(event) =>
                          updateDateTimeField(
                            "start_time",
                            "time",
                            event.target.value,
                          )
                        }
                      />
                    </div>
                  </label>

                  <label className="calendar-form-field">
                    <span>{copy.end}</span>
                    <div className="calendar-date-time-group">
                      <input
                        required
                        type="date"
                        value={getDatePart(formState.end_time)}
                        onChange={(event) =>
                          updateDateTimeField(
                            "end_time",
                            "date",
                            event.target.value,
                          )
                        }
                      />
                      <input
                        required
                        type="time"
                        value={getTimePart(formState.end_time)}
                        onChange={(event) =>
                          updateDateTimeField(
                            "end_time",
                            "time",
                            event.target.value,
                          )
                        }
                      />
                    </div>
                  </label>

                  <label className="calendar-form-field">
                    <span>{copy.description}</span>
                    <textarea
                      rows="4"
                      value={formState.description}
                      onChange={(event) =>
                        setFormState((prev) => ({
                          ...prev,
                          description: event.target.value,
                        }))
                      }
                    />
                  </label>

                  <div className="calendar-form-actions">
                    <button
                      type="button"
                      className="calendar-action-btn"
                      onClick={() => setIsCreateModalOpen(false)}
                    >
                      {copy.cancel}
                    </button>
                    <button
                      type="submit"
                      className="calendar-action-btn btn-primary"
                      disabled={isSubmitting}
                    >
                      {isSubmitting
                        ? copy.saving
                        : isEditMode
                          ? copy.updateAgenda
                          : copy.createAgendaButton}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body,
          )
        : null}

      {conflictPopup.isOpen
        ? createPortal(
            <div
              className="calendar-confirm-backdrop"
              onClick={() => setConflictPopup({ isOpen: false, message: "" })}
            >
              <div
                className="calendar-confirm-modal"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
              >
                <div className="calendar-confirm-header">
                  <div className="calendar-confirm-icon" aria-hidden="true">
                    !
                  </div>
                  <button
                    type="button"
                    className="calendar-confirm-close"
                    onClick={() =>
                      setConflictPopup({ isOpen: false, message: "" })
                    }
                    aria-label="Close"
                  >
                    <FiX size={18} />
                  </button>
                </div>

                <h3 className="calendar-confirm-title">
                  {copy.scheduleConflictTitle || "Schedule conflict"}
                </h3>
                <p className="calendar-confirm-message">
                  {conflictPopup.message}
                </p>

                <div className="calendar-confirm-actions">
                  <button
                    type="button"
                    className="calendar-confirm-btn calendar-confirm-cancel"
                    onClick={() =>
                      setConflictPopup({ isOpen: false, message: "" })
                    }
                  >
                    {copy.cancel || "Cancel"}
                  </button>
                  <button
                    type="button"
                    className="calendar-confirm-btn calendar-confirm-primary"
                    onClick={() =>
                      setConflictPopup({ isOpen: false, message: "" })
                    }
                  >
                    {copy.confirm || "Confirm"}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {deletePopup.isOpen
        ? createPortal(
            <div
              className="calendar-confirm-backdrop"
              onClick={() =>
                setDeletePopup({ isOpen: false, eventId: null, message: "" })
              }
            >
              <div
                className="calendar-confirm-modal is-danger"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
              >
                <div className="calendar-confirm-header">
                  <div className="calendar-confirm-icon is-danger" aria-hidden="true">
                    <FiX size={16} />
                  </div>
                  <button
                    type="button"
                    className="calendar-confirm-close"
                    onClick={() =>
                      setDeletePopup({ isOpen: false, eventId: null, message: "" })
                    }
                    aria-label="Close"
                  >
                    <FiX size={18} />
                  </button>
                </div>

                <h3 className="calendar-confirm-title is-danger">
                  {copy.confirmDeletionTitle || "Confirm Deletion"}
                </h3>
                <p className="calendar-confirm-message">
                  {deletePopup.message}
                </p>

                <div className="calendar-confirm-actions">
                  <button
                    type="button"
                    className="calendar-confirm-btn calendar-confirm-cancel"
                    onClick={() =>
                      setDeletePopup({ isOpen: false, eventId: null, message: "" })
                    }
                    disabled={isDeleting}
                  >
                    {copy.cancel || "Cancel"}
                  </button>
                  <button
                    type="button"
                    className="calendar-confirm-btn calendar-confirm-danger"
                    onClick={handleConfirmDelete}
                    disabled={isDeleting}
                  >
                    {isDeleting ? (copy.deleting || "Deleting...") : (copy.confirm || "Confirm")}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </PageLayout>
  );
};

export default CalendarManagementPage;
