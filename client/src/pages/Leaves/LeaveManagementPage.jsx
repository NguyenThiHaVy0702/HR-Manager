import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./LeaveManagementPage.css";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  FiCalendar,
  FiClock,
  FiMoreHorizontal,
  FiCheck,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiSearch,
  FiFilter,
  FiPlus,
  FiSmile,
  FiTrash2,
  FiEye,
  FiEdit2,
  FiRotateCcw,
} from "react-icons/fi";
import { MdOutlineBeachAccess } from "react-icons/md";
import { useSelector } from "react-redux";
import axios from "axios";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import { useToast } from "../../contexts/ToastContext.jsx";
import { appText } from "../../i18n/appText.js";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import BASE_URL from "../../config/api.js";
import SubmitLeaveModal from "./components/SubmitLeaveModal.jsx";
import EditLeaveModal from "./components/EditLeaveModal.jsx";
import ReviewConfirmModal from "./components/ReviewConfirmModal.jsx";
import DeleteConfirmModal from "./components/DeleteConfirmModal.jsx";
import UndoConfirmModal from "./components/UndoConfirmModal.jsx";
import CustomDropdown from "./components/CustomDropdown.jsx";

/* ─── Constants ─────────────────────────────────────────────────────────────── */

const PUBLIC_HOLIDAYS = [
  "2025-01-01", "2026-01-01", // New Year
  "2025-04-30", "2026-04-30", // Victory Day
  "2025-05-01", "2026-05-01", // Labor Day
  "2025-09-02", "2025-09-03", "2026-09-02", "2026-09-03", // National Day
  "2025-04-07", "2026-04-26", // Hung Kings (Lunar: 10/3)
  // Tet 2025 (Jan 27 - Feb 2)
  "2025-01-27", "2025-01-28", "2025-01-29", "2025-01-30", "2025-01-31", "2025-02-01", "2025-02-02",
  // Tet 2026 (Feb 15 - Feb 21)
  "2026-02-15", "2026-02-16", "2026-02-17", "2026-02-18", "2026-02-19", "2026-02-20", "2026-02-21",
];

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

