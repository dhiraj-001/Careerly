export function getGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatCompactToday(date = new Date(), timeZone) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

export function formatDateShort(value, timeZone) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

export function formatDateTime(value, timeZone) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

/**
 * Formats a YYYY-MM-DD local calendar string without shifting across timezones.
 */
export function toDateOnlyString(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateOnlyLabel(dateOnlyStr) {
  if (!dateOnlyStr) return '';
  const [y, m, d] = String(dateOnlyStr).split('-').map(Number);
  if (!y || !m || !d) return dateOnlyStr;
  const local = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(local);
}

/**
 * Returns friendly relative day labels ("Today", "Tomorrow", "In 3 days", "2d overdue")
 * while falling back to formatted date for distant dates.
 */
export function formatRelativeDayLabel(value, { isDateOnly = false, localDateStr = null, timeZone } = {}) {
  if (!value && !localDateStr) return '';

  const now = new Date();
  let targetDayStart;
  let todayStart;

  if (isDateOnly && localDateStr) {
    const [y, m, d] = localDateStr.split('-').map(Number);
    targetDayStart = new Date(y, m - 1, d);
    todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else {
    const target = new Date(value);
    if (Number.isNaN(target.getTime())) return '';
    targetDayStart = new Date(target.getFullYear(), target.getMonth(), target.getDate());
    todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  const diffDays = Math.round((targetDayStart.getTime() - todayStart.getTime()) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays > 1 && diffDays <= 14) return `In ${diffDays} days`;
  if (diffDays < -1 && diffDays >= -14) return `${Math.abs(diffDays)} days ago`;

  if (isDateOnly && localDateStr) return formatDateOnlyLabel(localDateStr);
  return formatDateShort(value, timeZone);
}

