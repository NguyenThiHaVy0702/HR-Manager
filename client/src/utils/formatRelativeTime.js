/**
 * Render a short relative-time label for an ISO timestamp.
 *
 * Examples:
 *   2026-05-01T10:00:00Z + now=10:00:30Z  -> "just now"
 *   2026-05-01T10:00:00Z + now=10:02:00Z  -> "2m ago"
 *   2026-05-01T10:00:00Z + now=11:00:00Z  -> "1h ago"
 *   2026-05-01T10:00:00Z + now=2026-05-04T10:00:00Z -> "3d ago"
 *
 * @param {string|Date} input
 * @param {Date} [now=new Date()]
 * @returns {string}
 */
export default function formatRelativeTime(input, now = new Date()) {
  if (!input) return "";
  const then = input instanceof Date ? input : new Date(input);
  const seconds = Math.max(0, Math.floor((now.getTime() - then.getTime()) / 1000));
  if (seconds < 45) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(days / 365);
  return `${years}y ago`;
}
