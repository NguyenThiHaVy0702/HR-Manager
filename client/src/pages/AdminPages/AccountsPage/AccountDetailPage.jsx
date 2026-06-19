import React, {useCallback, useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import axios from "axios";
import {
    Avatar,
    Box,
    Button,
    Chip,
    Divider,
    IconButton,
    Paper,
    Stack,
    Typography,
} from "@mui/material";
import {
    MdArrowBack,
    MdBlock,
    MdCheckCircle,
    MdDeleteOutline,
    MdMarkEmailRead,
    MdRestoreFromTrash,
} from "react-icons/md";
import BASE_URL from "../../../config/api.js";
import PageLayout from "../../../components/PageLayout/PageLayout.jsx";
import StatusChip from "./components/StatusChip.jsx";
import RoleChips from "./components/RoleChips.jsx";
import {formatDate, formatEmployeeId, getInitials} from "./utils.js";

const BASE = `${BASE_URL}/accounts/accounts`;

const Field = ({label, value}) => (
    <Box>
        <Typography sx={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.02em', mb: 0.5 }}>
            {label}
        </Typography>
        <Typography sx={{ fontSize: '15px', fontWeight: 600, color: '#1e293b' }}>
            {value || "—"}
        </Typography>
    </Box>
);

const AccountDetailPage = () => {
    const {id} = useParams();
    const navigate = useNavigate();
    const [account, setAccount] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    const fetchAccount = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get(`${BASE}/${id}`, {withCredentials: true});
            setAccount(res.data.data);
        } catch (err) {
            setError(err.response?.data?.message || err.message);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchAccount();
    }, [fetchAccount]);

    const runAction = async (fn) => {
        setActionLoading(true);
        try {
            await fn();
            await fetchAccount();
        } finally {
            setActionLoading(false);
        }
    };

    const handleToggleActive = () =>
        runAction(() =>
            axios.patch(
                `${BASE}/${account.account_id}/${account.is_active ? "deactivate" : "activate"}`,
                null,
                {withCredentials: true},
            ),
        );

    const handleSendVerification = () =>
        runAction(() =>
            axios.post(
                `${BASE_URL}/auth/send_verify_email`,
                {id: account.account_id, email: account.email},
                {withCredentials: true},
            ),
        );

    const handleDelete = async () => {
        await runAction(() =>
            axios.delete(`${BASE}/${account.account_id}`, {withCredentials: true}),
        );
        navigate("/admin/accounts");
    };

    const handleRestore = () =>
        runAction(() =>
            axios.patch(`${BASE}/${account.account_id}/restore`, null, {
                withCredentials: true,
            }),
        );

    return (
        <PageLayout>
            <Box className="accounts-page" sx={{ p: { xs: 2, md: 3 }, width: '100%' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
                    <IconButton 
                        onClick={() => navigate("/admin/accounts")}
                        sx={{ 
                            bgcolor: 'white', 
                            border: '1px solid #e2e8f0', 
                            boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                            '&:hover': { bgcolor: '#f8fafc' } 
                        }}
                    >
                        <MdArrowBack size={20} color="#475569" />
                    </IconButton>
                    <h1 className="accounts-page-title" style={{ margin: 0 }}>
                        Account Details
                    </h1>
                </Box>

                {loading && <Typography sx={{ color: '#64748b', fontWeight: 600 }}>Loading...</Typography>}
                {error && <Typography color="error">{error}</Typography>}

                {account && (
                    <Box className="accounts-box" sx={{ p: 4 }}>
                        <Stack spacing={4}>
                            <Stack
                                direction={{xs: "column", md: "row"}}
                                spacing={3}
                                alignItems={{xs: "flex-start", md: "center"}}
                                justifyContent="space-between"
                            >
                                <Stack direction="row" spacing={2.5} alignItems="center">
                                    <Avatar
                                        src={account.avatar || undefined}
                                        sx={{bgcolor: "#0f5c4d", width: 80, height: 80, fontSize: 28, fontWeight: 800, border: '4px solid #f1f5f9'}}
                                    >
                                        {getInitials(account.name, account.email)}
                                    </Avatar>
                                    <Box>
                                        <Typography sx={{fontWeight: 800, fontSize: '24px', color: '#1e293b', mb: 0.5}}>
                                            {account.name || "—"}
                                        </Typography>
                                        <Typography sx={{fontWeight: 600, fontSize: '13px', color: '#64748b', mb: 1.5}}>
                                            {formatEmployeeId(account.account_id)}
                                        </Typography>
                                        <Stack direction="row" spacing={1} mt={1}>
                                            <StatusChip active={!!account.is_active}/>
                                            {account.is_deleted ? (
                                                <Chip
                                                    label="In Trash"
                                                    size="small"
                                                    sx={{bgcolor: "#fde2e2", color: "#a94442", fontWeight: 600}}
                                                />
                                            ) : null}
                                        </Stack>
                                    </Box>
                                </Stack>

                                <Stack direction="row" spacing={1.5}>
                                    {!account.is_deleted && (
                                        <button
                                            type="button"
                                            className={`accounts-outline-btn ${account.is_active ? 'is-warning' : 'is-success'}`}
                                            onClick={handleToggleActive}
                                            disabled={actionLoading}
                                        >
                                            {account.is_active ? <><MdBlock size={18}/> Deactivate</> : <><MdCheckCircle size={18}/> Activate</>}
                                        </button>
                                    )}
                                    {!account.is_deleted && !account.is_active && (
                                        <button
                                            type="button"
                                            className="accounts-outline-btn"
                                            onClick={handleSendVerification}
                                            disabled={actionLoading}
                                            style={{ color: '#3b82f6', borderColor: '#bfdbfe' }}
                                        >
                                            <MdMarkEmailRead size={18}/> Send Verification
                                        </button>
                                    )}
                                    {account.is_deleted ? (
                                        <button
                                            type="button"
                                            className="accounts-primary-btn"
                                            onClick={handleRestore}
                                            disabled={actionLoading}
                                        >
                                            <MdRestoreFromTrash size={18}/> Restore
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            className="accounts-outline-btn is-danger"
                                            onClick={handleDelete}
                                            disabled={actionLoading}
                                        >
                                            <MdDeleteOutline size={18}/> Remove
                                        </button>
                                    )}
                                </Stack>
                            </Stack>

                            <Divider sx={{ borderColor: '#f1f5f9' }} />

                            <Stack
                                direction={{xs: "column", md: "row"}}
                                spacing={4}
                                divider={<Divider orientation="vertical" flexItem sx={{ borderColor: '#f1f5f9' }} />}
                            >
                                <Stack spacing={3} flex={1}>
                                    <Typography sx={{ fontSize: '16px', fontWeight: 800, color: '#334155', mb: 1 }}>
                                        Account
                                    </Typography>
                                    <Field label="Email" value={account.email}/>
                                    <Field label="Created at" value={formatDate(account.created_at)}/>
                                    <Box>
                                        <Typography sx={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.02em', mb: 1 }}>
                                            Roles
                                        </Typography>
                                        <Box>
                                            <RoleChips roles={account.roles}/>
                                        </Box>
                                    </Box>
                                </Stack>

                                <Stack spacing={3} flex={1}>
                                    <Typography sx={{ fontSize: '16px', fontWeight: 800, color: '#334155', mb: 1 }}>
                                        Profile
                                    </Typography>
                                    <Field label="Department" value={account.department_name}/>
                                    <Field label="Phone" value={account.phone_num}/>
                                    <Field label="Private mail" value={account.private_mail}/>
                                    <Field label="Address" value={account.address}/>
                                    <Field label="Marital status" value={account.marital_status}/>
                                </Stack>
                            </Stack>
                        </Stack>
                    </Box>
                )}
            </Box>
        </PageLayout>
    );
};

export default AccountDetailPage;
