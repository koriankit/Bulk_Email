const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const SmtpConfig = require('../models/SmtpConfig');
const ScheduledJob = require('../models/ScheduledJob');
const { protect } = require('../middleware/auth');
const { createTransporter, sendSingleEmail, replaceVariables } = require('../services/emailService');
const batchService = require('../services/batchService');

const router = express.Router();
router.use(protect);

const upload = multer({ dest: path.join(__dirname, '../../uploads/') });

// POST /send
router.post('/', upload.single('contactsFile'), async (req, res) => {
  let { smtpConfigId, subject, htmlContent, mode, batchConfig, scheduledTime, notifyEmail, contacts } = req.body;

  // Parse contacts from JSON string or file
  let parsedContacts = [];
  if (req.file) {
    const wb = XLSX.readFile(req.file.path);
    const ws = wb.Sheets[wb.SheetNames[0]];
    parsedContacts = XLSX.utils.sheet_to_json(ws);
  } else if (contacts) {
    parsedContacts = typeof contacts === 'string' ? JSON.parse(contacts) : contacts;
  }

  if (!parsedContacts.length)
    return res.status(400).json({ success: false, message: 'No contacts provided' });
  if (!smtpConfigId || !subject || !htmlContent)
    return res.status(400).json({ success: false, message: 'smtpConfigId, subject and htmlContent are required' });

  const config = await SmtpConfig.findOne({ _id: smtpConfigId, userId: req.user._id });
  if (!config) return res.status(404).json({ success: false, message: 'SMTP config not found' });

  if (typeof batchConfig === 'string') batchConfig = JSON.parse(batchConfig);

  // SCHEDULED
  if (mode === 'scheduled') {
    if (!scheduledTime) return res.status(400).json({ success: false, message: 'scheduledTime required for scheduled mode' });
    const job = await ScheduledJob.create({
      userId: req.user._id,
      subject, htmlContent,
      contacts: parsedContacts,
      smtpConfigId: config._id,
      configName: config.name,
      scheduledTime: new Date(scheduledTime),
      useBatch: true,
      batchConfig: batchConfig || { batchSize: 50, emailDelay: 1000, batchDelay: 60000 },
      notifyEmail: notifyEmail || '',
      contactCount: parsedContacts.length,
    });
    return res.json({ success: true, message: 'Campaign scheduled', jobId: job._id });
  }

  // BATCH
  if (mode === 'batch') {
    const result = await batchService.runBatch({
      contacts: parsedContacts,
      config,
      subject,
      htmlContent,
      batchConfig,
      userId: req.user._id,
    });
    if (result.error) return res.status(400).json({ success: false, message: result.error });
    return res.json({ success: true, message: 'Batch started', total: parsedContacts.length });
  }

  // IMMEDIATE
  const transporter = createTransporter(config);
  let sent = 0, failed = 0;
  for (const contact of parsedContacts) {
    const result = await sendSingleEmail(transporter, config, contact, subject, htmlContent, req.user._id);
    if (result.success) sent++; else failed++;
  }
  transporter.close();
  res.json({ success: true, message: `Done. Sent: ${sent}, Failed: ${failed}`, sent, failed });
});

// POST /send/preview
router.post('/preview', async (req, res) => {
  const { htmlContent, contact } = req.body;
  const sampleContact = contact || { FirstName: 'John', LastName: 'Doe', Email: 'john@example.com' };
  const preview = replaceVariables(htmlContent || '', sampleContact);
  res.json({ success: true, html: preview });
});

// GET /send/status
router.get('/status', (req, res) => {
  res.json({ success: true, ...batchService.getStatus() });
});

// POST /send/pause
router.post('/pause', (req, res) => {
  batchService.pause();
  res.json({ success: true, message: 'Paused' });
});

// POST /send/resume
router.post('/resume', (req, res) => {
  batchService.resume();
  res.json({ success: true, message: 'Resumed' });
});

// POST /send/cancel
router.post('/cancel', (req, res) => {
  batchService.cancel();
  res.json({ success: true, message: 'Cancelled' });
});

module.exports = router;
