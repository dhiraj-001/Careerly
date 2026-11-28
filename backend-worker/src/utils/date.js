const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidTimeZone(timeZone) {
  try {
    Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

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

export function zonedDateTimeToUtc(
  dateStr,
  { hour = 23, minute = 59, second = 59, ms = 999 } = {},
  timeZone = 'Asia/Kolkata'
) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const approxUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, second, ms));
  const offset = getTimezoneOffsetMs(approxUtc, timeZone);
  const adjusted = new Date(approxUtc.getTime() - offset);
  const offsetAfter = getTimezoneOffsetMs(adjusted, timeZone);
  if (offsetAfter !== offset) {
    return new Date(approxUtc.getTime() - offsetAfter);
  }
  return adjusted;
}

export function parseDeadlineInput(value, timeZone = 'Asia/Kolkata') {
  if (value === null || value === undefined || value === '') {
    return { iso: null, isDateOnly: false };
  }
  const str = String(value).trim();
  if (DATE_ONLY_REGEX.test(str)) {
    const utcDate = zonedDateTimeToUtc(str, { hour: 23, minute: 59, second: 59, ms: 999 }, timeZone);
    return { iso: utcDate.toISOString(), isDateOnly: true };
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    return { iso: null, isDateOnly: false };
  }
  return { iso: parsed.toISOString(), isDateOnly: false };
}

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

