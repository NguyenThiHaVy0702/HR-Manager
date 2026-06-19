import { Outlet } from "react-router-dom";
import useFetchApi from "../hooks/useFetchApi.jsx";
import LoginPage from "../pages/LoginPage/LoginPage.jsx";
import { createContext, useEffect } from "react";
import BASE_URL from "../config/api.js";
import { useDispatch } from "react-redux";
import { setUser } from "../reducers/counters.js";

export const AuthContext = createContext(null);

const ProtectedRoute = () => {
  const dispatch = useDispatch();
  const { loading, data, isFetched } = useFetchApi({
    url: `${BASE_URL}/auth/protected`,
    options: { withCredentials: true },
    silentErrors: true,
  });

  useEffect(() => {
    if (isFetched) dispatch(setUser(data));
  }, [dispatch, isFetched, data]);

  if (loading || !isFetched) return <div>Loading...</div>;

  if (!data) return <LoginPage />;

  return (
    <AuthContext.Provider value={data}>
      <Outlet />
    </AuthContext.Provider>
  );
};

export default ProtectedRoute;
