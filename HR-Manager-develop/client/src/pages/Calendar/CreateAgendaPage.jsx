import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import {
  createCalendarEvent,
} from "../../services/calendar.service";
import { getCurrentUserProfile } from "../../services/profile.service";
import { getAllDepartments } from "../../services/department.service";
import { getAllUsers } from "../../services/user.service";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";
import "./CreateAgendaPage.css";

const BASE_CATEGORY_MAP = {
  Meeting: { color: "#38c7ab", label: "Meeting" },
  Training: { color: "#f0b44c", label: "Training" },
  Interview: { color: "#7b8cff", label: "Interview" },
  Orientation: { color: "#ef7d90", label: "Orientation" },
  Personal: { color: "#6366f1", label: "Personal" },
};
const DEFAULT_COLOR = "#38c7ab";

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
  assigned_to: [],
};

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

const FormSelect = ({ value, onChange, options, placeholder }) => (
  <select
    className="calendar-select"
    value={value}
    onChange={(e) => onChange(e.target.value)}
    required
  >
    <option value="" disabled>
      {placeholder}
    </option>
    {options.map((opt) => (
      <option key={opt.value} value={opt.value}>
        {opt.label}
      </option>
    ))}
  </select>
);

const CreateAgendaPage = () => {
  const navigate = useNavigate();
  const { language } = useAppPreferences();
  const { showSuccess, showError } = useToast();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].calendar;

  const [currentUser, setCurrentUser] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchContext = async () => {
      try {
        const [profile, depts, allUsers] = await Promise.all([
          getCurrentUserProfile(),
          getAllDepartments(),
          getAllUsers(),
        ]);
        setCurrentUser(profile);
        setDepartments(depts);
        setUsers(allUsers);
        
        // Default start/end time to next hour
        const now = new Date();
        now.setMinutes(0, 0, 0);
        now.setHours(now.getHours() + 1);
        const startStr = formatForLocalDateTimeInput(now);
        const endStr = formatForLocalDateTimeInput(new Date(now.getTime() + 60 * 60 * 1000));
        
        setFormState(prev => ({
            ...prev,
            start_time: startStr,
            end_time: endStr
        }));
      } catch (err) {
        console.error("Failed to load context:", err);
      }
    };
    fetchContext();
  }, []);

  const formatForLocalDateTimeInput = (dateLike) => {
    if (!dateLike) return "";
    const d = new Date(dateLike);
    if (isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const getDatePart = (datetimeStr) => datetimeStr ? datetimeStr.split("T")[0] : "";
  const getTimePart = (datetimeStr) => datetimeStr ? datetimeStr.split("T")[1] : "";

  const updateDateTimeField = (field, part, nextValue) => {
    setFormState((prev) => {
      const currentValue = prev[field];
      const currentDate = getDatePart(currentValue);
      const currentTime = getTimePart(currentValue);
      const nextDate = part === "date" ? nextValue : currentDate;
      const nextTime = part === "time" ? nextValue : currentTime;
      const composed = nextDate && nextTime ? `${nextDate}T${nextTime}` : nextDate ? `${nextDate}T${nextTime || "00:00"}` : "";

      // Same-day enforcement: end always shares the start's date.
      if (field === "start_time") {
        const endTime = getTimePart(prev.end_time) || "";
        return {
          ...prev,
          start_time: composed,
          end_time: nextDate ? `${nextDate}T${endTime || nextTime || "00:00"}` : "",
        };
      }

      return { ...prev, [field]: composed };
    });
  };

  const isAdmin = currentUser?.roles?.includes("ADMIN");
  const isManager = currentUser?.roles?.includes("MANAGER") || currentUser?.roles?.includes("HR");
  const isEmployeeOnly = currentUser?.roles?.includes("EMPLOYEE") && !isAdmin && !isManager;

  const agendaTypeOptions = useMemo(() => {
    let available = AGENDA_TYPES;
    if (!isAdmin) {
      available = available.filter((t) => t.id !== "company");
      if (!isManager) {
        available = available.filter((t) => t.id === "task");
      }
    }
    return available.map((item) => ({
      value: item.id,
      label: copy.agendaTypes[item.id] || item.label,
    }));
  }, [copy.agendaTypes, isAdmin, isManager]);

  const categoryOptions = useMemo(() => {
    const availableCategories = Object.keys(BASE_CATEGORY_MAP);
    return availableCategories.map((category) => ({
      value: category,
      label: copy.categories[category] || category,
    }));
  }, [copy.categories]);

  const departmentOptions = useMemo(() => [
    { value: "", label: copy.none },
    ...departments.map((dept) => ({ value: dept.department_id, label: dept.name })),
  ], [copy.none, departments]);

  const userOptions = useMemo(() => {
    let filteredUsers = users;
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
  }, [copy.none, users, isManager, isAdmin, currentUser?.department_id]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    const start = new Date(formState.start_time);
    const now = new Date();
    
    if (start < now) {
      showError(copy.cannotSchedulePast || "Cannot schedule events in the past.");
      setIsSubmitting(false);
      return;
    }

    if (getDatePart(formState.start_time) !== getDatePart(formState.end_time)) {
      showError(copy.sameDayOnly || "Events must start and end on the same day.");
      setIsSubmitting(false);
      return;
    }

    const end = new Date(formState.end_time);
    if (end <= start) {
      showError(copy.endAfterStart || "End time must be after start time.");
      setIsSubmitting(false);
      return;
    }

    try {
      const payload = {
        ...formState,
        color: BASE_CATEGORY_MAP[formState.category]?.color || DEFAULT_COLOR,
      };
      await createCalendarEvent(payload);
      showSuccess(copy.successCreateSchedule || "Schedule created successfully");
      navigate("/calendar");
    } catch (error) {
      const msg = error?.message || copy.failedSaveAgenda;
      showError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageLayout>
      <div className="create-agenda-container">
        <header className="create-agenda-header">
          <h1>{copy.createAgenda}</h1>
          <button className="back-btn" onClick={() => navigate("/calendar")}>
            {copy.cancel}
          </button>
        </header>

        <main className="create-agenda-main">
          <form className="agenda-full-form" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label className="calendar-form-field">
                <span>{copy.titleField}</span>
                <input
                  required
                  value={formState.title}
                  onChange={(e) => setFormState((prev) => ({ ...prev, title: e.target.value }))}
                />
              </label>

              {!isEmployeeOnly && (
                <label className="calendar-form-field">
                  <span>{copy.agendaTypeField}</span>
                  <FormSelect
                    value={formState.type}
                    onChange={(newType) => {
                      setFormState((prev) => ({
                        ...prev,
                        type: newType,
                        category: newType === "task" ? "Personal" : prev.category === "Personal" ? "Meeting" : prev.category,
                        department_id: newType === "department" ? prev.department_id : null,
                        assigned_to: newType === "task" ? prev.assigned_to : [],
                      }));
                    }}
                    options={agendaTypeOptions}
                    placeholder={copy.agendaTypeField}
                  />
                </label>
              )}

              {formState.type !== "task" && (
                <>
                  <label className="calendar-form-field">
                    <span>{copy.category}</span>
                    <FormSelect
                      value={formState.category}
                      onChange={(value) => setFormState((prev) => ({ ...prev, category: value }))}
                      options={categoryOptions}
                      placeholder={copy.category}
                    />
                  </label>

                  {isAdmin && formState.type === "department" && (
                    <label className="calendar-form-field">
                      <span>{copy.assignDepartment}</span>
                      <FormSelect
                        value={formState.department_id || ""}
                        onChange={(value) => setFormState((prev) => ({
                          ...prev,
                          department_id: value || null,
                          type: value ? "department" : prev.type,
                        }))}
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
                        onChange={(values) => setFormState((prev) => ({ ...prev, assigned_to: values }))}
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
                    onChange={(e) => updateDateTimeField("start_time", "date", e.target.value)}
                  />
                  <input
                    required
                    type="time"
                    value={getTimePart(formState.start_time)}
                    onChange={(e) => updateDateTimeField("start_time", "time", e.target.value)}
                  />
                </div>
              </label>

              <label className="calendar-form-field">
                <span>{copy.end}</span>
                <div className="calendar-date-time-group">
                  <input
                    required
                    type="date"
                    value={getDatePart(formState.start_time)}
                    disabled
                    title="Events must start and end on the same day"
                  />
                  <input
                    required
                    type="time"
                    value={getTimePart(formState.end_time)}
                    onChange={(e) => updateDateTimeField("end_time", "time", e.target.value)}
                  />
                </div>
              </label>
            </div>

            <label className="calendar-form-field full-width">
              <span>{copy.description}</span>
              <textarea
                rows="5"
                value={formState.description}
                onChange={(e) => setFormState((prev) => ({ ...prev, description: e.target.value }))}
              />
            </label>

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={isSubmitting}>
                {isSubmitting ? copy.saving : copy.createAgendaButton}
              </button>
            </div>
          </form>
        </main>
      </div>
    </PageLayout>
  );
};

export default CreateAgendaPage;