const formatDate = (dateValue, locale = "en-US") => {
  if (!dateValue) return "N/A";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "N/A";
  return parsed.toLocaleDateString(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatRange = (startDate, endDate, locale = "en-US") => {
  if (!startDate && !endDate) return "Not scheduled";
  if (startDate && endDate) return `${formatDate(startDate, locale)} - ${formatDate(endDate, locale)}`;
  return formatDate(startDate || endDate, locale);
};

const calculateLeaveDays = (startDate, endDate) => {
  if (!startDate) return 0;
  const start = new Date(startDate);
  const end = new Date(endDate || startDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;

  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const diffMs = e.getTime() - s.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  return diffDays >= 0 ? diffDays + 1 : 0;
};

const formatDuration = (startDate, endDate, leaveDaysFromApi = null) => {
  const days =
    typeof leaveDaysFromApi === "number" && Number.isFinite(leaveDaysFromApi)
      ? leaveDaysFromApi
      : calculateLeaveDays(startDate, endDate);
  const safeDays = days > 0 ? days : 1;
  return `${safeDays} ${safeDays === 1 ? "Day" : "Days"}`;
};

const initialsFromName = (name) =>
  (name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

const displayStatus = (status) => (status || "PENDING").toUpperCase();

const leaveTypeClass = (label) => {
  const normalized = (label || "").toLowerCase();
  if (normalized.includes("sick")) return "sick";
  if (normalized.includes("annual")) return "annual";
  if (normalized.includes("casual")) return "casual";
  return "other";
};

const OverviewTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="leave-overview-tooltip">
      <span>{label}</span>
      <strong>{payload[0].value} Employees</strong>
    </div>
  );
};

const getTodayKey = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const toInputDate = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const normalizeDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

const isDateWithinRange = (target, startValue, endValue) => {
  const start = normalizeDate(startValue);
  const end = normalizeDate(endValue) || start;
  if (!start || !end) return false;
  return target >= start && target <= end;
};

const getWeekDays = () => {
  const today = getTodayKey();
  const day = today.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset);
  return Array.from({ length: 5 }, (_, index) => {
    const current = new Date(monday);
    current.setDate(monday.getDate() + index);
    return current;
  });
};

const getMonthMatrix = (monthDate) => {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const gridStart = new Date(year, month, 1 - startOffset);
  return Array.from({ length: 35 }, (_, index) => {
    const current = new Date(gridStart);
    current.setDate(gridStart.getDate() + index);
    return {
      date: current,
      dayLabel: String(current.getDate()),
      isCurrentMonth: current.getMonth() === month,
    };
  });
};

/* ─── Page ──────────────────────────────────────────────────────────────────── */

const LeaveManagementPage = () => {
  const navigate = useNavigate();
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].leaves;
  const [selectedRows, setSelectedRows] = useState([]);
  const [searchTerm, setSearchTerm]     = useState("");
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [cardFilter, setCardFilter]     = useState("ALL");
  const [typeFilter, setTypeFilter]     = useState("ALL");
  const [monthDate, setMonthDate]       = useState(() => getTodayKey());
  const [showModal, setShowModal]       = useState(false);
  const [personalBalance, setPersonalBalance] = useState(null);
  const [openMenu, setOpenMenu]         = useState(null); // 'EMPLOYEES' | 'TYPES' | null
  const [currentPage, setCurrentPage]   = useState(1);
  const [empListPage, setEmpListPage]   = useState(1);
  const [managerViewMode, setManagerViewMode] = useState('TEAM'); // 'PERSONAL' | 'TEAM'
  const [leaveRows, setLeaveRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting]     = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [isReviewing, setIsReviewing]   = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [undoTarget, setUndoTarget] = useState(null);
  const [isUndoing, setIsUndoing]   = useState(false);
  const [showStaffCalendar, setShowStaffCalendar] = useState(false);
  const itemsPerPage = 10;

  const userData      = useSelector((state) => state.user);
  const currentUserId = userData?.user?.id;
  const roles         = (userData?.user?.roles || []).map((r) =>
    (typeof r === "string" ? r : r.name || r.role || "").toUpperCase()
  );
  const isAdmin = roles.includes("ADMIN") || roles.includes("SUPER_ADMIN");
  const isManager = roles.includes("MANAGER") || roles.includes("HR");
  const {showError, showSuccess} = useToast();

  // High-level mode detection
  const isStaffView = !isAdmin && (!isManager || managerViewMode === 'PERSONAL');
  const isManagerDashboard = (isAdmin || isManager) && (isAdmin || managerViewMode === 'TEAM');

  const fetchLeavesData = async () => {
    setLoading(true);
    setPageError("");

    try {
      const allLeaves = [];
      let nextCursor = null;
      let hasNext = true;

      while (hasNext) {
        const response = await axios.get(`${BASE_URL}/leaves`, {
          params: {
            limit: 100,
            sortBy: "created_at",
            sortOrder: "desc",
            ...(nextCursor ? { cursor: nextCursor } : {}),
          },
          withCredentials: true,
        });

        const pageData = Array.isArray(response.data?.data)
          ? response.data.data
          : [];
        const meta = response.data?.meta || {};

        allLeaves.push(...pageData);
        hasNext = Boolean(meta.hasNext && meta.nextCursor);
        nextCursor = meta.nextCursor || null;

        if (pageData.length === 0) {
          hasNext = false;
        }
      }

      setLeaveRows(allLeaves);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Failed to fetch leave requests.";
      setPageError(message);
      console.error("Failed to fetch leaves", err);
    } finally {
      setLoading(false);
      if (isStaffView) {
        fetchBalance();
      }
    }
  };

  const fetchBalance = async () => {
    try {
      const resp = await axios.get(`${BASE_URL}/leaves/balance`, { withCredentials: true });
      setPersonalBalance(resp.data.data);
    } catch (err) {
      console.error("Failed to fetch balance", err);
    }
  };

  useEffect(() => {
    fetchLeavesData();
  }, []);

  const handleExportCSV = (type) => {
    let csvContent = "data:text/csv;charset=utf-8,";
    if (type === "EMPLOYEES") {
      csvContent += "Name,Type,Dates\n";
      employeeLeaves.forEach(emp => {
        csvContent += `${emp.name},${emp.leaveType},${emp.dates}\n`;
      });
    } else {
      csvContent += "Type,Value,Percentage\n";
      breakdownData.forEach(item => {
        csvContent += `${item.name},${item.value},${item.percent}\n`;
      });
    }
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `leave_${type.toLowerCase()}_report.csv`);
    document.body.appendChild(link);
    link.click();
    setOpenMenu(null);
  };

  /* Reset to page 1 on filter/search change */
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, typeFilter, cardFilter]);

  React.useEffect(() => {
    if (isStaffView) fetchBalance();
  }, [isStaffView]);

  /* Normalise rows */
  const normalizedRows = useMemo(
    () =>
      leaveRows.map((leave) => ({
        id: String(leave.leave_id),
        requestId: leave.leave_id,
        empId: leave.worker_code || `EMP-${String(leave.worker_id || "0").padStart(4, "0")}`,
        name: leave.worker_name || "Unknown employee",
        title: leave.position_name || leave.job_title || "Employee",
        dept: leave.department_name || "General",
        type: leave.leave_type || "ANNUAL",
        submit: formatDate(leave.created_at, language),
        period: formatRange(leave.start_date, leave.end_date, language),
        duration: formatDuration(
          leave.start_date,
          leave.end_date,
          typeof leave.leave_days === "number"
            ? leave.leave_days
            : leave.leave_days
              ? Number(leave.leave_days)
              : null,
        ),
        reason: leave.reason || "-",
        status: displayStatus(leave.status),
        startDate: leave.start_date,
        endDate: leave.end_date,
        workerId: leave.worker_id,
        workerRoles: leave.worker_roles || "",
        isAway: isDateWithinRange(getTodayKey(), leave.start_date, leave.end_date),
      })),
    [leaveRows, language]
  );

  const displayRows = useMemo(() => {
    if (isStaffView && !isAdmin) {
      return normalizedRows.filter(r => r.workerId === currentUserId);
    }
    return normalizedRows;
  }, [normalizedRows, isStaffView, isAdmin, currentUserId]);

  /* Helper for holiday detection */
  const isHoliday = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const dStr = `${year}-${month}-${day}`;
    return PUBLIC_HOLIDAYS.includes(dStr);
  };

  /* Summary cards */
  const summaryCards = useMemo(() => {
    if (isStaffView) {
      const bal = personalBalance || { total_days: 0, used_days: 0, available_days: 0 };
      return [
        {
          key: "TOTAL",
          title: "Total Leave Allowance",
          value: String(bal.total_days),
          suffix: "Days",
          change: "Current",
          note: `Year ${bal.year || new Date().getFullYear()}`,
          icon: FiCalendar,
          accent: "mint",
          highlighted: false,
        },
        {
          key: "USED",
          title: "Leave Days Used",
          value: String(bal.used_days),
          suffix: "Days",
          change: "Approved",
          note: "of your total allowance",
          icon: FiCheck,
          accent: "teal",
          highlighted: false,
        },
        {
          key: "AVAIL",
          title: "Available Balance",
          value: String(bal.available_days),
          suffix: "Days",
          change: "Remaining",
          note: "to use this year",
          icon: FiClock,
          accent: "mint",
          highlighted: true,
        },
      ];
    }

    // Admin/Manager View
    const today = getTodayKey();
    const todayRows = displayRows.filter((r) => r.status === "APPROVED" && isDateWithinRange(today, r.startDate, r.endDate));
    
    const todayCount = todayRows.length;
    const annualCount = todayRows.filter((r) => r.type === "ANNUAL").length;
    const sickCount   = todayRows.filter((r) => r.type === "SICK").length;
    const otherCount  = todayRows.filter((r) => r.type === "OTHER" || r.type === "CASUAL").length;
    const total = displayRows.length || 1;

    return [
      {
        key: "TODAY",
        title: "Total On Leave (Today)",
        value: String(todayCount),
        suffix: "Employees",
        change: `${((todayCount / total) * 100).toFixed(1)}%`,
        note: "from total employee",
        icon: FiCalendar,
        accent: "mint",
        highlighted: cardFilter === "TODAY" || (cardFilter === "ALL" && !isStaffView),
      },
      {
        key: "ANNUAL",
        title: "Annual Leave",
        value: String(annualCount),
        suffix: "Employees",
        change: `${((annualCount / (todayCount || 1)) * 100).toFixed(1).replace(".0", "")}%`,
        note: "of total leave",
        icon: FiCalendar,
        accent: "mint",
        highlighted: cardFilter === "ANNUAL",
      },
      {
        key: "SICK",
        title: "Sick Leave",
        value: String(sickCount),
        suffix: "Employees",
        change: `${((sickCount / (todayCount || 1)) * 100).toFixed(1).replace(".0", "")}%`,
        note: "of total leave",
        icon: FiSmile,
        accent: "mint",
        highlighted: cardFilter === "SICK",
      },
      {
        key: "OTHER",
        title: "Other Leaves",
        value: String(otherCount),
        suffix: "Employees",
        change: `${((otherCount / (todayCount || 1)) * 100).toFixed(1).replace(".0", "")}%`,
        note: "of total leave",
        icon: MdOutlineBeachAccess,
        accent: "mint",
        highlighted: cardFilter === "OTHER",
      },
    ];
  }, [isStaffView, isManagerDashboard, personalBalance, displayRows, cardFilter]);

  /* Chart data */
  const overviewData = useMemo(() => {
    const weekDays = getWeekDays();
    return weekDays.map((day) => {
      const activeCount = displayRows.filter((row) =>
        row.status === "APPROVED" && isDateWithinRange(day, row.startDate, row.endDate)
      ).length;
      return {
        name: day.toLocaleDateString(language, { weekday: "short" }),
        employees: activeCount,
        baseline: Math.max(activeCount - 1, 0),
      };
    });
  }, [displayRows]);

  const breakdownData = useMemo(() => {
    const currentYear = new Date().getFullYear().toString();
    const pendingYearRows = displayRows.filter(
      (row) =>
        row.status === "PENDING" &&
        row.startDate?.startsWith(currentYear),
    );
    
    const stats = [
      { name: "Annual Leave", value: pendingYearRows.filter((r) => r.type === "ANNUAL").length, color: "var(--app-primary)" },
      { name: "Sick Leave",   value: pendingYearRows.filter((r) => r.type === "SICK").length,   color: "#47c7b1" },
      { name: "Other Leaves", value: pendingYearRows.filter((r) => r.type === "OTHER").length,  color: "#bdebc9" },
      { name: "Casual Leave", value: pendingYearRows.filter((r) => r.type === "CASUAL").length, color: "#dfe4dc" },
    ];
    const total = stats.reduce((sum, i) => sum + i.value, 0);
    return stats.map((item) => ({
      ...item,
      percent: total ? `${Math.round((item.value / total) * 100)}%` : "0%",
    }));
  }, [displayRows]);

  const calendarDays = useMemo(() => getMonthMatrix(monthDate), [monthDate]);

  /* Filtered table rows */
  const filteredRows = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    return displayRows.filter((row) => {
      const matchesStatus = statusFilter === "ALL" || row.status === statusFilter;
      const matchesType   = typeFilter === "ALL" || row.type === typeFilter;
      const matchesCard =
        cardFilter === "ALL"
          ? true
          : cardFilter === "TODAY"
          ? isDateWithinRange(getTodayKey(), row.startDate, row.endDate)
          : cardFilter === "OTHER" 
          ? (row.type === "OTHER" || row.type === "CASUAL")
          : row.type === cardFilter;

      const matchesSearch =
        !keyword ||
        [row.name, row.empId, row.type, row.reason]
          .join(" ")
          .toLowerCase()
          .includes(keyword);

      return matchesStatus && matchesType && matchesCard && matchesSearch;
    });
  }, [cardFilter, displayRows, searchTerm, statusFilter, typeFilter]);

  const totalPages = Math.ceil(filteredRows.length / itemsPerPage);
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRows.slice(start, start + itemsPerPage);
  }, [filteredRows, currentPage]);

  /* Internal helpers */
  const leaveTypeClassManual = (type) => {
    switch (type) {
      case "ANNUAL": return "leave-type-annual";
      case "SICK":   return "leave-type-sick";
      case "OTHER":  return "leave-type-other";
      case "CASUAL": return "leave-type-other"; // Using other for casual too
      default:       return "leave-type-other";
    }
  };

  const employeeLeaves = useMemo(
    () => {
      return normalizedRows
        .filter((row) => row.status === "APPROVED" && row.isAway)
        .sort((a, b) => {
          const ad = normalizeDate(a.startDate)?.getTime() || 0;
          const bd = normalizeDate(b.startDate)?.getTime() || 0;
          return ad - bd;
        })
        .map((row) => ({
          id: row.id,
          name: row.name,
          leaveType: row.type,
          dates: row.period,
          typeClass: leaveTypeClassManual(row.type),
          isAway: true
        }));
    },
    [normalizedRows]
  );

  const employeeTotalPages = Math.ceil(employeeLeaves.length / 3);
  const paginatedEmployeeList = useMemo(() => {
    const start = (empListPage - 1) * 3;
    return employeeLeaves.slice(start, start + 3);
  }, [employeeLeaves, empListPage]);

  /* Handlers */
  const toggleRow = (id) =>
    setSelectedRows((prev) =>
      prev.includes(id) ? prev.filter((rid) => rid !== id) : [...prev, id]
    );

  const toggleSelectAll = () => {
    if (filteredRows.length === 0) return;
    const allFilteredIds = filteredRows.map((r) => r.id);
    const areAllSelected = allFilteredIds.every((id) => selectedRows.includes(id));
    
    if (areAllSelected) {
      // Deselect only the filtered items
      setSelectedRows((prev) => prev.filter((id) => !allFilteredIds.includes(id)));
    } else {
      // Add filtered items to selected list (avoid duplicates)
      setSelectedRows((prev) => {
        const next = [...prev];
        allFilteredIds.forEach((id) => {
          if (!next.includes(id)) next.push(id);
        });
        return next;
      });
    }
  };

