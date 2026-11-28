import { addDays, getTimezoneDayBounds } from '../../utils/date.js';
import { Application, APPLICATION_STATUSES } from '../applications/application.model.js';
import { Exam } from '../exams/exam.model.js';
import { Interview } from '../interviews/interview.model.js';
import {
  Opportunity,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_TYPES,
} from '../opportunities/opportunity.model.js';
import { Reminder } from '../reminders/reminder.model.js';
import { CompanyWatch } from '../watchlist/watchlist.model.js';

const ACTIVE_DEADLINE_EXCLUDED_STATUSES = ['APPLIED', 'CLOSED', 'NOT_INTERESTED', 'ARCHIVED'];

function toCountMap(keys, rows) {
  const map = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const row of rows) {
    if (row._id in map) {
      map[row._id] = row.count;
    }
  }
  return map;
}

export async function getDashboardSummary(user) {
  const ownerId = user._id;
  const now = new Date();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const in7Days = addDays(startUtc, 7);
  const in30Days = addDays(startUtc, 30);

  const [
    oppByStatusRaw,
    oppByTypeRaw,
    appByStatusRaw,
    upcoming7Count,
    upcoming30Count,
    overdueDeadlinesCount,
    pendingRemindersCount,
    overdueRemindersCount,
    upcomingInterviewsCount,
    followUpsDueCount,
    activeWatchesCount,
    recentlyAddedOpportunities,
    recentlyUpdatedApplications,
    upcomingInterviews,
    upcomingWatches,
    upcomingExamsCount,
    upcomingExams,
  ] = await Promise.all([
    Opportunity.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Opportunity.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$opportunityType', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { owner: ownerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Opportunity.countDocuments({
      owner: ownerId,
      isArchived: false,
      status: { $nin: ACTIVE_DEADLINE_EXCLUDED_STATUSES },
      deadline: { $ne: null, $gte: now, $lte: in7Days },
    }),
    Opportunity.countDocuments({
      owner: ownerId,
      isArchived: false,
      status: { $nin: ACTIVE_DEADLINE_EXCLUDED_STATUSES },
      deadline: { $ne: null, $gte: now, $lte: in30Days },
    }),
    Opportunity.countDocuments({
      owner: ownerId,
      isArchived: false,
      status: { $nin: ACTIVE_DEADLINE_EXCLUDED_STATUSES },
      deadline: { $ne: null, $lt: now },
    }),
    Reminder.countDocuments({ owner: ownerId, status: 'PENDING' }),
    Reminder.countDocuments({ owner: ownerId, status: 'PENDING', remindAt: { $lt: now } }),
    Interview.countDocuments({
      owner: ownerId,
      status: { $in: ['SCHEDULED', 'RESCHEDULED'] },
      scheduledAt: { $gte: now, $lte: in30Days },
    }),
    Application.countDocuments({
      owner: ownerId,
      isActive: true,
      status: { $nin: ['OFFER', 'REJECTED', 'WITHDRAWN'] },
      followUpAt: { $ne: null, $lte: in7Days },
    }),
    CompanyWatch.countDocuments({ owner: ownerId, status: 'ACTIVE' }),
    Opportunity.find({ owner: ownerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title companyName opportunityType status deadline priority createdAt')
      .lean(),
    Application.find({ owner: ownerId })
      .sort({ lastUpdatedAt: -1 })
      .limit(5)
      .populate('opportunity', 'title companyName opportunityType')
      .select('status currentStage appliedAt lastUpdatedAt attemptNumber')
      .lean(),
    Interview.find({
      owner: ownerId,
      status: { $in: ['SCHEDULED', 'RESCHEDULED'] },
      scheduledAt: { $gte: now },
    })
      .sort({ scheduledAt: 1 })
      .limit(5)
      .populate({
        path: 'application',
        select: 'status opportunity',
        populate: { path: 'opportunity', select: 'title companyName' },
      })
      .lean(),
    CompanyWatch.find({
      owner: ownerId,
      status: 'ACTIVE',
    })
      .sort({ reminderDate: 1, createdAt: -1 })
      .limit(5)
      .select('companyName roleOrDepartment expectedAdDate reminderDate careersPageUrl')
      .lean(),
    Exam.countDocuments({
      owner: ownerId,
      status: { $in: ['PLANNED', 'APPLIED', 'ADMIT_CARD_OUT'] },
      examDate: { $ne: null, $gte: now },
    }),
    Exam.find({
      owner: ownerId,
      status: { $in: ['PLANNED', 'APPLIED', 'ADMIT_CARD_OUT'] },
      examDate: { $ne: null, $gte: now },
    })
      .sort({ examDate: 1 })
      .limit(5)
      .select('examName conductingBody examDate examDateIsDateOnly status registrationNumber syllabusTopics')
      .lean(),
  ]);

  const opportunitiesByStatus = toCountMap(OPPORTUNITY_STATUSES, oppByStatusRaw);
  const opportunitiesByType = toCountMap(OPPORTUNITY_TYPES, oppByTypeRaw);
  const applicationsByStatus = toCountMap(APPLICATION_STATUSES, appByStatusRaw);

  const totalSavedOpportunities = Object.values(opportunitiesByStatus).reduce((a, b) => a + b, 0);
  const totalApplications = Object.values(applicationsByStatus).reduce((a, b) => a + b, 0);

  return {
    timezone: user.timezone,
    counts: {
      totalSavedOpportunities,
      totalApplications,
      upcomingDeadlinesNext7Days: upcoming7Count,
      upcomingDeadlinesNext30Days: upcoming30Count,
      overdueDeadlines: overdueDeadlinesCount,
      pendingReminders: pendingRemindersCount,
      overdueReminders: overdueRemindersCount,
      upcomingInterviews: upcomingInterviewsCount,
      followUpsDue: followUpsDueCount,
      activeCompanyWatches: activeWatchesCount,
      upcomingExams: upcomingExamsCount,
    },
    opportunitiesByStatus,
    opportunitiesByType,
    applicationsByStatus,
    recentlyAddedOpportunities,
    recentlyUpdatedApplications,
    upcomingInterviews,
    upcomingWatches,
    upcomingExams,
  };
}

