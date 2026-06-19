import React from "react";
import { FiCheck, FiX } from "react-icons/fi";

const ReviewConfirmModal = ({ target, onClose, onConfirm, loading }) => {
  const isApprove = target?.status === "APPROVED";
  return (
    <div className="leave-modal-overlay" onClick={onClose}>
      <div className="leave-modal" style={{ maxWidth: "400px" }} onClick={(e) => e.stopPropagation()}>
        <div className="leave-modal-header" style={{ borderBottom: "none", paddingBottom: 0 }}>
          <h2 style={{ fontSize: "20px", fontWeight: 800, display: "flex", alignItems: "center", gap: "8px", color: isApprove ? "var(--app-primary)" : "#ef6b6b" }}>
            {isApprove ? <FiCheck size={20} /> : <FiX size={20} />}
            {isApprove ? "Confirm Approval" : "Confirm Rejection"}
          </h2>
          <button type="button" className="leave-icon-button" onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>
        <div style={{ padding: "0 24px 20px", color: "#64748b", fontSize: "14px", lineHeight: 1.5 }}>
          {isApprove
            ? "Are you sure you want to approve this leave request? This will deduct from the employee's balance."
            : "Are you sure you want to reject this leave request?"}
        </div>
        <div className="leave-modal-actions">
          <button type="button" className="leave-btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className="leave-btn-primary"
            style={{ backgroundColor: isApprove ? "var(--app-primary)" : "#ef6b6b" }}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Processing…" : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReviewConfirmModal;
