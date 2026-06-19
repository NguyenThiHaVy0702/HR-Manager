import React, {useEffect, useMemo, useState} from "react";
import {Box, Stack} from "@mui/material";
import {useNavigate} from "react-router-dom";
import usePaginateApi from "../../../hooks/usePaginateApi.js";
import useDebouncedValue from "../../../hooks/useDebouncedValue.js";
import BASE_URL from "../../../config/api.js";
import PageLayout from "../../../components/PageLayout/PageLayout.jsx";
import {usePostApi} from "../../../hooks/usePostApi.jsx";
import {useToast} from "../../../contexts/ToastContext.jsx";
import AccountsToolbar from "./components/AccountsToolbar.jsx";
import AccountsTable from "./components/AccountsTable.jsx";
import AccountsPagination from "./components/AccountsPagination.jsx";
import TrashTabs from "./components/TrashTabs.jsx";
import BulkActionBar from "./components/BulkActionBar.jsx";
import CreateAccountDialog from "./components/CreateAccountDialog.jsx";
import ConfirmActionDialog from "./components/ConfirmActionDialog.jsx";
import useAccountsActions from "./hooks/useAccountsActions.js";
import useBulkAccountsAction from "./hooks/useBulkAccountsAction.js";
import "./AccountsPage.css";

