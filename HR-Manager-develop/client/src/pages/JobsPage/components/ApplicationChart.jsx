import React from 'react';
import { Box, Typography, Select, MenuItem } from '@mui/material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const ApplicationChart = ({ trend }) => {
    return (
        <Box className="jobs-box" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Application
                </Typography>
                <Select size="small" defaultValue="6months" sx={{ height: 32, fontSize: '14px', borderRadius: '8px' }}>
                    <MenuItem value="6months">Last 6 Months</MenuItem>
                </Select>
            </Box>
            <Box sx={{ flexGrow: 1, minHeight: 200, mt: 2 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trend || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis 
                            dataKey="label" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 12, fill: '#a0aec0' }}
                            dy={10}
                        />
                        <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 12, fill: '#a0aec0' }}
                            dx={-10}
                        />
                        <Tooltip 
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        />
                        <Line 
                            type="monotone" 
                            dataKey="total" 
                            stroke="var(--app-primary)" 
                            strokeWidth={3}
                            dot={{ fill: 'var(--app-primary)', strokeWidth: 2, r: 4 }}
                            activeDot={{ r: 6 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </Box>
        </Box>
    );
};

export default ApplicationChart;
