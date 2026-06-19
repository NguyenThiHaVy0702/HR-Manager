import {
  Box,
  Typography,
  Tabs,
  Tab,
  Avatar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Stack,
  Button,
  Select,
  MenuItem,
  IconButton,
} from "@mui/material";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { getStageStyle } from "./stageStyle.js";
import { FiEye } from "react-icons/fi";
import PaginationControls from "./PaginationControls.jsx";

const getTabs = (copy) => [
  { label: copy.stages.all, value: "All" },
  { label: copy.stages.received, value: "APPLICATION_RECEIVED" },
  { label: copy.stages.interview, value: "INTERVIEW_SCHEDULED" },
  { label: copy.stages.final, value: "FINAL_INTERVIEW" },
  { label: copy.stages.test, value: "TEST_COMPLETED" },
  { label: copy.stages.offer, value: "OFFER_SENT" },
  { label: copy.stages.hired, value: "HIRED" },
  { label: copy.stages.rejected, value: "REJECTED" },
];

const ApplicantsTable = ({
  applicants = [],
  currentTab = "All",
  onTabChange,
  onViewApplicant,
  onUpdateStatus,
  onLimitChange,
  pagination = null, // new prop for pagination meta
  onPageChange,     // new prop for page change
  label = "applicants",
}) => {
  const { language } = useAppPreferences();
  const locale = language === "vi-VN" ? "vi" : "en";
  const copy = appText[locale].jobs;
  const TABS = getTabs(copy);

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString(language === "vi-VN" ? "vi-VN" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const handleChange = (_, value) => onTabChange?.(value);

  return (
    <Box className="jobs-box" sx={{ p: '0 !important', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          p: 3,
          pt: 2.5,
          pb: 2,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Typography
          sx={{ fontWeight: 700, fontSize: "18px", color: "#1e293b" }}
        >
          {copy.applicantsActivity}
        </Typography>

        <Tabs
          value={currentTab}
          onChange={handleChange}
          sx={{
            minHeight: 36,
            bgcolor: "#f1f5f9",
            borderRadius: "10px",
            p: 0.5,
            maxWidth: "100%",
            "& .MuiTabs-scroller": {
              overflowX: "auto !important",
            },
            "& .MuiTab-root": {
              minHeight: 28,
              fontSize: "12px",
              textTransform: "none",
              px: { xs: 1.5, sm: 2 },
              minWidth: { xs: "max-content", sm: 120 },
              borderRadius: "8px",
              fontWeight: 600,
              color: "#64748b",
              transition: "all 0.2s ease",
              whiteSpace: "nowrap",
            },
            "& .Mui-selected": {
              bgcolor: "var(--rec-primary) !important",
              color: "#fff !important",
            },
            "& .MuiTabs-indicator": { display: "none" },
          }}
        >
          {TABS.slice(0, 5).map((tab) => (
            <Tab key={tab.value} label={tab.label} value={tab.value} />
          ))}
        </Tabs>
      </Box>

      <TableContainer className="jobs-applicants-table-scroll" sx={{ flex: 1 }}>
        <Table className="jobs-applicants-table" sx={{ minWidth: 980 }}>
          <TableHead>
            <TableRow>
              <TableCell className="jobs-table-head">{copy.table.name}</TableCell>
              <TableCell className="jobs-table-head">{copy.table.contact}</TableCell>
              <TableCell className="jobs-table-head">{copy.table.jobTitle}</TableCell>
              <TableCell className="jobs-table-head">{copy.table.appliedDate}</TableCell>
              <TableCell className="jobs-table-head" align="center">{copy.table.infoCheck}</TableCell>
              <TableCell className="jobs-table-head jobs-status-column" align="center">{copy.table.status}</TableCell>
              <TableCell className="jobs-table-head" align="center">{copy.table.action}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {applicants.map((row) => {
              const stageStyle = getStageStyle(row.stage);
              return (
              <TableRow key={row.id}>
                <TableCell className="jobs-table-cell">
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar
                      src={row.avatar}
                      sx={{
                        width: 44,
                        height: 44,
                        bgcolor: '#2da690', // Premium teal from screenshot
                        boxShadow: '0 4px 10px rgba(45, 166, 144, 0.2)'
                      }}
                    >
                      {row.initials || row.fullName?.charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography className="jobs-table-primary">
                        {row.fullName}
                      </Typography>
                      <Typography className="app-table-secondary">
                        {formatDate(row.appliedDate)}
                      </Typography>
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell className="jobs-table-cell">
                  <Typography className="jobs-table-primary" sx={{ fontSize: '13px !important' }}>
                    {row.email}
                  </Typography>
                  <Typography className="jobs-table-secondary">
                    {row.phoneNumber || "-"}
                  </Typography>
                </TableCell>
                <TableCell className="jobs-table-cell">
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <span className="table-dot dot-primary"></span>
                    <Box>
                      <Typography className="jobs-table-primary">
                        {row.jobTitle}
                      </Typography>
                      <Typography className="jobs-table-secondary">
                        {row.department || copy.unassigned}
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>
                <TableCell className="jobs-table-cell">
                  <Typography className="jobs-table-primary">
                    {formatDate(row.appliedDate)}
                  </Typography>
                </TableCell>
                <TableCell className="jobs-table-cell" align="center">
                  <Stack spacing={0.75} alignItems="center">
                    <Box
                      sx={{
                        display: "inline-flex",
                        alignItems: "center",
                        px: 1.5,
                        py: 0.75,
                        borderRadius: "8px",
                        bgcolor: row.infoStatus?.isComplete ? "#f0fdf4" : "#fffbeb",
                        color: row.infoStatus?.isComplete ? "#15803d" : "#b45309",
                        fontSize: "11px",
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        border: row.infoStatus?.isComplete ? '1px solid #dcfce7' : '1px solid #fef3c7',
                        lineHeight: 1,
                      }}
                    >
                        {row.infoStatus?.isComplete ? copy.table.complete : copy.table.needCheck}
                    </Box>
                    <Typography
                      sx={{
                        fontSize: "12px",
                        color: "#94a3b8",
                        fontWeight: 500,
                      }}
                    >
                      {row.infoStatus?.filledFields || 0}/{row.infoStatus?.totalFields || 0} {copy.table.fields}
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell className="jobs-table-cell jobs-status-column" align="center">
                  <Select
                    value={row.stage}
                    onChange={(e) => onUpdateStatus?.(row.id, e.target.value)}
                    MenuProps={{ disableScrollLock: true }}
                    renderValue={(selected) => {
                      const tab = TABS.find(t => t.value === selected);
                      return (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <span className="table-dot" style={{
                            backgroundColor: 'currentColor',
                            opacity: 0.6,
                            width: 6, height: 6
                          }}></span>
                          {tab?.label}
                        </Box>
                      );
                    }}
                    sx={{
                      fontSize: '12px',
                      fontWeight: 600,
                      height: '32px',
                      width: '180px',
                      borderRadius: '12px',
                      '& .MuiSelect-select': {
                        py: 0,
                        px: '14px !important',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        gap: 1,
                        lineHeight: '1 !important',
                        height: '32px !important',
                        minHeight: '32px !important',
                        boxSizing: 'border-box',
                      },
                      '& fieldset': { border: 'none' },
                      bgcolor: stageStyle.bg,
                      color: stageStyle.color,
                      '&:hover': {
                        opacity: 0.85,
                      },
                      '& .MuiSvgIcon-root': {
                        color: 'currentColor',
                        fontSize: '18px',
                        right: '8px',
                      }
                    }}
                  >
                    {TABS.filter(t => t.value !== 'All').map((tab) => (
                      <MenuItem key={tab.value} value={tab.value} sx={{ 
                        fontSize: '12px', 
                        fontWeight: 600,
                        py: 1,
                        px: 2,
                        '&.Mui-selected': {
                          bgcolor: 'rgba(0, 0, 0, 0.04)',
                        }
                      }}>
                        {tab.label}
                      </MenuItem>
                    ))}
                  </Select>
                </TableCell>
                <TableCell className="jobs-table-cell" align="center">
                  <IconButton
                    onClick={() => onViewApplicant?.(row)}
                    sx={{
                      color: "var(--rec-primary)",
                      "&:hover": { bgcolor: "var(--app-primary-light)" },
                    }}
                  >
                    <FiEye size={18} />
                  </IconButton>
                </TableCell>
              </TableRow>
              );
            })}
            {applicants.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={7}
                  sx={{
                    py: 4,
                    textAlign: "center",
                    color: "var(--rec-subtle)",
                    fontWeight: 600,
                    borderBottom: "none",
                  }}
                >
                  {appText[locale].accounts.empty}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {pagination && (
        <PaginationControls
          meta={pagination}
          currentPage={pagination.page}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
          label={label}
        />
      )}
    </Box>
  );
};

export default ApplicantsTable;
