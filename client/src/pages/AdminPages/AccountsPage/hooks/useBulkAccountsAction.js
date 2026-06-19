import {useState} from "react";
import axios from "axios";
import BASE_URL from "../../../../config/api.js";
import {useToast} from "../../../../contexts/ToastContext.jsx";

const URL = `${BASE_URL}/accounts/accounts/bulk`;

const useBulkAccountsAction = ({onSuccess} = {}) => {
    const [loading, setLoading] = useState(false);
    // const [error, setError] = useState(null);
    const {showError, showSuccess} = useToast();

    const run = async (action, ids) => {
        setLoading(true);
        // setError(null);
        try {
            await axios.post(URL, {action, ids}, {withCredentials: true});
            const actionText = {
                activate: "activated",
                deactivate: "deactivated",
                delete: "moved to trash",
                restore: "restored"
            };
            showSuccess(`${ids.length} accounts ${actionText[action] || "processed"} successfully`);
            onSuccess?.();
        } catch (err) {
            // setError(err.response?.data?.message || err.message);
            showError(err.response?.data?.message || err.message);
        } finally {
            setLoading(false);
        }
    };

    return {run, loading};
};

export default useBulkAccountsAction;
