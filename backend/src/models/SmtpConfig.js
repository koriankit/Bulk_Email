const mongoose = require('mongoose');

const smtpConfigSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  host: { type: String, required: true, trim: true },
  port: { type: Number, required: true, default: 587 },
  secure: { type: Boolean, default: false },
  user: { type: String, required: true, trim: true },
  pass: { type: String, required: true },
  fromEmail: { type: String, required: true, trim: true },
  fromName: { type: String, trim: true, default: '' },
  isDefault: { type: Boolean, default: false },
}, { timestamps: true });

// Ensure only one default per user
smtpConfigSchema.pre('save', async function(next) {
  if (this.isDefault && this.isModified('isDefault')) {
    await this.constructor.updateMany(
      { userId: this.userId, _id: { $ne: this._id } },
      { isDefault: false }
    );
  }
  next();
});

module.exports = mongoose.model('SmtpConfig', smtpConfigSchema);
