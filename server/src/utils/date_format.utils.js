/**
 * Formats date as "Tuesday, October 24th"
 * @param {Date} date
 * @returns {string}
 */
function formatDateFull(date) {
  const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const dayName = days[date.getDay()];
  const month = months[date.getMonth()];
  const day = date.getDate();

  const ordinal = (day) => {
    if (day > 3 && day < 21) return `${day}th`;
    switch (day % 10) {
      case 1:
        return `${day}st`;
      case 2:
        return `${day}nd`;
      case 3:
        return `${day}rd`;
      default:
        return `${day}th`;
    }
  };

  return `${dayName}, ${month} ${ordinal(day)}`;
}

/**
 * Formats time HH:MM:SS or HH:MM to 12hr AM/PM e.g. "08:42 AM"
 * @param {string} timeStr - Time from DB
 * @returns {string}
 */
function formatTime12hr(timeStr) {
  if (!timeStr) return null;

  const time = timeStr.split(".")[0].split(" ")[0]; // Handle TIME format
  const [hours, minutes] = time.split(":");
  const hour = parseInt(hours);
  const min = minutes.padStart(2, "0");
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;

  return `${displayHour}:${min} ${period}`;
}

export { formatDateFull, formatTime12hr };
