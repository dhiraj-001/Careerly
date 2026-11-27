import mongoose from 'mongoose';

export const REMINDER_TYPES = [
  'CHECK_ADVERTISEMENT',
  'APPLICATION_DEADLINE',
  'PREPARE_APPLICATION',
  'FOLLOW_UP',
  'INTERVIEW',
  'CUSTOM',
];

export const REMINDER_STATUSES = ['PENDING', 'COMPLETED', 'DISMISSED'];
export const REMINDER_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
export const NOTIFICATION_STATUSES = ['NOT_CONFIGURED', 'PENDING', 'SENT', 'FAILED'];

const reminderSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Reminder title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: null,
    },
    type: {
      type: String,
      enum: REMINDER_TYPES,
      default: 'CUSTOM',
    },
    remindAt: {
      type: Date,
      required: [true, 'remindAt is required'],
    },
    remindAtIsDateOnly: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: REMINDER_STATUSES,
      default: 'PENDING',
    },
    priority: {
      type: String,
      enum: REMINDER_PRIORITIES,
      default: 'MEDIUM',
    },
    opportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Opportunity',
      default: null,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
    },
    notificationStatus: {
      type: String,
      enum: NOTIFICATION_STATUSES,
      default: 'NOT_CONFIGURED',
    },
    completedAt: {
      type: Date,
      default: null,
    },
    dismissedAt: {
      type: Date,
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

reminderSchema.index({ owner: 1, status: 1, remindAt: 1 });
reminderSchema.index({ owner: 1, opportunity: 1 });
reminderSchema.index({ owner: 1, application: 1 });

export const Reminder = mongoose.model('Reminder', reminderSchema);

