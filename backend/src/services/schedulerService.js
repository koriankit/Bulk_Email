const cron = require('node-cron');
const ScheduledJob = require('../models/ScheduledJob');
const SmtpConfig = require('../models/SmtpConfig');
const { runBatch } = require('./batchService');
const { createTransporter, sendSingleEmail } = require('./emailService');

let cronTask = null;

const processJob = async (job) => {
  try {
    job.status = 'running';
    job.startedAt = new Date();
    await job.save();

    const config = await SmtpConfig.findById(job.smtpConfigId);
    if (!config) throw new Error('SMTP config not found');

    if (job.useBatch) {
      await runBatch({
        contacts: job.contacts,
        config,
        subject: job.subject,
        htmlContent: job.htmlContent,
        batchConfig: job.batchConfig,
        userId: job.userId,
        jobId: job._id.toString(),
      });
    } else {
      const transporter = createTransporter(config);
      for (const contact of job.contacts) {
        await sendSingleEmail(transporter, config, contact, job.subject, job.htmlContent, job.userId);
      }
      transporter.close();
    }

    job.status = 'completed';
    job.completedAt = new Date();
    await job.save();
  } catch (err) {
    console.error('Scheduled job failed:', err.message);
    job.status = 'failed';
    await job.save();
  }
};

const start = () => {
  // Check every minute for due jobs
  cronTask = cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      const dueJobs = await ScheduledJob.find({
        status: 'scheduled',
        scheduledTime: { $lte: now },
      });
      for (const job of dueJobs) {
        processJob(job).catch(console.error);
      }
    } catch (err) {
      console.error('Scheduler error:', err.message);
    }
  });
  console.log('⏰ Scheduler started');
};

const stop = () => { if (cronTask) cronTask.stop(); };

module.exports = { schedulerService: { start, stop } };
