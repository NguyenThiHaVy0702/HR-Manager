import React from "react";
import {
  Box,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import Logo from "../../assets/Background.svg";
import {
  ADMIN_OPTIONS,
  ADMIN_ROLE,
  COMMON_OPTIONS,
  DRAWER_WIDTH,
  DRAWER_WIDTH_COLLAPSED,
  EMPLOYEE_OPTIONS,
  EMPLOYEE_ROLE,
  HR_OPTIONS,
  HR_ROLE,
  MANAGER_OPTIONS,
  MANAGER_ROLE,
  SUPER_ADMIN_OPTIONS,
  SUPER_ADMIN_ROLE,
} from "../../consts/layoutConstants.jsx";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { getRouteLabel } from "../../i18n/appText.js";

const Sidebar = ({ collapsed = false, onToggle }) => {
  const { pathname } = useLocation();
  const width = collapsed ? DRAWER_WIDTH_COLLAPSED : DRAWER_WIDTH;
  const userData = useSelector((state) => state.user);
  const { language } = useAppPreferences();
  const roles = userData?.user?.roles || [];
  const navigationOptions = [
    ...COMMON_OPTIONS,
    ...(roles.includes(SUPER_ADMIN_ROLE) ? SUPER_ADMIN_OPTIONS : []),
    ...(roles.includes(ADMIN_ROLE) ? ADMIN_OPTIONS : []),
    ...(roles.includes(HR_ROLE) ? HR_OPTIONS : []),
    ...(roles.includes(MANAGER_ROLE) ? MANAGER_OPTIONS : []),
    ...(roles.includes(EMPLOYEE_ROLE) ? EMPLOYEE_OPTIONS : []),
  ];

  return (
    <>
      {onToggle && (
        <Tooltip title={collapsed ? "Expand" : "Collapse"} placement="right">
          <IconButton
            aria-label="toggle sidebar"
            onClick={onToggle}
            size="small"
            className="mui-fixed"
            sx={{
              position: "fixed",
              top: 28,
              left: `${width - 14}px`,
              zIndex: (theme) => theme.zIndex.drawer + 3,
              color: "var(--app-muted)",
              border: "1px solid var(--app-border)",
              bgcolor: "var(--app-surface)",
              width: 28,
              height: 28,
              boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
              transition: (theme) =>
                theme.transitions.create("left", {
                  easing: theme.transitions.easing.sharp,
                  duration: theme.transitions.duration.enteringScreen,
                }),
              "&:hover": {
                bgcolor: "var(--app-surface)",
                color: "var(--app-text)",
              },
            }}
          >
            {collapsed ? <FiChevronRight size={14} /> : <FiChevronLeft size={14} />}
          </IconButton>
        </Tooltip>
      )}
      <Drawer
        variant="permanent"
        sx={{
          width,
          flexShrink: 0,
          whiteSpace: "nowrap",
          boxSizing: "border-box",
          [`& .MuiDrawer-paper`]: {
            width,
            boxSizing: "border-box",
            overflowX: "hidden",
            background: "var(--app-surface-soft)",
            backdropFilter: "blur(20px)",
            color: "var(--app-muted)",
            borderRight: "1px solid var(--app-border)",
            transition: (theme) =>
              theme.transitions.create("width", {
                easing: theme.transitions.easing.sharp,
                duration: theme.transitions.duration.enteringScreen,
              }),
          },
          transition: (theme) =>
            theme.transitions.create("width", {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.enteringScreen,
            }),
        }}
      >
        <Toolbar
          sx={{
            px: collapsed ? 1 : 2,
            justifyContent: collapsed ? "center" : "flex-start",
            minHeight: { xs: 72, md: 84 },
            gap: 1.5,
            overflow: "hidden",
          }}
        >
          <Box
            component="img"
            src={Logo}
            alt="Logo"
            sx={{ width: 36, height: 36, flexShrink: 0 }}
          />
          {!collapsed && (
            <Typography
              variant="h6"
              noWrap
              sx={{ color: "#1f7866", fontWeight: 800, fontSize: 18 }}
            >
              HRMS
            </Typography>
          )}
        </Toolbar>

        <Box sx={{ overflow: "auto", overflowX: "hidden", px: 1.25, display: "flex", flexDirection: "column", height: "100%" }}>
          <List>
            {navigationOptions.map((item) => {
              const selected =
                pathname === item.routeName ||
                (item.routeName !== "/" && pathname.startsWith(item.routeName));
              const translatedLabel = getRouteLabel(item.label, language);
              const button = (
                <ListItemButton
                  component={RouterLink}
                  to={item.routeName}
                  selected={selected}
                  sx={{
                    minHeight: 44,
                    justifyContent: collapsed ? "center" : "initial",
                    px: 2,
                    borderRadius: 3,
                    mb: 0.75,
                    color: selected ? "#ffffff" : "var(--app-sidebar-text)",
                    backgroundColor: selected ? "#39c6aa" : "transparent",
                    "&:hover": {
                      backgroundColor: selected ? "#34b69c" : "var(--app-sidebar-hover)",
                      color: selected ? "#ffffff" : "var(--app-text)",
                    },
                    "&.Mui-selected": {
                      backgroundColor: "#39c6aa",
                      color: "#ffffff",
                      boxShadow: "0 12px 26px rgba(57, 198, 170, 0.22)",
                      "&:hover": {
                        backgroundColor: "#34b69c",
                      },
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 0,
                      mr: collapsed ? "auto" : 2,
                      justifyContent: "center",
                      color: "inherit",
                      opacity: selected ? 1 : 0.88,
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  {!collapsed && (
                    <ListItemText
                      primary={translatedLabel}
                      primaryTypographyProps={{ fontSize: 14 }}
                    />
                  )}
                </ListItemButton>
              );

              return (
                <ListItem key={`${item.routeName}-${item.label}`} disablePadding sx={{ display: "block" }}>
                  {collapsed ? (
                    <Tooltip title={translatedLabel} placement="right">
                      {button}
                    </Tooltip>
                  ) : (
                    button
                  )}
                </ListItem>
              );
            })}
          </List>
        </Box>
      </Drawer>
    </>
  );
};

export default Sidebar;
