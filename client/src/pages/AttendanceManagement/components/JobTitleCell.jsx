import React from "react";

const JobTitleCell = ({record}) => {
    const title = record.job_title || "—";
    const subtitle = record.department_name ? `${record.department_name} Team` : "";
    
    return (
        <div>
            <span className="cell-text-main">
                {title}
            </span>
            {subtitle && (
                <span className="cell-text-sub">
                    {subtitle}
                </span>
            )}
        </div>
    );
};

export default JobTitleCell;
