import { safeJsonParse } from './core.js';
import { formatDateInTimezone } from './date.js';

export function mapUser(row) {
  if (!row) return null;
  return {
    _id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? null,
    currentLocation: row.current_location ?? null,
    education: safeJsonParse(row.education_json, []),
    skills: safeJsonParse(row.skills_json, []),
    preferences: safeJsonParse(row.preferences_json, {
      jobTypes: [],
      locations: [],
      workModes: [],
      industries: [],
    }),
    timezone: row.timezone,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapOpportunity(row, timeZone = 'Asia/Kolkata') {
  if (!row) return null;
  return {
    _id: row.id,
    owner: row.owner_id,
    title: row.title,
    companyName: row.company_name,
    description: row.description ?? null,
    opportunityType: row.opportunity_type,
    workMode: row.work_mode,
    employmentType: row.employment_type,
    location: row.location ?? null,
    sourceName: row.source_name ?? null,
    sourceUrl: row.source_url ?? null,
    applicationUrl: row.application_url ?? null,
    advertisementDate: row.advertisement_date ?? null,
    deadline: row.deadline ?? null,
    deadlineIsDateOnly: Boolean(row.deadline_is_date_only),
    deadlineLocalDate: row.deadline ? formatDateInTimezone(row.deadline, timeZone) : null,
    expectedStartDate: row.expected_start_date ?? null,
    salary: safeJsonParse(row.salary_json, undefined),
    eligibility: row.eligibility ?? null,
    requiredSkills: safeJsonParse(row.required_skills_json, []),
    tags: safeJsonParse(row.tags_json, []),
    priority: row.priority,
    status: row.status,
    nextAction: row.next_action ?? null,
    nextActionAt: row.next_action_at ?? null,
    isBookmarked: Boolean(row.is_bookmarked),
    isArchived: Boolean(row.is_archived),
    notes: row.notes ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapApplication(row, oppRow = null) {
  if (!row) return null;
  const opp = oppRow
    ? {
        _id: oppRow.id,
        title: oppRow.title,
        companyName: oppRow.company_name,
        opportunityType: oppRow.opportunity_type,
        workMode: oppRow.work_mode,
        location: oppRow.location ?? null,
        deadline: oppRow.deadline ?? null,
        status: oppRow.status,
        applicationUrl: oppRow.application_url ?? null,
      }
    : row.opp_title
      ? {
          _id: row.opportunity_id,
          title: row.opp_title,
          companyName: row.opp_company_name,
          opportunityType: row.opp_opportunity_type,
          workMode: row.opp_work_mode,
          location: row.opp_location ?? null,
          deadline: row.opp_deadline ?? null,
          status: row.opp_status,
          applicationUrl: row.opp_application_url ?? null,
        }
      : row.opportunity_id;

  return {
    _id: row.id,
    owner: row.owner_id,
    opportunity: opp,
    appliedAt: row.applied_at,
    status: row.status,
    applicationMethod: row.application_method ?? null,
    applicationReference: row.application_reference ?? null,
    resumeVersion: row.resume_version ?? null,
    coverLetterUsed: Boolean(row.cover_letter_used),
    contactPerson: safeJsonParse(row.contact_person_json, undefined),
    currentStage: row.current_stage ?? null,
    followUpAt: row.follow_up_at ?? null,
    lastUpdatedAt: row.last_updated_at,
    outcomeNotes: row.outcome_notes ?? null,
    attemptNumber: row.attempt_number,
    isActive: Boolean(row.is_active),
    reappliedFrom: row.reapplied_from ?? null,
    statusHistory: safeJsonParse(row.status_history_json, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapReminder(row, timeZone = 'Asia/Kolkata') {
  if (!row) return null;
  const nowIso = new Date().toISOString();
  return {
    _id: row.id,
    owner: row.owner_id,
    title: row.title,
    description: row.description ?? null,
    type: row.type,
    remindAt: row.remind_at,
    remindAtIsDateOnly: Boolean(row.remind_at_is_date_only),
    remindAtLocalDate: row.remind_at ? formatDateInTimezone(row.remind_at, timeZone) : null,
    isOverdue: row.status === 'PENDING' && Boolean(row.remind_at) && row.remind_at < nowIso,
    status: row.status,
    priority: row.priority,
    opportunity: row.opp_title
      ? {
          _id: row.opportunity_id,
          title: row.opp_title,
          companyName: row.opp_company_name,
          status: row.opp_status,
          deadline: row.opp_deadline ?? null,
        }
      : row.opportunity_id ?? null,
    application: row.app_status
      ? {
          _id: row.application_id,
          status: row.app_status,
          appliedAt: row.app_applied_at,
          currentStage: row.app_current_stage ?? null,
        }
      : row.application_id ?? null,
    notificationStatus: row.notification_status,
    completedAt: row.completed_at ?? null,
    dismissedAt: row.dismissed_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapWatch(row) {
  if (!row) return null;
  return {
    _id: row.id,
    owner: row.owner_id,
    companyName: row.company_name,
    careersPageUrl: row.careers_page_url ?? null,
    expectedAdDate: row.expected_ad_date ?? null,
    expectedAdRangeStart: row.expected_ad_range_start ?? null,
    expectedAdRangeEnd: row.expected_ad_range_end ?? null,
    roleOrDepartment: row.role_or_department ?? null,
    source: row.source ?? null,
    notes: row.notes ?? null,
    reminderDate: row.reminder_date ?? null,
    status: row.status,
    checkedAt: row.checked_at ?? null,
    convertedOpportunity: row.converted_opportunity_id ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapInterview(row) {
  if (!row) return null;
  return {
    _id: row.id,
    owner: row.owner_id,
    application: row.app_status
      ? {
          _id: row.application_id,
          status: row.app_status,
          currentStage: row.app_current_stage ?? null,
          opportunity: row.opp_title
            ? {
                _id: row.opp_id,
                title: row.opp_title,
                companyName: row.opp_company_name,
              }
            : null,
        }
      : row.application_id,
    roundName: row.round_name,
    interviewType: row.interview_type,
    scheduledAt: row.scheduled_at,
    timezone: row.timezone,
    meetingUrl: row.meeting_url ?? null,
    location: row.location ?? null,
    contactPerson: safeJsonParse(row.contact_person_json, undefined),
    status: row.status,
    preparationNotes: row.preparation_notes ?? null,
    feedbackNotes: row.feedback_notes ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapNote(row) {
  if (!row) return null;
  return {
    _id: row.id,
    owner: row.owner_id,
    title: row.title,
    content: row.content,
    relatedEntityType: row.related_entity_type,
    opportunity: row.opportunity_id ?? null,
    application: row.application_id ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapExam(row, timeZone = 'Asia/Kolkata') {
  if (!row) return null;
  return {
    _id: row.id,
    owner: row.owner_id,
    examName: row.exam_name,
    conductingBody: row.conducting_body ?? null,
    examDate: row.exam_date ?? null,
    examDateIsDateOnly: Boolean(row.exam_date_is_date_only),
    examLocalDate: row.exam_date ? formatDateInTimezone(row.exam_date, timeZone) : null,
    applicationDeadline: row.application_deadline ?? null,
    appliedAt: row.applied_at ?? null,
    status: row.status,
    registrationNumber: row.registration_number ?? null,
    examCenter: row.exam_center ?? null,
    officialUrl: row.official_url ?? null,
    admitCardUrl: row.admit_card_url ?? null,
    syllabusTopics: safeJsonParse(row.syllabus_topics_json, []),
    preparationNotes: row.preparation_notes ?? null,
    opportunity: row.opportunity_id ?? null,
    application: row.application_id ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapVaultItem(row) {
  if (!row) return null;
  return {
    _id: row.id,
    owner: row.owner_id,
    title: row.title,
    category: row.category,
    url: row.url ?? null,
    textValue: row.text_value ?? null,
    tag: row.tag ?? null,
    notes: row.notes ?? null,
    isPinned: Boolean(row.is_pinned),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

