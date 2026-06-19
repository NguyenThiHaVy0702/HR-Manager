import React from "react";
import { Box, Typography, Select, MenuItem, Stack, Pagination } from "@mui/material";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";

const PaginationControls = ({
  meta = {},
  currentPage = 1,
  onPageChange,
  onLimitChange,
  label = "results",
}) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;
  const totalPages = meta.totalPages || 1;
  const total = meta.total || 0;
  const limit = meta.limit || 10;

  return (
    <Box className="jobs-pagination" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 3 }}>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Typography sx={{ fontSize: '13px', color: 'var(--app-muted)', fontWeight: 500 }}>
          {copy.paginationShow}
        </Typography>
        <Select
          value={limit}
          onChange={(e) => onLimitChange?.(e.target.value)}
          size="small"
          sx={{
            height: 32,
            fontSize: '13px',
            fontWeight: 700,
            bgcolor: 'var(--app-primary-light)',
            borderRadius: '10px',
            '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
            '& .MuiSelect-select': { py: 0, px: 2, pr: '32px !important' },
            color: 'var(--app-primary)',
            minWidth: 70
          }}
        >
          {[5, 10, 20, 50].map(v => (
            <MenuItem key={v} value={v} sx={{ fontSize: '13px', fontWeight: 600 }}>{v}</MenuItem>
          ))}
        </Select>
        <Typography sx={{ fontSize: '13px', color: 'var(--app-muted)', fontWeight: 500 }}>
          {copy.paginationOf} <strong>{total}</strong> {label}
        </Typography>
      </Stack>

      <Pagination
        page={currentPage}
        count={totalPages}
        onChange={(_event, value) => onPageChange?.(value)}
        shape="rounded"
        size="small"
        sx={{
          '& .MuiPaginationItem-root': {
            borderRadius: '10px',
            fontWeight: 700,
            fontSize: '13px',
            minWidth: 36,
            height: 36,
            border: '1px solid var(--app-border-strong)',
            color: 'var(--app-muted)',
            backgroundColor: 'var(--app-surface)',
            '&:hover': {
              backgroundColor: 'var(--app-primary-light)',
              color: 'var(--app-primary)',
            },
            '&.Mui-selected': {
              backgroundColor: 'var(--app-primary)',
              color: '#fff',
              border: 'none',
              '&:hover': {
                backgroundColor: 'var(--app-primary)',
                color: '#fff',
              }
            }
          }
        }}
      />
    </Box>
  );
};

export default PaginationControls;
