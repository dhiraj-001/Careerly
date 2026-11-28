export const OPPORTUNITY_TYPES = [
  { value: 'JOB', label: 'Job' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'APPRENTICESHIP', label: 'Apprenticeship' },
  { value: 'FELLOWSHIP', label: 'Fellowship' },
  { value: 'OTHER', label: 'Other' },
];

export const WORK_MODES = [
  { value: 'REMOTE', label: 'Remote' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'ONSITE', label: 'Onsite' },
  { value: 'NOT_SPECIFIED', label: 'Not specified' },
];

export const EMPLOYMENT_TYPES = [
  { value: 'FULL_TIME', label: 'Full-time' },
  { value: 'PART_TIME', label: 'Part-time' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'TEMPORARY', label: 'Temporary' },
  { value: 'NOT_SPECIFIED', label: 'Not specified' },
];

export const PRIORITIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
];

export const OPPORTUNITY_STATUSES = [
  { value: 'SAVED', label: 'Saved' },
  { value: 'PLANNED', label: 'Planned' },
  { value: 'READY_TO_APPLY', label: 'Ready to Apply' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'CLOSED', label: 'Closed' },
  { value: 'NOT_INTERESTED', label: 'Not Interested' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export const APPLICATION_STATUSES = [
  { value: 'APPLIED', label: 'Applied' },
  { value: 'ASSESSMENT', label: 'Assessment' },
  { value: 'INTERVIEW', label: 'Interview' },
  { value: 'OFFER', label: 'Offer' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'WITHDRAWN', label: 'Withdrawn' },
  { value: 'NO_RESPONSE', label: 'No Response' },
];

export const REMINDER_TYPES = [
  { value: 'CHECK_ADVERTISEMENT', label: 'Check Advertisement' },
  { value: 'APPLICATION_DEADLINE', label: 'Application Deadline' },
  { value: 'PREPARE_APPLICATION', label: 'Prepare Application' },
  { value: 'FOLLOW_UP', label: 'Follow-up' },
  { value: 'INTERVIEW', label: 'Interview' },
  { value: 'CUSTOM', label: 'Custom' },
];

export const REMINDER_STATUSES = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'DISMISSED', label: 'Dismissed' },
];

export const WATCH_STATUSES = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'CHECKED', label: 'Checked' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const VAULT_CATEGORIES = [
  { value: 'PROFILE', label: 'Profile / Account' },
  { value: 'RESUME', label: 'Resume' },
  { value: 'DOCUMENT', label: 'Document' },
  { value: 'OTHER', label: 'Pitch / Other' },
];

export const INTERVIEW_TYPES = [
  { value: 'PHONE', label: 'Phone' },
  { value: 'VIDEO', label: 'Video' },
  { value: 'IN_PERSON', label: 'In Person' },
  { value: 'ASSESSMENT', label: 'Assessment' },
  { value: 'OTHER', label: 'Other' },
];

export const INTERVIEW_STATUSES = [
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'RESCHEDULED', label: 'Rescheduled' },
];

export const NOTE_ENTITY_TYPES = [
  { value: 'GENERAL', label: 'General' },
  { value: 'OPPORTUNITY', label: 'Opportunity' },
  { value: 'APPLICATION', label: 'Application' },
];

export const EXAM_STATUSES = [
  { value: 'PLANNED', label: 'Planned' },
  { value: 'APPLIED', label: 'Applied' },
  { value: 'ADMIT_CARD_OUT', label: 'Admit Card Out' },
  { value: 'APPEARED', label: 'Appeared' },
  { value: 'RESULT_OUT', label: 'Result Out' },
  { value: 'PASSED', label: 'Passed' },
  { value: 'MISSED', label: 'Missed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function getEnumLabel(list, value, fallback = '') {
  const found = list.find((item) => item.value === value);
  return found ? found.label : fallback || value || '';
}

