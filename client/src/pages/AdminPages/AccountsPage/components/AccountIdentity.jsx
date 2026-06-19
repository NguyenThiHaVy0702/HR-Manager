import React from "react";
import {formatEmployeeId, getInitials} from "../utils.js";

const AccountIdentity = ({account}) => {
    return (
        <div className="accounts-name-cell">
            <span className="accounts-avatar-badge">
                {getInitials(account.name, account.email)}
            </span>
            <div className="accounts-identity-copy">
                <strong>{account.name || "-"}</strong>
                <span>{formatEmployeeId(account.account_id)}</span>
            </div>
        </div>
    );
};

export default AccountIdentity;
