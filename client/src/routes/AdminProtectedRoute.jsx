import { useContext } from "react";
import { AuthContext } from "./ProtectedRoute.jsx";
import UnauthorizePage from "../pages/UnauthorizePage/UnauthorizePage.jsx";
import { Outlet } from "react-router-dom";

const AdminProtectedRoute = () => {
    const data = useContext(AuthContext);

    if (!data?.user?.roles?.includes("ADMIN")) {
        return <UnauthorizePage />;
    }

    return <Outlet />;
};

export default AdminProtectedRoute;