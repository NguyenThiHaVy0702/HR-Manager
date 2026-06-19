import React from "react";
import {MdAdd} from "react-icons/md";
import { useAppPreferences } from "../../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../../i18n/appText.js";
import SearchBar from "./SearchBar.jsx";
import StatusFilter from "./StatusFilter.jsx";
import SortControl from "./SortControl.jsx";

const AccountsToolbar = ({
    searchValue,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    sortBy,
    sortOrder,
    onSortByChange,
    onSortOrderToggle,
    onCreateClick,
}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].accounts;

    return (
        <div className="accounts-page-header">
            <div className="accounts-header-main">
                <div>
                    <h1 className="accounts-page-title">{copy.title}</h1>

                </div>
                <button type="button" className="accounts-primary-btn accounts-submit-btn" onClick={onCreateClick}>
                    <MdAdd size={16}/>
                    {copy.createAccount}
                </button>
            </div>

            <div className="accounts-activity-actions">
                <StatusFilter value={statusFilter} onChange={onStatusFilterChange}/>
                <SortControl
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSortByChange={onSortByChange}
                    onSortOrderToggle={onSortOrderToggle}
                />
                <SearchBar 
                    value={searchValue} 
                    onChange={onSearchChange}
                    placeholder={copy.searchPlaceholder}
                />
            </div>
        </div>
    );
};

export default AccountsToolbar;
