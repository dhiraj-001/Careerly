const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidTimeZone(timeZone) {
  try {
    Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the UTC offset in milliseconds for a given UTC instant in an IANA timezone.
 */
function getTimezoneOffsetMs(date, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second),
    date.getUTCMilliseconds()
  );

  return asUtc - date.getTime();
}

/**
 * Converts a local calendar date (YYYY-MM-DD) and local time-of-day in `timeZone` to a UTC Date.
 */
export function zonedDateTimeToUtc(dateStr, { hour = 23, minute = 59, second = 59, ms = 999 } = {}, timeZone = 'Asia/Kolkata') {
  const [year, month, day] = dateStr.split('-').map(Number);
  const approxUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, second, ms));
  const offset = getTimezoneOffsetMs(approxUtc, timeZone);
  const adjusted = new Date(approxUtc.getTime() - offset);
  // Second pass handles DST transitions accurately
  const offsetAfter = getTimezoneOffsetMs(adjusted, timeZone);
  if (offsetAfter !== offset) {
    return new Date(approxUtc.getTime() - offsetAfter);
  }
  return adjusted;
}

/**
 * Parses an ISO 8601 date or date-only (YYYY-MM-DD) input.
 * Date-only deadlines are anchored to 23:59:59.999 in the user's timezone so the
 * calendar day is preserved and an item due "today" is not marked overdue prematurely.
 */
export function parseDeadlineInput(value, timeZone = 'Asia/Kolkata') {
  if (value === null || value === undefined || value === '') {
    return { date: null, isDateOnly: false };
  }

  if (value instanceof Date) {
    return { date: value, isDateOnly: false };
  }

  const str = String(value).trim();
  if (DATE_ONLY_REGEX.test(str)) {
    const utcDate = zonedDateTimeToUtc(str, { hour: 23, minute: 59, second: 59, ms: 999 }, timeZone);
    return { date: utcDate, isDateOnly: true };
  }

  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    return { date: null, isDateOnly: false, invalid: true };
  }

  return { date: parsed, isDateOnly: false };
}

/**
 * Formats a UTC Date as YYYY-MM-DD in the given IANA timezone.
 */
export function formatDateInTimezone(date, timeZone = 'Asia/Kolkata') {
  if (!date) return null;
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date(date));
}

/**
 * Returns UTC start and end instants for "today" (or a reference Date) in the user's timezone.
 */
export function getTimezoneDayBounds(referenceDate = new Date(), timeZone = 'Asia/Kolkata') {
  const localDateStr = formatDateInTimezone(referenceDate, timeZone);
  const startUtc = zonedDateTimeToUtc(localDateStr, { hour: 0, minute: 0, second: 0, ms: 0 }, timeZone);
  const endUtc = zonedDateTimeToUtc(localDateStr, { hour: 23, minute: 59, second: 59, ms: 999 }, timeZone);
  return { localDateStr, startUtc, endUtc };
}

export function addDays(date, days) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

