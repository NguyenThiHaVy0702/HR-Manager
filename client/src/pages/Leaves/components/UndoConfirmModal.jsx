import React from "react";
import { FiRotateCcw, FiX } from "react-icons/fi";

const UndoConfirmModal = ({ onClose, onConfirm, loading }) => {
  return (
    <div className="leave-modal-overlay" onClick={onClose}>
      <div className="leave-modal" style={{ maxWidth: "420px" }} onClick={(e) => e.stopPropagation()}>
        <div className="leave-modal-header" style={{ borderBottom: "none", paddingBottom: 0 }}>
          <h2 style={{ fontSize: "20px", fontWeight: 800, display: "flex", alignItems: "center", gap: "8px", color: "#f0b44c" }}>
            <FiRotateCcw size={20} />
            Undo Review
          </h2>
          <button type="button" className="leave-icon-button" onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>
        <div style={{ padding: "0 24px 20px", color: "var(--leave-muted)", fontSize: "14px", lineHeight: 1.5 }}>
          Are you sure you want to undo this review? The status will be reverted to <strong>PENDING</strong>.
          {" "}If the leave was approved, the employee's balance will be refunded.
        </div>
        <div className="leave-modal-actions">
          <button type="button" className="leave-btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className="leave-btn-primary"
            style={{ backgroundColor: "#f0b44c" }}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Processing…" : "Undo Review"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UndoConfirmModal;
