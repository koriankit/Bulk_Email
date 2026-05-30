import { useEffect, useState, useCallback } from 'react';
import { Send, CheckCircle, XCircle, Clock, Activity, Pause, Play, StopCircle } from 'lucide-react';
import { dashboardApi, sendApi } from '../api/client';
import { StatsCard, Card, Badge, ProgressBar, Button, EmptyState, Spinner } from '../components/ui';
import type { BatchStatus, DashboardStats, ScheduledJob } from '../types';
import toast from 'react-hot-toast';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [batch, setBatch] = useState<BatchStatus | null>(null);
  const [scheduled, setScheduled] = useState<ScheduledJob[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      const [pollRes, statsRes, jobsRes] = await Promise.allSettled([
        dashboardApi.pollStatus(),
        dashboardApi.getStats(),
        dashboardApi.getScheduledJobs(),
      ]);
      if (pollRes.status === 'fulfilled') setBatch(pollRes.value.data);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
      if (jobsRes.status === 'fulfilled') setScheduled(jobsRes.value.data?.jobs || []);
    } catch (_) {}
    setLoadingStats(false);
  }, []);

  useEffect(() => {
    fetchAll();
    const id = setInterval(fetchAll, 3000);
    return () => clearInterval(id);
  }, [fetchAll]);

  const action = async (type: 'pause' | 'resume' | 'cancel') => {
    setActionLoading(type);
    try {
      if (type === 'pause') await sendApi.pause();
      else if (type === 'resume') await sendApi.resume();
      else await sendApi.cancel();
      toast.success(`Batch ${type}d`);
      fetchAll();
    } catch { toast.error('Action failed'); }
    setActionLoading('');
  };

  const statusBadge = (status: string) => {
    const map: Record<string, any> = {
      scheduled: 'info', running: 'warning',
      completed: 'success', cancelled: 'default', failed: 'danger',
    };
    return <Badge variant={map[status] || 'default'}>{status}</Badge>;
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontWeight: 700, fontSize: '1.4rem', marginBottom: '0.2rem' }}>Dashboard</h1>
        <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>Monitor your email campaigns in real-time</p>
      </div>

      {/* Stats */}
      {loadingStats
        ? <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}><Spinner size={32} /></div>
        : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: '1rem' }}>
            <StatsCard label="Total Sent" value={stats?.total_sent ?? 0} icon={<CheckCircle size={20} />} color="var(--success)" />
            <StatsCard label="Total Failed" value={stats?.total_failed ?? 0} icon={<XCircle size={20} />} color="var(--danger)" />
            <StatsCard label="Success Rate" value={`${stats?.success_rate ?? 0}%`} icon={<Activity size={20} />} color="var(--primary)" />
            <StatsCard label="Scheduled Jobs" value={stats?.scheduled_jobs ?? 0} icon={<Clock size={20} />} color="var(--warning)" />
          </div>
        )}

      {/* Live Batch Monitor */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <h2 style={{ fontWeight: 600, fontSize: '1rem' }}>Live Batch Monitor</h2>
            {batch?.isRunning && (
              <span style={{ position: 'relative', display: 'inline-flex', width: 10, height: 10 }}>
                <span style={{ position: 'absolute', inset: 0, background: 'var(--success)', borderRadius: '50%', animation: 'pulse-ring 1.5s ease-out infinite' }} />
                <span style={{ position: 'relative', width: 10, height: 10, background: 'var(--success)', borderRadius: '50%', display: 'inline-block' }} />
              </span>
            )}
          </div>
          {batch?.isRunning && (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {!batch.isPaused
                ? <Button variant="ghost" size="sm" loading={actionLoading === 'pause'} onClick={() => action('pause')}><Pause size={13} />Pause</Button>
                : <Button variant="success" size="sm" loading={actionLoading === 'resume'} onClick={() => action('resume')}><Play size={13} />Resume</Button>
              }
              <Button variant="danger" size="sm" loading={actionLoading === 'cancel'} onClick={() => action('cancel')}><StopCircle size={13} />Cancel</Button>
            </div>
          )}
        </div>

        {batch?.isRunning ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-dim)' }}>
              <span>Progress: {(batch.sent || 0) + (batch.failed || 0)} / {batch.total}</span>
              <span>Batch {batch.currentBatch} of {batch.totalBatches}</span>
            </div>
            <ProgressBar value={(batch.sent || 0) + (batch.failed || 0)} max={batch.total}
              color={batch.isPaused ? 'var(--warning)' : 'var(--primary)'} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.75rem' }}>
              {[
                { label: 'Sent', value: batch.sent || 0, color: 'var(--success)' },
                { label: 'Failed', value: batch.failed || 0, color: 'var(--danger)' },
                { label: 'Remaining', value: batch.total - (batch.sent || 0) - (batch.failed || 0), color: 'var(--info)' },
              ].map(s => (
                <div key={s.label} style={{ background: 'var(--bg3)', borderRadius: 'var(--radius-sm)', padding: '0.75rem', textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, fontSize: '1.5rem', color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>{s.label}</div>
                </div>
              ))}
            </div>
            {batch.isPaused && (
              <div style={{ background: 'var(--warning-dim)', border: '1px solid var(--warning)', borderRadius: 'var(--radius-sm)', padding: '0.6rem 1rem', color: 'var(--warning)', fontSize: '0.82rem', textAlign: 'center' }}>
                ⏸ Batch paused — click Resume to continue
              </div>
            )}
            {batch.nextBatchAt && !batch.isPaused && (
              <p style={{ fontSize: '0.77rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                Next batch at: {new Date(batch.nextBatchAt).toLocaleTimeString()}
              </p>
            )}
          </div>
        ) : (
          <EmptyState icon={<Send size={34} />} title="No active batch" description="Start a bulk email campaign to see live progress here" />
        )}
      </Card>

      {/* Upcoming Scheduled Jobs */}
      <Card>
        <h2 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '1rem' }}>Upcoming Scheduled Jobs</h2>
        {scheduled.length === 0
          ? <EmptyState icon={<Clock size={28} />} title="No scheduled jobs" description="Schedule a campaign from the Send Email page" />
          : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {scheduled.slice(0, 5).map(job => (
                <div key={job._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--bg3)', borderRadius: 'var(--radius-sm)' }}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.87rem' }}>{job.subject}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                      {new Date(job.scheduledTime).toLocaleString()} · {job.contactCount} recipients
                    </div>
                  </div>
                  {statusBadge(job.status)}
                </div>
              ))}
            </div>
          )}
      </Card>
    </div>
  );
}
