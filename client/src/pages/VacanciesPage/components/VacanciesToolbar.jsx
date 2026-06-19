import React from "react";
import { Box, TextField, InputAdornment, Stack, Chip, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { FiSearch, FiGrid, FiList } from "react-icons/fi";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { getEmploymentTypeLabel } from "../../JobsPage/jobI18n.js";

const TYPES = ["All", "Full-Time", "Part-Time", "Contract", "Internship"];

const VacanciesToolbar = ({ search, onSearchChange, type, onTypeChange, view, onViewChange }) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const allCopy = appText[locale];
  const copy = allCopy.jobs;

  return (
    <Box
      sx={{
        p: 2,
        display: "flex",
        flexWrap: "wrap",
        gap: 1.5,
        alignItems: "center",
        justifyContent: "space-between",
        borderBottom: "1px solid var(--app-table-border)",
      }}
    >
      <TextField
        placeholder={copy.searchVacancies}
        size="small"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <FiSearch />
            </InputAdornment>
          ),
        }}
        sx={{
          flex: "1 1 14rem",
          minWidth: "10rem",
          "& .MuiOutlinedInput-root": {
            borderRadius: "0.75rem",
            bgcolor: "var(--app-surface)",
          },
        }}
      />

      <Stack direction="row" spacing={0.75} sx={{ flexWrap: "wrap", gap: 0.75 }}>
        {TYPES.map((t) => (
          <Chip
            key={t}
            label={t === "All" ? copy.allTypes : getEmploymentTypeLabel(t, allCopy)}
            onClick={() => onTypeChange(t)}
            sx={{
              borderRadius: "0.625rem",
              fontWeight: 600,
              fontSize: "0.8125rem",
              height: "2rem",
              border: "1px solid var(--app-table-border)",
              bgcolor: type === t ? "var(--app-primary)" : "var(--app-surface)",
              color: type === t ? "#fff" : "var(--app-muted)",
              "&:hover": {
                bgcolor: type === t ? "var(--app-primary-hover)" : "var(--app-primary-light)",
              },
            }}
          />
        ))}
      </Stack>

      <ToggleButtonGroup
        value={view}
        exclusive
        onChange={(_, v) => v && onViewChange(v)}
        size="small"
        sx={{
          bgcolor: "var(--app-table-border)",
          borderRadius: "0.625rem",
          p: 0.25,
          "& .MuiToggleButton-root": {
            border: "none",
            borderRadius: "0.5rem !important",
            px: 1.5,
            py: 0.5,
            fontSize: "0.75rem",
            fontWeight: 700,
            color: "var(--app-muted)",
            textTransform: "none",
            "&.Mui-selected": {
              bgcolor: "var(--app-primary)",
              color: "#fff",
              "&:hover": { bgcolor: "var(--app-primary-hover)" },
            },
          },
        }}
      >
        <ToggleButton value="grid">
          <FiGrid style={{ marginRight: 4 }} /> {copy.gridView}
        </ToggleButton>
        <ToggleButton value="list">
          <FiList style={{ marginRight: 4 }} /> {copy.listView}
        </ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );
};

export default VacanciesToolbar;
