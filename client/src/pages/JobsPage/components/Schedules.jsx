import React, { useMemo } from "react";
import { Box, Typography, IconButton, Button } from "@mui/material";
import { FiPlus } from "react-icons/fi";
import { useAppPreferences } from "../../../contexts/AppPreferencesContext.jsx";
import { appText } from "../../../i18n/appText.js";
import { Link } from "react-router-dom";

const Schedules = ({ schedules = [], onQuickCreate, showAll = false }) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].jobs;

    const today = new Date();

    const displayDate = today.toLocaleDateString(language, {
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    const todaySchedules = useMemo(() => {
        if (showAll) return schedules;

        const todayReset = new Date(today);
        todayReset.setHours(0, 0, 0, 0);
        const todayTime = todayReset.getTime();

        return schedules.filter(item => {
            if (!item.startTime) return false;
            const dateStr = typeof item.startTime === 'string' ? item.startTime.replace(" ", "T") : item.startTime;
            const schDate = new Date(dateStr);
            schDate.setHours(0, 0, 0, 0);
            return schDate.getTime() === todayTime;
        });
    }, [schedules, today, showAll]);

    return (
        <Box className="jobs-box" sx={{
            p: 3,
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            height: '100%',
            justifyContent: 'space-between'
        }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: 'var(--app-text)' }}>
                    {copy.schedulesTitle}
                </Typography>
                <IconButton
                    size="small"
                    sx={{ color: 'var(--app-primary)', bgcolor: 'var(--app-primary-light)' }}
                    onClick={onQuickCreate}
                >
                    <FiPlus size={18} />
                </IconButton>
            </Box>

            <Box sx={{ mb: 2 }}>
                <Typography sx={{ fontWeight: 700, fontSize: '0.75rem', color: 'var(--app-primary)' }}>
                    {displayDate}
                </Typography>
            </Box>

            <Box sx={{
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
                position: "relative",
                flexGrow: 1,
                maxHeight: '160px',
                overflowY: 'auto',
                pr: 0.5,
                '&::-webkit-scrollbar': { width: '3px' },
                '&::-webkit-scrollbar-thumb': { bgcolor: 'var(--app-border)', borderRadius: '3px' }
            }}>
                <Box sx={{ position: "absolute", left: "6px", top: "10px", bottom: "10px", width: "1px", borderLeft: "2px dotted var(--rec-border)", zIndex: 0 }} />

                {todaySchedules.length === 0 && (
                    <Typography sx={{ color: "var(--rec-subtle)", fontWeight: 600, pl: 4, py: 1, fontSize: '0.75rem' }}>
                        {copy.noSchedules}
                    </Typography>
                )}

                {todaySchedules.slice(0, 3).map((item, idx) => (
                    <Box key={idx} sx={{ display: "flex", gap: 1.5, position: "relative", zIndex: 1 }}>
                        <Box sx={{ mt: 0.75 }}>
                            <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "var(--app-primary)", border: "2px solid #fff", boxShadow: '0 0 0 1px var(--app-primary)' }} />
                        </Box>

                        <Box sx={{ flexGrow: 1, bgcolor: 'var(--app-primary-light)', borderRadius: "10px", p: 1, border: '1px solid var(--app-primary-soft)' }}>
                            <Typography sx={{ color: "var(--app-primary)", fontWeight: 800, fontSize: '0.625rem', mb: 0.1 }}>
                                {item.startTimeLabel}
                            </Typography>
                            <Typography sx={{ fontWeight: 800, color: "var(--app-text)", fontSize: '0.75rem', mb: 0.1, lineHeight: 1.2 }}>
                                {item.title}
                            </Typography>
                            <Typography sx={{ color: "var(--app-muted)", fontSize: '0.625rem', fontWeight: 600 }}>
                                {item.applicantName || 'N/A'}
                            </Typography>
                        </Box>
                    </Box>
                ))}
            </Box>

            <Box sx={{ mt: 'auto', pt: 1.5, textAlign: 'center' }}>
                <Button
                    component={Link}
                    to="/calendar"
                    sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        color: 'var(--app-primary)',
                        fontSize: '0.75rem',
                        '&:hover': { bgcolor: 'var(--app-primary-light)' }
                    }}
                >
                    {appText[locale].accounts.viewDetails} →
                </Button>
            </Box>
        </Box>
    );
};

export default Schedules;