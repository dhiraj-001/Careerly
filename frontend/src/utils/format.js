import { Linking } from 'react-native';

export async function openExternalUrl(url) {
  if (!url) return false;
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function formatSalary(salary) {
  if (!salary) return null;
  if (salary.displayText) return salary.displayText;
  const { minimum, maximum, currency = 'INR', period = 'YEARLY' } = salary;
  if (minimum == null && maximum == null) return null;
  const periodLabel = period ? ` / ${period.toLowerCase()}` : '';
  if (minimum != null && maximum != null) {
    return `${currency} ${minimum.toLocaleString()} - ${maximum.toLocaleString()}${periodLabel}`;
  }
  const val = minimum ?? maximum;
  return `${currency} ${val.toLocaleString()}${periodLabel}`;
}

export function parseCommaSeparatedList(text) {
  if (!text) return [];
  return String(text)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function joinCommaSeparatedList(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return '';
  return arr.join(', ');
}

