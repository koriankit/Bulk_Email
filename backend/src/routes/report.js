const express = require('express');
const { stringify } = require('csv-stringify/sync');
const EmailLog = require('../models/EmailLog');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /report
router.get('/', async (req, res) => {
  const { search, status, page = 1, limit = 20 } = req.query;
  const query = { userId: req.user._id };
  if (status) query.status = status;
  if (search) {
    query.$or = [
      { recipientEmail: { $regex: search, $options: 'i' } },
      { subject: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [logs, total, sent, failed] = await Promise.all([
    EmailLog.find(query).sort({ sentAt: -1 }).skip(skip).limit(Number(limit)),
    EmailLog.countDocuments({ userId: req.user._id }),
    EmailLog.countDocuments({ userId: req.user._id, status: 'Sent' }),
    EmailLog.countDocuments({ userId: req.user._id, status: { $in: ['Failed', 'Error'] } }),
  ]);

  const successRate = total > 0 ? Math.round((sent / total) * 100) : 0;
  res.json({
    success: true,
    logs,
    stats: { total, sent, failed, success_rate: successRate },
  });
});

// GET /report/export/csv
router.get('/export/csv', async (req, res) => {
  const logs = await EmailLog.find({ userId: req.user._id }).sort({ sentAt: -1 });
  const rows = logs.map(l => ({
    Email: l.recipientEmail,
    Name: l.recipientName,
    Subject: l.subject,
    Status: l.status,
    Error: l.errorMessage,
    'Sent At': l.sentAt,
    'SMTP Config': l.smtpConfig,
  }));
  const csv = stringify(rows, { header: true });
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="email-logs.csv"');
  res.send(csv);
});

// GET /report/export/json
router.get('/export/json', async (req, res) => {
  const logs = await EmailLog.find({ userId: req.user._id }).sort({ sentAt: -1 });
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="email-logs.json"');
  res.json(logs);
});

// DELETE /report/clear
router.delete('/clear', async (req, res) => {
  await EmailLog.deleteMany({ userId: req.user._id });
  res.json({ success: true, message: 'All logs cleared' });
});

module.exports = router;
