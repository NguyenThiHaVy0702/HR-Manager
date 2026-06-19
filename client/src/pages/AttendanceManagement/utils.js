export const todayISO = () => new Date().toISOString().slice(0, 10);

export const formatDate = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const to12Hour = (time) => {
    if (!time) return null;
    const [hoursStr, minutesStr] = String(time).slice(0, 5).split(":");
    const hours = parseInt(hoursStr, 10);
    const minutes = minutesStr ?? "00";
    if (Number.isNaN(hours)) return null;
    const period = hours >= 12 ? "PM" : "AM";
    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${String(hour12).padStart(2, "0")}:${minutes} ${period}`;
};

export const formatTime = (value) => to12Hour(value) ?? "—";

export const formatTimeRange = (checkIn, checkOut) => {
    const inStr = to12Hour(checkIn);
    const outStr = to12Hour(checkOut);
    if (!inStr && !outStr) return "— — —";
    if (inStr && !outStr) return `${inStr} — —`;
    return `${inStr} - ${outStr}`;
};

export const formatDuration = (hours) => {
    if (hours === null || hours === undefined) return "—";
    const num = Number(hours);
    if (Number.isNaN(num) || num <= 0) return "—";
    const whole = Math.floor(num);
    const minutes = Math.round((num - whole) * 60);
    return `${whole}h ${minutes}m`;
};

export const formatOvertime = (workHours) => {
    const num = Number(workHours);
    if (!num || Number.isNaN(num) || num <= 8) return "—";
    const extra = num - 8;
    const minutes = Math.round(extra * 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m`;
};

export const getInitials = (name, email) => {
    const source = name || email || "?";
    return source
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");
};

const WORK_MODEL_MAP = {
    "Information Technology": {label: "Remote", color: "#2f4d33"},
    Engineering: {label: "Remote", color: "#2f4d33"},
    "Product Design": {label: "Remote", color: "#2f4d33"},
    Marketing: {label: "Hybrid", color: "#d6b24a"},
    Sales: {label: "Hybrid", color: "#d6b24a"},
    "Human Resources": {label: "Hybrid", color: "#d6b24a"},
};

export const getWorkModel = (departmentName) => {
    if (!departmentName) return {label: "On-Site", color: "#0f5c4d"};
    return WORK_MODEL_MAP[departmentName] || {label: "On-Site", color: "#0f5c4d"};
};
