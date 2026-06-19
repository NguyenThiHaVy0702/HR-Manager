import React from "react";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { FiSearch, FiCalendar, FiFilter, FiTrendingUp } from "react-icons/fi";
import CustomDropdown from "./CustomDropdown.jsx";

const AttendanceFilters = ({
    search,
    onSearchChange,
    date,
    onDateChange,
    status,
    onStatusChange,
    sortBy,
    onSortByChange,
}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].attendance.filters;

    const statusOptions = [
        { value: "", label: copy.allStatus },
        { value: "PRESENT", label: copy.onTime },
        { value: "LATE", label: copy.late },
        { value: "ABSENT", label: copy.absent }
    ];

    const sortOptions = [
        { value: "name", label: copy.sortByName },
        { value: "date", label: copy.sortByDate },
        { value: "check_in", label: copy.sortByTimeIn },
        { value: "work_hours", label: copy.sortByDuration },
        { value: "status", label: copy.sortByStatus }
    ];

    return (
        <div className="attn-filter-group">
            <div className="attn-search-field">
                <FiSearch size={16} />
                <input
                    type="text"
                    placeholder={copy.searchPlaceholder}
                    value={search || ""}
                    onChange={(e) => onSearchChange(e.target.value)}
                />
            </div>

            <div className="attn-date-field">
                <FiCalendar size={16} />
                <input
                    type="date"
                    value={date || ""}
                    onChange={(e) => onDateChange(e.target.value)}
                />
            </div>

            <CustomDropdown
                icon={FiFilter}
                value={status}
                onChange={onStatusChange}
                options={statusOptions}
            />

            <CustomDropdown
                icon={FiTrendingUp}
                value={sortBy}
                onChange={onSortByChange}
                options={sortOptions}
            />
        </div>
    );
};

export default AttendanceFilters;