const handleBulkApprove = async () => {
    const pendingIds = normalizedRows
      .filter(r => selectedRows.includes(r.id) && r.status === "PENDING")
      .map(r => r.requestId);
    
    if (pendingIds.length === 0) return;

    if (!window.confirm(`Approve ${pendingIds.length} selected requests?`)) return;

    try {
      await Promise.all(pendingIds.map(id => 
        axios.patch(`${BASE_URL}/leaves/${id}/review`, { status: "APPROVED" }, { withCredentials: true })
      ));
      fetchLeavesData();
      setSelectedRows([]);
      showSuccess(`${pendingIds.length} leave requests approved successfully`);
    } catch (err) {
      // alert("Failed to approve some requests.");
      showError("Failed to approve some requests.");
    }
  };

  const handleDeleteHistory = async () => {
    const approvedIds = normalizedRows
      .filter(r => r.status === "APPROVED")
      .map(r => r.requestId);
    
    if (approvedIds.length === 0) return;

    if (!window.confirm(`Delete all ${approvedIds.length} approved requests? This action cannot be undone.`)) return;

    try {
      await Promise.all(approvedIds.map(id => 
        axios.delete(`${BASE_URL}/leaves/${id}`, { withCredentials: true })
      ));
      fetchLeavesData();
      showSuccess("Leave history cleared successfully");
    } catch (err) {
      showError("Failed to delete some history items.");
    }
  };

  const handleReview = async (id, status) => {
    try {
      await axios.patch(`${BASE_URL}/leaves/${id}/review`, { status }, { withCredentials: true });
      fetchLeavesData();
    } catch (err) {
      // alert(err.response?.data?.message || "Failed to review leave request.");
      showError(err.response?.data?.message || "Failed to review leave request.");
    }
  };

  const promptReview = (id, status) => setReviewTarget({ id, status });

