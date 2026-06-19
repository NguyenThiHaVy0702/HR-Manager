import React, {useState} from "react";
import axios from "axios";
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControlLabel,
    IconButton,
    InputAdornment,
    MenuItem,
    Stack,
    Switch,
    TextField,
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme,
} from "@mui/material";
import {MdContentCopy, MdDone, MdVisibility, MdVisibilityOff} from "react-icons/md";
import BASE_URL from "../../../../config/api.js";
import { IoClose } from "react-icons/io5";
import { useToast } from "../../../../contexts/ToastContext.jsx";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    backgroundColor: "var(--app-input-bg)",
    color: "var(--app-text)",
    "& fieldset": {
      borderColor: "var(--app-input-border)",
    },
    "&:hover fieldset": {
      borderColor: "var(--app-input-border-strong)",
    },
    "&.Mui-focused fieldset": {
      borderColor: "var(--app-primary)",
      borderWidth: "2px",
    },
  },
  "& .MuiInputLabel-root": {
    color: "var(--app-muted)",
    fontWeight: 500,
    fontSize: "14px",
  },
  "& .MuiInputLabel-root.Mui-focused": {
    color: "var(--app-primary)",
  },
  "& .MuiInputBase-input::placeholder": {
    color: "var(--app-subtle)",
    opacity: 1,
  },
};

const INITIAL = {email: "", password: "", name: "", role: "EMPLOYEE", is_active: true};

const ROLE_OPTIONS = ["EMPLOYEE", "MANAGER", "ADMIN"];

const CreateAccountDialog = ({open, onClose, onCreated}) => {
    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
    const [form, setForm] = useState(INITIAL);
    const [loading, setLoading] = useState(false);
    // const [error, setError] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [copied, setCopied] = useState(false);
    const {showError, showSuccess} = useToast();

    const handleChange = (field) => (event) => {
        const value = field === "is_active" ? event.target.checked : event.target.value;
        setForm((prev) => ({...prev, [field]: value}));
    };

    const handleClose = () => {
        if (loading) return;
        setForm(INITIAL);
        // setError(null);
        setShowPassword(false);
        setCopied(false);
        onClose();
    };

    const handleCopyPassword = async () => {
        if (!form.password) return;
        try {
            await navigator.clipboard.writeText(form.password);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            /* clipboard unavailable — silently skip */
        }
    };

    const handleSubmit = async () => {
        if (!form.email || !form.password || !form.name) {
            // setError("email, password and name are required");
            showError("email, password and name are required");
            return;
        }
        setLoading(true);
        // setError(null);
        try {
            const res = await axios.post(`${BASE_URL}/accounts/accounts`, form, {
                withCredentials: true,
            });
            showSuccess(res?.data?.message || "Account created successfully");
            onCreated?.();
            handleClose();
        } catch (err) {
            // setError(err.response?.data?.message || err.message);
            showError(err.response?.data?.message || err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="sm"
            fullWidth
            fullScreen={fullScreen}
            PaperProps={{
                sx: {
                    borderRadius: "24px",
                    border: "1px solid var(--app-border)",
                    background: "var(--app-surface)",
                    color: "var(--app-text)",
                    boxShadow: "var(--app-card-shadow)",
                    overflow: "hidden",
                },
            }}
        >
            <DialogTitle sx={{ fontSize: 24, fontWeight: 800, px: 3, pt: 3, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                Create Account
                <IconButton onClick={handleClose} sx={{ color: "var(--app-muted)", "&:hover": { color: "var(--app-text)" } }}>
                    <IoClose />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                <Stack
                    spacing={2}
                    mt={1}
                    component="form"
                    autoComplete="off"
                    onSubmit={(event) => event.preventDefault()}
                >
                    <TextField
                        label="Full name"
                        name="new-account-name"
                        autoComplete="off"
                        inputProps={{autoComplete: "off", "data-lpignore": "true"}}
                        value={form.name}
                        onChange={handleChange("name")}
                        fullWidth
                        required
                        sx={fieldSx}
                    />
                    <TextField
                        label="Email"
                        type="email"
                        name="new-account-email"
                        autoComplete="off"
                        inputProps={{autoComplete: "off", "data-lpignore": "true"}}
                        value={form.email}
                        onChange={handleChange("email")}
                        fullWidth
                        required
                        sx={fieldSx}
                    />
                    <TextField
                        label="Password"
                        type={showPassword ? "text" : "password"}
                        name="new-account-password"
                        autoComplete="new-password"
                        inputProps={{autoComplete: "new-password", "data-lpignore": "true"}}
                        value={form.password}
                        onChange={handleChange("password")}
                        fullWidth
                        required
                        helperText="Share this with the user so they can log in."
                        sx={fieldSx}
                        InputProps={{
                            endAdornment: (
                                <InputAdornment position="end">
                                    <Tooltip title={showPassword ? "Hide" : "Show"}>
                                        <IconButton
                                            size="small"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            edge="end"
                                        >
                                            {showPassword ? <MdVisibilityOff/> : <MdVisibility/>}
                                        </IconButton>
                                    </Tooltip>
                                    <Tooltip title={copied ? "Copied!" : "Copy"}>
                                        <span>
                                            <IconButton
                                                size="small"
                                                onClick={handleCopyPassword}
                                                disabled={!form.password}
                                                edge="end"
                                            >
                                                {copied ? <MdDone/> : <MdContentCopy/>}
                                            </IconButton>
                                        </span>
                                    </Tooltip>
                                </InputAdornment>
                            ),
                        }}
                    />
                    <TextField
                        select
                        label="Role"
                        value={form.role}
                        onChange={handleChange("role")}
                        fullWidth
                        sx={fieldSx}
                    >
                        {ROLE_OPTIONS.map((role) => (
                            <MenuItem key={role} value={role}>
                                {role}
                            </MenuItem>
                        ))}
                    </TextField>
                    <FormControlLabel
                        control={
                            <Switch checked={form.is_active} onChange={handleChange("is_active")}/>
                        }
                        label="Active on creation"
                    />
                    {/* {error && <Typography color="error">{error}</Typography>} */}
                </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 3, pt: 1.5 }}>
                <Button
                    onClick={handleClose}
                    disabled={loading}
                    sx={{
                        color: "var(--app-muted)",
                        fontWeight: 700,
                        textTransform: "none",
                        borderRadius: "12px",
                        px: 2,
                    }}
                >
                    Cancel
                </Button>
                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    disabled={loading}
                    sx={{
                        backgroundColor: "var(--app-primary)",
                        color: "#fff",
                        textTransform: "none",
                        fontWeight: 700,
                        borderRadius: "12px",
                        px: 3,
                        boxShadow: "0 6px 20px var(--app-primary-soft)",
                        "&:hover": {
                            backgroundColor: "var(--app-primary-hover)",
                            boxShadow: "0 8px 24px var(--app-primary-soft)",
                        },
                    }}
                >
                    {loading ? "Creating..." : "Create"}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default CreateAccountDialog;
