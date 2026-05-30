const mongoose = require('mongoose');

const emailLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipientEmail: { type: String, required: true },
  recipientName: { type: String, default: '' },
  subject: { type: String, required: true },
  status: { type: String, enum: ['Sent', 'Failed', 'Error'], required: true },
  errorMessage: { type: String, default: '' },
  smtpConfig: { type: String, default: '' },
  sentAt: { type: Date, default: Date.now },
}, { timestamps: false });

module.exports = mongoose.model('EmailLog', emailLogSchema);
