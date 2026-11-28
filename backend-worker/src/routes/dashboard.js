import { Hono } from 'hono';
import { authenticate } from '../middleware/auth.js';
import { sendSuccess } from '../utils/core.js';
import { addDays, getTimezoneDayBounds } from '../utils/date.js';
import { mapExam, mapInterview, mapOpportunity } from '../utils/mappers.js';

const router = new Hono();
router.use('*', authenticate);

router.get('/summary', async (c) => {
  const user = c.get('user');
  const ownerId = user._id;
  const now = new Date();
  const nowIso = now.toISOString();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const in7Days = addDays(startUtc, 7).toISOString();
  const in30Days = addDays(startUtc, 30).toISOString();

  const db = c.env.DB;
  const [
    oppByStatusRows,
    oppByTypeRows,
    appByStatusRows,
    upcoming7Row,
    upcoming30Row,
    overdueDeadlinesRow,
    pendingRemindersRow,
    overdueRemindersRow,
    upcomingInterviewsRow,
    followUpsDueRow,
    activeWatchesRow,
    upcomingExamsCountRow,
    recentOppRows,
    upcomingInterviewRows,
    upcomingExamRows,
  ] = await Promise.all([
    db.prepare('SELECT status, COUNT(*) as count FROM opportunities WHERE owner_id = ? GROUP BY status').bind(ownerId).all(),
    db.prepare('SELECT opportunity_type, COUNT(*) as count FROM opportunities WHERE owner_id = ? GROUP BY opportunity_type').bind(ownerId).all(),
    db.prepare('SELECT status, COUNT(*) as count FROM applications WHERE owner_id = ? GROUP BY status').bind(ownerId).all(),
    db.prepare(`SELECT COUNT(*) as total FROM opportunities WHERE owner_id = ? AND is_archived = 0 AND status NOT IN ('APPLIED','CLOSED','NOT_INTERESTED','ARCHIVED') AND deadline IS NOT NULL AND deadline >= ? AND deadline <= ?`).bind(ownerId, nowIso, in7Days).first(),
    db.prepare(`SELECT COUNT(*) as total FROM opportunities WHERE owner_id = ? AND is_archived = 0 AND status NOT IN ('APPLIED','CLOSED','NOT_INTERESTED','ARCHIVED') AND deadline IS NOT NULL AND deadline >= ? AND deadline <= ?`).bind(ownerId, nowIso, in30Days).first(),
    db.prepare(`SELECT COUNT(*) as total FROM opportunities WHERE owner_id = ? AND is_archived = 0 AND status NOT IN ('APPLIED','CLOSED','NOT_INTERESTED','ARCHIVED') AND deadline IS NOT NULL AND deadline < ?`).bind(ownerId, nowIso).first(),
    db.prepare(`SELECT COUNT(*) as total FROM reminders WHERE owner_id = ? AND status = 'PENDING'`).bind(ownerId).first(),
    db.prepare(`SELECT COUNT(*) as total FROM reminders WHERE owner_id = ? AND status = 'PENDING' AND remind_at < ?`).bind(ownerId, nowIso).first(),
    db.prepare(`SELECT COUNT(*) as total FROM interviews WHERE owner_id = ? AND status IN ('SCHEDULED','RESCHEDULED') AND scheduled_at >= ? AND scheduled_at <= ?`).bind(ownerId, nowIso, in30Days).first(),
    db.prepare(`SELECT COUNT(*) as total FROM applications WHERE owner_id = ? AND is_active = 1 AND status NOT IN ('OFFER','REJECTED','WITHDRAWN') AND follow_up_at IS NOT NULL AND follow_up_at <= ?`).bind(ownerId, in7Days).first(),
    db.prepare(`SELECT COUNT(*) as total FROM company_watches WHERE owner_id = ? AND status = 'ACTIVE'`).bind(ownerId).first(),
    db.prepare(`SELECT COUNT(*) as total FROM exams WHERE owner_id = ? AND status IN ('PLANNED','APPLIED','ADMIT_CARD_OUT') AND exam_date IS NOT NULL AND exam_date >= ?`).bind(ownerId, nowIso).first(),
    db.prepare('SELECT * FROM opportunities WHERE owner_id = ? ORDER BY created_at DESC LIMIT 5').bind(ownerId).all(),
    db.prepare(`SELECT i.*, a.status as app_status, a.current_stage as app_current_stage, o.id as opp_id, o.title as opp_title, o.company_name as opp_company_name FROM interviews i LEFT JOIN applications a ON i.application_id = a.id LEFT JOIN opportunities o ON a.opportunity_id = o.id WHERE i.owner_id = ? AND i.status IN ('SCHEDULED','RESCHEDULED') AND i.scheduled_at >= ? ORDER BY i.scheduled_at ASC LIMIT 5`).bind(ownerId, nowIso).all(),
    db.prepare(`SELECT * FROM exams WHERE owner_id = ? AND status IN ('PLANNED','APPLIED','ADMIT_CARD_OUT') AND exam_date IS NOT NULL AND exam_date >= ? ORDER BY exam_date ASC LIMIT 5`).bind(ownerId, nowIso).all(),
  ]);

  const opportunitiesByStatus = {};
  let totalSavedOpportunities = 0;
  for (const r of oppByStatusRows.results || []) {
    opportunitiesByStatus[r.status] = r.count;
    totalSavedOpportunities += r.count;
  }

  const opportunitiesByType = {};
  for (const r of oppByTypeRows.results || []) {
    opportunitiesByType[r.opportunity_type] = r.count;
  }

  const applicationsByStatus = {};
  let totalApplications = 0;
  for (const r of appByStatusRows.results || []) {
    applicationsByStatus[r.status] = r.count;
    totalApplications += r.count;
  }

  return sendSuccess(c, {
    message: 'Dashboard summary fetched successfully',
    data: {
      timezone: user.timezone,
      counts: {
        totalSavedOpportunities,
        totalApplications,
        upcomingDeadlinesNext7Days: upcoming7Row?.total || 0,
        upcomingDeadlinesNext30Days: upcoming30Row?.total || 0,
        overdueDeadlines: overdueDeadlinesRow?.total || 0,
        pendingReminders: pendingRemindersRow?.total || 0,
        overdueReminders: overdueRemindersRow?.total || 0,
        upcomingInterviews: upcomingInterviewsRow?.total || 0,
        followUpsDue: followUpsDueRow?.total || 0,
        activeCompanyWatches: activeWatchesRow?.total || 0,
        upcomingExams: upcomingExamsCountRow?.total || 0,
      },
      opportunitiesByStatus,
      opportunitiesByType,
      applicationsByStatus,
      recentlyAddedOpportunities: (recentOppRows.results || []).map((r) => mapOpportunity(r, user.timezone)),
      upcomingInterviews: (upcomingInterviewRows.results || []).map(mapInterview),
      upcomingExams: (upcomingExamRows.results || []).map((r) => mapExam(r, user.timezone)),
    },
  });
});

export default router;

