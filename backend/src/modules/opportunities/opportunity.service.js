import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta } from '../../utils/ApiResponse.js';
import { addDays, formatDateInTimezone, getTimezoneDayBounds, parseDeadlineInput } from '../../utils/date.js';
import { escapeRegex, parsePagination, parseSort } from '../../utils/pagination.js';
import { buildOpportunityDedupeKey, Opportunity } from './opportunity.model.js';

const SORT_ALLOWLIST = ['deadline', 'createdAt', 'updatedAt', 'priority', 'companyName'];
const ACTIVE_DEADLINE_EXCLUDED_STATUSES = ['APPLIED', 'CLOSED', 'NOT_INTERESTED', 'ARCHIVED'];

function normalizeDatesForPayload(payload, timeZone) {
  const normalized = { ...payload };

  if (payload.deadline !== undefined) {
    const parsed = parseDeadlineInput(payload.deadline, timeZone);
    normalized.deadline = parsed.date;
    normalized.deadlineIsDateOnly = parsed.isDateOnly;
  }

  for (const field of ['advertisementDate', 'expectedStartDate', 'nextActionAt']) {
    if (payload[field] !== undefined) {
      normalized[field] = payload[field] ? new Date(payload[field]) : null;
    }
  }

  return normalized;
}

function attachFormattedDeadline(doc, timeZone) {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  obj.deadlineLocalDate = obj.deadline ? formatDateInTimezone(obj.deadline, timeZone) : null;
  return obj;
}

export async function createOpportunity(user, payload) {
  const data = normalizeDatesForPayload(payload, user.timezone);
  const dedupeKey = buildOpportunityDedupeKey(data);

  const existing = await Opportunity.findOne({ owner: user._id, dedupeKey });
  if (existing) {
    throw new ApiError(
      409,
      'A matching opportunity with the same company, title, and source URL already exists'
    );
  }

  const opportunity = await Opportunity.create({
    ...data,
    owner: user._id,
    status: data.status || 'SAVED',
    dedupeKey,
  });

  return attachFormattedDeadline(opportunity, user.timezone);
}

export async function listOpportunities(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, SORT_ALLOWLIST, 'createdAt', 'desc');

  const filter = { owner: user._id };

  if (query.status) filter.status = query.status;
  if (query.opportunityType) filter.opportunityType = query.opportunityType;
  if (query.workMode) filter.workMode = query.workMode;
  if (query.priority) filter.priority = query.priority;

  if (query.isBookmarked !== undefined) {
    filter.isBookmarked = query.isBookmarked === 'true';
  }
  if (query.isArchived !== undefined) {
    filter.isArchived = query.isArchived === 'true';
  }
  if (query.location) {
    filter.location = new RegExp(escapeRegex(query.location), 'i');
  }
  if (query.companyName) {
    filter.companyName = new RegExp(escapeRegex(query.companyName), 'i');
  }
  if (query.sourceName) {
    filter.sourceName = new RegExp(escapeRegex(query.sourceName), 'i');
  }

  if (query.deadlineFrom || query.deadlineTo) {
    filter.deadline = {};
    if (query.deadlineFrom) {
      filter.deadline.$gte = new Date(query.deadlineFrom);
    }
    if (query.deadlineTo) {
      const parsedTo = parseDeadlineInput(query.deadlineTo, user.timezone);
      filter.deadline.$lte = parsedTo.date;
    }
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { title: regex },
      { companyName: regex },
      { description: regex },
      { tags: regex },
    ];
  }

  const [items, total] = await Promise.all([
    Opportunity.find(filter).sort(sort).skip(skip).limit(limit),
    Opportunity.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => attachFormattedDeadline(item, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getOpportunityById(user, id) {
  const opportunity = await Opportunity.findOne({ _id: id, owner: user._id });
  if (!opportunity) {
    throw new ApiError(404, 'Opportunity not found');
  }
  return attachFormattedDeadline(opportunity, user.timezone);
}

export async function updateOpportunity(user, id, payload) {
  const existing = await Opportunity.findOne({ _id: id, owner: user._id }).select('+dedupeKey');
  if (!existing) {
    throw new ApiError(404, 'Opportunity not found');
  }

  const data = normalizeDatesForPayload(payload, user.timezone);
  const nextDedupeKey = buildOpportunityDedupeKey({
    companyName: data.companyName ?? existing.companyName,
    title: data.title ?? existing.title,
    sourceUrl: data.sourceUrl !== undefined ? data.sourceUrl : existing.sourceUrl,
  });

  if (nextDedupeKey !== existing.dedupeKey) {
    const conflict = await Opportunity.findOne({
      owner: user._id,
      dedupeKey: nextDedupeKey,
      _id: { $ne: existing._id },
    });
    if (conflict) {
      throw new ApiError(
        409,
        'Another opportunity with the same company, title, and source URL already exists'
      );
    }
  }

  Object.assign(existing, data, { dedupeKey: nextDedupeKey });
  await existing.save();

  return attachFormattedDeadline(existing, user.timezone);
}

export async function deleteOpportunity(user, id) {
  const deleted = await Opportunity.findOneAndDelete({ _id: id, owner: user._id });
  if (!deleted) {
    throw new ApiError(404, 'Opportunity not found');
  }
}

export async function updateOpportunityStatus(user, id, status) {
  const opportunity = await Opportunity.findOneAndUpdate(
    { _id: id, owner: user._id },
    {
      $set: {
        status,
        isArchived: status === 'ARCHIVED',
      },
    },
    { new: true, runValidators: true }
  );

  if (!opportunity) {
    throw new ApiError(404, 'Opportunity not found');
  }

  return attachFormattedDeadline(opportunity, user.timezone);
}

export async function toggleBookmark(user, id, explicitValue) {
  const opportunity = await Opportunity.findOne({ _id: id, owner: user._id });
  if (!opportunity) {
    throw new ApiError(404, 'Opportunity not found');
  }

  opportunity.isBookmarked =
    explicitValue !== undefined ? explicitValue : !opportunity.isBookmarked;
  await opportunity.save();

  return attachFormattedDeadline(opportunity, user.timezone);
}

export async function getUpcomingDeadlines(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const days = query.days ? Number(query.days) : 14;
  const now = new Date();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const upperBound = addDays(startUtc, days);

  const filter = {
    owner: user._id,
    isArchived: false,
    status: { $nin: ACTIVE_DEADLINE_EXCLUDED_STATUSES },
    deadline: { $ne: null, $gte: now, $lte: upperBound },
  };

  const [items, total] = await Promise.all([
    Opportunity.find(filter).sort({ deadline: 1 }).skip(skip).limit(limit),
    Opportunity.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => attachFormattedDeadline(item, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getOverdueDeadlines(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const now = new Date();

  const filter = {
    owner: user._id,
    isArchived: false,
    status: { $nin: ACTIVE_DEADLINE_EXCLUDED_STATUSES },
    deadline: { $ne: null, $lt: now },
  };

  const [items, total] = await Promise.all([
    Opportunity.find(filter).sort({ deadline: 1 }).skip(skip).limit(limit),
    Opportunity.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => attachFormattedDeadline(item, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

