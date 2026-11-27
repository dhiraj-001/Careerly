import mongoose from 'mongoose';

export const WATCH_STATUSES = ['ACTIVE', 'CHECKED', 'CANCELLED'];

const companyWatchSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 160,
    },
    careersPageUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
    expectedAdDate: {
      type: Date,
      default: null,
    },
    expectedAdRangeStart: {
      type: Date,
      default: null,
    },
    expectedAdRangeEnd: {
      type: Date,
      default: null,
    },
    roleOrDepartment: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
    source: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: null,
    },
    reminderDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: WATCH_STATUSES,
      default: 'ACTIVE',
    },
    checkedAt: {
      type: Date,
      default: null,
    },
    convertedOpportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Opportunity',
      default: null,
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

companyWatchSchema.index({ owner: 1, status: 1, reminderDate: 1 });
companyWatchSchema.index({ owner: 1, companyName: 1 });

export const CompanyWatch = mongoose.model('CompanyWatch', companyWatchSchema);

