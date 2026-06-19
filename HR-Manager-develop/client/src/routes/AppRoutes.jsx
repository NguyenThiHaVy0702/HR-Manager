import React from "react";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute.jsx";
import HomePage from "../pages/HomePage/HomePage.jsx";
import JobsPage from "../pages/JobsPage/JobsPage.jsx";
import RegisterPage from "../pages/RegisterPage/RegisterPage.jsx";
import ProtectedRegister from "./ProtectedRegister.jsx";
import AdminProtectedRoute from "./AdminProtectedRoute.jsx";
import AccountsPage from "../pages/AdminPages/AccountsPage/AccountsPage.jsx";
import AccountDetailPage from "../pages/AdminPages/AccountsPage/AccountDetailPage.jsx";
import AttendanceManagementPage from "../pages/AttendanceManagement/AttendanceManagementPage.jsx";
import SystemManagementPage from "../pages/SystemManagement/SystemManagementPage.jsx";
import RoleProtectedRoute from "./RoleProtectedRoute.jsx";
import LeaveManagementPage from "../pages/Leaves/LeaveManagementPage.jsx";
import LeaveDetailPage from "../pages/Leaves/LeaveDetailPage.jsx";
import DashBoard from "../pages/DashBoard/DashBoard.jsx";
import VerifyAccount from "../pages/VerifyAccount/VerifyAccount.jsx";
import RecoverPassword from "../pages/RecoverPassword/RecoverPassword.jsx";
import ProfileSettingsLayout from "../pages/ProfileSettingsPage/ProfileSettingsLayout.jsx";
import PersonalInfoTab from "../pages/ProfileSettingsPage/PersonalInfoTab.jsx";
import SettingsTab from "../pages/ProfileSettingsPage/SettingsTab.jsx";
import ResetPassword from "../pages/ResetPassword/ResetPassword.jsx";
import UserManagement from "../pages/UserManagement/UserManagement.jsx";
import CalendarManagementPage from "../pages/Calendar/CalendarManagementPage.jsx";
import CreateAgendaPage from "../pages/Calendar/CreateAgendaPage.jsx";
import NotificationsDebugPage from "../pages/NotificationsDebugPage.jsx";
import VacanciesPage from "../pages/VacanciesPage/VacanciesPage.jsx";
import JobDetailPage from "../pages/JobDetailPage/JobDetailPage.jsx";
import JobEditPage from "../pages/JobEditPage/JobEditPage.jsx";
import ApplicantsListPage from "../pages/ApplicantsPage/ApplicantsListPage.jsx";
import ApplicantDetailPage from "../pages/ApplicantsPage/ApplicantDetailPage.jsx";

/**
 * App routes
 * - The main idea is to render the login page if no authentication is found
 * - Using redux or cookie to look for authentication
 * @returns {Element}
 * @constructor
 */
function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/verify-email/:token" element={<VerifyAccount />} />
        <Route path="/recover-account" element={<RecoverPassword />} />
        <Route path="/recovery/:token" element={<ResetPassword />} />
        <Route element={<ProtectedRegister />}>
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/vacancies" element={<VacanciesPage />} />
          <Route path="/jobs/:id/edit" element={<JobEditPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route element={<RoleProtectedRoute allowedRoles={["HR", "ADMIN", "SUPER_ADMIN"]} />}>
            <Route path="/applicants" element={<ApplicantsListPage />} />
            <Route path="/applicants/:id" element={<ApplicantDetailPage />} />
          </Route>
          <Route path="/dashboard" element={<DashBoard />} />
          <Route element={<AdminProtectedRoute />}>
            <Route path="/admin/accounts" element={<AccountsPage />} />
            <Route path="/admin/accounts/:id" element={<AccountDetailPage />} />
            <Route
              path="/admin/leave-templates"
              element={<Navigate replace to="/leaves" />}
            />
          </Route>
          <Route element={<RoleProtectedRoute allowedRoles={["ADMIN", "HR", "MANAGER"]} />}>
            <Route path="/attendance" element={<AttendanceManagementPage />} />
          </Route>
          <Route element={<RoleProtectedRoute allowedRoles={["SUPER_ADMIN"]} />}>
            <Route path="/system" element={<SystemManagementPage />} />
          </Route>
          <Route path="/leaves" element={<LeaveManagementPage />} />
          <Route path="/leaves/:id" element={<LeaveDetailPage />} />
          <Route path="/profile" element={<ProfileSettingsLayout />}>
            <Route index element={<Navigate to="personal" replace />} />
            <Route path="personal" element={<PersonalInfoTab />} />
            <Route path="settings" element={<SettingsTab />} />
          </Route>
          <Route path="/user-management" element={<UserManagement />} />
          <Route path="/calendar" element={<CalendarManagementPage />} />
          <Route path="/calendar/new" element={<CreateAgendaPage />} />
          <Route path="/noti-debug" element={<NotificationsDebugPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
