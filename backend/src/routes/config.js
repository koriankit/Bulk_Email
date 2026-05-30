const express = require('express');
const nodemailer = require('nodemailer');
const SmtpConfig = require('../models/SmtpConfig');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /config/smtp
router.get('/smtp', async (req, res) => {
  const configs = await SmtpConfig.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, configs });
});

// POST /config/smtp
router.post('/smtp', async (req, res) => {
  const { name, host, port, secure, user, pass, fromEmail, fromName, isDefault } = req.body;
  if (!name || !host || !port || !user || !pass || !fromEmail)
    return res.status(400).json({ success: false, message: 'All required fields must be provided' });

  if (isDefault) {
    await SmtpConfig.updateMany({ userId: req.user._id }, { isDefault: false });
  }

  // If first config, make it default
  const count = await SmtpConfig.countDocuments({ userId: req.user._id });
  const config = await SmtpConfig.create({
    userId: req.user._id,
    name, host, port: Number(port),
    secure: Boolean(secure),
    user, pass, fromEmail,
    fromName: fromName || '',
    isDefault: isDefault || count === 0,
  });
  res.status(201).json({ success: true, config });
});

// PUT /config/smtp/:id
router.put('/smtp/:id', async (req, res) => {
  const config = await SmtpConfig.findOne({ _id: req.params.id, userId: req.user._id });
  if (!config) return res.status(404).json({ success: false, message: 'Config not found' });

  const { name, host, port, secure, user, pass, fromEmail, fromName, isDefault } = req.body;
  if (isDefault) {
    await SmtpConfig.updateMany({ userId: req.user._id, _id: { $ne: config._id } }, { isDefault: false });
  }

  Object.assign(config, {
    name: name ?? config.name,
    host: host ?? config.host,
    port: port ? Number(port) : config.port,
    secure: secure !== undefined ? Boolean(secure) : config.secure,
    user: user ?? config.user,
    pass: pass || config.pass,
    fromEmail: fromEmail ?? config.fromEmail,
    fromName: fromName ?? config.fromName,
    isDefault: isDefault ?? config.isDefault,
  });
  await config.save();
  res.json({ success: true, config });
});

// DELETE /config/smtp/:id
router.delete('/smtp/:id', async (req, res) => {
  const config = await SmtpConfig.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!config) return res.status(404).json({ success: false, message: 'Config not found' });
  res.json({ success: true, message: 'Config deleted' });
});

// POST /config/smtp/:id/test
router.post('/smtp/:id/test', async (req, res) => {
  const config = await SmtpConfig.findOne({ _id: req.params.id, userId: req.user._id });
  if (!config) return res.status(404).json({ success: false, message: 'Config not found' });

  try {
    const transporter = nodemailer.createTransport({
      host: config.host, port: config.port, secure: config.secure,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 10000, greetingTimeout: 10000,
    });
    await transporter.verify();
    res.json({ success: true, message: 'Connection successful' });
  } catch (err) {
    res.status(400).json({ success: false, message: `Connection failed: ${err.message}` });
  }
});

// POST /config/smtp/:id/set-default
router.post('/smtp/:id/set-default', async (req, res) => {
  const config = await SmtpConfig.findOne({ _id: req.params.id, userId: req.user._id });
  if (!config) return res.status(404).json({ success: false, message: 'Config not found' });
  await SmtpConfig.updateMany({ userId: req.user._id }, { isDefault: false });
  config.isDefault = true;
  await config.save();
  res.json({ success: true, message: 'Default config updated' });
});

module.exports = router;
