import mongoose from 'mongoose';

export const APPLICATION_STATUSES = [
  'APPLIED',
  'ASSESSMENT',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
  'WITHDRAWN',
  'NO_RESPONSE',
];

const contactPersonSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 120, default: null },
    role: { type: String, trim: true, maxlength: 120, default: null },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: null },
    phone: { type: String, trim: true, maxlength: 30, default: null },
    profileUrl: { type: String, trim: true, maxlength: 500, default: null },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      required: true,
    },
    stage: { type: String, trim: true, maxlength: 120, default: null },
    note: { type: String, trim: true, maxlength: 1000, default: null },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    opportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Opportunity',
      required: true,
      index: true,
    },
    appliedAt: {
      type: Date,
      required: [true, 'appliedAt is required'],
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'APPLIED',
    },
    applicationMethod: {
      type: String,
      trim: true,
      maxlength: 80,
      default: null,
    },
    applicationReference: {
      type: String,
      trim: true,
      maxlength: 160,
      default: null,
    },
    resumeVersion: {
      type: String,
      trim: true,
      maxlength: 160,
      default: null,
    },
    coverLetterUsed: {
      type: Boolean,
      default: false,
    },
    contactPerson: {
      type: contactPersonSchema,
      default: undefined,
    },
    currentStage: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    followUpAt: {
      type: Date,
      default: null,
    },
    lastUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    outcomeNotes: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: null,
    },
    attemptNumber: {
      type: Number,
      min: 1,
      default: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    reappliedFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

applicationSchema.index({ owner: 1, status: 1, appliedAt: -1 });
applicationSchema.index({ owner: 1, opportunity: 1, isActive: 1 });
applicationSchema.index({ owner: 1, followUpAt: 1 });

export const Application = mongoose.model('Application', applicationSchema);

