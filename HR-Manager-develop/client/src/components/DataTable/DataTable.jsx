import React from "react";
import {
    Checkbox,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
} from "@mui/material";

/**
 * Generic, reusable data table.
 *
 * Props:
 * - columns: Array<{
 *     key: string,
 *     label: string,
 *     align?: "left" | "right" | "center",
 *     render?: (row) => ReactNode,
 *     minWidth?: number,
 *     hideBelow?: "sm" | "md" | "lg",   // hides this column at breakpoints smaller than given
 *   }>
 * - rows: any[]
 * - rowKey: string | (row) => any
 * - loading?: boolean
 * - loadingText?: string
 * - emptyText?: string
 * - selectable?: boolean
 * - selectedIds?: any[]
 * - onToggleSelect?: (id, checked) => void
 * - onToggleSelectAll?: (checked) => void
 * - renderActions?: (row) => ReactNode        // renders a trailing "Actions" cell when provided
 * - actionsLabel?: string
 * - containerSx?: object
 * - minWidth?: number                           // min table width; overflow scrolls on small screens
 */
const hideSx = (hideBelow) => {
    if (!hideBelow) return undefined;
    return {display: {xs: "none", [hideBelow]: "table-cell"}};
};

const DataTable = ({
                       columns,
                       rows,
                       rowKey,
                       loading = false,
                       loadingText = "Loading...",
                       emptyText = "No records found",
                       selectable = false,
                       selectedIds = [],
                       onToggleSelect,
                       onToggleSelectAll,
                       renderActions,
                       actionsLabel = "Actions",
                       containerSx,
                       tableSx,
                       headRowSx,
                       headCellSx,
                       bodyRowSx,
                       bodyCellSx,
                       stateCellSx,
                       minWidth = 720,
                   }) => {
    const getKey = (row) => (typeof rowKey === "function" ? rowKey(row) : row[rowKey]);

    const allSelected = rows.length > 0 && selectedIds.length === rows.length;
    const someSelected = selectedIds.length > 0 && selectedIds.length < rows.length;

    const colSpan = columns.length + (selectable ? 1 : 0) + (renderActions ? 1 : 0);

    return (
        <TableContainer
            component={Paper}
            variant="outlined"
            sx={{
                borderRadius: 3,
                bgcolor: "#fff",
                overflowX: "auto",
                width: "100%",
                ...containerSx,
            }}
        >
            <Table sx={{minWidth, ...tableSx}}>
                <TableHead>
                    <TableRow
                        sx={{
                            "& th": {fontWeight: 600, color: "text.secondary", bgcolor: "#f7faf1"},
                            ...headRowSx,
                        }}
                    >
                        {selectable && (
                            <TableCell padding="checkbox">
                                <Checkbox
                                    indeterminate={someSelected}
                                    checked={allSelected}
                                    onChange={(event) => onToggleSelectAll?.(event.target.checked)}
                                />
                            </TableCell>
                        )}
                        {columns.map((column) => (
                            <TableCell
                                key={column.key}
                                align={column.headAlign || column.align || "left"}
                                sx={{
                                    ...(hideSx(column.hideBelow) || {}),
                                    minWidth: column.minWidth,
                                    ...headCellSx,
                                    ...column.headSx,
                                }}
                            >
                                {column.label}
                            </TableCell>
                        ))}
                        {renderActions && (
                            <TableCell align="right" sx={headCellSx}>
                                {actionsLabel}
                            </TableCell>
                        )}
                    </TableRow>
                </TableHead>
                <TableBody>
                    {loading ? (
                        <TableRow>
                            <TableCell colSpan={colSpan} align="center" sx={stateCellSx}>
                                {loadingText}
                            </TableCell>
                        </TableRow>
                    ) : rows.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={colSpan} align="center" sx={stateCellSx}>
                                {emptyText}
                            </TableCell>
                        </TableRow>
                    ) : (
                        rows.map((row) => {
                            const id = getKey(row);
                            const selected = selectable && selectedIds.includes(id);
                            return (
                                <TableRow hover key={id} selected={selected} sx={bodyRowSx}>
                                    {selectable && (
                                        <TableCell padding="checkbox">
                                            <Checkbox
                                                checked={selected}
                                                onChange={(event) =>
                                                    onToggleSelect?.(id, event.target.checked)
                                                }
                                            />
                                        </TableCell>
                                    )}
                                    {columns.map((column) => (
                                        <TableCell
                                            key={column.key}
                                            align={column.align || "left"}
                                            sx={{
                                                ...(hideSx(column.hideBelow) || {}),
                                                ...bodyCellSx,
                                            }}
                                        >
                                            {column.render ? column.render(row) : row[column.key]}
                                        </TableCell>
                                    ))}
                                    {renderActions && (
                                        <TableCell align="right" sx={bodyCellSx}>
                                            {renderActions(row)}
                                        </TableCell>
                                    )}
                                </TableRow>
                            );
                        })
                    )}
                </TableBody>
            </Table>
        </TableContainer>
    );
};

export default DataTable;
