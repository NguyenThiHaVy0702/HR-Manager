import React from "react";
import {
  Box,
  Button,
  Divider,
  Menu,
  Stack,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import useNotifications from "../../hooks/useNotifications.js";
import formatRelativeTime from "../../utils/formatRelativeTime.js";
import "./NotificationsPopover.css";

export default function NotificationsPopover({ anchorEl, onClose }) {
  const navigate = useNavigate();
  const { items, unreadCount, markRead, markAllRead } = useNotifications();

  const open = Boolean(anchorEl);

  const handleItemClick = async (item) => {
    if (!item.is_read) {
      // Fire-and-forget; we don't block navigation on the API result.
      markRead(item.notification_id);
    }
    onClose?.();
    if (item.link) {
      navigate(item.link);
    }
  };

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={onClose}
      disableScrollLock
      anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      transformOrigin={{ vertical: "top", horizontal: "right" }}
      slotProps={{
        paper: {
          sx: {
            mt: 1,
            width: 360,
            maxHeight: 480,
            borderRadius: 2,
            boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
            bgcolor: "var(--app-surface, #ffffff)",
            color: "var(--app-text, #1e1e1e)",
            border: "1px solid var(--app-border, rgba(0,0,0,0.08))",
          },
        },
      }}
      MenuListProps={{ sx: { p: 0 } }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ px: 2, py: 1.25 }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          Notifications
        </Typography>
        <Button
          size="small"
          disabled={unreadCount === 0}
          onClick={() => markAllRead()}
          sx={{ textTransform: "none" }}
        >
          Mark all read
        </Button>
      </Stack>
      <Divider />

      {items.length === 0 ? (
        <Box sx={{ px: 2, py: 4, textAlign: "center", color: "text.secondary" }}>
          You're all caught up.
        </Box>
      ) : (
        items.map((item) => (
          <Box
            key={item.notification_id}
            className={
              item.is_read
                ? "notif-row notif-row--read"
                : "notif-row notif-row--unread"
            }
            onClick={() => handleItemClick(item)}
          >
            <Box className="notif-dot-col">
              {!item.is_read && <span className="notif-dot" />}
            </Box>
            <Box className="notif-text-col">
              <Typography
                variant="body2"
                sx={{ fontWeight: item.is_read ? 500 : 700 }}
              >
                {item.title}
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: "text.secondary", lineHeight: 1.35 }}
              >
                {item.message}
              </Typography>
              <Typography
                variant="caption"
                sx={{ color: "text.disabled", display: "block", mt: 0.25 }}
              >
                {formatRelativeTime(item.created_at)}
              </Typography>
            </Box>
          </Box>
        ))
      )}

      {items.length > 0 && (
        <Box
          sx={{
            px: 2,
            py: 1.25,
            textAlign: "center",
            color: "text.disabled",
            fontSize: 12,
            borderTop: "1px solid var(--app-border, rgba(0,0,0,0.08))",
          }}
        >
          {items.length < 20
            ? "No more notifications"
            : "Showing the 20 most recent"}
        </Box>
      )}
    </Menu>
  );
}
