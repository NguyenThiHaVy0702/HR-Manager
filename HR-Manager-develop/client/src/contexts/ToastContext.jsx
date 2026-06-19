import { createContext, useContext, useState, useCallback } from "react";
import { Snackbar, Alert } from "@mui/material";

const ToastContext = createContext(null);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState({
    open: false,
    message: "",
    severity: "info", // success, error, warning, info
  });

  const showToast = useCallback((message, severity = "info") => {
    // Ensure message is a renderable string/node
    const displayMessage =
      typeof message === "object" && message !== null
        ? message.message || JSON.stringify(message)
        : message;

    setToast({
      open: true,
      message: displayMessage,
      severity,
    });
  }, []);

  const showSuccess = useCallback(
    (message) => {
      showToast(message, "success");
    },
    [showToast],
  );

  const showError = useCallback(
    (message) => {
      showToast(message, "error");
    },
    [showToast],
  );

  const showWarning = useCallback(
    (message) => {
      showToast(message, "warning");
    },
    [showToast],
  );

  const showInfo = useCallback(
    (message) => {
      showToast(message, "info");
    },
    [showToast],
  );

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, open: false }));
  }, []);

  const value = {
    showToast,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    hideToast,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={hideToast}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ zIndex: 9999 }}
      >
        <Alert
          onClose={hideToast}
          severity={toast.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
};

export default ToastProvider;
