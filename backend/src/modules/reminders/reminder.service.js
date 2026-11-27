import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta } from '../../utils/ApiResponse.js';
import { addDays, formatDateInTimezone, getTimezoneDayBounds, parseDeadlineInput } from '../../utils/date.js';
import { parsePagination, parseSort } from '../../utils/pagination.js';
import { Application } from '../applications/application.model.js';
import { Opportunity } from '../opportunities/opportunity.model.js';
import { Reminder } from './reminder.model.js';

const SORT_ALLOWLIST = ['remindAt', 'priority', 'createdAt', 'updatedAt'];

async function verifyLinkedEntities(userId, { opportunity, application }) {
  if (opportunity) {
    const opp = await Opportunity.findOne({ _id: opportunity, owner: userId }).select('_id').lean();
    if (!opp) {
      throw new ApiError(404, 'Linked opportunity not found');
    }
  }
  if (application) {
    const app = await Application.findOne({ _id: application, owner: userId }).select('_id').lean();
    if (!app) {
      throw new ApiError(404, 'Linked application not found');
    }
  }
}

function formatReminder(doc, timeZone) {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  obj.remindAtLocalDate = obj.remindAt ? formatDateInTimezone(obj.remindAt, timeZone) : null;
  obj.isOverdue = obj.status === 'PENDING' && Boolean(obj.remindAt) && new Date(obj.remindAt) < new Date();
  return obj;
}

export async function createReminder(user, payload) {
  await verifyLinkedEntities(user._id, payload);

  const parsed = parseDeadlineInput(payload.remindAt, user.timezone);
  const reminder = await Reminder.create({
    ...payload,
    owner: user._id,
    remindAt: parsed.date,
    remindAtIsDateOnly: parsed.isDateOnly,
    status: 'PENDING',
    notificationStatus: 'NOT_CONFIGURED',
  });

  await reminder.populate([
    { path: 'opportunity', select: 'title companyName status deadline' },
    { path: 'application', select: 'status appliedAt currentStage' },
  ]);

  return formatReminder(reminder, user.timezone);
}

export async function listReminders(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, SORT_ALLOWLIST, 'remindAt', 'asc');

  const filter = { owner: user._id };

  if (query.status) filter.status = query.status;
  if (query.type) filter.type = query.type;
  if (query.priority) filter.priority = query.priority;
  if (query.opportunity) filter.opportunity = query.opportunity;
  if (query.application) filter.application = query.application;

  if (query.remindFrom || query.remindTo) {
    filter.remindAt = {};
    if (query.remindFrom) filter.remindAt.$gte = new Date(query.remindFrom);
    if (query.remindTo) {
      filter.remindAt.$lte = parseDeadlineInput(query.remindTo, user.timezone).date;
    }
  }

  const [items, total] = await Promise.all([
    Reminder.find(filter)
      .populate('opportunity', 'title companyName status deadline')
      .populate('application', 'status appliedAt currentStage')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Reminder.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => formatReminder(item, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getReminderById(user, id) {
  const reminder = await Reminder.findOne({ _id: id, owner: user._id })
    .populate('opportunity', 'title companyName status deadline')
    .populate('application', 'status appliedAt currentStage');

  if (!reminder) {
    throw new ApiError(404, 'Reminder not found');
  }

  return formatReminder(reminder, user.timezone);
}

export async function updateReminder(user, id, payload) {
  const reminder = await Reminder.findOne({ _id: id, owner: user._id });
  if (!reminder) {
    throw new ApiError(404, 'Reminder not found');
  }

  await verifyLinkedEntities(user._id, payload);

  const updates = { ...payload };
  if (payload.remindAt !== undefined) {
    const parsed = parseDeadlineInput(payload.remindAt, user.timezone);
    updates.remindAt = parsed.date;
    updates.remindAtIsDateOnly = parsed.isDateOnly;
  }

  Object.assign(reminder, updates);
  await reminder.save();
  await reminder.populate([
    { path: 'opportunity', select: 'title companyName status deadline' },
    { path: 'application', select: 'status appliedAt currentStage' },
  ]);

  return formatReminder(reminder, user.timezone);
}

export async function deleteReminder(user, id) {
  const deleted = await Reminder.findOneAndDelete({ _id: id, owner: user._id });
  if (!deleted) {
    throw new ApiError(404, 'Reminder not found');
  }
}

export async function completeReminder(user, id) {
  const reminder = await Reminder.findOneAndUpdate(
    { _id: id, owner: user._id },
    {
      $set: {
        status: 'COMPLETED',
        completedAt: new Date(),
        dismissedAt: null,
      },
    },
    { new: true }
  );

  if (!reminder) {
    throw new ApiError(404, 'Reminder not found');
  }

  return formatReminder(reminder, user.timezone);
}

export async function dismissReminder(user, id) {
  const reminder = await Reminder.findOneAndUpdate(
    { _id: id, owner: user._id },
    {
      $set: {
        status: 'DISMISSED',
        dismissedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!reminder) {
    throw new ApiError(404, 'Reminder not found');
  }

  return formatReminder(reminder, user.timezone);
}

export async function getUpcomingReminders(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const days = query.days ? Number(query.days) : 14;
  const now = new Date();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const upperBound = addDays(startUtc, days);

  const filter = {
    owner: user._id,
    status: 'PENDING',
    remindAt: { $gte: now, $lte: upperBound },
  };

  const [items, total] = await Promise.all([
    Reminder.find(filter)
      .populate('opportunity', 'title companyName status deadline')
      .populate('application', 'status appliedAt currentStage')
      .sort({ remindAt: 1 })
      .skip(skip)
      .limit(limit),
    Reminder.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => formatReminder(item, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getOverdueReminders(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const now = new Date();

  const filter = {
    owner: user._id,
    status: 'PENDING',
    remindAt: { $lt: now },
  };

  const [items, total] = await Promise.all([
    Reminder.find(filter)
      .populate('opportunity', 'title companyName status deadline')
      .populate('application', 'status appliedAt currentStage')
      .sort({ remindAt: 1 })
      .skip(skip)
      .limit(limit),
    Reminder.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => formatReminder(item, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

