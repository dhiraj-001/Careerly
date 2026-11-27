import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta } from '../../utils/ApiResponse.js';
import { parseDeadlineInput } from '../../utils/date.js';
import { escapeRegex, parsePagination, parseSort } from '../../utils/pagination.js';
import { Opportunity } from '../opportunities/opportunity.model.js';
import { Application, APPLICATION_STATUSES } from './application.model.js';

const SORT_ALLOWLIST = ['appliedAt', 'lastUpdatedAt', 'createdAt', 'followUpAt', 'status'];

const OPPORTUNITY_POPULATE_FIELDS =
  'title companyName opportunityType workMode location deadline status applicationUrl';

export async function createApplication(user, payload) {
  const opportunity = await Opportunity.findOne({
    _id: payload.opportunity,
    owner: user._id,
  });

  if (!opportunity) {
    throw new ApiError(404, 'Opportunity not found');
  }

  const existingActive = await Application.findOne({
    owner: user._id,
    opportunity: opportunity._id,
    isActive: true,
  });

  if (existingActive) {
    throw new ApiError(
      409,
      'An active application already exists for this opportunity. Use the reapply endpoint to submit a new attempt.'
    );
  }

  const appliedAt = payload.appliedAt ? new Date(payload.appliedAt) : new Date();
  const initialStatus = payload.status || 'APPLIED';

  const application = await Application.create({
    owner: user._id,
    opportunity: opportunity._id,
    appliedAt,
    status: initialStatus,
    applicationMethod: payload.applicationMethod ?? null,
    applicationReference: payload.applicationReference ?? null,
    resumeVersion: payload.resumeVersion ?? null,
    coverLetterUsed: payload.coverLetterUsed ?? false,
    contactPerson: payload.contactPerson,
    currentStage: payload.currentStage ?? null,
    followUpAt: payload.followUpAt ? new Date(payload.followUpAt) : null,
    lastUpdatedAt: new Date(),
    outcomeNotes: payload.outcomeNotes ?? null,
    attemptNumber: 1,
    isActive: true,
    statusHistory: [
      {
        status: initialStatus,
        stage: payload.currentStage ?? null,
        note: payload.note || 'Application submitted',
        changedAt: appliedAt,
      },
    ],
  });

  if (opportunity.status !== 'APPLIED') {
    opportunity.status = 'APPLIED';
    await opportunity.save();
  }

  await application.populate('opportunity', OPPORTUNITY_POPULATE_FIELDS);
  return application;
}

