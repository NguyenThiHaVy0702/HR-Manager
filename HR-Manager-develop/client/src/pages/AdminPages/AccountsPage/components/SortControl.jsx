import {MdSwapVert, MdSort} from "react-icons/md";
import {SORT_OPTIONS} from "../constants.js";
import { useAppPreferences } from "../../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../../i18n/appText.js";
import CustomDropdown from "./CustomDropdown.jsx";

const SortControl = ({sortBy, sortOrder, onSortByChange, onSortOrderToggle}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].accounts;

    const getLabel = (val) => {
        switch(val) {
            case "created_at": return copy.createdAt;
            case "name": return copy.name;
            case "email": return copy.email;
            case "is_active": return copy.status;
            default: return val;
        }
    };

    const orderLabel = sortOrder === "asc" ? copy.previous : copy.next;

    const options = SORT_OPTIONS.map(opt => ({
        value: opt.value,
        label: getLabel(opt.value)
    }));

    return (
        <div className="accounts-sort-control">
            <CustomDropdown
                icon={MdSort}
                value={sortBy}
                onChange={onSortByChange}
                options={options}
            />
            <button
                type="button"
                className="accounts-icon-button"
                onClick={onSortOrderToggle}
                aria-label={orderLabel}
                title={orderLabel}
            >
                <MdSwapVert size={16}/>
            </button>
        </div>
    );
};

export default SortControl;
