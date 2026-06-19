import React from "react";
import { Dialog, Box, Typography, Button, IconButton } from "@mui/material";
import { FiX, FiAlertCircle, FiCheck } from "react-icons/fi";

const ConfirmActionDialog = ({ open, onClose, onConfirm, title, description, type = "success", loading }) => {
    const colorMap = {
        danger: { main: '#ef6b6b', hover: '#dc2626' },
        warning: { main: '#f59e0b', hover: '#d97706' },
        success: { main: 'var(--app-primary)', hover: 'var(--app-primary-hover)' },
        info: { main: '#3b82f6', hover: '#2563eb' }
    };
    
    const color = colorMap[type] || colorMap.success;

    const renderIcon = () => {
        if (type === "danger") return <FiX size={20} />;
        if (type === "warning") return <FiAlertCircle size={20} />;
        if (type === "success") return <FiCheck size={20} />;
        return <FiAlertCircle size={20} />;
    };

    return (
        <Dialog 
            open={open} 
            onClose={onClose}
            PaperProps={{
                sx: {
                    borderRadius: '24px',
                    padding: '8px',
                    minWidth: '400px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)'
                }
            }}
        >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 3, pb: 2 }}>
                <Typography sx={{ fontSize: '20px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1.5, color: color.main }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: '8px', bgcolor: `${color.main}15` }}>
                        {renderIcon()}
                    </Box>
                    {title}
                </Typography>
                <IconButton onClick={onClose} sx={{ bgcolor: 'var(--app-shell-bg)', '&:hover': { bgcolor: 'var(--app-border)' }, color: 'var(--app-muted)' }} size="small">
                    <FiX size={18} />
                </IconButton>
            </Box>
            <Box sx={{ px: 2, pb: 3, pt: 1 }}>
                <Typography sx={{ color: '#64748b', fontSize: '14px', lineHeight: 1.5 }}>
                    {description}
                </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, p: 2, pt: 0 }}>
                <Button 
                    variant="outlined" 
                    onClick={onClose}
                    disabled={loading}
                    sx={{ 
                        borderRadius: '12px', 
                        color: '#1e293b', 
                        borderColor: '#e2e8f0', 
                        textTransform: 'none', 
                        fontWeight: 700, 
                        px: 3,
                        '&:hover': { bgcolor: '#f8fafc', borderColor: '#cbd5e1' }
                    }}
                >
                    Cancel
                </Button>
                <Button 
                    variant="contained" 
                    onClick={onConfirm}
                    disabled={loading}
                    sx={{ 
                        borderRadius: '12px', 
                        bgcolor: color.main, 
                        color: '#fff', 
                        textTransform: 'none', 
                        fontWeight: 700, 
                        px: 4,
                        boxShadow: 'none',
                        '&:hover': { bgcolor: color.hover, boxShadow: 'none' }
                    }}
                >
                    {loading ? "Processing..." : "Confirm"}
                </Button>
            </Box>
        </Dialog>
    );
};

export default ConfirmActionDialog;
