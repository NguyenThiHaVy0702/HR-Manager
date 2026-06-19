import React from "react";
import AccountIdentity from "./AccountIdentity.jsx";
import RoleChips from "./RoleChips.jsx";
import StatusChip from "./StatusChip.jsx";
import AccountActions from "./AccountActions.jsx";
import {formatDate} from "../utils.js";
import { useAppPreferences } from "../../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../../i18n/appText.js";

const AccountsTable = ({
    rows,
    loading,
    emailLoading,
    inTrash,
    selectedIds,
    onToggleSelect,
    onToggleSelectAll,
    onToggleActive,
    onSendVerification,
    onViewDetails,
    onDelete,
    onRestore,
}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].accounts;
    const allSelected = rows.length > 0 && selectedIds.length === rows.length;

    return (
        <div className="accounts-table-scroll">
            <table className="accounts-table">
                    <thead>
                    <tr>
                        <th className="checkbox-col">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={(event) => onToggleSelectAll(event.target.checked)}
                                aria-label="Select all accounts"
                            />
                        </th>
                        <th>{copy.name}</th>
                        <th>{copy.department}</th>
                        <th>{copy.email}</th>
                        <th>{copy.role}</th>
                        <th>{copy.createdAt}</th>
                        <th>{copy.status}</th>
                        <th className="status-col">{copy.actions}</th>
                    </tr>
                    </thead>
                    <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan="8">
                                <div className="accounts-empty-state">{copy.loading}</div>
                            </td>
                        </tr>
                    ) : rows.length === 0 ? (
                        <tr>
                            <td colSpan="8">
                                <div className="accounts-empty-state">{copy.empty}</div>
                            </td>
                        </tr>
                    ) : (
                        rows.map((row) => {
                            const selected = selectedIds.includes(row.account_id);
                            return (
                                <tr key={row.account_id} className={selected ? "is-selected" : ""}>
                                    <td className="checkbox-col">
                                        <input
                                            type="checkbox"
                                            checked={selected}
                                            onChange={(event) =>
                                                onToggleSelect(row.account_id, event.target.checked)
                                            }
                                            aria-label={`Select ${row.name || row.email}`}
                                        />
                                    </td>
                                    <td><AccountIdentity account={row}/></td>
                                    <td>{row.department_name || "-"}</td>
                                    <td className="accounts-email-cell">{row.email || "-"}</td>
                                    <td><RoleChips roles={row.roles}/></td>
                                    <td>{formatDate(row.created_at)}</td>
                                    <td><StatusChip active={!!row.is_active}/></td>
                                    <td className="status-col">
                                        <AccountActions
                                            account={row}
                                            emailLoading={emailLoading}
                                            inTrash={inTrash}
                                            onToggleActive={onToggleActive}
                                            onSendVerification={onSendVerification}
                                            onViewDetails={onViewDetails}
                                            onDelete={onDelete}
                                            onRestore={onRestore}
                                        />
                                    </td>
                                </tr>
                            );
                        })
                    )}
                    </tbody>
                </table>
            </div>
    );
};

export default AccountsTable;
