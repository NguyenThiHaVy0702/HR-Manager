import React from "react";
import {Paper, Stack, Typography} from "@mui/material";
import {FiShield} from "react-icons/fi";
import PageLayout from "../../components/PageLayout/PageLayout.jsx";

const SystemManagementPage = () => (
    <PageLayout>
        <Stack spacing={3} padding={{xs: 2, md: 3}} width="100%">
            <Stack direction="row" spacing={1.5} alignItems="center">
                <FiShield size={24}/>
                <Typography
                    component="h1"
                    variant="h4"
                    sx={{
                        fontSize: "var(--app-page-title-size)",
                        fontWeight: 800,
                        letterSpacing: "var(--app-page-title-letter-spacing)",
                        color: "var(--app-primary)",
                    }}
                >
                    System Management
                </Typography>
            </Stack>
            <Paper variant="outlined" sx={{p: 3, borderRadius: 3}}>
                <Typography variant="body2" color="text.secondary">
                    Super admin console — manage roles, permissions, audit logs, and
                    system-wide configuration here.
                </Typography>
            </Paper>
        </Stack>
    </PageLayout>
);

export default SystemManagementPage;
