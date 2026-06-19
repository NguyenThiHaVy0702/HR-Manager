import React, { useState, useEffect, useRef } from "react";
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  Link,
  TextField,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import LoginCharacter from "../../components/Auth/LoginCharacter.jsx";
import "../../components/Auth/auth.css";
import { usePostApi } from "../../hooks/usePostApi.jsx";
import BASE_URL from "../../config/api.js";
// import { useSelector } from "react-redux";
import { useToast } from "../../contexts/ToastContext.jsx";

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
    transition:
      "border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease",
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
    <rect x="3" y="11" width="18" height="11" rx="2" />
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
    <line x1="1" y1="1" x2="23" y2="23" />
  </Box>
);

const LogInIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
    <polyline points="10 17 15 12 10 7" />
    <line x1="15" y1="12" x2="3" y2="12" />
  </Box>
);

const AccountNotActivated = ({ email }) => {
  const { loading, handleCreate } = usePostApi({
    url: `${BASE_URL}/auth/resend-activation`,
  });

  return (
    <Alert
      severity="warning"
      sx={{ borderRadius: 3 }}
      action={
        <Button
          size="small"
          onClick={() => handleCreate({ email })}
          disabled={loading}
        >
          {loading ? "Sending..." : "Resend"}
        </Button>
      }
    >
      Account not activated. Please check your email.
    </Alert>
  );
};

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
          { duration: 1500, fill: "forwards" },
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

function LoginPage() {
  const [authData, setAuthData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [mood, setMood] = useState("idle");
  const [lookPosition, setLookPosition] = useState(0);
  // const [error, setError] = useState("");
  const [notActivated, setNotActivated] = useState(false);
  const { showError, showSuccess } = useToast();
  const { loading, handleCreate } = usePostApi({
    url: `${BASE_URL}/auth/login`,
    options: { withCredentials: true },
    successMessage: "Login successful! Redirecting...",
    successfulAction: () => window.location.reload(),
  });

  const handleEmailChange = (event) => {
    const email = event.target.value;
    setAuthData((prev) => ({ ...prev, email }));
    setLookPosition(Math.min(email.length * 4, 100));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    // setError("");
    setNotActivated(false);

    const res = await handleCreate(authData);

    if (!res?.success) {
      if (res?.status === 403) {
        setNotActivated(true);
      }
      // setError(res?.error || "Login failed");
      showError(res?.error || "Login failed");
    } else {
      showSuccess(res?.data?.message || "Login successful! Redirecting...");
    }
  };

  return (
    <AuthBackground>
      <Box component="form" className="hr-auth-card" onSubmit={handleSubmit}>
        <div className="hr-auth-header">
          <h1 className="hr-auth-logo">HR Manager</h1>
          <p className="hr-auth-subtitle">
            Welcome back. Sign in to continue managing your workspace.
          </p>
        </div>

        <LoginCharacter mood={mood} lookPosition={lookPosition} />

        <Box className="hr-auth-form">
          <TextField
            fullWidth
            required
            placeholder="Email"
            value={authData.email}
            onChange={handleEmailChange}
            onFocus={() => setMood("looking")}
            onBlur={() => setMood("idle")}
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
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            value={authData.password}
            onChange={(event) =>
              setAuthData((prev) => ({ ...prev, password: event.target.value }))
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
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      onClick={() => setShowPassword((prev) => !prev)}
                      edge="end"
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          {/* {error && !notActivated && (
            <Alert severity="error" sx={{ borderRadius: 3 }}>
              {error}
            </Alert>
          )} */}
          {notActivated && <AccountNotActivated email={authData.email} />}

          <Button
            type="submit"
            fullWidth
            className="hr-auth-submit"
            disabled={loading}
            endIcon={!loading ? <LogInIcon /> : null}
          >
            {loading ? <span className="hr-auth-spinner" /> : "Sign In"}
          </Button>
        </Box>

        <Typography
          className="hr-auth-footer"
          component="p"
          sx={{ mt: "24px" }}
        >
          <Link
            component={RouterLink}
            to="/recover-account"
            underline="hover"
            className="hr-auth-link"
          >
            Forgot password?
          </Link>
          {" · "}
          <Link
            component={RouterLink}
            to="/register"
            underline="hover"
            className="hr-auth-link"
          >
            Create account
          </Link>
        </Typography>
      </Box>
    </AuthBackground>
  );
}

export default LoginPage;
