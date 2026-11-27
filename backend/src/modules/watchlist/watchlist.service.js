import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta } from '../../utils/ApiResponse.js';
import { parseDeadlineInput } from '../../utils/date.js';
import { escapeRegex, parsePagination, parseSort } from '../../utils/pagination.js';
import { Opportunity } from '../opportunities/opportunity.model.js';
import { CompanyWatch } from './watchlist.model.js';

const SORT_ALLOWLIST = ['reminderDate', 'expectedAdDate', 'companyName', 'createdAt'];

function normalizeWatchDates(payload, timeZone) {
  const normalized = { ...payload };
  for (const field of [
    'expectedAdDate',
    'expectedAdRangeStart',
    'expectedAdRangeEnd',
    'reminderDate',
  ]) {
    if (payload[field] !== undefined) {
      normalized[field] = payload[field]
        ? parseDeadlineInput(payload[field], timeZone).date
        : null;
    }
  }
  return normalized;
}

export async function createWatch(user, payload) {
  const data = normalizeWatchDates(payload, user.timezone);
  return CompanyWatch.create({
    ...data,
    owner: user._id,
    status: data.status || 'ACTIVE',
  });
}

export async function listWatches(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, SORT_ALLOWLIST, 'createdAt', 'desc');

  const filter = { owner: user._id };

  if (query.status) filter.status = query.status;
  if (query.companyName) {
    filter.companyName = new RegExp(escapeRegex(query.companyName), 'i');
  }
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { companyName: regex },
      { roleOrDepartment: regex },
      { source: regex },
      { notes: regex },
    ];
  }
  if (query.reminderFrom || query.reminderTo) {
    filter.reminderDate = {};
    if (query.reminderFrom) filter.reminderDate.$gte = new Date(query.reminderFrom);
    if (query.reminderTo) {
      filter.reminderDate.$lte = parseDeadlineInput(query.reminderTo, user.timezone).date;
    }
  }

  const [items, total] = await Promise.all([
    CompanyWatch.find(filter)
      .populate('convertedOpportunity', 'title companyName status')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    CompanyWatch.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getWatchById(user, id) {
  const watch = await CompanyWatch.findOne({ _id: id, owner: user._id }).populate(
    'convertedOpportunity',
    'title companyName status'
  );
  if (!watch) {
    throw new ApiError(404, 'Company watch record not found');
  }
  return watch;
}

export async function updateWatch(user, id, payload) {
  if (payload.convertedOpportunity) {
    const opp = await Opportunity.findOne({
      _id: payload.convertedOpportunity,
      owner: user._id,
    })
      .select('_id')
      .lean();
    if (!opp) {
      throw new ApiError(404, 'Converted opportunity not found');
    }
  }

  const data = normalizeWatchDates(payload, user.timezone);
  const watch = await CompanyWatch.findOneAndUpdate(
    { _id: id, owner: user._id },
    { $set: data },
    { new: true, runValidators: true }
  ).populate('convertedOpportunity', 'title companyName status');

  if (!watch) {
    throw new ApiError(404, 'Company watch record not found');
  }

  return watch;
}

export async function deleteWatch(user, id) {
  const deleted = await CompanyWatch.findOneAndDelete({ _id: id, owner: user._id });
  if (!deleted) {
    throw new ApiError(404, 'Company watch record not found');
  }
}

export async function markWatchChecked(user, id, { notes, convertedOpportunity } = {}) {
  if (convertedOpportunity) {
    const opp = await Opportunity.findOne({
      _id: convertedOpportunity,
      owner: user._id,
    })
      .select('_id')
      .lean();
    if (!opp) {
      throw new ApiError(404, 'Converted opportunity not found');
    }
  }

  const updateFields = {
    status: 'CHECKED',
    checkedAt: new Date(),
  };
  if (notes !== undefined) updateFields.notes = notes;
  if (convertedOpportunity !== undefined) updateFields.convertedOpportunity = convertedOpportunity;

  const watch = await CompanyWatch.findOneAndUpdate(
    { _id: id, owner: user._id },
    { $set: updateFields },
    { new: true, runValidators: true }
  ).populate('convertedOpportunity', 'title companyName status');

  if (!watch) {
    throw new ApiError(404, 'Company watch record not found');
  }

  return watch;
}

