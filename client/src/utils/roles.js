export const HR_VIEW_ROLES = ["HR", "ADMIN", "SUPER_ADMIN"];
export const RECRUITMENT_VIEW_ROLES = ["HR", "ADMIN", "MANAGER", "SUPER_ADMIN"];

export const hasRole = (userRoles = [], allowed = []) => {
  const upper = userRoles.map((r) => String(r).toUpperCase());
  return allowed.some((role) => upper.includes(role));
};