import React, { useState, useEffect, useRef } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import LoginCharacter from "../../components/Auth/LoginCharacter.jsx";
import "../../components/Auth/auth.css";
import { usePostApi } from "../../hooks/usePostApi.jsx";
import BASE_URL from "../../config/api.js";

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

const UserIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </Box>
);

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

const UserPlusIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <line x1="19" y1="8" x2="19" y2="14" />
    <line x1="22" y1="11" x2="16" y2="11" />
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

const RegisterPage = () => {
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [mood, setMood] = useState("idle");
  const [lookPosition, setLookPosition] = useState(0);
  const [userAccount, setUserAccount] = useState({
    email: "",
    password: "",
    name: "",
    confirmPassword: "",
  });
  const { loading, handleCreate } = usePostApi({
    url: `${BASE_URL}/auth/register`,
  });
const { showError, showSuccess } = useToast();

  const checkTheSamePassword = ({ originalPassword, confirmPassword }) => {
    if (!originalPassword.trim() || !originalPassword.trim().length) {
      return false;
    }
    return originalPassword.trim() === confirmPassword.trim();
  };

  const handleTextChange = (field, value) => {
    setUserAccount((prev) => ({ ...prev, [field]: value }));
    setLookPosition(Math.min(value.length * 4, 100));
  };

const handleSubmit = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!checkTheSamePassword({
      originalPassword: userAccount.password,
      confirmPassword: userAccount.confirmPassword,
    })) {
      showError("Passwords do not match");
      return;
    }

    const submitData = {
      email: userAccount.email,
      password: userAccount.password,
      name: userAccount.name,
      confirmPassword: userAccount.confirmPassword,
    };
    const data = await handleCreate(submitData);
    if (data?.success) {
      showSuccess(data?.data?.message || "Registration successful!");
      setStep((prev) => prev + 1);
    } 
    else {
      showError(data?.error || "Failed to create account. Please try again.");
    }
  };

  if (step !== 1) {
    return (
      <AuthBackground>
        <Box className="hr-auth-status">
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>
            Account Created
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Please wait for admin approval to activate your account.
          </Typography>
        </Box>
      </AuthBackground>
    );
  }

  return (
    <AuthBackground>
      <Box component="form" className="hr-auth-card wide" onSubmit={handleSubmit}>
        <div className="hr-auth-header">
          <h1 className="hr-auth-logo">Join HR Manager</h1>
          <p className="hr-auth-subtitle">Create an account to start your workspace.</p>
        </div>

        <LoginCharacter mood={mood} lookPosition={lookPosition} />

        <Box className="hr-auth-form">
          <TextField
            fullWidth
            required
            placeholder="Full name"
            value={userAccount.name}
            onChange={(event) => handleTextChange("name", event.target.value)}
            onFocus={() => setMood("looking")}
            onBlur={() => setMood("idle")}
            sx={authTextFieldSx}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <UserIcon />
                  </InputAdornment>
                ),
              },
            }}
          />

          <TextField
            fullWidth
            required
            placeholder="Email"
            value={userAccount.email}
            onChange={(event) => handleTextChange("email", event.target.value)}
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

<Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <TextField
              fullWidth
              required
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={userAccount.password}
              onChange={(event) =>
                setUserAccount((prev) => ({ ...prev, password: event.target.value }))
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
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        size="small"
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

            <TextField
              fullWidth
              required
              type={showConfirm ? "text" : "password"}
              placeholder="Confirm password"
              value={userAccount.confirmPassword}
              onChange={(event) =>
                setUserAccount((prev) => ({ ...prev, confirmPassword: event.target.value }))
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
                        aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                        size="small"
                        onClick={() => setShowConfirm((prev) => !prev)}
                        edge="end"
                      >
                        {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Stack>

          <FormControlLabel
            control={
              <Checkbox
                size="small"
                sx={{
                  color: "var(--auth-primary)",
                  "&.Mui-checked": { color: "var(--auth-primary)" },
                }}
              />
            }
            label={
              <Typography variant="body2" color="text.secondary">
                I agree to the{" "}
                <Link href="#" className="hr-auth-link" underline="hover">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="#" className="hr-auth-link" underline="hover">
                  Privacy Policy
                </Link>
                .
              </Typography>
            }
            sx={{ mx: 0 }}
          />

          <Button
            type="submit"
            fullWidth
            className="hr-auth-submit"
            disabled={loading}
            endIcon={!loading ? <UserPlusIcon /> : null}
          >
            {loading ? <span className="hr-auth-spinner" /> : "Create Account"}
          </Button>
        </Box>

        <Typography className="hr-auth-footer" component="p" sx={{ mt: "24px" }}>
          Already have an account?{" "}
          <Link component={RouterLink} to="/" underline="hover" className="hr-auth-link">
            Sign in
          </Link>
        </Typography>
      </Box>
    </AuthBackground>
  );
};

export default RegisterPage;