const confirmReview = async () => {
    if (!reviewTarget) return;
    setIsReviewing(true);
    try {
      await axios.patch(`${BASE_URL}/leaves/${reviewTarget.id}/review`, { status: reviewTarget.status }, { withCredentials: true });
      fetchLeavesData();
      setReviewTarget(null);
      showSuccess(reviewTarget.status === "APPROVED" ? "Leave request approved successfully" : "Leave request rejected");
    } catch (err) {
      // alert(err.response?.data?.message || "Failed to review leave request.");
      showError(err.response?.data?.message || "Failed to review leave request.");
    } finally {
      setIsReviewing(false);
    }
  };

  const promptDelete = (id) => setDeleteTarget(id);
  const promptView = (row) => navigate(`/leaves/${row.requestId || row.leave_id}`);
  const promptEdit = (row) => setEditTarget(row);
  const promptUndo = (id) => setUndoTarget(id);

  const confirmUndo = async () => {
    if (!undoTarget) return;
    setIsUndoing(true);
    try {
      await axios.patch(`${BASE_URL}/leaves/${undoTarget}/undo-review`, {}, { withCredentials: true });
      fetchLeavesData();
      setUndoTarget(null);
    } catch (err) {
      showError(err.response?.data?.message || "Failed to undo review.");
    } finally {
      setIsUndoing(false);
    }
  };

