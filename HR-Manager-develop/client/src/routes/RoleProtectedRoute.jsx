import {useContext} from "react";
import {Outlet} from "react-router-dom";
import {AuthContext} from "./ProtectedRoute.jsx";
import UnauthorizePage from "../pages/UnauthorizePage/UnauthorizePage.jsx";

const RoleProtectedRoute = ({allowedRoles = []}) => {
    const data = useContext(AuthContext);
    const userRoles = (data?.user?.roles || []).map((role) => String(role).toUpperCase());
    const required = allowedRoles.map((role) => String(role).toUpperCase());

    const allowed = required.some((role) => userRoles.includes(role));
    if (!allowed) return <UnauthorizePage/>;

    return <Outlet/>;
};

export default RoleProtectedRoute;
