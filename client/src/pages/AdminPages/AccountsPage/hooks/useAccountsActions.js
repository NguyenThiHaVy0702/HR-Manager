import {useCallback} from "react";
import axios from "axios";
import BASE_URL from "../../../../config/api.js";
import {useToast} from "../../../../contexts/ToastContext.jsx";

const BASE = `${BASE_URL}/accounts/accounts`;

const useAccountsActions = ({onSuccess} = {}) => {
    const {showError, showSuccess} = useToast()

        const toggleActive = useCallback(
        async (account) => {
            try {
                const action = account.is_active ? "deactivate" : "activate";
                await axios.patch(`${BASE}/${account.account_id}/${action}`, null, {
                    withCredentials: true,
                });
                showSuccess(`Account ${action === "activate" ? "activated" : "deactivated"} successfully`);
                onSuccess?.();
            } catch (err) {
                showError(err.response?.data?.message || err.message);
            }
        },
        [onSuccess, showError, showSuccess],
    );

    const softDelete = useCallback(
        async (account) => {
            try {
                await axios.delete(`${BASE}/${account.account_id}`, {
                    withCredentials: true,
                });
                showSuccess("Account moved to trash successfully");
                onSuccess?.();
            } catch (err) {
                showError(err.response?.data?.message || err.message);
            }
        },
        [onSuccess, showError, showSuccess],
    );

    const restore = useCallback(
        async (account) => {
            try {
                await axios.patch(`${BASE}/${account.account_id}/restore`, null, {
                    withCredentials: true,
                });
                showSuccess("Account restored successfully");
                onSuccess?.();
            } catch (err) {
                showError(err.response?.data?.message || err.message);
            }
        },
        [onSuccess, showError, showSuccess],
    );

    return {toggleActive, softDelete, restore};
};

export default useAccountsActions;
