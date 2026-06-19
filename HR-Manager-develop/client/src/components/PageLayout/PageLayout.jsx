import React from "react";
import { Box, Toolbar, useMediaQuery, useTheme } from "@mui/material";
import Header from "../Header/Header.jsx";
import Sidebar from "../SideBar/Sidebar.jsx";
import {
    DRAWER_WIDTH,
    DRAWER_WIDTH_COLLAPSED,
} from "../../consts/layoutConstants.jsx";
import useLocalStorage from "../../hooks/useLocalStorage.js";

const SIDEBAR_COLLAPSED_STORAGE_KEY = "hr-manager-sidebar-collapsed";

const PageLayout = ({ children, defaultCollapsed = false }) => {
  const [collapsed, setCollapsed] = useLocalStorage(
    SIDEBAR_COLLAPSED_STORAGE_KEY,
    defaultCollapsed,
  );
  const theme = useTheme();
  const isTablet = useMediaQuery(theme.breakpoints.between("sm", "lg"));
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isNotMobile = useMediaQuery(theme.breakpoints.up("sm"));
  const effectiveCollapsed = isTablet || collapsed;
  const sidebarWidth = isMobile ? 0 : (effectiveCollapsed ? DRAWER_WIDTH_COLLAPSED : DRAWER_WIDTH);
  const toggleSidebar = () => setCollapsed((v) => !v);

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        background: "var(--app-shell-bg)",
        overflowX: "hidden",
      }}
    >
      <Header
        collapsed={effectiveCollapsed}
        onToggleSidebar={toggleSidebar}
        disableToggle={isNotMobile}
      />
      {!isMobile && (
        <Sidebar
          collapsed={effectiveCollapsed}
          onToggle={isTablet ? undefined : toggleSidebar}
        />
      )}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          minHeight: "100vh",
          p: { xs: 2, sm: 2.5, lg: 3 },
          width: `calc(100% - ${sidebarWidth}px)`,
          transition: (theme) =>
            theme.transitions.create("width", {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.enteringScreen,
            }),
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 72, md: 84 } }} />
        {children}
      </Box>
    </Box>
  );
};

export default PageLayout;
