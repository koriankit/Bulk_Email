const mongoose = require('mongoose');

const scheduledJobSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  htmlContent: { type: String, required: true },
  contacts: { type: Array, required: true },
  smtpConfigId: { type: mongoose.Schema.Types.ObjectId, ref: 'SmtpConfig', required: true },
  configName: { type: String, default: '' },
  scheduledTime: { type: Date, required: true },
  status: {
    type: String,
    enum: ['scheduled', 'running', 'completed', 'cancelled', 'failed'],
    default: 'scheduled',
  },
  useBatch: { type: Boolean, default: false },
  batchConfig: {
    batchSize: { type: Number, default: 50 },
    emailDelay: { type: Number, default: 1000 },
    batchDelay: { type: Number, default: 60000 },
  },
  notifyEmail: { type: String, default: '' },
  contactCount: { type: Number, default: 0 },
  startedAt: { type: Date },
  completedAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('ScheduledJob', scheduledJobSchema);
