import mongoose from 'mongoose';
import { isValidTimeZone } from '../../utils/date.js';

export const INTERVIEW_TYPES = ['PHONE', 'VIDEO', 'IN_PERSON', 'ASSESSMENT', 'OTHER'];
export const INTERVIEW_STATUSES = ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'];

const interviewContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 120, default: null },
    role: { type: String, trim: true, maxlength: 120, default: null },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: null },
    phone: { type: String, trim: true, maxlength: 30, default: null },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    roundName: {
      type: String,
      required: [true, 'Round name is required'],
      trim: true,
      maxlength: 160,
    },
    interviewType: {
      type: String,
      enum: INTERVIEW_TYPES,
      default: 'VIDEO',
    },
    scheduledAt: {
      type: Date,
      required: [true, 'scheduledAt is required'],
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
      trim: true,
      validate: {
        validator: isValidTimeZone,
        message: 'Invalid IANA timezone',
      },
    },
    meetingUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
    contactPerson: {
      type: interviewContactSchema,
      default: undefined,
    },
    status: {
      type: String,
      enum: INTERVIEW_STATUSES,
      default: 'SCHEDULED',
    },
    preparationNotes: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: null,
    },
    feedbackNotes: {
      type: String,
      trim: true,
      maxlength: 5000,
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

interviewSchema.index({ owner: 1, status: 1, scheduledAt: 1 });
interviewSchema.index({ owner: 1, application: 1, scheduledAt: 1 });

export const Interview = mongoose.model('Interview', interviewSchema);