const AccountsPage = () => {
    const navigate = useNavigate();
    const { showError} = useToast();

    const [searchInput, setSearchInput] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [sortBy, setSortBy] = useState("created_at");
    const [sortOrder, setSortOrder] = useState("desc");
    const [pageSize, setPageSize] = useState(10);
    const [deletedTab, setDeletedTab] = useState("active");
    const [selectedIds, setSelectedIds] = useState([]);
    const [createOpen, setCreateOpen] = useState(false);
    
    const [confirmDialog, setConfirmDialog] = useState({
        open: false,
        actionFn: null,
        title: "",
        description: "",
        type: "success",
    });
    const [actionLoading, setActionLoading] = useState(false);

    const debouncedSearch = useDebouncedValue(searchInput, 400);

    const extraParams = useMemo(() => {
        const params = {
            search: debouncedSearch || undefined,
            deleted: deletedTab,
        };
        if (statusFilter === "active") params.is_active = 1;
        else if (statusFilter === "inactive") params.is_active = 0;
        return params;
    }, [debouncedSearch, deletedTab, statusFilter]);

    const {
        data,
        loading,
        error: fetchError,
        meta,
        page,
        goToPage,
        fetchApi,
    } = usePaginateApi({
        url: `${BASE_URL}/accounts/accounts`,
        limit: pageSize,
        sortBy,
        sortOrder,
        extraParams,
        options: {withCredentials: true},
    });

    const {loading: emailLoading, handleCreate: handleSendEmail} = usePostApi({
        url: `${BASE_URL}/auth/send_verify_email`,
        options: {withCredentials: true},
        successMessage: "Verification email sent successfully",
        successfulAction: () => fetchApi({pageNumber: page}),
    });

    const {toggleActive, softDelete, restore} = useAccountsActions({
        onSuccess: () => fetchApi({pageNumber: page}),
    });

    const {run: runBulk, loading: bulkLoading} = useBulkAccountsAction({
        onSuccess: () => {
            setSelectedIds([]);
            fetchApi({pageNumber: page});
        },
    });

    // Display fetch error using toast
    useEffect(() => {
        if (fetchError) {
            showError(fetchError);
        }
    }, [fetchError, showError]);

    const inTrash = deletedTab === "trash";

    const handleSortOrderToggle = () =>
        setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));

    const handleSendVerificationClick = (account) => {
        confirmAction(
            "Confirm Verification Email",
            `Send verification email to ${account.email}?`,
            "info",
            () => handleSendEmail({id: account.account_id, email: account.email})
        );
    };

    const handleToggleSelect = (id, checked) =>
        setSelectedIds((prev) =>
            checked ? [...new Set([...prev, id])] : prev.filter((value) => value !== id),
        );

    const handleToggleSelectAll = (checked) =>
        setSelectedIds(checked ? data.map((row) => row.account_id) : []);

    const confirmAction = (title, description, type, actionFn) => {
        setConfirmDialog({
            open: true,
            title,
            description,
            type,
            actionFn
        });
    };

    const handleConfirm = async () => {
        if (!confirmDialog.actionFn) return;
        setActionLoading(true);
        try {
            await confirmDialog.actionFn();
        } finally {
            setActionLoading(false);
            setConfirmDialog(prev => ({ ...prev, open: false }));
        }
    };

    const handleToggleActiveClick = (account) => {
        const actionText = account.is_active ? "deactivate" : "activate";
        confirmAction(
            `Confirm ${actionText === "activate" ? "Activation" : "Deactivation"}`,
            `Are you sure you want to ${actionText} this account?`,
            account.is_active ? "warning" : "success",
            () => toggleActive(account)
        );
    };

    const handleSoftDeleteClick = (account) => {
        confirmAction(
            "Confirm Deletion",
            "Are you sure you want to delete this account? It will be moved to trash.",
            "danger",
            () => softDelete(account)
        );
    };

    const handleRestoreClick = (account) => {
        confirmAction(
            "Confirm Restore",
            "Are you sure you want to restore this account?",
            "success",
            () => restore(account)
        );
    };

    const handleBulkClick = (action) => {
        const actionMap = {
            activate: { title: "Confirm Bulk Activation", desc: `Activate ${selectedIds.length} selected accounts?`, type: "success" },
            deactivate: { title: "Confirm Bulk Deactivation", desc: `Deactivate ${selectedIds.length} selected accounts?`, type: "warning" },
            delete: { title: "Confirm Bulk Deletion", desc: `Move ${selectedIds.length} selected accounts to trash?`, type: "danger" },
            restore: { title: "Confirm Bulk Restore", desc: `Restore ${selectedIds.length} selected accounts?`, type: "success" },
        };
        const config = actionMap[action];
        if (!config) return;
        
        confirmAction(config.title, config.desc, config.type, () => runBulk(action, selectedIds));
    };

    const handleViewDetails = (account) => navigate(`/admin/accounts/${account.account_id}`);

    return (
        <PageLayout>
            <div className="accounts-page">
            <Stack
                spacing={{xs: 2, md: 3}}
                padding={{xs: 0, sm: 0, md: 0}}
                paddingTop={{xs: 0, md: 0}}
                width={"100%"}
                sx={{maxWidth: "100%", overflow: "hidden"}}
            >
                <AccountsToolbar
                    searchValue={searchInput}
                    onSearchChange={setSearchInput}
                    statusFilter={statusFilter}
                    onStatusFilterChange={setStatusFilter}
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSortByChange={setSortBy}
                    onSortOrderToggle={handleSortOrderToggle}
                    onCreateClick={() => setCreateOpen(true)}
                />

                <TrashTabs value={deletedTab} onChange={setDeletedTab}/>

                <BulkActionBar
                    selectedCount={selectedIds.length}
                    inTrash={inTrash}
                    loading={bulkLoading || actionLoading}
                    onClear={() => setSelectedIds([])}
                    onBulkAction={handleBulkClick}
                />

                {/* {error && <Typography color="error">{error}</Typography>} */}

                <section className="accounts-surface accounts-activity-section">
                    <AccountsTable
                        rows={data}
                        loading={loading}
                        emailLoading={emailLoading}
                        inTrash={inTrash}
                        selectedIds={selectedIds}
                        onToggleSelect={handleToggleSelect}
                        onToggleSelectAll={handleToggleSelectAll}
                        onToggleActive={handleToggleActiveClick}
                        onSendVerification={handleSendVerificationClick}
                        onViewDetails={handleViewDetails}
                        onDelete={handleSoftDeleteClick}
                        onRestore={handleRestoreClick}
                    />

                    <AccountsPagination
                        page={page}
                        totalPages={meta.totalPages || 1}
                        total={meta.total}
                        currentCount={data.length}
                        onPageChange={(value) => goToPage(value)}
                    />
                </section>

                <CreateAccountDialog
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    onCreated={() => fetchApi({pageNumber: page})}
                />

                <ConfirmActionDialog 
                    open={confirmDialog.open}
                    onClose={() => setConfirmDialog(prev => ({...prev, open: false}))}
                    onConfirm={handleConfirm}
                    title={confirmDialog.title}
                    description={confirmDialog.description}
                    type={confirmDialog.type}
                    loading={actionLoading}
                />
            </Stack>
            </div>
        </PageLayout>
    );
};

export default AccountsPage;
