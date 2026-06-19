import React, { useEffect, useState } from "react";
import { FiX } from "react-icons/fi";
import axios from "axios";
import BASE_URL from "../../../config/api.js";
import { durationPreviewSx } from "./leaveFormStyles.js";
import { useToast } from "../../../contexts/ToastContext.jsx";

/* ─── Helpers (duplicated from page — kept local to avoid cross-file coupling) ── */

/**
 * Converts any date value (ISO string, Date object, YYYY-MM-DD) to the
 * "YYYY-MM-DD" format required by <input type="date">.
 */
const toInputDate = (value) => {
  if (!value) return "";
  // If already in YYYY-MM-DD format, return as-is
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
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

const EditLeaveModal = ({ row, onClose, onSuccess }) => {
  const { showSuccess, showError } = useToast();
  const [form, setForm] = useState(() => ({
    start_date: toInputDate(row?.startDate),
    end_date: toInputDate(row?.endDate),
    leave_type: row?.type || "ANNUAL",
    reason: row?.reason === "-" ? "" : row?.reason || "",
  }));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!row) return;
    setForm({
      start_date: toInputDate(row.startDate),
      end_date: toInputDate(row.endDate),
      leave_type: row.type || "ANNUAL",
      reason: row.reason === "-" ? "" : row.reason || "",
    });
  }, [row]);

  if (!row) return null;

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.start_date || !form.end_date) {
      setError("Start date and end date are required.");
      return;
    }
    if (new Date(form.end_date) < new Date(form.start_date)) {
      setError("End date must be on or after start date.");
      return;
    }

    setSubmitting(true);
    try {
      await axios.patch(`${BASE_URL}/leaves/${row.requestId}`, form, {
        withCredentials: true,
      });
      showSuccess("Leave request updated successfully");
      onSuccess?.();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to update leave request.";
      setError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="leave-modal-overlay" onClick={onClose}>
      <div className="leave-modal" onClick={(e) => e.stopPropagation()}>
        <div className="leave-modal-header">
          <h2>Edit Leave Request</h2>
          <button
            type="button"
            className="leave-icon-button"
            onClick={onClose}
            aria-label="Close"
          >
            <FiX size={18} />
          </button>
        </div>

        <form
          id="leave-edit-form"
          className="leave-modal-form"
          onSubmit={handleSubmit}
        >
          <label className="leave-form-label">
            Leave Type <span className="required">*</span>
            <select
              name="leave_type"
              value={form.leave_type}
              onChange={handleChange}
              className="leave-form-input"
              required
              disabled
              title="Leave type cannot be changed"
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
              required
            />
          </label>
          <label className="leave-form-label">
            End Date <span className="required">*</span>
            <input
              type="date"
              name="end_date"
              value={form.end_date}
              min={form.start_date}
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

          <div className="leave-duration-preview" style={durationPreviewSx}>
            <strong>Calculated Duration:</strong>{" "}
            {formatDuration(form.start_date, form.end_date)}
            <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b" }}>
              (Inclusive date range)
            </p>
          </div>

          {error && <p className="leave-form-error">{error}</p>}
        </form>

        <div className="leave-modal-actions">
          <button
            type="button"
            className="leave-btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="leave-edit-form"
            className="leave-btn-primary"
            disabled={submitting}
          >
            {submitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditLeaveModal;
