import React from "react";
import { FiTrash2, FiX } from "react-icons/fi";

const DeleteConfirmModal = ({ onClose, onConfirm, deleting }) => {
  return (
    <div className="leave-modal-overlay" onClick={onClose}>
      <div className="leave-modal" style={{ maxWidth: "400px" }} onClick={(e) => e.stopPropagation()}>
        <div className="leave-modal-header" style={{ borderBottom: "none", paddingBottom: 0 }}>
          <h2 style={{ fontSize: "20px", fontWeight: 800, display: "flex", alignItems: "center", gap: "8px", color: "#ef6b6b" }}>
            <FiTrash2 size={20} />
            Confirm Deletion
          </h2>
          <button type="button" className="leave-icon-button" onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>
        <div style={{ padding: "0 24px 20px", color: "var(--leave-muted)", fontSize: "14px", lineHeight: 1.5 }}>
          Are you sure you want to delete this request? This action cannot be undone.
        </div>
        <div className="leave-modal-actions">
          <button type="button" className="leave-btn-secondary" onClick={onClose} disabled={deleting}>
            Cancel
          </button>
          <button
            type="button"
            className="leave-btn-primary"
            style={{ backgroundColor: "#ef6b6b" }}
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmModal;
