import React, {useState} from 'react';
import {Stack} from "@mui/material";
import {useParams} from "react-router-dom";
import useFetchApi from "../../hooks/useFetchApi.jsx";
import BASE_URL from "../../config/api.js";

const VerifyAccount = () => {
    const {token} = useParams();
    const {loading} = useFetchApi({
        url: token ? `${BASE_URL}/auth/verify-account/${token}` : null,
    });
    return (
        <Stack>
            {loading ? "Loading..." : <Stack>Good</Stack>}
        </Stack>
    );
};

export default VerifyAccount;