const express = require('express');
const EmailLog = require('../models/EmailLog');
const ScheduledJob = require('../models/ScheduledJob');
const { protect } = require('../middleware/auth');
const batchService = require('../services/batchService');

const router = express.Router();
router.use(protect);

// GET /dashboard/poll-status
router.get('/poll-status', (req, res) => {
  const status = batchService.getStatus();
  res.json({ success: true, ...status });
});

// GET /dashboard/stats
router.get('/stats', async (req, res) => {
  const [total, sent, failed, scheduledJobs] = await Promise.all([
    EmailLog.countDocuments({ userId: req.user._id }),
    EmailLog.countDocuments({ userId: req.user._id, status: 'Sent' }),
    EmailLog.countDocuments({ userId: req.user._id, status: { $in: ['Failed', 'Error'] } }),
    ScheduledJob.countDocuments({ userId: req.user._id, status: 'scheduled' }),
  ]);
  const successRate = total > 0 ? Math.round((sent / total) * 100) : 0;
  const batchStatus = batchService.getStatus();
  res.json({
    success: true,
    total_sent: sent,
    total_failed: failed,
    success_rate: successRate,
    active_jobs: batchStatus.isRunning ? 1 : 0,
    scheduled_jobs: scheduledJobs,
  });
});

// GET /dashboard/scheduled-jobs
router.get('/scheduled-jobs', async (req, res) => {
  const jobs = await ScheduledJob.find({
    userId: req.user._id,
    status: { $in: ['scheduled', 'running'] },
  }).sort({ scheduledTime: 1 }).limit(10);
  res.json({ success: true, jobs });
});

module.exports = router;
