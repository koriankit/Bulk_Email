const { createTransporter, sendSingleEmail } = require('./emailService');

// In-memory batch state (per server instance)
const batchState = {
  isRunning: false,
  isPaused: false,
  isCancelled: false,
  total: 0,
  sent: 0,
  failed: 0,
  currentBatch: 0,
  totalBatches: 0,
  nextBatchAt: null,
  jobId: null,
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const getStatus = () => ({ ...batchState });

const resetState = () => {
  Object.assign(batchState, {
    isRunning: false, isPaused: false, isCancelled: false,
    total: 0, sent: 0, failed: 0, currentBatch: 0,
    totalBatches: 0, nextBatchAt: null, jobId: null,
  });
};

const pause = () => { batchState.isPaused = true; };
const resume = () => { batchState.isPaused = false; };
const cancel = () => { batchState.isCancelled = true; batchState.isPaused = false; };

const runBatch = async ({ contacts, config, subject, htmlContent, batchConfig, userId, jobId }) => {
  if (batchState.isRunning) return { error: 'A batch is already running' };

  const { batchSize = 50, emailDelay = 1000, batchDelay = 60000 } = batchConfig || {};
  const batches = [];
  for (let i = 0; i < contacts.length; i += batchSize) {
    batches.push(contacts.slice(i, i + batchSize));
  }

  Object.assign(batchState, {
    isRunning: true, isPaused: false, isCancelled: false,
    total: contacts.length, sent: 0, failed: 0,
    currentBatch: 0, totalBatches: batches.length,
    nextBatchAt: null, jobId: jobId || null,
  });

  const transporter = createTransporter(config);

  // Run asynchronously
  (async () => {
    for (let b = 0; b < batches.length; b++) {
      if (batchState.isCancelled) break;

      batchState.currentBatch = b + 1;

      for (const contact of batches[b]) {
        if (batchState.isCancelled) break;

        // Wait while paused
        while (batchState.isPaused && !batchState.isCancelled) {
          await sleep(500);
        }
        if (batchState.isCancelled) break;

        const result = await sendSingleEmail(transporter, config, contact, subject, htmlContent, userId);
        if (result.success) batchState.sent++;
        else batchState.failed++;

        if (emailDelay > 0) await sleep(emailDelay);
      }

      // Delay between batches (not after last)
      if (b < batches.length - 1 && !batchState.isCancelled) {
        batchState.nextBatchAt = new Date(Date.now() + batchDelay).toISOString();
        await sleep(batchDelay);
        batchState.nextBatchAt = null;
      }
    }
    transporter.close();
    resetState();
  })();

  return { success: true, message: 'Batch started' };
};

module.exports = { getStatus, pause, resume, cancel, runBatch, resetState };
