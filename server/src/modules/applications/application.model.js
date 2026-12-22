import mongoose from 'mongoose';

export const APPLICATION_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offered', 'Rejected'];

const applicationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  companyName: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 160,
  },
  role: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 160,
  },
  jobDescription: {
    type: String,
    trim: true,
    maxlength: 20000,
    default: '',
  },
  status: {
    type: String,
    enum: APPLICATION_STATUSES,
    default: 'Applied',
    required: true,
  },
  applicationDate: {
    type: Date,
    default: Date.now,
    required: true,
  },
  jobUrl: {
    type: String,
    trim: true,
    maxlength: 2048,
    validate: {
      validator(value) {
        if (!value) return true;
        try {
          const parsed = new URL(value);
          return ['http:', 'https:'].includes(parsed.protocol);
        } catch {
          return false;
        }
      },
      message: 'Job URL must be a valid HTTP or HTTPS URL.',
    },
    default: '',
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 10000,
    default: '',
  },
}, { timestamps: true });

applicationSchema.index({ userId: 1, applicationDate: -1 });

const Application = mongoose.models.Application || mongoose.model('Application', applicationSchema);
export default Application;
