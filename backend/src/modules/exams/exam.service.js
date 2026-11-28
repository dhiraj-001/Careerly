import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta } from '../../utils/ApiResponse.js';
import { addDays, formatDateInTimezone, getTimezoneDayBounds, parseDeadlineInput } from '../../utils/date.js';
import { escapeRegex, parsePagination, parseSort } from '../../utils/pagination.js';
import { Application } from '../applications/application.model.js';
import { Opportunity } from '../opportunities/opportunity.model.js';
import { Exam } from './exam.model.js';

const SORT_ALLOWLIST = ['examDate', 'appliedAt', 'createdAt', 'examName'];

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

function normalizeExamDates(payload, timeZone) {
  const normalized = { ...payload };

  if (payload.examDate !== undefined) {
    const parsed = parseDeadlineInput(payload.examDate, timeZone);
    normalized.examDate = parsed.date;
    normalized.examDateIsDateOnly = parsed.isDateOnly;
  }
  if (payload.applicationDeadline !== undefined) {
    normalized.applicationDeadline = payload.applicationDeadline
      ? parseDeadlineInput(payload.applicationDeadline, timeZone).date
      : null;
  }
  if (payload.appliedAt !== undefined) {
    normalized.appliedAt = payload.appliedAt ? new Date(payload.appliedAt) : null;
  }

  return normalized;
}

function formatExam(doc, timeZone) {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  obj.examLocalDate = obj.examDate ? formatDateInTimezone(obj.examDate, timeZone) : null;
  return obj;
}

export async function createExam(user, payload) {
  await verifyLinkedEntities(user._id, payload);
  const data = normalizeExamDates(payload, user.timezone);

  const exam = await Exam.create({
    ...data,
    owner: user._id,
    status: data.status || 'APPLIED',
    appliedAt: data.appliedAt ?? (data.status === 'PLANNED' ? null : new Date()),
  });

  return formatExam(exam, user.timezone);
}

export async function listExams(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, SORT_ALLOWLIST, 'examDate', 'asc');

  const filter = { owner: user._id };
  if (query.status) filter.status = query.status;
  if (query.upcomingOnly === 'true') {
    filter.examDate = { $ne: null, $gte: new Date() };
  }
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { examName: regex },
      { conductingBody: regex },
      { syllabusTopics: regex },
      { preparationNotes: regex },
      { registrationNumber: regex },
    ];
  }

  const [items, total] = await Promise.all([
    Exam.find(filter).sort(sort).skip(skip).limit(limit),
    Exam.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => formatExam(item, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getUpcomingExams(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const days = query.days ? Number(query.days) : 90;
  const now = new Date();
  const { startUtc } = getTimezoneDayBounds(now, user.timezone);
  const upperBound = addDays(startUtc, days);

  const filter = {
    owner: user._id,
    status: { $in: ['PLANNED', 'APPLIED', 'ADMIT_CARD_OUT'] },
    examDate: { $ne: null, $gte: now, $lte: upperBound },
  };

  const [items, total] = await Promise.all([
    Exam.find(filter).sort({ examDate: 1 }).skip(skip).limit(limit),
    Exam.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => formatExam(item, user.timezone)),
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getExamById(user, id) {
  const exam = await Exam.findOne({ _id: id, owner: user._id });
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }
  return formatExam(exam, user.timezone);
}

export async function updateExam(user, id, payload) {
  await verifyLinkedEntities(user._id, payload);
  const data = normalizeExamDates(payload, user.timezone);

  const exam = await Exam.findOneAndUpdate(
    { _id: id, owner: user._id },
    { $set: data },
    { new: true, runValidators: true }
  );

  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }

  return formatExam(exam, user.timezone);
}

export async function deleteExam(user, id) {
  const deleted = await Exam.findOneAndDelete({ _id: id, owner: user._id });
  if (!deleted) {
    throw new ApiError(404, 'Exam not found');
  }
}

