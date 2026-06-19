import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Box,
  Typography,
  Button,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
} from "@mui/material";
import { FiChevronLeft } from "react-icons/fi";
import axios from "axios";
import BASE_URL from "../../config/api.js";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

const formatDate = (dateValue) => {
  if (!dateValue) return "—";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatRange = (startDate, endDate) => {
  if (!startDate && !endDate) return "—";
  if (startDate && endDate) return `${formatDate(startDate)} – ${formatDate(endDate)}`;
  return formatDate(startDate || endDate);
};

/* ─── Status pill ─────────────────────────────────────────────────────────── */

const STATUS_STYLES = {
  PENDING: {
    bg: "var(--app-warning-bg, #fffbeb)",
    color: "var(--app-warning-text, #b45309)",
  },
  APPROVED: {
    bg: "var(--app-success-bg)",
    color: "var(--app-success-text)",
  },
  REJECTED: {
    bg: "var(--app-danger-bg)",
    color: "var(--app-danger-text)",
  },
};

const StatusPill = ({ status }) => {
  const s = (status || "PENDING").toUpperCase();
  const style = STATUS_STYLES[s] || STATUS_STYLES.PENDING;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        px: 1.25,
        py: 0.25,
        borderRadius: "0.375rem",
        bgcolor: style.bg,
        color: style.color,
        fontSize: "0.75rem",
        fontWeight: 800,
        textTransform: "uppercase",
        letterSpacing: "0.03em",
      }}
    >
      {s}
    </Box>
  );
};

/* ─── Page ────────────────────────────────────────────────────────────────── */

const LeaveDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();

  const currentUser = useSelector((s) => s.user?.user);
  const roles = (currentUser?.roles || []).map((r) =>
    (typeof r === "string" ? r : r.name || r.role || "").toUpperCase()
  );
  const isPrivileged =
    roles.includes("ADMIN") || roles.includes("HR") || roles.includes("MANAGER");

  const [leave, setLeave] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const fetchLeave = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${BASE_URL}/leaves/${id}`, {
        withCredentials: true,
      });
      setLeave(r.data.data);
    } catch (err) {
      showError(err.response?.data?.message || err.message || "Failed to load leave request.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeave();
  }, [id]);

  /* ── Actions ── */

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel this leave request?")) return;
    setActing(true);
    try {
      await axios.delete(`${BASE_URL}/leaves/${id}`, { withCredentials: true });
      showSuccess("Leave request cancelled successfully.");
      navigate("/leaves");
    } catch (err) {
      showError(err.response?.data?.message || "Failed to cancel leave request.");
    } finally {
      setActing(false);
    }
  };

  const handleApprove = async () => {
    if (!window.confirm("Approve this leave request?")) return;
    setActing(true);
    try {
      await axios.patch(
        `${BASE_URL}/leaves/${id}/review`,
        { status: "APPROVED" },
        { withCredentials: true }
      );
      showSuccess("Leave request approved.");
      fetchLeave();
    } catch (err) {
      showError(err.response?.data?.message || "Failed to approve leave request.");
    } finally {
      setActing(false);
    }
  };

  const handleReject = async () => {
    if (!window.confirm("Reject this leave request?")) return;
    setActing(true);
    try {
      await axios.patch(
        `${BASE_URL}/leaves/${id}/review`,
        { status: "REJECTED" },
        { withCredentials: true }
      );
      showSuccess("Leave request rejected.");
      fetchLeave();
    } catch (err) {
      showError(err.response?.data?.message || "Failed to reject leave request.");
    } finally {
      setActing(false);
    }
  };

  const handleUndo = async () => {
    if (!window.confirm("Undo the review and revert this leave to PENDING?")) return;
    setActing(true);
    try {
      await axios.patch(`${BASE_URL}/leaves/${id}/undo-review`, {}, { withCredentials: true });
      showSuccess("Leave review undone. Status reverted to PENDING.");
      fetchLeave();
    } catch (err) {
      showError(err.response?.data?.message || "Failed to undo review.");
    } finally {
      setActing(false);
    }
  };

  /* ── Render ── */

  if (loading || !leave) {
    return (
      <PageLayout title="Leave Details" breadcrumbs={["Leaves", "Detail"]}>
        <Box sx={{ p: 3, color: "var(--app-muted)", fontSize: "0.875rem" }}>
          {loading ? "Loading…" : "Leave request not found."}
        </Box>
      </PageLayout>
    );
  }

  const status = (leave.status || "PENDING").toUpperCase();
  const isOwner = currentUser?.user_id
    ? leave.worker_id === currentUser.user_id
    : leave.worker_id === currentUser?.id;

  const showCancel  = isOwner && status === "PENDING";
  const showApprove = isPrivileged && status === "PENDING";
  const showReject  = isPrivileged && status === "PENDING";
  const showUndo    = isPrivileged && (status === "APPROVED" || status === "REJECTED");

  const rows = [
    ["Employee", leave.worker_name || "—"],
    ["Department", leave.department_name || "—"],
    ["Leave Type", leave.leave_type || "—"],
    ["Period", formatRange(leave.start_date, leave.end_date)],
    ["Duration", `${leave.leave_days ?? "—"} day(s)`],
    ["Status", <StatusPill key="status" status={leave.status} />],
    ["Approved / Rejected By", leave.approver_name || "—"],
    ["Submitted On", formatDate(leave.created_at)],
  ];

  return (
    <PageLayout title="Leave Details" breadcrumbs={["Leaves", "Detail"]}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {/* Back button */}
        <Button
          onClick={() => navigate("/leaves")}
          startIcon={<FiChevronLeft />}
          sx={{
            alignSelf: "flex-start",
            textTransform: "none",
            fontWeight: 700,
            color: "var(--app-primary)",
          }}
        >
          Back to Leave Management
        </Button>

        {/* Header card */}
        <Box
          className="jobs-box"
          sx={{
            p: 2.5,
            display: "flex",
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            flexDirection: { xs: "column", sm: "row" },
            gap: 1.5,
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              sx={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--app-text)" }}
            >
              {leave.worker_name || "Leave Request"}
            </Typography>
            <Stack
              direction="row"
              spacing={1}
              sx={{
                color: "var(--app-muted)",
                fontSize: "0.875rem",
                mt: 0.5,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <span>{leave.department_name || "—"}</span>
              <span>·</span>
              <span>{leave.leave_type || "—"}</span>
              <span>·</span>
              <StatusPill status={leave.status} />
            </Stack>
          </Box>

          {/* Action buttons */}
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {showApprove && (
              <Button
                variant="contained"
                disabled={acting}
                onClick={handleApprove}
                sx={{
                  bgcolor: "var(--app-primary)",
                  "&:hover": { bgcolor: "var(--app-primary-hover)" },
                  borderRadius: "999px",
                  textTransform: "none",
                  fontWeight: 700,
                  px: 2.5,
                }}
              >
                Approve
              </Button>
            )}
            {showReject && (
              <Button
                variant="contained"
                disabled={acting}
                onClick={handleReject}
                sx={{
                  bgcolor: "error.main",
                  color: "#fff",
                  "&:hover": { bgcolor: "error.dark" },
                  borderRadius: "999px",
                  textTransform: "none",
                  fontWeight: 700,
                  px: 2.5,
                }}
              >
                Reject
              </Button>
            )}
            {showUndo && (
              <Button
                variant="outlined"
                disabled={acting}
                onClick={handleUndo}
                sx={{
                  borderRadius: "999px",
                  textTransform: "none",
                  fontWeight: 700,
                  px: 2.5,
                }}
              >
                Undo Review
              </Button>
            )}
            {showCancel && (
              <Button
                disabled={acting}
                onClick={handleCancel}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  color: "error.main",
                  "&:hover": { bgcolor: "var(--app-danger-bg)" },
                }}
              >
                Cancel Request
              </Button>
            )}
          </Stack>
        </Box>

        {/* Info table card */}
        <Box className="jobs-box" sx={{ p: 2.5 }}>
          <Typography
            sx={{ fontWeight: 800, fontSize: "1rem", mb: 1.5, color: "var(--app-text)" }}
          >
            Leave Information
          </Typography>
          <TableContainer className="jobs-detail-table-wrap">
            <Table>
              <TableBody>
                {rows.map(([label, value]) => (
                  <TableRow key={label}>
                    <TableCell className="jobs-detail-label-cell">{label}</TableCell>
                    <TableCell className="jobs-detail-value-cell">{value ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        {/* Reason card */}
        <Box className="jobs-box" sx={{ p: 2.5 }}>
          <Typography
            sx={{ fontWeight: 800, fontSize: "1rem", mb: 1.5, color: "var(--app-text)" }}
          >
            Reason
          </Typography>
          <Box className="jobs-detail-panel">
            <Typography
              sx={{
                whiteSpace: "pre-wrap",
                lineHeight: 1.7,
                color: "var(--app-text)",
                fontSize: "0.875rem",
              }}
            >
              {leave.reason || "No reason provided."}
            </Typography>
          </Box>
        </Box>
      </Box>
    </PageLayout>
  );
};

export default LeaveDetailPage;
