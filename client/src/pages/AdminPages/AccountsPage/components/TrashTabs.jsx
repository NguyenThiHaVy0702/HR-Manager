import React from "react";

const TABS = [
    {value: "active", label: "Active"},
    {value: "trash", label: "Trash"},
];

const TrashTabs = ({value, onChange}) => {
    return (
        <div className="accounts-view-toggle" role="tablist" aria-label="Account state filter">
            {TABS.map((tab) => (
                <button
                    key={tab.value}
                    type="button"
                    className={value === tab.value ? "active" : ""}
                    onClick={() => onChange(tab.value)}
                    role="tab"
                    aria-selected={value === tab.value}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
};

export default TrashTabs;
