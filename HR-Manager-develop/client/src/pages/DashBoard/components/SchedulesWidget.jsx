import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiCheck, FiChevronDown, FiPlus, FiX } from "react-icons/fi";
import { Link } from "react-router-dom";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { createCalendarEvent } from "../../../services/calendar.service";
import { getAllDepartments } from "../../../services/department.service";
import { getCurrentUserProfile } from "../../../services/profile.service";
import { getAllUsers } from "../../../services/user.service";
import "./SchedulesWidget.css";

const BASE_CATEGORY_MAP = {
  Meeting: { label: "Meeting" },
  Training: { label: "Training" },
  Interview: { label: "Interview" },
  Orientation: { label: "Orientation" },
  Personal: { label: "Personal" },
};

const AGENDA_TYPES = [
  { id: "company", label: "Company" },
  { id: "department", label: "Department" },
  { id: "task", label: "Personal" },
];

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "Personal",
  type: "task",
  start_time: "",
  end_time: "",
  department_id: "",
  assigned_to: "",
};

const DEFAULT_COLOR_MAP = {
  Meeting: "#38c7ab",
  Training: "#f0b44c",
  Interview: "#7b8cff",
  Orientation: "#ef7d90",
  Personal: "#6366f1",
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

function buildTodayFormState(isEmployeeOnly) {
  const start = new Date();
  const end = new Date();

  start.setMinutes(0, 0, 0);
  if (start.getHours() < 8) {
    start.setHours(9, 0, 0, 0);
  } else {
    start.setHours(start.getHours() + 1, 0, 0, 0);
  }
  end.setTime(start.getTime() + 60 * 60 * 1000);

  return {
    ...EMPTY_FORM,
    type: isEmployeeOnly ? "task" : EMPTY_FORM.type,
    start_time: formatForLocalDateTimeInput(start.toISOString()),
    end_time: formatForLocalDateTimeInput(end.toISOString()),
  };
}

function updateDateTimeValue(currentValue, part, nextValue) {
  const currentDate = getDatePart(currentValue);
  const currentTime = getTimePart(currentValue);
  const nextDate = part === "date" ? nextValue : currentDate;
  const nextTime = part === "time" ? nextValue : currentTime;

  if (!nextDate) {
    return "";
  }

  return `${nextDate}T${nextTime || "00:00"}`;
}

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

export default function SchedulesWidget({
  schedules = [],
  onScheduleCreated,
}) {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].calendar;
  const todayKey = formatDateKey(new Date());
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [conflictPopup, setConflictPopup] = useState({
    isOpen: false,
    message: "",
  });
  const [currentUser, setCurrentUser] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);

  const todaySchedules = useMemo(() => {
    return [...schedules]
      .filter((schedule) => formatDateKey(schedule.start_time) === todayKey)
      .sort(
        (first, second) =>
          new Date(first.start_time).getTime() - new Date(second.start_time).getTime(),
      );
  }, [schedules, todayKey]);

  const isAdmin = currentUser?.roles?.some((role) =>
    ["ADMIN", "HR"].includes(role),
  );
  const isManager = currentUser?.roles?.includes("MANAGER");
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
      Object.keys(BASE_CATEGORY_MAP).map((category) => ({
        value: category,
        label: copy.categories[category] || category,
      })),
    [copy.categories],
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

  const userOptions = useMemo(() => {
    let filteredUsers = users;
    if (isManager && !isAdmin && currentUser?.department_id) {
      filteredUsers = users.filter(
        (user) => user.department_id === currentUser.department_id,
      );
    }

    return [
      { value: "", label: copy.none },
      ...filteredUsers.map((user) => ({
        value: user.user_id,
        label: `${user.name}${user.department_id ? ` (Dept ${user.department_id})` : ""}`,
      })),
    ];
  }, [copy.none, currentUser?.department_id, isAdmin, isManager, users]);

  useEffect(() => {
    if (!isCreateModalOpen && currentUser) {
      return;
    }

    let isMounted = true;

    const loadFormContext = async () => {
      try {
        const user = await getCurrentUserProfile();
        if (!isMounted) {
          return;
        }

        setCurrentUser(user);

        const userIsAdmin = user?.roles?.some((role) =>
          ["ADMIN", "HR"].includes(role),
        );
        const userIsManager = user?.roles?.includes("MANAGER");

        const promises = [];
        if (userIsAdmin) {
          promises.push(
            getAllDepartments().then((data) => {
              if (isMounted) {
                setDepartments(data);
              }
            }),
          );
        }
        if (userIsAdmin || userIsManager) {
          promises.push(
            getAllUsers().then((data) => {
              if (isMounted) {
                setUsers(data);
              }
            }),
          );
        }

        await Promise.allSettled(promises);
      } catch (error) {
        console.error("Failed to load dashboard schedule form context", error);
      }
    };

    loadFormContext();

    return () => {
      isMounted = false;
    };
  }, [isCreateModalOpen, currentUser]);

  const openCreateModal = () => {
    const isEmployeeOnly =
      currentUser?.roles?.includes("EMPLOYEE") && !isAdmin && !isManager;

    setFormState(buildTodayFormState(isEmployeeOnly));
    setFormError("");
    setIsCreateModalOpen(true);
  };

  const handleSaveAgenda = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError("");

    const start = new Date(formState.start_time);
    if (Number.isNaN(start.getTime()) || start < new Date()) {
      setFormError(
        copy.cannotSchedulePast || "Cannot schedule events in the past.",
      );
      setIsSubmitting(false);
      return;
    }

    try {
      await createCalendarEvent({
        ...formState,
        color: DEFAULT_COLOR_MAP[formState.category] || DEFAULT_COLOR_MAP.Meeting,
      });

      setIsCreateModalOpen(false);
      setFormState(EMPTY_FORM);
      if (onScheduleCreated) {
        await onScheduleCreated();
      }
    } catch (error) {
      if (error?.code === "SCHEDULE_CONFLICT" || error?.status === 409) {
        setConflictPopup({
          isOpen: true,
          message:
            error?.message ||
            (copy.scheduleConflict ||
              "This time overlaps with an existing schedule. Please choose a different time."),
        });
        return;
      }
      const message =
        error?.message || copy.failedSaveAgenda;
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="widget-card schedules-widget">
      <div className="schedules-topbar">
        <div>
          <h3 className="widget-title">{copy.todaysSchedules || "Today's schedules"}</h3>
          <p className="today-caption">
            {new Date().toLocaleDateString(language, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        {canCreate ? (
          <button
            type="button"
            className="quick-create-btn"
            onClick={openCreateModal}
            aria-label={copy.createAgendaButton}
            title={copy.createAgendaButton}
          >
            <FiPlus size={16} />
          </button>
        ) : null}
      </div>

      <div className="today-schedule-list">
        {todaySchedules.length > 0 ? (
          todaySchedules.map((schedule, index) => (
            <article
              key={schedule.event_id || `${todayKey}-${index}`}
              className="today-schedule-item"
            >
              <div className="today-schedule-meta">
                <span className="schedule-category">{copy.categories[schedule.category] || schedule.category || copy.categories.Event}</span>
                <span className="schedule-time">
                  {new Date(schedule.start_time).toLocaleTimeString(language, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {schedule.end_time
                    ? ` - ${new Date(schedule.end_time).toLocaleTimeString(language, {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : ""}
                </span>
              </div>
              <div className="schedule-title">{schedule.title}</div>
              {schedule.description ? (
                <p className="schedule-description">{schedule.description}</p>
              ) : null}
            </article>
          ))
        ) : (
          <div className="no-schedules">{copy.noAgenda}</div>
        )}
      </div>

      <div className="widget-footer-link">
        <Link to="/calendar" className="widget-footer-anchor">
          {appText[locale].accounts.viewDetails} →
        </Link>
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
                {currentUser?.roles?.includes("EMPLOYEE") && !isAdmin && !isManager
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
              {formError ? (
                <div className="calendar-error-banner">{formError}</div>
              ) : null}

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

              {!(currentUser?.roles?.includes("EMPLOYEE") && !isAdmin && !isManager) ? (
                <label className="calendar-form-field">
                  <span>{copy.agendaTypeField}</span>
                  <FormSelect
                    value={formState.type}
                    onChange={(newType) =>
                      setFormState((prev) => ({
                        ...prev,
                        type: newType,
                        category:
                          newType === "task"
                            ? "Personal"
                            : prev.category === "Personal"
                              ? "Meeting"
                              : prev.category,
                        department_id:
                          newType === "department" ? prev.department_id : "",
                        assigned_to: newType === "task" ? prev.assigned_to : "",
                      }))
                    }
                    options={agendaTypeOptions}
                    placeholder={copy.agendaTypeField}
                  />
                </label>
              ) : null}

              {formState.type !== "task" ? (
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

                  {isAdmin && formState.type === "department" ? (
                    <label className="calendar-form-field">
                      <span>{copy.assignDepartment}</span>
                      <FormSelect
                        value={formState.department_id || ""}
                        onChange={(value) =>
                          setFormState((prev) => ({
                            ...prev,
                            department_id: value || "",
                          }))
                        }
                        options={departmentOptions}
                        placeholder={copy.assignDepartment}
                      />
                    </label>
                  ) : null}

                  {isManager ? (
                    <label className="calendar-form-field">
                      <span>{copy.assignEmployee}</span>
                      <FormSelect
                        value={formState.assigned_to || ""}
                        onChange={(value) =>
                          setFormState((prev) => ({
                            ...prev,
                            assigned_to: value || "",
                          }))
                        }
                        options={userOptions}
                        placeholder={copy.assignEmployee}
                      />
                    </label>
                  ) : null}
                </>
              ) : null}

              <label className="calendar-form-field">
                <span>{copy.start}</span>
                <div className="calendar-date-time-group">
                  <input
                    required
                    type="date"
                    value={getDatePart(formState.start_time)}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        start_time: updateDateTimeValue(
                          prev.start_time,
                          "date",
                          event.target.value,
                        ),
                      }))
                    }
                  />
                  <input
                    required
                    type="time"
                    value={getTimePart(formState.start_time)}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        start_time: updateDateTimeValue(
                          prev.start_time,
                          "time",
                          event.target.value,
                        ),
                      }))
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
                      setFormState((prev) => ({
                        ...prev,
                        end_time: updateDateTimeValue(
                          prev.end_time,
                          "date",
                          event.target.value,
                        ),
                      }))
                    }
                  />
                  <input
                    required
                    type="time"
                    value={getTimePart(formState.end_time)}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        end_time: updateDateTimeValue(
                          prev.end_time,
                          "time",
                          event.target.value,
                        ),
                      }))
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
                  {isSubmitting ? copy.saving : copy.createAgendaButton}
                </button>
              </div>
            </form>
          </div>
        </div>
        , document.body)
        : null}

      {conflictPopup.isOpen
        ? createPortal(
            <div
              className="calendar-confirm-backdrop"
              onClick={() =>
                setConflictPopup({ isOpen: false, message: "" })
              }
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
                  {copy.scheduleConflictTitle}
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
                    {copy.cancel}
                  </button>
                  <button
                    type="button"
                    className="calendar-confirm-btn calendar-confirm-primary"
                    onClick={() =>
                      setConflictPopup({ isOpen: false, message: "" })
                    }
                  >
                    {copy.confirm}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
