import React, { useState } from "react";
import { FiX } from "react-icons/fi";
import axios from "axios";
import BASE_URL from "../../../config/api.js";
import { durationPreviewSx } from "./leaveFormStyles.js";

/* ─── Helpers (duplicated from page — kept local to avoid cross-file coupling) ── */

const getTodayKey = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const toInputDate = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const normalizeDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

const calculateLeaveDays = (startDate, endDate) => {
  if (!startDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate || startDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const diffMs = e.getTime() - s.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  return diffDays >= 0 ? diffDays + 1 : 0;
};

const formatDuration = (startDate, endDate, leaveDaysFromApi = null) => {
  const days =
    typeof leaveDaysFromApi === "number" && Number.isFinite(leaveDaysFromApi)
      ? leaveDaysFromApi
      : calculateLeaveDays(startDate, endDate);
  const safeDays = days > 0 ? days : 1;
  return `${safeDays} ${safeDays === 1 ? "Day" : "Days"}`;
};

/* ─── Component ─────────────────────────────────────────────────────────────── */

const SubmitLeaveModal = ({ onClose, onSuccess, enforceNoPastDates = false }) => {
  const [form, setForm] = useState({
    start_date: "",
    end_date: "",
    leave_type: "ANNUAL",
    reason: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [dateErrorPopup, setDateErrorPopup] = useState("");
  const minDate = toInputDate(getTodayKey());

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setDateErrorPopup("");
    if (!form.start_date || !form.end_date) {
      setError("Start date and end date are required.");
      return;
    }

    if (enforceNoPastDates) {
      const today = getTodayKey();
      const start = normalizeDate(form.start_date);
      const end = normalizeDate(form.end_date);
      if ((start && start < today) || (end && end < today)) {
        setDateErrorPopup("Past dates are not allowed when submitting leave.");
        return;
      }
    }

    if (new Date(form.end_date) < new Date(form.start_date)) {
      setError("End date must be on or after start date.");
      return;
    }
    setSubmitting(true);
    try {
      await axios.post(`${BASE_URL}/leaves`, form, { withCredentials: true });
      onSuccess();
      onClose();
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to submit leave request.";
      if (message.toLowerCase().includes("past")) {
        setDateErrorPopup(message);
      } else {
        setError(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="leave-modal-overlay" onClick={onClose}>
      <div className="leave-modal" onClick={(e) => e.stopPropagation()}>
        <div className="leave-modal-header">
          <h2>Submit Leave Request</h2>
          <button type="button" className="leave-icon-button" onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <form id="leave-request-form" className="leave-modal-form" onSubmit={handleSubmit}>
          <label className="leave-form-label">
            Leave Type <span className="required">*</span>
            <select
              name="leave_type"
              value={form.leave_type}
              onChange={handleChange}
              className="leave-form-input"
              required
            >
              <option value="ANNUAL">Annual Leave</option>
              <option value="SICK">Sick Leave</option>
              <option value="CASUAL">Casual Leave</option>
              <option value="OTHER">Other Leave</option>
            </select>
          </label>
          <label className="leave-form-label">
            Start Date <span className="required">*</span>
            <input
              type="date"
              name="start_date"
              value={form.start_date}
              onChange={handleChange}
              className="leave-form-input"
              min={enforceNoPastDates ? minDate : undefined}
              required
            />
          </label>
          <label className="leave-form-label">
            End Date <span className="required">*</span>
            <input
              type="date"
              name="end_date"
              value={form.end_date}
              min={form.start_date || (enforceNoPastDates ? minDate : undefined)}
              onChange={handleChange}
              className="leave-form-input"
              required
            />
          </label>
          <label className="leave-form-label">
            Reason
            <textarea
              name="reason"
              value={form.reason}
              onChange={handleChange}
              className="leave-form-textarea"
              placeholder="Optional — describe the reason for leave"
              rows={3}
              maxLength={500}
            />
          </label>

          {form.start_date && form.end_date && (
            <div className="leave-duration-preview" style={durationPreviewSx}>
              <strong>Calculated Duration:</strong>{" "}
              {formatDuration(form.start_date, form.end_date)}
              <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b" }}>
                (Inclusive date range)
              </p>
            </div>
          )}

          {error && <p className="leave-form-error">{error}</p>}
        </form>

        <div className="leave-modal-actions">
          <button type="button" className="leave-btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="leave-request-form"
            className="leave-btn-primary"
            disabled={submitting}
          >
            {submitting ? "Submitting…" : "Submit Request"}
          </button>
        </div>
      </div>

      {dateErrorPopup ? (
        <div
          className="leave-modal-overlay"
          onClick={(evt) => {
            evt.stopPropagation();
            setDateErrorPopup("");
          }}
        >
          <div
            className="leave-modal"
            style={{ maxWidth: "420px" }}
            onClick={(evt) => evt.stopPropagation()}
          >
            <div
              className="leave-modal-header"
              style={{ borderBottom: "none", paddingBottom: 0 }}
            >
              <h2
                style={{
                  fontSize: "20px",
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  color: "#ef6b6b",
                }}
              >
                <FiX size={20} />
                Invalid Leave Date
              </h2>
              <button
                type="button"
                className="leave-icon-button"
                onClick={() => setDateErrorPopup("")}
                aria-label="Close"
              >
                <FiX size={18} />
              </button>
            </div>
            <div
              style={{
                padding: "0 24px 20px",
                color: "var(--leave-muted)",
                fontSize: "14px",
                lineHeight: 1.5,
              }}
            >
              {dateErrorPopup}
            </div>
            <div className="leave-modal-actions">
              <button
                type="button"
                className="leave-btn-primary"
                style={{ backgroundColor: "#ef6b6b" }}
                onClick={() => setDateErrorPopup("")}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default SubmitLeaveModal;
