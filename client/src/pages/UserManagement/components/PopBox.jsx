import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import {
  FiX,
  FiBriefcase,
  FiLayers,
  FiHash,
  FiCalendar,
  FiPhone,
  FiMail,
  FiMapPin,
  FiHeart,
  FiUser,
} from "react-icons/fi";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import {
  department,
  role,
  ADMIN_ROLE,
} from "../../../consts/layoutConstants.jsx";
import { usePatchApi } from "../../../hooks/usePatchApi";
import { useToast } from "../../../contexts/ToastContext.jsx";
import BASE_URL from "../../../config/api.js";

/**
 * Helper to map a role name string (e.g. "HR") to its id from the role constant.
 * Returns "" if the role name is not found in the dropdown list.
 */
function getRoleIdByName(roleName) {
  if (!roleName) return "";
  const found = role.find((r) => r.role === roleName);
  return found ? String(found.id) : "";
}

/** Format a nullable string value for display */
function display(val) {
  return val ?? "—";
}

export default function PopBox({ data, onClose, onUserUpdated }) {
  // ── Viewer role check (mirrors UserManagement.jsx) ──────────────────────
  const userRoles = useSelector((state) => state.user?.user?.roles);
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].userManagement.popBox;
  const viewerRoles = userRoles || [];
  const isAdmin = viewerRoles.includes(ADMIN_ROLE);

  // ── Editable state ───────────────────────────────────────────────────────
  const firstRoleName = Array.isArray(data?.roles)
    ? (data.roles[0] ?? "")
    : (data?.roles ?? "");

  const [selectedDept, setSelectedDept] = useState(data?.department_id ?? "");
  const [selectedRole, setSelectedRole] = useState(
    getRoleIdByName(firstRoleName),
  );

  const originalDept = data?.department_id ?? "";
  const originalRole = getRoleIdByName(firstRoleName);

  const isUnchanged =
    String(selectedDept) === String(originalDept) &&
    String(selectedRole) === String(originalRole);

  const { showSuccess } = useToast();

  const { handlePatch: patchDepartment, loading: deptLoading } = usePatchApi({
    url: `${BASE_URL}/user/department`,
    options: { withCredentials: true },
  });

  const { handlePatch: patchRole, loading: roleLoading } = usePatchApi({
    url: `${BASE_URL}/user/role`,
    options: { withCredentials: true },
  });

  const isLoading = deptLoading || roleLoading;

  // ── Keyboard / scroll lock ───────────────────────────────────────────────
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  // ── Helpers ──────────────────────────────────────────────────────────────
  const initials = data?.name
    ? data.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "??";

  const handleApply = async () => {
    const deptChanged = String(selectedDept) !== String(originalDept);
    const roleChanged = String(selectedRole) !== String(originalRole);

    const requests = [];

    if (deptChanged) {
      requests.push(
        patchDepartment({
          user_id: data.user_id,
          department_id: selectedDept === "" ? null : Number(selectedDept),
        }),
      );
    }

    if (roleChanged) {
      requests.push(
        patchRole({
          user_id: data.user_id,
          role_id: Number(selectedRole),
        }),
      );
    }

    const results = await Promise.all(requests);
    const allSucceeded = results.every((r) => r.success);

    if (allSucceeded) {
      const updatedFields = {};

      if (deptChanged) {
        updatedFields.department_id =
          selectedDept === "" ? null : Number(selectedDept);
        updatedFields.department_name =
          department.find((d) => String(d.id) === String(selectedDept))
            ?.department ?? null;
      }

      if (roleChanged) {
        const matchedRole = role.find(
          (r) => String(r.id) === String(selectedRole),
        );
        updatedFields.roles = matchedRole ? [matchedRole.role] : [];
      }

      // Show single toast for combined updates
      if (deptChanged && roleChanged) {
        showSuccess("Department and role updated successfully");
      } else if (deptChanged) {
        showSuccess("Department updated successfully");
      } else if (roleChanged) {
        showSuccess("Role updated successfully");
      }

      onUserUpdated(data.user_id, updatedFields);
      onClose();
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return createPortal(
    <div className="popbox-backdrop" onMouseDown={onClose}>
      <div className="popbox-modal" onMouseDown={(e) => e.stopPropagation()}>
        {/* ── Header ── */}
        <div className="popbox-header">
          {data?.avatar ? (
            <img
              src={data.avatar}
              alt={data.name}
              className="popbox-avatar popbox-avatar--img"
            />
          ) : (
            <div className="popbox-avatar">{initials}</div>
          )}
          <div className="popbox-identity">
            <p className="popbox-name">{display(data?.name)}</p>
            <p className="popbox-email">{display(data?.email)}</p>
          </div>
          <button className="popbox-close" onClick={onClose} aria-label="Close">
            <FiX size={16} />
          </button>
        </div>

        <div className="popbox-divider" />

        {/* ── Read-only info grid ── */}
        <div className="popbox-info-grid">
          <div className="popbox-info-item">
            <FiHash size={13} className="popbox-info-icon" />
            <span className="popbox-info-label">{copy.id || "Employee ID"}</span>
            <span className="popbox-info-value">{display(data?.user_id)}</span>
          </div>

          <div className="popbox-info-item">
            <FiCalendar size={13} className="popbox-info-icon" />
            <span className="popbox-info-label">{copy.joined}</span>
            <span className="popbox-info-value">
              {data?.created_at
                ? new Date(data.created_at).toLocaleDateString(language === "vi-VN" ? "vi-VN" : "en-GB")
                : "—"}
            </span>
          </div>

          <div className="popbox-info-item">
            <FiPhone size={13} className="popbox-info-icon" />
            <span className="popbox-info-label">{copy.phone}</span>
            <span className="popbox-info-value">
              {display(data?.phone_num)}
            </span>
          </div>

          <div className="popbox-info-item">
            <FiMail size={13} className="popbox-info-icon" />
            <span className="popbox-info-label">{copy.privateEmail}</span>
            <span className="popbox-info-value">
              {display(data?.private_mail)}
            </span>
          </div>

          <div className="popbox-info-item">
            <FiMapPin size={13} className="popbox-info-icon" />
            <span className="popbox-info-label">{copy.address}</span>
            <span className="popbox-info-value">{display(data?.address)}</span>
          </div>

            <div className="popbox-info-item">
              <FiHeart size={13} className="popbox-info-icon" />
              <span className="popbox-info-label">{copy.maritalStatus}</span>
              <span className="popbox-info-value">
                {data?.marital_status === "SINGLE" ? appText[locale].common.maritalStatus.single :
                 data?.marital_status === "MARRIED" ? appText[locale].common.maritalStatus.married :
                 data?.marital_status === "DIVORCED" ? appText[locale].common.maritalStatus.divorced :
                 data?.marital_status === "WIDOWED" ? appText[locale].common.maritalStatus.widowed : "—"}
              </span>
            </div>
        </div>

        <div className="popbox-divider" />

        {/* ── Editable fields (admin only) ── */}
        <div className="popbox-fields">
          {!isAdmin && (
            <p className="popbox-readonly-notice">
              <FiUser size={12} /> {copy.readOnlyNotice}
            </p>
          )}

          <div className="popbox-section">
            <label className="popbox-field-label" htmlFor="pb-dept">
              <FiLayers size={13} /> {copy.department}
            </label>
            <select
              id="pb-dept"
              className="popbox-select"
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              disabled={!isAdmin}
            >
              <option value="">— {appText[locale].common.none || "None"} —</option>
              {department.map((d) => {
                const deptKey = d.department.toLowerCase().replace(" ", "");
                const translatedDept = appText[locale].common.departments[deptKey] || d.department;
                return (
                  <option key={d.id} value={d.id}>
                    {translatedDept}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="popbox-section">
            <label className="popbox-field-label" htmlFor="pb-role">
              <FiBriefcase size={13} /> {copy.role}
            </label>
            <select
              id="pb-role"
              className="popbox-select"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              disabled={!isAdmin}
            >
              <option value="">— {appText[locale].common.selectRole || "Select role"} —</option>
              {role.map((r) => {
                const roleKey = r.role.toLowerCase();
                const translatedRole = appText[locale].common.roles[roleKey] || r.role;
                return (
                  <option key={r.id} value={r.id}>
                    {translatedRole}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* ── Footer (only show action buttons for admins) ── */}
        {isAdmin && (
          <div className="popbox-footer">
            <button
              className="popbox-cancel"
              onClick={onClose}
              disabled={isLoading}
            >
              {copy.cancel}
            </button>
            <button
              className="popbox-apply"
              onClick={handleApply}
              disabled={isUnchanged || isLoading}
            >
              {isLoading ? copy.saving : copy.applyChanges}
            </button>
          </div>
        )}

        {!isAdmin && (
          <div className="popbox-footer">
            <button className="popbox-cancel" onClick={onClose}>
              {copy.close}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
