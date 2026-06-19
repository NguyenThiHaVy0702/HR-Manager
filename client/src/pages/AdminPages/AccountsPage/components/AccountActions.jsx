import React from "react";
import {
    MdBlock,
    MdCheckCircle,
    MdDeleteOutline,
    MdMarkEmailRead,
    MdRestoreFromTrash,
    MdVisibility,
} from "react-icons/md";
import { useAppPreferences } from "../../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../../i18n/appText.js";

const AccountActions = ({
    account,
    emailLoading,
    inTrash = false,
    onToggleActive,
    onSendVerification,
    onViewDetails,
    onDelete,
    onRestore,
}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].accounts;

    return (
        <div className="accounts-status-actions">
            {!inTrash && (
                <button
                    type="button"
                    className={`accounts-action-icon ${account.is_active ? "is-warning" : "is-success"}`}
                    onClick={() => onToggleActive(account)}
                    title={account.is_active ? copy.deactivate : copy.activate}
                    aria-label={account.is_active ? copy.deactivate : copy.activate}
                >
                    {account.is_active ? <MdBlock size={16}/> : <MdCheckCircle size={16}/>}
                </button>
            )}

            {!inTrash && !account.is_active && (
                <button
                    type="button"
                    className="accounts-action-icon is-neutral"
                    onClick={() => onSendVerification(account)}
                    disabled={emailLoading}
                    title={copy.sendVerification}
                    aria-label={copy.sendVerification}
                >
                    <MdMarkEmailRead size={16}/>
                </button>
            )}

            <button
                type="button"
                className="accounts-action-icon is-soft"
                onClick={() => onViewDetails?.(account)}
                title={copy.viewDetails}
                aria-label={copy.viewDetails}
            >
                <MdVisibility size={16}/>
            </button>

            {inTrash ? (
                <button
                    type="button"
                    className="accounts-action-icon is-success"
                    onClick={() => onRestore(account)}
                    title="Restore"
                    aria-label="Restore"
                >
                    <MdRestoreFromTrash size={16}/>
                </button>
            ) : (
                <button
                    type="button"
                    className="accounts-action-icon is-danger"
                    onClick={() => onDelete(account)}
                    title={copy.removeToTrash}
                    aria-label={copy.removeToTrash}
                >
                    <MdDeleteOutline size={16}/>
                </button>
            )}
        </div>
    );
};

export default AccountActions;