const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await axios.delete(`${BASE_URL}/leaves/${deleteTarget}`, { withCredentials: true });
      fetchLeavesData();
      setDeleteTarget(null);
      showSuccess("Leave request deleted successfully");
    } catch (err) {
      // alert(err.response?.data?.message || "Failed to delete leave request.");
      showError(err.response?.data?.message || "Failed to delete leave request.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <PageLayout title={copy.title} breadcrumbs={copy.breadcrumb}>
      {showModal && (
        <SubmitLeaveModal
          onClose={() => setShowModal(false)}
          onSuccess={fetchLeavesData}
          enforceNoPastDates={!isAdmin}
        />
      )}
      {reviewTarget && (
        <ReviewConfirmModal
          target={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onConfirm={confirmReview}
          loading={isReviewing}
        />
      )}
      {deleteTarget && (
        <DeleteConfirmModal
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
          deleting={isDeleting}
        />
      )}
      {undoTarget && (
        <UndoConfirmModal
          onClose={() => setUndoTarget(null)}
          onConfirm={confirmUndo}
          loading={isUndoing}
        />
      )}
      {editTarget && (
        <EditLeaveModal
          row={editTarget}
          onClose={() => setEditTarget(null)}
          onSuccess={fetchLeavesData}
        />
      )}

      <div className="leave-page-container">
        <div className="leave-page-header">
          <div className="leave-header-left">
            <div>
              <h1 className="leave-page-title">{copy.title}</h1>

            </div>
            
            {!isAdmin && isManager && (
              <div className="leave-view-toggle">
                <button 
                  className={managerViewMode === 'PERSONAL' ? 'active' : ''} 
                  onClick={() => setManagerViewMode('PERSONAL')}
                >
                  My Requests
                </button>
                <button 
                  className={managerViewMode === 'TEAM' ? 'active' : ''} 
                  onClick={() => setManagerViewMode('TEAM')}
                >
                  Team Overview
                </button>
              </div>
            )}
          </div>
          
          {/* Calendar Card Renderer */}
          {(() => {
            const calendarCardContent = (
              <article 
                className="leave-surface leave-card leave-calendar-card" 
                style={isStaffView ? { width: '350px', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' } : {}}
              >
                <div className="leave-card-head">
                  <h2>
                    {monthDate.toLocaleDateString(language, { month: "long", year: "numeric" })}
                  </h2>
                  <div className="leave-calendar-nav">
                    <button type="button" className="leave-calendar-button" onClick={() => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>
                      <FiChevronLeft size={16} />
                    </button>
                    <button type="button" className="leave-calendar-button" onClick={() => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>
                      <FiChevronRight size={16} />
                    </button>
                  </div>
                </div>
                <div className="leave-calendar-weekdays">
                  {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => <span key={i}>{day}</span>)}
                </div>
                <div className="leave-calendar-grid">
                  {calendarDays.map(({ date, dayLabel, isCurrentMonth }, index) => {
                    const onLeave = normalizedRows.some(
                      (row) => row.workerId === currentUserId && row.status === "APPROVED" && isDateWithinRange(date, row.startDate, row.endDate)
                    );
                    const holiday = isHoliday(date);
                    const classes = [
                      "leave-calendar-day",
                      !isCurrentMonth && "is-muted",
                      onLeave && "is-leave",
                      holiday && "is-holiday",
                    ].filter(Boolean).join(" ");
                    return <div key={index} className={classes}>{dayLabel}</div>;
                  })}
                </div>
                <div className="leave-calendar-legend">
                  <span><i className="dot leave" /> Leave</span>
                  <span><i className="dot holiday" /> Public Holiday</span>
                </div>
              </article>
            );

            return (
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', position: 'relative' }}>
                {!isAdmin && (
                  <div style={{ position: 'relative' }}>
                    <button
                      type="button"
                      className={`leave-icon-button ${showStaffCalendar ? 'active' : ''}`}
                      onClick={() => setShowStaffCalendar(!showStaffCalendar)}
                      title="Toggle Calendar"
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        backgroundColor: showStaffCalendar ? '#e2e8f0' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#475569',
                        transition: 'all 0.2s'
                      }}
                    >
                      <FiCalendar size={20} />
                    </button>
                    {showStaffCalendar && isStaffView && (
                      <div style={{ position: 'absolute', top: 'calc(100% + 12px)', right: 0, zIndex: 100 }}>
                        {calendarCardContent}
                      </div>
                    )}
                  </div>
                )}
                {!isAdmin && (
                  <button
                    id="btn-submit-leave"
                    type="button"
                    className="leave-btn-primary leave-submit-btn"
                    onClick={() => setShowModal(true)}
                  >
                    <FiPlus size={16} />
                    {copy.submitLeave}
                  </button>
                )}
                
                {/* For manager dashboard, we still want to render the calendar in the grid, but we need to pass it down. 
                    React doesn't allow returning variables easily to the outer scope from an IIFE if we also return JSX.
                    So we'll recreate it in the grid, or just hide it using CSS. Let's recreate it below or store it in useMemo. */}
              </div>
            );
          })()}
        </div>

        {pageError ? (
          <div className="leave-empty-state">{pageError}</div>
        ) : null}
        {loading && !pageError ? (
          <div className="leave-empty-state">Loading leave data...</div>
        ) : null}

        {/* Summary cards */}
        <section className={`leave-summary-grid ${isStaffView ? "staff-summary" : ""}`}>
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.key}
                className={`leave-surface leave-summary-card ${card.highlighted ? "is-highlighted" : ""}`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!isStaffView) setCardFilter((current) => (current === card.key ? "ALL" : card.key));
                }}
              >
                <div className="leave-summary-label">
                  <span className={`leave-summary-icon accent-${card.accent}`}>
                    <Icon size={20} />
                  </span>
                  <span>{card.title}</span>
                </div>
                <div className="leave-summary-value">
                  {card.value}
                  <span>{card.suffix}</span>
                </div>
                <div className="leave-summary-meta">
                  <span className="leave-badge">{card.change}</span>
                  <span>{card.note}</span>
                </div>
              </article>
            );
          })}
        </section>

        {/* Charts */}
        <section className="leave-dashboard-grid">
          {!isStaffView && (
            <article className="leave-surface leave-card leave-overview-card">
              <div className="leave-card-head">
                <h2>Leave Overview</h2>
                <button type="button" className="leave-soft-chip">This Week</button>
              </div>
              <div className="leave-chart-area">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={overviewData} margin={{ top: 16, right: 4, left: -24, bottom: 0 }}>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} tickCount={5} domain={[0, 8]} />
                    <Tooltip cursor={{ fill: "rgba(71,199,177,0.08)" }} content={<OverviewTooltip />} />
                    <Bar dataKey="baseline" fill="#dfe4dc" radius={[14, 14, 0, 0]} barSize={28} />
                    <Line
                      type="monotone"
                      dataKey="employees"
                      stroke="#47c7b1"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#47c7b1", stroke: "#ffffff", strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </article>
          )}

          {isManagerDashboard && (
            <article className="leave-surface leave-card leave-calendar-card">
              <div className="leave-card-head">
                <h2>
                  {monthDate.toLocaleDateString(language, { month: "long", year: "numeric" })}
                </h2>
                <div className="leave-calendar-nav">
                  <button type="button" className="leave-calendar-button" onClick={() => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>
                    <FiChevronLeft size={16} />
                  </button>
                  <button type="button" className="leave-calendar-button" onClick={() => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>
                    <FiChevronRight size={16} />
                  </button>
                </div>
              </div>
              <div className="leave-calendar-weekdays">
                {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => <span key={i}>{day}</span>)}
              </div>
              <div className="leave-calendar-grid">
                {calendarDays.map(({ date, dayLabel, isCurrentMonth }, index) => {
                  const onLeave = normalizedRows.some(
                    (row) => row.workerId === currentUserId && row.status === "APPROVED" && isDateWithinRange(date, row.startDate, row.endDate)
                  );
                  const holiday = isHoliday(date);
                  const classes = [
                    "leave-calendar-day",
                    !isCurrentMonth && "is-muted",
                    onLeave && "is-leave",
                    holiday && "is-holiday",
                  ].filter(Boolean).join(" ");
                  return <div key={index} className={classes}>{dayLabel}</div>;
                })}
              </div>
              <div className="leave-calendar-legend">
                <span><i className="dot leave" /> Leave</span>
                <span><i className="dot holiday" /> Public Holiday</span>
              </div>
            </article>
          )}

          {isManagerDashboard && (
            <article className="leave-surface leave-card leave-employees-card">
              <div className="leave-card-head">
                <h2>Employee Leaves</h2>
                <div className="leave-card-menu-container">
                  <button 
                    type="button" 
                    className="leave-icon-button"
                    onClick={() => setOpenMenu(openMenu === 'EMPLOYEES' ? null : 'EMPLOYEES')}
                  >
                    <FiMoreHorizontal size={16} />
                  </button>
                  {openMenu === 'EMPLOYEES' && (
                    <div className="leave-card-dropdown">
                      <button onClick={fetchLeavesData}>Refresh</button>
                      <button onClick={() => handleExportCSV('EMPLOYEES')}>Export CSV</button>
                    </div>
                  )}
                </div>
              </div>
              <div className="leave-employee-list">
                {paginatedEmployeeList.map((employee) => (
                  <div key={employee.id} className="leave-employee-item">
                    <span className="leave-avatar-badge">{initialsFromName(employee.name)}</span>
                    <div className="leave-employee-copy">
                      <div className="leave-employee-row">
                        <strong>{employee.name}</strong>
                        {employee.isAway && <span className="leave-away-badge">Away</span>}
                      </div>
                      <span>
                        <em className={employee.typeClass}>{employee.leaveType}</em> - {employee.dates}
                      </span>
                    </div>
                  </div>
                ))}
                {employeeLeaves.length === 0 && (
                  <div className="leave-empty-state">No employees away today</div>
                )}
              </div>
              {employeeTotalPages > 1 && (
                <div className="leave-card-footer">
                  <div className="leave-calendar-nav">
                    <button 
                      type="button" 
                      className="leave-calendar-button" 
                      disabled={empListPage <= 1}
                      onClick={() => setEmpListPage(p => Math.max(1, p - 1))}
                    >
                      <FiChevronLeft size={16} />
                    </button>
                    <button 
                      type="button" 
                      className="leave-calendar-button" 
                      disabled={empListPage >= employeeTotalPages}
                      onClick={() => setEmpListPage(p => Math.min(employeeTotalPages, p + 1))}
                    >
                      <FiChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </article>
          )}

          {isManagerDashboard && (
            <article className="leave-surface leave-card leave-types-card">
              <div className="leave-card-head">
                <h2>Leave Types</h2>
                <div className="leave-card-menu-container">
                  <button 
                    type="button" 
                    className="leave-icon-button"
                    onClick={() => setOpenMenu(openMenu === 'TYPES' ? null : 'TYPES')}
                  >
                    <FiMoreHorizontal size={16} />
                  </button>
                  {openMenu === 'TYPES' && (
                    <div className="leave-card-dropdown">
                      <button onClick={fetchLeavesData}>Refresh</button>
                      <button onClick={() => handleExportCSV('TYPES')}>Export CSV</button>
                    </div>
                  )}
                </div>
              </div>
              <div className="leave-donut-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={breakdownData} dataKey="value" innerRadius={45} outerRadius={65} stroke="none" startAngle={90} endAngle={-270}>
                      {breakdownData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="leave-donut-center">
                  <strong>{breakdownData.reduce((sum, item) => sum + item.value, 0)}</strong>
                  <span>Requests</span>
                </div>
              </div>
              <div className="leave-type-list">
                {breakdownData.map((item) => (
                  <div key={item.name} className="leave-type-row">
                    <div className="leave-type-label">
                      <span className="leave-type-percent" style={{ backgroundColor: item.color }}>{item.percent}</span>
                      <span>{item.name}</span>
                    </div>
                    <span className="leave-type-value">{item.value} employee{item.value === 1 ? "" : "s"}</span>
                  </div>
                ))}
              </div>
            </article>
          )}
        </section>

        {/* Activity Table */}
        <section className="leave-surface leave-activity-section">
          <div className="leave-activity-head">
            <h2>Leave Activity</h2>
            <div className="leave-activity-actions">
              {selectedRows.length > 0 && isManagerDashboard && (
                <>
                  <button className="leave-bulk-btn approve" onClick={handleBulkApprove}>
                    <FiCheck size={16} /> Approve
                  </button>

                  <button className="leave-bulk-btn delete" onClick={handleDeleteHistory}>
                    <FiTrash2 size={16} /> Clear History
                  </button>
                </>
              )}

              <CustomDropdown
                icon={FiFilter}
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "ALL", label: copy.allStatus },
                  { value: "PENDING", label: "Pending" },
                  { value: "APPROVED", label: "Approved" },
                  { value: "REJECTED", label: "Rejected" },
                ]}
              />

              <CustomDropdown
                icon={FiFilter}
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: "ALL", label: copy.allTypes },
                  { value: "ANNUAL", label: copy.annualLeave },
                  { value: "SICK", label: copy.sickLeave },
                  { value: "CASUAL", label: copy.casualLeave },
                  { value: "OTHER", label: copy.other },
                ]}
              />

              <label className="leave-search-field">
                <FiSearch size={16} />
                <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder={copy.search} />
              </label>
            </div>
          </div>
          <div className="leave-table-scroll">
            <table className="leave-table">
              <thead>
                <tr>
                  <th className="checkbox-col">
                    <input
                      type="checkbox"
                      checked={
                        filteredRows.length > 0 &&
                        filteredRows.every((r) => selectedRows.includes(r.id))
                      }
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Period</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th className="action-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((row) => (
                  <tr key={row.id}>
                    <td className="checkbox-col">
                      <input
                        type="checkbox"
                        checked={selectedRows.includes(row.id)}
                        onChange={() => toggleRow(row.id)}
                      />
                    </td>
                    <td>{row.name}</td>
                    <td>{row.type}</td>
                    <td>{row.period}</td>
                    <td><span className="leave-duration-badge">{row.duration}</span></td>
                    <td><span className={`leave-status-pill status-${row.status.toLowerCase()}`}>{row.status}</span></td>
                    <td className="action-col">
                      <div className="leave-action-buttons">
                        <button
                          type="button"
                          className="leave-icon-button leave-action-icon is-view"
                          onClick={() => promptView(row)}
                          title="View"
                          aria-label="View"
                        >
                          <FiEye size={16} />
                        </button>

                        {row.workerId === currentUserId &&
                        row.status === "PENDING" &&
                                                (roles.includes("EMPLOYEE") ||
                          roles.includes("MANAGER") ||
                          roles.includes("HR")) ? (
                          <button
                            type="button"
                            className="leave-icon-button leave-action-icon is-edit"
                            onClick={() => promptEdit(row)}
                            title="Edit"
                            aria-label="Edit"
                          >
                            <FiEdit2 size={16} />
                          </button>
                        ) : null}

                        {(isAdmin ||
                          (isManager &&
                            row.workerId !== currentUserId &&
                            !row.workerRoles.toUpperCase().includes("MANAGER") &&
                            !row.workerRoles.toUpperCase().includes("HR") &&
                            !row.workerRoles.toUpperCase().includes("ADMIN"))) &&
                        row.status === "PENDING" ? (
                          <>
                            <button
                              className="leave-status-approve-icon"
                              onClick={() =>
                                promptReview(row.requestId, "APPROVED")
                              }
                              title="Approve"
                              aria-label="Approve"
                            >
                              <FiCheck />
                            </button>
                            <button
                              className="leave-status-reject-icon"
                              onClick={() =>
                                promptReview(row.requestId, "REJECTED")
                              }
                              title="Reject"
                              aria-label="Reject"
                            >
                              <FiX />
                            </button>
                          </>
                        ) : null}

                        {(isAdmin ||
                          (isManager &&
                            row.workerId !== currentUserId &&
                            !row.workerRoles.toUpperCase().includes("MANAGER") &&
                            !row.workerRoles.toUpperCase().includes("HR") &&
                            !row.workerRoles.toUpperCase().includes("ADMIN"))) &&
                        row.status !== "PENDING" &&
                        (() => {
                          const startDate = normalizeDate(row.startDate);
                          return startDate && startDate > getTodayKey();
                        })() ? (
                          <button
                            type="button"
                            className="leave-icon-button leave-action-icon is-undo"
                            onClick={() => promptUndo(row.requestId)}
                            title="Undo Review"
                            aria-label="Undo Review"
                          >
                            <FiRotateCcw size={16} />
                          </button>
                        ) : null}

                        {!isAdmin &&
                        row.status === "PENDING" &&
                        row.workerId === currentUserId ? (
                          <button
                            type="button"
                            className="leave-icon-button leave-action-icon is-danger"
                            onClick={() => promptDelete(row.requestId)}
                            title="Delete"
                            aria-label="Delete"
                          >
                            <FiTrash2 size={16} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="leave-pagination">
            <div className="pagination-info">
              {copy.showing(paginatedRows.length, filteredRows.length)}
            </div>
            <div className="pagination-controls">
              <button 
                className="pagination-btn" 
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              >
                <FiChevronLeft />
              </button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(num => (
                <button
                  key={num}
                  className={`pagination-btn ${currentPage === num ? 'active' : ''}`}
                  onClick={() => setCurrentPage(num)}
                >
                  {num}
                </button>
              )).filter((_, i) => {
                // Show max 5 page buttons around current page
                if (totalPages <= 5) return true;
                return Math.abs(i + 1 - currentPage) <= 2;
              })}

              <button 
                className="pagination-btn" 
                disabled={currentPage === totalPages || totalPages === 0}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              >
                <FiChevronRight />
              </button>
            </div>
          </div>
        </section>
      </div>
    </PageLayout>
  );
};

export default LeaveManagementPage;
