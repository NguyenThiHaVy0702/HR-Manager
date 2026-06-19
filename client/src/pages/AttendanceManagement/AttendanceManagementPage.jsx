import React, {useMemo, useState, useEffect} from "react";
import {MenuItem, Pagination, Select} from "@mui/material";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";
import DataTable from "../../components/DataTable/DataTable.jsx";
import usePaginateApi from "../../hooks/usePaginateApi.js";
import useDebouncedValue from "../../hooks/useDebouncedValue.js";
import {useToast} from "../../contexts/ToastContext.jsx";
import { useSelector } from "react-redux";
import { appText } from "../../i18n/appText.js";
import BASE_URL from "../../config/api.js";
// import CheckInOutCard from "./components/CheckInOutCard.jsx";
import AttendanceFilters from "./components/AttendanceFilters.jsx";
import AttendanceSummary from "./components/AttendanceSummary.jsx";
import AttendanceStatusChip from "./components/AttendanceStatusChip.jsx";
import EmployeeCell from "./components/EmployeeCell.jsx";
import { useAppPreferences } from "../../contexts/AppPreferencesContext.jsx";
import JobTitleCell from "./components/JobTitleCell.jsx";
import WorkModelCell from "./components/WorkModelCell.jsx";
import "./AttendanceManagementPage.css";
import {
    formatDate,
    formatDuration,
    formatOvertime,
    formatTimeRange,
    todayISO,
} from "./utils.js";

const PAGE_SIZES = [10, 20, 50];

const AttendanceManagementPage = () => {
    const [search, setSearch] = useState("");
    const [date, setDate] = useState(todayISO());
    const [status, setStatus] = useState("");
    const [sortBy, setSortBy] = useState("name");
    const [pageSize, setPageSize] = useState(10);
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].attendance;

    const {showError} = useToast();

    const debouncedSearch = useDebouncedValue(search, 400);

    const extraParams = useMemo(
        () => ({
            search: debouncedSearch || undefined,
            date: date || undefined,
            status: status || undefined,
        }),
        [debouncedSearch, date, status],
    );

    const {data, loading, error, meta, page, goToPage, fetchApi} = usePaginateApi({
        url: `${BASE_URL}/attendance`,
        limit: pageSize,
        sortBy,
        sortOrder: "asc",
        extraParams,
        options: {withCredentials: true},
    });

    useEffect(() => {
        if (error) {
            showError(error);
        }
    }, [error, showError]);

    const summary = meta?.summary || null;
    const scope = meta?.scope || null;

    const columns = useMemo(
        () => [
            {
                key: "employee",
                label: copy.table.employee,
                render: (row) => <EmployeeCell record={row}/>,
            },
            {
                key: "job_title",
                label: copy.table.role,
                render: (row) => <JobTitleCell record={row}/>,
            },
            {
                key: "date",
                label: copy.table.date,
                render: (row) => (
                    <span className="cell-text-main">{formatDate(row.date)}</span>
                ),
            },
            {
                key: "work_model",
                label: copy.table.shift,
                render: (row) => <WorkModelCell departmentName={row.department_name}/>,
            },
            {
                key: "check_in_out",
                label: copy.table.timeInOut,
                render: (row) => (
                    <span className="cell-text-main">{formatTimeRange(row.check_in, row.check_out)}</span>
                ),
            },
            {
                key: "work_hours",
                label: copy.table.duration,
                render: (row) => <span className="cell-text-main">{formatDuration(row.work_hours)}</span>,
            },
            {
                key: "overtime",
                label: copy.table.ot,
                render: (row) => <span style={{ fontWeight: 700, color: '#47c7b1' }}>{formatOvertime(row.work_hours)}</span>,
            },
            {
                key: "status",
                label: copy.table.status,
                render: (row) => <AttendanceStatusChip status={row.status}/>,
            },
        ],
        [copy],
    );

    return (
        <PageLayout>
            <div className="attendance-page-container">
                <header className="attendance-header">
                    <div className="attendance-title-group">
                        <h1>{copy.title}</h1>
                    </div>
                    {/* <CheckInOutCard onChanged={() => fetchApi({pageNumber: page})}/> */}
                </header>

                <AttendanceSummary summary={summary}/>

                {/* {error && <div className="error-banner">{error}</div>} */}

                <div className="attendance-surface">
                    <div className="attn-table-head">
                        <div className="attn-table-title">
                            <h2>{copy.detailedRecords}</h2>
                            {scope === "department" && (
                                <span className="attn-badge">{copy.myTeam}</span>
                            )}
                            {scope === "all" && (
                                <span className="attn-badge" style={{ backgroundColor: '#ebf7f5' }}>{copy.allStaff}</span>
                            )}
                        </div>
                        <AttendanceFilters
                            search={search}
                            onSearchChange={setSearch}
                            date={date}
                            onDateChange={setDate}
                            status={status}
                            onStatusChange={setStatus}
                            sortBy={sortBy}
                            onSortByChange={setSortBy}
                        />
                    </div>

                    <DataTable
                        columns={columns}
                        rows={data}
                        rowKey="attendance_id"
                        loading={loading}
                        emptyText={copy.empty}
                        containerSx={{border: "none", boxShadow: "none"}}
                    />

                    <div className="attendance-pagination-footer">
                        <div className="footer-pagination-info">
                            <span>{copy.show}</span>
                            <Select
                                size="small"
                                value={pageSize}
                                onChange={(event) => setPageSize(event.target.value)}
                                sx={{
                                    borderRadius: '10px', 
                                    height: 32,
                                    fontSize: '13px',
                                    fontWeight: 700,
                                    backgroundColor: 'var(--attn-soft)',
                                    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                                    '& .MuiSelect-select': { py: 0, px: 2, pr: '32px !important' },
                                    color: 'var(--attn-primary-deep)',
                                    minWidth: 70
                                }}
                            >
                                {PAGE_SIZES.map((size) => (
                                    <MenuItem key={size} value={size}>
                                        {size}
                                    </MenuItem>
                                ))}
                            </Select>
                            <span>{copy.of} <strong>{meta.total || 0}</strong> {copy.results}</span>
                        </div>
                        <Pagination
                            page={page}
                            count={meta.totalPages || 1}
                            onChange={(_event, value) => goToPage(value)}
                            shape="rounded"
                            size="small"
                            sx={{
                                '& .MuiPaginationItem-root': {
                                    borderRadius: '10px',
                                    fontWeight: 700,
                                    fontSize: '13px',
                                    minWidth: 36,
                                    height: 36,
                                    border: '1px solid var(--attn-border)',
                                    color: 'var(--attn-muted)',
                                    backgroundColor: '#fff',
                                    '&:hover': {
                                        backgroundColor: 'var(--attn-soft)',
                                        color: 'var(--attn-primary-deep)',
                                    },
                                    '&.Mui-selected': {
                                        backgroundColor: 'var(--attn-primary-deep)',
                                        color: '#fff',
                                        border: 'none',
                                        '&:hover': {
                                            backgroundColor: 'var(--attn-primary-deep)',
                                        }
                                    }
                                }
                            }}
                        />
                    </div>
                </div>
            </div>
        </PageLayout>
    );
};

export default AttendanceManagementPage;
