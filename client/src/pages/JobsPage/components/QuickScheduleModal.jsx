import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Box,
  Typography,
} from "@mui/material";
import axios from "axios";
import BASE_URL from "../../../config/api.js";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { IoClose } from "react-icons/io5";
import { useToast } from "../../../contexts/ToastContext.jsx";
import { IconButton } from "@mui/material";
import { getInterviewTypeLabel } from "../jobI18n.js";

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

const QuickScheduleModal = ({ open, onClose, onSubmitSuccess }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;

  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(() => {
    const now = new Date();
    const start = new Date(now);
    start.setHours(now.getHours() + 1, 0, 0, 0);
    const end = new Date(start);
    end.setHours(start.getHours() + 1);

    return {
      applicantId: "",
      interviewType: "Screening",
      date: now.toISOString().split("T")[0],
      startTime: start.toTimeString().slice(0, 5),
      endTime: end.toTimeString().slice(0, 5),
      description: "",
    };
  });
  
  const {showError, showSuccess} = useToast();

  useEffect(() => {
    if (open) {
      fetchApplicants();
    }
  }, [open]);

  const fetchApplicants = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/jobs/applicants`, {
        params: { limit: 100 },
        withCredentials: true,
      });
      setApplicants(response.data.data || []);
    } catch (err) {
      console.error("Failed to fetch applicants for modal", err);
    }
  };

  const handleSubmit = async () => {
    if (!formData.applicantId){
      // return alert(copy.selectApplicant);
      return showError(copy.selectApplicant);
    } 

    setLoading(true);
    try {
      const selectedApplicant = applicants.find(a => a.id === formData.applicantId);
      const title = `${formData.interviewType}: ${selectedApplicant?.fullName || ''}`;
      
      const payload = {
        title,
        description: formData.description,
        category: "Interview",
        start_time: `${formData.date} ${formData.startTime}:00`,
        end_time: `${formData.date} ${formData.endTime}:00`,
        type: "task", // Assign to self as a personal task but linked to applicant
        applicant_id: formData.applicantId,
        color: "#7b8cff", // Matches Calendar Interview color
      };

      await axios.post(`${BASE_URL}/calendar/events`, payload, {
        withCredentials: true,
      });
      
      // alert(copy.successCreateSchedule);
      showSuccess(copy.successCreateSchedule);
      onSubmitSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      // alert(copy.failedCreateSchedule);
      showError(copy.failedCreateSchedule);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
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
      <DialogTitle sx={{ fontWeight: 800, fontSize: "20px", px: 3, pt: 3, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {copy.quickCreateSchedule}
        <IconButton onClick={onClose} sx={{ color: "var(--app-muted)", "&:hover": { color: "var(--app-text)" } }}>
            <IoClose />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, mt: 1 }}>
          <TextField
            select
            label={copy.applicant}
            value={formData.applicantId}
            onChange={(e) => setFormData({ ...formData, applicantId: e.target.value })}
            fullWidth
          >
            {applicants.map((a) => (
              <MenuItem key={a.id} value={a.id}>
                {a.fullName} - {a.jobTitle}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label={copy.interviewType}
            value={formData.interviewType}
            onChange={(e) => setFormData({ ...formData, interviewType: e.target.value })}
            fullWidth
          >
            {["Screening", "Online Test", "HR Interview", "Final Interview"].map((item) => (
              <MenuItem key={item} value={item}>
                {getInterviewTypeLabel(item, copy)}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            label={copy.date}
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            fullWidth
            InputLabelProps={{ shrink: true }}
          />

          <Box sx={{ display: "flex", gap: 2 }}>
            <TextField
              label={copy.startTime}
              type="time"
              value={formData.startTime}
              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label={copy.endTime}
              type="time"
              value={formData.endTime}
              onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Box>

          <TextField
            label={appText[locale].calendar.description}
            multiline
            rows={2}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            fullWidth
            sx={fieldSx}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3, pt: 1 }}>
        <Button onClick={onClose} sx={{ color: "var(--app-muted)", textTransform: "none", fontWeight: 700, borderRadius: "12px", px: 2 }}>
          {appText[locale].calendar.cancel}
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
          sx={{
            backgroundColor: "var(--app-primary)",
            "&:hover": { backgroundColor: "var(--app-primary-hover)" },
            borderRadius: "12px",
            textTransform: "none",
            fontWeight: 700,
            px: 3,
            boxShadow: "0 6px 20px var(--app-primary-soft)",
          }}
        >
          {loading ? appText[locale].calendar.saving : appText[locale].calendar.createAgendaButton}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default QuickScheduleModal;
