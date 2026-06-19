import React, { useState } from "react";
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Divider,
  IconButton,
  InputBase,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import { useSelector, useDispatch } from "react-redux";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { setUser } from "../../reducers/counters.js";
import BASE_URL from "../../config/api.js";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../i18n/appText.js";
import {
    DRAWER_WIDTH,
    DRAWER_WIDTH_COLLAPSED,
    COMMON_OPTIONS,
    ADMIN_OPTIONS,
    HR_OPTIONS,
    MANAGER_OPTIONS,
    EMPLOYEE_OPTIONS,
    ADMIN_ROLE,
    HR_ROLE,
    MANAGER_ROLE,
    EMPLOYEE_ROLE
} from "../../consts/layoutConstants.jsx";
import { useTheme, useMediaQuery } from '@mui/material';

import NotificationsPopover from "./NotificationsPopover.jsx";
import useNotifications from "../../hooks/useNotifications.js";

const iconSx = {
  width: 20,
  height: 20,
  stroke: "currentColor",
  fill: "none",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const SearchIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </Box>
);

const BellIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </Box>
);

const ProfileIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={{ ...iconSx, width: 18, height: 18 }}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </Box>
);

const LogoutIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={{ ...iconSx, width: 18, height: 18 }}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </Box>
);

const MenuIcon = () => (
  <Box component="svg" viewBox="0 0 24 24" sx={iconSx}>
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </Box>
);

const formatRole = (user) => {
  if (Array.isArray(user?.roles) && user.roles.length) return user.roles.join(", ");
  return user?.role || user?.title || "";
};

const getDisplayName = (user) => user?.fullName || user?.name || user?.username || "";

