import React from "react";
import {getInitials} from "../utils.js";

const EmployeeCell = ({record}) => (
    <div className="employee-cell">
        {record.avatar ? (
            <img 
                src={record.avatar} 
                alt={record.name}
                style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }}
            />
        ) : (
            <div className="employee-avatar">
                {getInitials(record.name, record.email)}
            </div>
        )}
        
        <div>
            <span className="cell-text-main">
                {record.name || "—"}
            </span>
            <span className="cell-text-sub">
                EMP-{String(record.user_id).padStart(4, "0")}
            </span>
        </div>
    </div>
);

export default EmployeeCell;
