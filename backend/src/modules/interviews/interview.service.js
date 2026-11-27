import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta } from '../../utils/ApiResponse.js';
import { addDays, getTimezoneDayBounds, parseDeadlineInput } from '../../utils/date.js';
import { parsePagination, parseSort } from '../../utils/pagination.js';
import { Application } from '../applications/application.model.js';
import { Interview } from './interview.model.js';

const SORT_ALLOWLIST = ['scheduledAt', 'createdAt', 'status'];

const APPLICATION_POPULATE = {
  path: 'application',
  select: 'status currentStage opportunity',
  populate: {
    path: 'opportunity',
    select: 'title companyName',
  },
};

export async function createInterview(user, payload) {
  const application = await Application.findOne({
    _id: payload.application,
    owner: user._id,
  });

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  const interview = await Interview.create({
    ...payload,
    owner: user._id,
    scheduledAt: new Date(payload.scheduledAt),
    timezone: payload.timezone || user.timezone,
  });

  await interview.populate(APPLICATION_POPULATE);
  return interview;
}

export async function listInterviews(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, SORT_ALLOWLIST, 'scheduledAt', 'asc');

  const filter = { owner: user._id };
  if (query.application) filter.application = query.application;
  if (query.status) filter.status = query.status;
  if (query.interviewType) filter.interviewType = query.interviewType;

  if (query.scheduledFrom || query.scheduledTo) {
    filter.scheduledAt = {};
    if (query.scheduledFrom) filter.scheduledAt.$gte = new Date(query.scheduledFrom);
    if (query.scheduledTo) {
      filter.scheduledAt.$lte = parseDeadlineInput(query.scheduledTo, user.timezone).date;
    }
  }

  const [items, total] = await Promise.all([
    Interview.find(filter)
      .populate(APPLICATION_POPULATE)
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Interview.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getInterviewById(user, id) {
  const interview = await Interview.findOne({ _id: id, owner: user._id }).populate(
    APPLICATION_POPULATE
  );
  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }
  return interview;
}

export async function updateInterview(user, id, payload) {
  const updates = { ...payload };
  if (payload.scheduledAt !== undefined) {
    updates.scheduledAt = new Date(payload.scheduledAt);
  }

  const interview = await Interview.findOneAndUpdate(
    { _id: id, owner: user._id },
    { $set: updates },
    { new: true, runValidators: true }
  ).populate(APPLICATION_POPULATE);

  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  return interview;
}

export async function deleteInterview(user, id) {
  const deleted = await Interview.findOneAndDelete({ _id: id, owner: user._id });
  if (!deleted) {
    throw new ApiError(404, 'Interview not found');
  }
}

export async function getUpcomingInterviews(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const days = query.days ? Number(query.days) : 30;
  const now = new Date();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const upperBound = addDays(startUtc, days);

  const filter = {
    owner: user._id,
    status: { $in: ['SCHEDULED', 'RESCHEDULED'] },
    scheduledAt: { $gte: now, $lte: upperBound },
  };

  const [items, total] = await Promise.all([
    Interview.find(filter)
      .populate(APPLICATION_POPULATE)
      .sort({ scheduledAt: 1 })
      .skip(skip)
      .limit(limit),
    Interview.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

