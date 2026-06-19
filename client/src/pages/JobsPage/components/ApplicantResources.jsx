import React from 'react';
import { Box, Typography, IconButton, LinearProgress } from '@mui/material';
import { useAppPreferences } from '../../../contexts/AppPreferencesContext.jsx';
import { appText } from '../../../i18n/appText.js';
import { FiMoreHorizontal } from 'react-icons/fi';

const COLORS = [
    "var(--app-primary)",
    "var(--app-primary-hover, #0a463a)",
    "var(--app-primary-soft)",
    "var(--app-primary-light)",
    "var(--app-mint-50, #dff7f1)",
];

const ApplicantResources = ({ resources = [] }) => {
    const { language } = useAppPreferences();
    const locale = language === "vi-VN" ? "vi" : "en";
    const copy = appText[locale].jobs;

    return (
        <Box className="jobs-box" sx={{ p: 3, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: 'var(--app-text)' }}>
                    {copy.applicantResources}
                </Typography>
                <IconButton size="small" sx={{ color: 'var(--app-muted)' }}>
                    <FiMoreHorizontal />
                </IconButton>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {resources.length === 0 && <Typography variant="body2" color="text.secondary">{appText[locale].accounts.empty}</Typography>}
                {resources.map((item, index) => {
                    const percentNum = parseFloat(item.percent) || 0;
                    const color = COLORS[index % COLORS.length];

                    return (
                        <Box key={index}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                <Typography sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--app-muted)' }}>
                                    {item.source}
                                </Typography>
                                <Box sx={{ display: 'flex', gap: 1 }}>
                                    <Typography sx={{ fontSize: '0.75rem', color: 'var(--app-muted)', fontWeight: 500 }}>
                                        {item.percent}
                                    </Typography>
                                    <Typography sx={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--app-text)' }}>
                                        {item.total}
                                    </Typography>
                                </Box>
                            </Box>
                            <LinearProgress
                                variant="determinate"
                                value={percentNum}
                                sx={{
                                    height: 6,
                                    borderRadius: 3,
                                    bgcolor: 'var(--app-table-border)',
                                    '& .MuiLinearProgress-bar': {
                                        bgcolor: color,
                                        borderRadius: 3
                                    }
                                }}
                            />
                        </Box>
                    );
                })}
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2.5, px: 1 }}>
                {[0, 25, 50, 75, 100].map(val => (
                    <Typography key={val} variant="caption" sx={{ color: 'var(--app-muted)', fontWeight: 600, fontSize: '0.625rem' }}>
                        {val}
                    </Typography>
                ))}
            </Box>
        </Box>
    );
};

export default ApplicantResources;