export async function listApplications(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, SORT_ALLOWLIST, 'appliedAt', 'desc');

  const filter = { owner: user._id };

  if (query.status) filter.status = query.status;
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true';
  }

  if (query.appliedFrom || query.appliedTo) {
    filter.appliedAt = {};
    if (query.appliedFrom) filter.appliedAt.$gte = new Date(query.appliedFrom);
    if (query.appliedTo) {
      filter.appliedAt.$lte = parseDeadlineInput(query.appliedTo, user.timezone).date;
    }
  }

  if (query.followUpFrom || query.followUpTo) {
    filter.followUpAt = {};
    if (query.followUpFrom) filter.followUpAt.$gte = new Date(query.followUpFrom);
    if (query.followUpTo) {
      filter.followUpAt.$lte = parseDeadlineInput(query.followUpTo, user.timezone).date;
    }
  }

  // Filter by Opportunity attributes (companyName, opportunityType, or keyword search)
  if (query.companyName || query.opportunityType || query.search) {
    const oppFilter = { owner: user._id };
    if (query.companyName) {
      oppFilter.companyName = new RegExp(escapeRegex(query.companyName), 'i');
    }
    if (query.opportunityType) {
      oppFilter.opportunityType = query.opportunityType;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      oppFilter.$or = [{ title: regex }, { companyName: regex }];
    }

    const matchingOpps = await Opportunity.find(oppFilter).select('_id').lean();
    const oppIds = matchingOpps.map((o) => o._id);

    if (query.search && !query.companyName && !query.opportunityType) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [
        { opportunity: { $in: oppIds } },
        { currentStage: regex },
        { outcomeNotes: regex },
        { applicationReference: regex },
      ];
    } else {
      filter.opportunity = { $in: oppIds };
    }
  }

  const [items, total] = await Promise.all([
    Application.find(filter)
      .populate('opportunity', OPPORTUNITY_POPULATE_FIELDS)
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getApplicationById(user, id) {
  const application = await Application.findOne({ _id: id, owner: user._id }).populate(
    'opportunity',
    OPPORTUNITY_POPULATE_FIELDS
  );

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  return application;
}

export async function updateApplication(user, id, payload) {
  const application = await Application.findOne({ _id: id, owner: user._id });
  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  const updates = { ...payload, lastUpdatedAt: new Date() };
  if (payload.appliedAt !== undefined) {
    updates.appliedAt = new Date(payload.appliedAt);
  }
  if (payload.followUpAt !== undefined) {
    updates.followUpAt = payload.followUpAt ? new Date(payload.followUpAt) : null;
  }

  if (payload.status && payload.status !== application.status) {
    application.statusHistory.push({
      status: payload.status,
      stage: payload.currentStage ?? application.currentStage,
      note: 'Status updated via application edit',
      changedAt: new Date(),
    });
  }

  Object.assign(application, updates);
  await application.save();
  await application.populate('opportunity', OPPORTUNITY_POPULATE_FIELDS);

  return application;
}

export async function updateApplicationStatus(user, id, { status, currentStage, note, outcomeNotes }) {
  const application = await Application.findOne({ _id: id, owner: user._id });
  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  const now = new Date();
  application.status = status;
  if (currentStage !== undefined) application.currentStage = currentStage;
  if (outcomeNotes !== undefined) application.outcomeNotes = outcomeNotes;
  application.lastUpdatedAt = now;

  application.statusHistory.push({
    status,
    stage: currentStage !== undefined ? currentStage : application.currentStage,
    note: note || null,
    changedAt: now,
  });

  await application.save();
  await application.populate('opportunity', OPPORTUNITY_POPULATE_FIELDS);

  return application;
}

export async function reapplyApplication(user, id, payload) {
  const previous = await Application.findOne({ _id: id, owner: user._id });
  if (!previous) {
    throw new ApiError(404, 'Application not found');
  }

  const opportunity = await Opportunity.findOne({
    _id: previous.opportunity,
    owner: user._id,
  });
  if (!opportunity) {
    throw new ApiError(404, 'Linked opportunity no longer exists');
  }

  // Deactivate any currently active application for this opportunity while keeping history intact
  await Application.updateMany(
    { owner: user._id, opportunity: opportunity._id, isActive: true },
    { $set: { isActive: false, lastUpdatedAt: new Date() } }
  );

  const highestAttempt = await Application.findOne({
    owner: user._id,
    opportunity: opportunity._id,
  })
    .sort({ attemptNumber: -1 })
    .select('attemptNumber')
    .lean();

  const appliedAt = payload.appliedAt ? new Date(payload.appliedAt) : new Date();
  const nextAttempt = (highestAttempt?.attemptNumber || previous.attemptNumber || 1) + 1;

  const newApplication = await Application.create({
    owner: user._id,
    opportunity: opportunity._id,
    appliedAt,
    status: 'APPLIED',
    applicationMethod: payload.applicationMethod ?? previous.applicationMethod,
    applicationReference: payload.applicationReference ?? null,
    resumeVersion: payload.resumeVersion ?? previous.resumeVersion,
    coverLetterUsed: payload.coverLetterUsed ?? previous.coverLetterUsed,
    contactPerson: previous.contactPerson,
    currentStage: payload.currentStage ?? null,
    followUpAt: payload.followUpAt ? new Date(payload.followUpAt) : null,
    lastUpdatedAt: new Date(),
    attemptNumber: nextAttempt,
    isActive: true,
    reappliedFrom: previous._id,
    statusHistory: [
      {
        status: 'APPLIED',
        stage: payload.currentStage ?? null,
        note: payload.note || `Reapplication attempt #${nextAttempt}`,
        changedAt: appliedAt,
      },
    ],
  });

  if (opportunity.status !== 'APPLIED') {
    opportunity.status = 'APPLIED';
    await opportunity.save();
  }

  await newApplication.populate('opportunity', OPPORTUNITY_POPULATE_FIELDS);
  return newApplication;
}

export async function deleteApplication(user, id) {
  const deleted = await Application.findOneAndDelete({ _id: id, owner: user._id });
  if (!deleted) {
    throw new ApiError(404, 'Application not found');
  }
  // Intentionally do NOT delete the linked Opportunity
}

export async function getApplicationStatistics(user) {
  const [byStatusRaw, totalCount, activeCount] = await Promise.all([
    Application.aggregate([
      { $match: { owner: user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.countDocuments({ owner: user._id }),
    Application.countDocuments({ owner: user._id, isActive: true }),
  ]);

  const byStatus = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0]));
  for (const row of byStatusRaw) {
    byStatus[row._id] = row.count;
  }

  const reachedInterviewOrOffer =
    byStatus.INTERVIEW + byStatus.OFFER;
  const interviewConversionRate =
    totalCount > 0 ? Number(((reachedInterviewOrOffer / totalCount) * 100).toFixed(2)) : 0;
  const offerRate =
    totalCount > 0 ? Number(((byStatus.OFFER / totalCount) * 100).toFixed(2)) : 0;

  return {
    totalApplications: totalCount,
    activeApplications: activeCount,
    byStatus,
    metrics: {
      interviewConversionRatePercent: interviewConversionRate,
      offerRatePercent: offerRate,
    },
  };
}

