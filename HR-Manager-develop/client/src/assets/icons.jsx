import { Box } from "@mui/material";
import React from "react";

const iconSx = {
  width: 22,
  height: 22,
  stroke: "currentColor",
  fill: "none",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export const JobsIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </Box>
);

export const AccountsIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </Box>
);

export const ProfileIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </Box>
);

export const CurrentIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </Box>
);
