import mongoose from 'mongoose';

export const VAULT_CATEGORIES = ['PROFILE', 'RESUME', 'DOCUMENT', 'OTHER'];

const vaultItemSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 160,
    },
    category: {
      type: String,
      enum: VAULT_CATEGORIES,
      default: 'PROFILE',
    },
    url: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: null,
    },
    textValue: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: null,
    },
    tag: {
      type: String,
      trim: true,
      maxlength: 80,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: null,
    },
    isPinned: {
      type: Boolean,
      default: false,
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

vaultItemSchema.index({ owner: 1, category: 1, isPinned: -1, updatedAt: -1 });

export const VaultItem = mongoose.model('VaultItem', vaultItemSchema);

