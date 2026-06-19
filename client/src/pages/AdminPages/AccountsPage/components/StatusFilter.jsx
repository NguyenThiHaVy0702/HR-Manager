import {MdFilterList} from "react-icons/md";
import {STATUS_FILTERS} from "../constants.js";
import { useAppPreferences } from "../../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../../i18n/appText.js";
import CustomDropdown from "./CustomDropdown.jsx";

const StatusFilter = ({value, onChange}) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].accounts;

    const getLabel = (val) => {
        switch(val) {
            case "all": return copy.allStatus;
            case "active": return copy.activeStatus;
            case "inactive": return copy.inactiveStatus;
            default: return val;
        }
    };

    const options = STATUS_FILTERS.map(opt => ({
        value: opt.value,
        label: getLabel(opt.value)
    }));

    return (
        <CustomDropdown
            icon={MdFilterList}
            value={value}
            onChange={onChange}
            options={options}
        />
    );
};

export default StatusFilter;
