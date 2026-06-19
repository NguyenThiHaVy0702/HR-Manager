export const REQUIRED_HOURS = {
  "Full-Time": 8,
  "Part-Time": 4,
  "Internship": 4,
  "Freelance": 8,
};

export const DEFAULT_REQUIRED_HOURS = 8;

export function getRequiredHours(employmentType) {
  if (employmentType && Object.prototype.hasOwnProperty.call(REQUIRED_HOURS, employmentType)) {
    return REQUIRED_HOURS[employmentType];
  }
  return DEFAULT_REQUIRED_HOURS;
}
