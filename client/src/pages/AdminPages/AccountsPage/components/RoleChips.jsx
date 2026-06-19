import React from "react";

const RoleChips = ({roles = []}) => {
    if (!roles?.length) {
        return <span className="accounts-role-empty">-</span>;
    }

    return (
        <div className="accounts-role-list">
            {roles.map((role) => (
                <span key={role} className="accounts-role-chip">
                    {role}
                </span>
            ))}
        </div>
    );
};

export default RoleChips;
