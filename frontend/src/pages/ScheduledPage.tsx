import { useState, useEffect, useCallback } from 'react';
import { Calendar, Trash2, RefreshCw, Clock, Users, Mail } from 'lucide-react';
import { scheduleApi } from '../api/client';
import { Button, Card, Badge, EmptyState, Spinner } from '../components/ui';
import type { ScheduledJob } from '../types';
import toast from 'react-hot-toast';

export function ScheduledPage() {
  const [jobs, setJobs] = useState<ScheduledJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await scheduleApi.getJobs();
      setJobs(res.data?.jobs || []);
    } catch { toast.error('Failed to load jobs'); }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  const handleCancel = async (id: string) => {
    if (!confirm('Cancel this scheduled job?')) return;
    setCancelling(id);
    try {
      await scheduleApi.cancelJob(id);
      toast.success('Job cancelled');
      load();
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Cancel failed'); }
    setCancelling('');
  };

  const statusVariant = (s: string): any =>
    ({ scheduled: 'info', running: 'warning', completed: 'success', cancelled: 'default', failed: 'danger' }[s] || 'default');

  const active = jobs.filter(j => j.status === 'scheduled' || j.status === 'running');
  const past = jobs.filter(j => !['scheduled', 'running'].includes(j.status));

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontWeight: 700, fontSize: '1.4rem', marginBottom: '0.2rem' }}>Scheduled Jobs</h1>
          <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>View and manage your scheduled campaigns</p>
        </div>
        <Button variant="ghost" size="sm" onClick={load}><RefreshCw size={14} />Refresh</Button>
      </div>

      {loading
        ? <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><Spinner size={32} /></div>
        : jobs.length === 0
          ? <Card><EmptyState icon={<Calendar size={36} />} title="No scheduled jobs" description='Schedule a campaign from "Send Email" → Scheduled mode' /></Card>
          : (
            <>
              {active.length > 0 && (
                <section>
                  <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-dim)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Active ({active.length})
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {active.map(j => <JobCard key={j._id} job={j} onCancel={handleCancel} cancelling={cancelling} statusVariant={statusVariant} />)}
                  </div>
                </section>
              )}
              {past.length > 0 && (
                <section>
                  <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-dim)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    History ({past.length})
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {past.map(j => <JobCard key={j._id} job={j} onCancel={handleCancel} cancelling={cancelling} statusVariant={statusVariant} />)}
                  </div>
                </section>
              )}
            </>
          )}
    </div>
  );
}

function JobCard({ job, onCancel, cancelling, statusVariant }: {
  job: ScheduledJob; onCancel: (id: string) => void; cancelling: string; statusVariant: (s: string) => any;
}) {
  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
            <h3 style={{ fontWeight: 600, fontSize: '0.95rem' }}>{job.subject}</h3>
            <Badge variant={statusVariant(job.status)}>{job.status}</Badge>
            {job.useBatch && <Badge variant="info">Batch</Badge>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(175px,1fr))', gap: '0.4rem' }}>
            {[
              [<Clock size={13} />, 'Scheduled', new Date(job.scheduledTime).toLocaleString()],
              [<Users size={13} />, 'Recipients', `${job.contactCount} contacts`],
              ...(job.configName ? [[<Mail size={13} />, 'SMTP', job.configName]] : []),
              ...(job.notifyEmail ? [[<Mail size={13} />, 'Notify', job.notifyEmail]] : []),
            ].map(([icon, label, val], i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>{icon as React.ReactNode}</span>
                <span style={{ color: 'var(--text-muted)' }}>{label as string}:</span>
                <span style={{ color: 'var(--text-dim)' }}>{val as string}</span>
              </div>
            ))}
          </div>
          {(job.startedAt || job.completedAt) && (
            <div style={{ marginTop: '0.5rem', display: 'flex', gap: '1rem', fontSize: '0.73rem', color: 'var(--text-muted)' }}>
              {job.startedAt && <span>Started: {new Date(job.startedAt).toLocaleString()}</span>}
              {job.completedAt && <span>Completed: {new Date(job.completedAt).toLocaleString()}</span>}
            </div>
          )}
        </div>
        {job.status === 'scheduled' && (
          <Button variant="danger" size="sm" loading={cancelling === job._id} onClick={() => onCancel(job._id)}>
            <Trash2 size={13} />Cancel
          </Button>
        )}
      </div>
    </Card>
  );
}
