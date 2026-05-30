const express = require('express');
const ScheduledJob = require('../models/ScheduledJob');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /schedule/jobs
router.get('/jobs', async (req, res) => {
  const jobs = await ScheduledJob.find({ userId: req.user._id })
    .sort({ scheduledTime: -1 })
    .select('-contacts -htmlContent'); // exclude heavy fields
  res.json({ success: true, jobs });
});

// GET /schedule/jobs/:id
router.get('/jobs/:id', async (req, res) => {
  const job = await ScheduledJob.findOne({ _id: req.params.id, userId: req.user._id });
  if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
  res.json({ success: true, job });
});

// DELETE /schedule/jobs/:id  (cancel)
router.delete('/jobs/:id', async (req, res) => {
  const job = await ScheduledJob.findOne({ _id: req.params.id, userId: req.user._id });
  if (!job) return res.status(404).json({ success: false, message: 'Job not found' });
  if (job.status !== 'scheduled')
    return res.status(400).json({ success: false, message: `Cannot cancel a job with status: ${job.status}` });
  job.status = 'cancelled';
  await job.save();
  res.json({ success: true, message: 'Job cancelled' });
});

module.exports = router;
