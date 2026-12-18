/**
 * Formats a User entity's name parts into a clean full name string.
 */
export function formatFullName(user) {
  if (!user) return '—';
  const parts = [user.firstName, user.middleName, user.lastName]
    .map((part) => (part ? String(part).trim() : ''))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : user.name || '—';
}

/**
 * Formats an ISO date or LocalDate string (YYYY-MM-DD) for display.
 */
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return String(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats a time string (HH:mm, HH:mm:ss, or 08:00:AM / 08:00:PM) into readable 12h time.
 */
export function formatTime(timeStr) {
  if (!timeStr) return '—';
  const raw = String(timeStr).trim().toUpperCase();
  const amPmMatch = /^(\d{1,2}):(\d{2})(?::(\d{2}))?[:\s]?(AM|PM)$/i.exec(raw);
  if (amPmMatch) {
    const h = parseInt(amPmMatch[1], 10);
    const m = amPmMatch[2];
    const suffix = amPmMatch[4].toUpperCase();
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${hour12}:${m} ${suffix}`;
  }
  const parts = raw.split(':');
  if (parts.length < 2) return String(timeStr);
  const hours = parseInt(parts[0], 10);
  const minutes = parts[1].padStart(2, '0');
  if (Number.isNaN(hours)) return String(timeStr);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes} ${suffix}`;
}

/**
 * Converts a time string (e.g. "08:00:PM", "08:00:AM", "14:30:00") to 24h "HH:mm" for <input type="time">.
 */
export function toTimeInputValue(timeStr) {
  if (!timeStr) return '';
  const raw = String(timeStr).trim().toUpperCase();
  const amPmMatch = /^(\d{1,2}):(\d{2})(?::\d{2})?[:\s]?(AM|PM)$/i.exec(raw);
  if (amPmMatch) {
    let h = parseInt(amPmMatch[1], 10);
    const m = amPmMatch[2];
    const suffix = amPmMatch[3].toUpperCase();
    if (suffix === 'PM' && h < 12) h += 12;
    if (suffix === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  const parts = raw.split(':');
  if (parts.length >= 2) {
    const h = parseInt(parts[0], 10);
    const m = parts[1].slice(0, 2).padStart(2, '0');
    if (!Number.isNaN(h)) {
      return `${String(h).padStart(2, '0')}:${m}`;
    }
  }
  return '';
}

/**
 * Returns today's date in YYYY-MM-DD format (local timezone).
 */
export function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