const Header = ({ collapsed = false, onToggleSidebar, disableToggle = false }) => {
    const [anchorEl, setAnchorEl] = useState(null);
    const [navAnchorEl, setNavAnchorEl] = useState(null);
    const [notifAnchorEl, setNotifAnchorEl] = useState(null);
    const { unreadCount } = useNotifications();
    
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const userState = useSelector((state) => state.user);
    const user = userState?.user || userState;
    const displayName = getDisplayName(user);
    const displayRole = formatRole(user);
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].header;

    const sidebarWidth = isMobile ? 0 : (collapsed ? DRAWER_WIDTH_COLLAPSED : DRAWER_WIDTH);

    const roles = user?.roles || [];
    const navigationOptions = [
        ...COMMON_OPTIONS,
        ...(roles.includes(ADMIN_ROLE) ? ADMIN_OPTIONS : []),
        ...(roles.includes(HR_ROLE) ? HR_OPTIONS : []),
        ...(roles.includes(MANAGER_ROLE) ? MANAGER_OPTIONS : []),
        ...(roles.includes(EMPLOYEE_ROLE) ? EMPLOYEE_OPTIONS : []),
    ];

    const handleAvatarClick = (event) => setAnchorEl(event.currentTarget);
    const handleNavMenuOpen = (event) => setNavAnchorEl(event.currentTarget);
    const handleNotifOpen = (event) => setNotifAnchorEl(event.currentTarget);

    const handleClose = () => {
        setAnchorEl(null);
        setNavAnchorEl(null);
        setNotifAnchorEl(null);
    };

    const handleNavItemClick = (route) => {
        handleClose();
        navigate(route);
    };

  const handleProfile = () => {
    handleClose();
    navigate("/profile");
  };

  const handleLogout = async () => {
    handleClose();
    try {
      await fetch(`${BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      dispatch(setUser(null));
      window.location.href = "/";
    }
  };

    return (
        <AppBar
            position="fixed"
            elevation={0}
            className="mui-fixed"
            sx={{
                width: isMobile ? '100%' : `calc(100% - ${sidebarWidth}px)`,
                ml: isMobile ? 0 : `${sidebarWidth}px`,
                zIndex: (theme) => theme.zIndex.drawer + 1,
                color: "var(--app-text)",
                bgcolor: "var(--app-header-bg)",
                backdropFilter: "blur(18px)",
                borderBottom: "1px solid var(--app-border)",
                boxShadow: "none",
                transition: (theme) =>
                    theme.transitions.create(["width", "margin"], {
                        easing: theme.transitions.easing.sharp,
                        duration: theme.transitions.duration.enteringScreen,
                    }),
            }}
        >
            <Toolbar sx={{ gap: { xs: 1.25, md: 2 }, minHeight: { xs: 72, md: 84 } }}>
                {!disableToggle && (
                    <IconButton
                        color="inherit"
                        aria-label="toggle sidebar"
                        onClick={isMobile ? handleNavMenuOpen : onToggleSidebar}
                        sx={{
                            color: "var(--app-muted)",
                            width: 42,
                            height: 42,
                            border: "1px solid var(--app-border)",
                            borderRadius: 3,
                            bgcolor: "var(--app-surface)",
                            flexShrink: 0,
                        }}
                    >
                        <MenuIcon />
                    </IconButton>
                )}
                
                <Menu
                    anchorEl={navAnchorEl}
                    open={Boolean(navAnchorEl)}
                    onClose={handleClose}
                    disableScrollLock
                    sx={{ mt: 1 }}
                    PaperProps={{
                        sx: {
                            width: 260,
                            borderRadius: 2,
                            boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                        },
                    }}
                >
                    {navigationOptions.map((item) => (
                        <MenuItem 
                            key={item.routeName} 
                            onClick={() => handleNavItemClick(item.routeName)}
                            sx={{ gap: 1.5, py: 1.25 }}
                        >
                            <ListItemIcon sx={{ minWidth: 0, color: 'var(--app-primary)' }}>
                                {item.icon}
                            </ListItemIcon>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                {item.label}
                            </Typography>
                        </MenuItem>
                    ))}
                </Menu>

                <Box sx={{ flexGrow: 1 }} />

                <Stack direction="row" spacing={{ xs: 0.75, md: 1 }} sx={{ color: "#698077" }}>
                    <IconButton
                        color="inherit"
                        aria-label="notifications"
                        onClick={handleNotifOpen}
                        sx={{
                            bgcolor: "var(--app-primary-soft)",
                            borderRadius: 3,
                            width: { xs: 36, md: 40 },
                            height: { xs: 36, md: 40 },
                            border: "1px solid var(--app-border)",
                        }}
                    >
                        <Badge
                            badgeContent={unreadCount}
                            color="error"
                            overlap="circular"
                            invisible={unreadCount === 0}
                        >
                            <BellIcon />
                        </Badge>
                    </IconButton>
                </Stack>

                <Stack
                    direction="row"
                    spacing={1.5}
                    alignItems="center"
                    sx={{
                        ml: 1,
                        cursor: "pointer",
                        bgcolor: "var(--app-surface)",
                        borderRadius: 999,
                        px: { xs: 0.75, md: 1 },
                        py: 0.5,
                        border: "1px solid var(--app-border)",
                    }}
                    onClick={handleAvatarClick}
                >
                    <Avatar
                        src={user?.avatar}
                        alt={displayName}
                        sx={{ width: 42, height: 42, bgcolor: "var(--app-primary)" }}
                    >
                        {displayName.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box sx={{ textAlign: "left", lineHeight: 1.2, pr: 0.5, display: { xs: "none", lg: "block" } }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                            {displayName}
                        </Typography>
                        {displayRole && (
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ display: "block", lineHeight: 1.2 }}
                            >
                                {displayRole}
                            </Typography>
                        )}
                    </Box>
                </Stack>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          disableScrollLock
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{
            paper: {
              sx: {
                mt: 1,
                minWidth: 160,
                borderRadius: 2,
                boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                bgcolor: "var(--app-surface)",
                color: "var(--app-text)",
                border: "1px solid var(--app-border)",
              },
            },
          }}
        >
          <MenuItem component={RouterLink} to="/profile" onClick={handleProfile}>
            <ListItemIcon><ProfileIcon /></ListItemIcon>
            Profile
          </MenuItem>
          <Divider />
          <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
            <ListItemIcon sx={{ color: "error.main" }}><LogoutIcon /></ListItemIcon>
            Logout
          </MenuItem>
        </Menu>

        <NotificationsPopover anchorEl={notifAnchorEl} onClose={handleClose} />
      </Toolbar>
    </AppBar>
  );
};

export default Header;
