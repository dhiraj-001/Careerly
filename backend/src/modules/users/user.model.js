import mongoose from 'mongoose';
import { isValidTimeZone } from '../../utils/date.js';

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, trim: true, maxlength: 200 },
    degree: { type: String, trim: true, maxlength: 150 },
    fieldOfStudy: { type: String, trim: true, maxlength: 150 },
    startYear: { type: Number, min: 1950, max: 2100 },
    endYear: { type: Number, min: 1950, max: 2100 },
  },
  { _id: false }
);

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: null,
    },
    currentLocation: {
      type: String,
      trim: true,
      maxlength: 150,
      default: null,
    },
    education: {
      type: [educationSchema],
      default: [],
    },
    skills: {
      type: [String],
      default: [],
    },
    preferences: {
      jobTypes: { type: [String], default: [] },
      locations: { type: [String], default: [] },
      workModes: { type: [String], default: [] },
      industries: { type: [String], default: [] },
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
    isActive: {
      type: Boolean,
      default: true,
    },
    refreshTokens: {
      type: [refreshTokenSchema],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.refreshTokens;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model('User', userSchema);

