import mongoose from 'mongoose';

export const EXAM_STATUSES = [
  'PLANNED',
  'APPLIED',
  'ADMIT_CARD_OUT',
  'APPEARED',
  'RESULT_OUT',
  'PASSED',
  'MISSED',
  'CANCELLED',
];

const examSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    examName: {
      type: String,
      required: [true, 'Exam name is required'],
      trim: true,
      maxlength: 200,
    },
    conductingBody: {
      type: String,
      trim: true,
      maxlength: 160,
      default: null,
    },
    examDate: {
      type: Date,
      default: null,
    },
    examDateIsDateOnly: {
      type: Boolean,
      default: false,
    },
    applicationDeadline: {
      type: Date,
      default: null,
    },
    appliedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: EXAM_STATUSES,
      default: 'APPLIED',
    },
    registrationNumber: {
      type: String,
      trim: true,
      maxlength: 120,
      default: null,
    },
    examCenter: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
    officialUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
    admitCardUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
    syllabusTopics: {
      type: [String],
      default: [],
    },
    preparationNotes: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: null,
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

examSchema.index({ owner: 1, status: 1, examDate: 1 });
examSchema.index({ owner: 1, examDate: 1 });

export const Exam = mongoose.model('Exam', examSchema);

