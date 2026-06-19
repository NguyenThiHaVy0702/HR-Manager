import React, { useEffect, useState, useRef } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    IconButton,
    InputAdornment,
    TextField,
    Typography
} from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import useFetchApi from "../../hooks/useFetchApi.jsx";
import useUpdateApi from "../../hooks/useUpdateApi.js";
import { useToast } from "../../contexts/ToastContext.jsx";
import LoginCharacter from "../../components/Auth/LoginCharacter.jsx";
import "../../components/Auth/auth.css";
import BASE_URL from "../../config/api.js";

const iconSx = {
  width: 20,
  height: 20,
  stroke: "currentColor",
  fill: "none",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const authTextFieldSx = {
  "& .MuiOutlinedInput-root": {
    minHeight: 52,
    borderRadius: "14px",
    background: "#f8f9fa",
    color: "#15182d",
    transition: "border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease",
    "& fieldset": {
      borderColor: "#e7eaf8",
      borderWidth: 1.5,
    },
    "&:hover fieldset": {
      borderColor: "#c9cef8",
    },
    "&.Mui-focused": {
      background: "#ffffff",
      boxShadow: "0 0 0 4px var(--auth-primary-soft)",
    },
    "&.Mui-focused fieldset": {
      borderColor: "var(--auth-primary)",
    },
  },
  "& .MuiInputBase-input": {
    fontSize: 15,
  },
  "& .MuiInputAdornment-root": {
    color: "#667085",
  },
};

const MailIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="M22 7l-10 7L2 7" />
  </Box>
);

const LockIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </Box>
);

const EyeIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </Box>
);

const EyeOffIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <line x1="1" y1="1" x2="23" y2="23" />
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
  </Box>
);

const CheckIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <polyline points="20 6 9 17 4 12" />
  </Box>
);

function AuthBackground({ children }) {
  const glowRef = useRef(null);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (glowRef.current) {
        glowRef.current.animate(
          {
            left: `${e.clientX}px`,
            top: `${e.clientY}px`,
          },
          { duration: 1500, fill: "forwards" }
        );
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <Box className="hr-auth-shell">
      <div className="hr-auth-grid" />
      <div ref={glowRef} className="hr-auth-mouse-glow" />
      <div className="hr-auth-shape one" />
      <div className="hr-auth-shape two" />
      {children}
    </Box>
  );
}

const ResetPassword = () => {
    const { token } = useParams();

    const { data, loading } = useFetchApi({
        url: token ? `${BASE_URL}/auth/verify-reset-password/${token}` : null
    });

    const [account, setAccount] = useState({
        token: token,
        email: '',
        newPassword: '',
        verifiedPassword: '',
    });

    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [mood, setMood] = useState("idle");
    const [formSubmitted, setFormSubmitted] = useState(false);

    const { showError, showSuccess } = useToast();

    useEffect(() => {
        if (data?.data?.email) {
            setAccount(prev => ({
                ...prev,
                email: data.data.email
            }));
        }
    }, [data?.data?.email]);

    const { loading: resetting, handleUpdate } = useUpdateApi({
        url: `${BASE_URL}/auth/reset-password`,
        method: "patch"
    });
    const navigate = useNavigate();

    const handleChangePassword = async (e) => {
        e.preventDefault();
        // setError('');
        // setSuccess('');

        if (!account.newPassword || !account.verifiedPassword) {
            // return setError("Please fill all fields");
            return showError("Please fill all fields");
        }

        if (account.newPassword !== account.verifiedPassword) {
            // return setError("Passwords do not match");
            return showError("Passwords do not match");
        }

        const res = await handleUpdate({
            token: account.token,
            newPassword: account.newPassword
        });

        if (res) {
            // setSuccess("Password reset successfully");
            setFormSubmitted(true);
            showSuccess("Password reset successfully");
            setTimeout(() => {
                navigate("/");
            }, 1500);
        }
    };

    // Loading state
    if (loading) {
        return (
            <AuthBackground>
                <Box className="hr-auth-status">
                    <CircularProgress size={48} sx={{ color: "var(--auth-primary)", mb: 3 }} />
                    <Typography variant="h6" fontWeight={600}>
                        Verifying Reset Link
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Please wait a moment...
                    </Typography>
                </Box>
            </AuthBackground>
        );
    }

    // Token invalid / expired
    if (!account.email) {
        return (
            <AuthBackground>
                <Box className="hr-auth-status">
                    <Typography variant="h5" sx={{ fontWeight: 800, mb: 1, color: "error.main" }}>
                        Link Expired
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                        The password reset link is invalid or has expired.
                    </Typography>
                    <Button
                        variant="contained"
                        onClick={() => navigate("/recover-account")}
                        sx={{
                            borderRadius: "14px",
                            backgroundColor: "var(--auth-primary)",
                            "&:hover": { backgroundColor: "#2da38b" },
                            boxShadow: "none"
                        }}
                    >
                        Request New Link
                    </Button>
                </Box>
            </AuthBackground>
        );
    }

    return (
        <AuthBackground>
            <Box component="form" className="hr-auth-card" onSubmit={handleChangePassword}>
                <div className="hr-auth-header">
                    <h1 className="hr-auth-logo">Reset Password</h1>
                    <p className="hr-auth-subtitle">
                        Create a new, strong password for your account.
                    </p>
                </div>

                <LoginCharacter mood={mood} lookPosition={0} />

                <Box className="hr-auth-form">
                    <TextField
                        fullWidth
                        disabled
                        value={account.email}
                        sx={authTextFieldSx}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <MailIcon />
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />

                    <TextField
                        fullWidth
                        required
                        type={showNewPassword ? "text" : "password"}
                        placeholder="New Password"
                        value={account.newPassword}
                        onChange={(e) =>
                            setAccount({ ...account, newPassword: e.target.value })
                        }
                        onFocus={() => setMood("hiding")}
                        onBlur={() => setMood("idle")}
                        sx={authTextFieldSx}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <LockIcon />
                                    </InputAdornment>
                                ),
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton
                                            aria-label={showNewPassword ? "Hide password" : "Show password"}
                                            onClick={() => setShowNewPassword(!showNewPassword)}
                                            edge="end"
                                        >
                                            {showNewPassword ? <EyeOffIcon /> : <EyeIcon />}
                                        </IconButton>
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />

                    <TextField
                        fullWidth
                        required
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm Password"
                        value={account.verifiedPassword}
                        onChange={(e) =>
                            setAccount({ ...account, verifiedPassword: e.target.value })
                        }
                        onFocus={() => setMood("hiding")}
                        onBlur={() => setMood("idle")}
                        sx={authTextFieldSx}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <LockIcon />
                                    </InputAdornment>
                                ),
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton
                                            aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            edge="end"
                                        >
                                            {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                                        </IconButton>
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />

                    {/* {error && (
                        <Alert severity="error" sx={{ borderRadius: 3 }}>
                            {error}
                        </Alert>
                    )}
                    {success && (
                        <Alert severity="success" sx={{ borderRadius: 3 }}>
                            {success}
                        </Alert>
                    )} */}

                    <Button
                        type="submit"
                        fullWidth
                        className="hr-auth-submit"
                        disabled={resetting || formSubmitted}
                        endIcon={!resetting && !formSubmitted ? <CheckIcon /> : null}
                    >
                        {resetting ? <span className="hr-auth-spinner" /> : "Reset Password"}
                    </Button>
                </Box>
            </Box>
        </AuthBackground>
    );
};

export default ResetPassword;
