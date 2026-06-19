import React from "react";
import useFetchApi from "../hooks/useFetchApi.jsx";
import LoginPage from "../pages/LoginPage/LoginPage.jsx";
import { Outlet, useNavigate } from "react-router-dom";
import BASE_URL from "../config/api.js";

const ProtectedRegister = () => {
  const navigate = useNavigate();

  const { loading, data, isFetched } = useFetchApi({
    url: `${BASE_URL}/auth/protected`,
    options: { withCredentials: true },
    silentErrors: true,
  });

  if (loading || !isFetched) return <div>Loading...</div>;

  if (data) return navigate("/");

  return <Outlet />;
};

export default ProtectedRegister;
