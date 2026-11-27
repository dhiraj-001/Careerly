import mongoose from 'mongoose';

export const OPPORTUNITY_TYPES = ['JOB', 'INTERNSHIP', 'APPRENTICESHIP', 'FELLOWSHIP', 'OTHER'];
export const WORK_MODES = ['REMOTE', 'HYBRID', 'ONSITE', 'NOT_SPECIFIED'];
export const EMPLOYMENT_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'NOT_SPECIFIED'];
export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
export const OPPORTUNITY_STATUSES = [
  'SAVED',
  'PLANNED',
  'READY_TO_APPLY',
  'APPLIED',
  'CLOSED',
  'NOT_INTERESTED',
  'ARCHIVED',
];

const salarySchema = new mongoose.Schema(
  {
    minimum: { type: Number, min: 0, default: null },
    maximum: { type: Number, min: 0, default: null },
    currency: { type: String, trim: true, maxlength: 10, default: 'INR' },
    period: {
      type: String,
      enum: ['HOURLY', 'MONTHLY', 'YEARLY', 'STIPEND', 'OTHER'],
      default: 'YEARLY',
    },
    displayText: { type: String, trim: true, maxlength: 120, default: null },
  },
  { _id: false }
);

const opportunitySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Opportunity title is required'],
      trim: true,
      maxlength: 200,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 15000,
      default: null,
    },
    opportunityType: {
      type: String,
      enum: OPPORTUNITY_TYPES,
      default: 'JOB',
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'NOT_SPECIFIED',
    },
    employmentType: {
      type: String,
      enum: EMPLOYMENT_TYPES,
      default: 'NOT_SPECIFIED',
    },
    location: {
      type: String,
      trim: true,
      maxlength: 160,
      default: null,
    },
    sourceName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    sourceUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
    applicationUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
    advertisementDate: {
      type: Date,
      default: null,
    },
    deadline: {
      type: Date,
      default: null,
    },
    deadlineIsDateOnly: {
      type: Boolean,
      default: false,
    },
    expectedStartDate: {
      type: Date,
      default: null,
    },
    salary: {
      type: salarySchema,
      default: undefined,
    },
    eligibility: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: null,
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    tags: {
      type: [String],
      default: [],
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: OPPORTUNITY_STATUSES,
      default: 'SAVED',
    },
    nextAction: {
      type: String,
      trim: true,
      maxlength: 300,
      default: null,
    },
    nextActionAt: {
      type: Date,
      default: null,
    },
    isBookmarked: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: null,
    },
    dedupeKey: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.dedupeKey;
        return ret;
      },
    },
  }
);

opportunitySchema.index({ owner: 1, status: 1, deadline: 1 });
opportunitySchema.index({ owner: 1, companyName: 1 });
opportunitySchema.index({ owner: 1, opportunityType: 1 });
opportunitySchema.index({ owner: 1, createdAt: -1 });
opportunitySchema.index({ owner: 1, isArchived: 1, isBookmarked: 1 });
opportunitySchema.index(
  { owner: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } }
);

export function buildOpportunityDedupeKey({ companyName, title, sourceUrl }) {
  const normCompany = String(companyName || '').trim().toLowerCase();
  const normTitle = String(title || '').trim().toLowerCase();
  const normUrl = String(sourceUrl || '').trim().toLowerCase();
  return `${normCompany}|${normTitle}|${normUrl}`;
}

export const Opportunity = mongoose.model('Opportunity', opportunitySchema);

