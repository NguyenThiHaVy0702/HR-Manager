import React from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { FiMoreHorizontal } from 'react-icons/fi';

const DepartmentChart = ({ departments = [] }) => {
    return (
        <Box className="jobs-box" sx={{ height: 320, display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    Application by Department
                </Typography>
                <IconButton size="small">
                    <FiMoreHorizontal />
                </IconButton>
            </Box>
            
            <Box sx={{ flexGrow: 1 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={departments} barSize={24}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis 
                            dataKey="department" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 10, fill: '#a0aec0' }}
                            interval={0}
                            tickFormatter={(value) => value.split(' ').join('\n')}
                        />
                        <Tooltip 
                            cursor={{ fill: '#f7f9fb' }}
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                        />
                        <Bar dataKey="total" fill="var(--app-primary)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </Box>
        </Box>
    );
};

export default DepartmentChart;
