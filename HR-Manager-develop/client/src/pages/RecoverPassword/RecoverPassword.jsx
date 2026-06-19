import React, { useState, useEffect, useRef } from 'react';
import {
    // Alert,
    Box,
    Button,
    InputAdornment,
    Link,
    TextField,
    Typography
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import LoginCharacter from "../../components/Auth/LoginCharacter.jsx";
import "../../components/Auth/auth.css";
import { usePostApi } from "../../hooks/usePostApi.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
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

const SendIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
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

const COOLDOWN = 60; // seconds

const RecoverPassword = () => {
    const [email, setEmail] = useState('');
    // const [error, setError] = useState('');
    // const [success, setSuccess] = useState('');
    const [countdown, setCountdown] = useState(0);
    const [mood, setMood] = useState("idle");
    const [lookPosition, setLookPosition] = useState(0);

    const { showError, showSuccess } = useToast();
    const { loading, handleCreate } = usePostApi({
        url: `${BASE_URL}/auth/forgot-password`
    });

    useEffect(() => {
        if (countdown <= 0) return;

        const timer = setInterval(() => {
            setCountdown(prev => prev - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [countdown]);

    const handleEmailChange = (event) => {
        const value = event.target.value;
        setEmail(value);
        setLookPosition(Math.min(value.length * 4, 100));
    };

    const submitEmail = async (event) => {
        event.preventDefault();
        // setError('');
        // setSuccess('');

        if (!email) {
            // return setError("Email is required");
            return showError("Email is required");
        }

        const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        if (!isValidEmail) {
            // return setError("Invalid email format");
            return showError("Invalid email format");
        }

        const res = await handleCreate({ email });

        if (res) {
            // setSuccess("Reset email sent. Please check your inbox.");
            showSuccess("Reset email sent. Please check your inbox.");
            setCountdown(COOLDOWN);
        }
    };

    return (
        <AuthBackground>
            <Box component="form" className="hr-auth-card" onSubmit={submitEmail}>
                <div className="hr-auth-header">
                    <h1 className="hr-auth-logo">Recover Password</h1>
                    <p className="hr-auth-subtitle">
                        Enter your email and we'll send you a reset link.
                    </p>
                </div>

                <LoginCharacter mood={mood} lookPosition={lookPosition} />

                <Box className="hr-auth-form">
                    <TextField
                        fullWidth
                        required
                        placeholder="Email"
                        value={email}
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
                        disabled={loading || countdown > 0}
                        endIcon={!loading && countdown <= 0 ? <SendIcon /> : null}
                    >
                        {loading ? (
                            <span className="hr-auth-spinner" />
                        ) : countdown > 0 ? (
                            `Resend in ${countdown}s`
                        ) : (
                            "Send Reset Link"
                        )}
                    </Button>
                </Box>

                <Typography className="hr-auth-footer" component="p" sx={{ mt: "24px" }}>
                    Remember your password?{" "}
                    <Link component={RouterLink} to="/" underline="hover" className="hr-auth-link">
                        Sign in
                    </Link>
                </Typography>
            </Box>
        </AuthBackground>
    );
};

export default RecoverPassword;
