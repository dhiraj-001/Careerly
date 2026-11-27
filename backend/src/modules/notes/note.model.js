import mongoose from 'mongoose';

export const NOTE_ENTITY_TYPES = ['OPPORTUNITY', 'APPLICATION', 'GENERAL'];

const noteSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      maxlength: 200,
    },
    content: {
      type: String,
      required: [true, 'Note content is required'],
      trim: true,
      maxlength: 20000,
    },
    relatedEntityType: {
      type: String,
      enum: NOTE_ENTITY_TYPES,
      default: 'GENERAL',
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

noteSchema.index({ owner: 1, relatedEntityType: 1, createdAt: -1 });
noteSchema.index({ owner: 1, opportunity: 1 });
noteSchema.index({ owner: 1, application: 1 });

export const Note = mongoose.model('Note', noteSchema);

