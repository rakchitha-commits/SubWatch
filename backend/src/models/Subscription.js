const mongoose = require('mongoose');

const CATEGORIES = [
  'Entertainment',
  'Music',
  'Productivity',
  'Cloud & Storage',
  'Education',
  'Health & Fitness',
  'News & Media',
  'Gaming',
  'Software',
  'Utilities',
  'Other',
];

const BILLING_CYCLES = ['monthly', 'yearly'];
const STATUSES = ['active', 'paused', 'cancelled'];

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subscription name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: CATEGORIES,
        message: 'Invalid category selected',
      },
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be zero or greater'],
    },
    billingCycle: {
      type: String,
      required: [true, 'Billing cycle is required'],
      enum: {
        values: BILLING_CYCLES,
        message: 'Billing cycle must be monthly or yearly',
      },
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    renewalDate: {
      type: Date,
      required: [true, 'Renewal date is required'],
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Status must be active, paused, or cancelled',
      },
      default: 'active',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

subscriptionSchema.index({ userId: 1, status: 1 });
subscriptionSchema.index({ userId: 1, renewalDate: 1 });

const Subscription = mongoose.model('Subscription', subscriptionSchema);

module.exports = {
  Subscription,
  CATEGORIES,
  BILLING_CYCLES,
  STATUSES,
};
