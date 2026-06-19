export const formatDate = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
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

export const formatEmployeeId = (id) => `EMP-${String(id).padStart(4, "0")}`;
