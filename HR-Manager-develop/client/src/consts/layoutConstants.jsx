import React from "react";
import {
  FiGrid,
  FiUsers,
  FiLayers,
  FiCalendar,
  FiUserCheck,
  FiBriefcase,
  FiClock,
  FiShield,
  FiUser,
  FiList,
} from "react-icons/fi";

export const DRAWER_WIDTH = 240;
export const DRAWER_WIDTH_COLLAPSED = 72;

export const COMMON_OPTIONS = [
  { label: "Dashboard", routeName: "/dashboard", icon: <FiGrid size={20} /> },
  { label: "Calendar", routeName: "/calendar", icon: <FiCalendar size={20} /> },
];

export const ADMIN_OPTIONS = [
  {
    label: "Account",
    routeName: "/admin/accounts",
    icon: <FiUsers size={20} />,
  },
  { label: "Recruitment", routeName: "/jobs", icon: <FiBriefcase size={20} /> },
  {
    label: "Attendance",
    routeName: "/attendance",
    icon: <FiClock size={20} />,
  },
  {
    label: "Leave",
    routeName: "/leaves",
    icon: <FiLayers size={20} />,
  },
  {
    label: "Employees",
    routeName: "/user-management",
    icon: <FiUser size={20} />,
  },
];

export const HR_OPTIONS = [
  { label: "Recruitment", routeName: "/jobs", icon: <FiBriefcase size={20} /> },
  {
    label: "Attendance",
    routeName: "/attendance",
    icon: <FiClock size={20} />,
  },
  {
    label: "Leave",
    routeName: "/leaves",
    icon: <FiLayers size={20} />,
  },
];

export const MANAGER_OPTIONS = [
  {
    label: "Leave",
    routeName: "/leaves",
    icon: <FiLayers size={20} />,
  },
  {
    label: "Team attendance",
    routeName: "/attendance",
    icon: <FiClock size={20} />,
  },
  {
    label: "Employees",
    routeName: "/user-management",
    icon: <FiUser size={20} />,
  },
];

export const EMPLOYEE_OPTIONS = [
  {
    label: "Leave",
    routeName: "/leaves",
    icon: <FiLayers size={20} />,
  },
];

export const SUPER_ADMIN_OPTIONS = [
  {
    label: "System",
    routeName: "/system",
    icon: <FiShield size={20} />,
  },
];

export const SUPER_ADMIN_ROLE = "SUPER_ADMIN";
export const ADMIN_ROLE = "ADMIN";
export const HR_ROLE = "HR";
export const MANAGER_ROLE = "MANAGER";
export const EMPLOYEE_ROLE = "EMPLOYEE";

export const department = [
  {
    id: 1,
    department: "Human Resources",
  },
  {
    id: 2,
    department: "Information Technology",
  },
  {
    id: 3,
    department: "Finance",
  },
  {
    id: 4,
    department: "Sales",
  },
  {
    id: 5,
    department: "Marketing",
  },
  {
    id: 6,
    department: "Product Design",
  },
];

export const role = [
  {
    id: 3,
    role: "HR",
  },
  {
    id: 4,
    role: "MANAGER",
  },
  {
    id: 5,
    role: "EMPLOYEE",
  },
];
