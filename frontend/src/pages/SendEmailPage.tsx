import { useState, useRef, useEffect } from 'react';
import { Upload, Send, Eye, FileSpreadsheet, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { sendApi, configApi } from '../api/client';
import { Button, Input, Select, Card, Modal, Spinner } from '../components/ui';
import type { Contact, SmtpConfig } from '../types';
import toast from 'react-hot-toast';

export function SendEmailPage() {
  const [configs, setConfigs] = useState<SmtpConfig[]>([]);
  const [smtpId, setSmtpId] = useState('');
  const [subject, setSubject] = useState('');
  const [htmlContent, setHtmlContent] = useState('<h1>Hello {{FirstName}},</h1>\n<p>Your message here.</p>');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [fileName, setFileName] = useState('');
  const [mode, setMode] = useState<'immediate' | 'batch' | 'scheduled'>('immediate');
  const [batchSize, setBatchSize] = useState('50');
  const [emailDelay, setEmailDelay] = useState('1000');
  const [batchDelay, setBatchDelay] = useState('60000');
  const [scheduledTime, setScheduledTime] = useState('');
  const [notifyEmail, setNotifyEmail] = useState('');
  const [showBatchConfig, setShowBatchConfig] = useState(false);
  const [sending, setSending] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    configApi.getAll().then(res => {
      const list: SmtpConfig[] = res.data?.configs || [];
      setConfigs(list);
      const def = list.find(c => c.isDefault) || list[0];
      if (def) setSmtpId(def._id);
    }).catch(() => {});
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    try {
      if (file.name.endsWith('.csv')) {
        const text = await file.text();
        const lines = text.trim().split('\n');
        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        const data: Contact[] = lines.slice(1)
          .map(line => {
            const vals = line.split(',').map(v => v.trim().replace(/"/g, ''));
            const row: Contact = { Email: '' };
            headers.forEach((h, i) => { row[h] = vals[i] || ''; });
            return row;
          })
          .filter(r => r.Email);
        setContacts(data);
        toast.success(`Loaded ${data.length} contacts`);
      } else {
        // xlsx parsing via dynamic import
        const XLSX = await import('xlsx');
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer);
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data: Contact[] = XLSX.utils.sheet_to_json(ws);
        setContacts(data.filter((r: any) => r.Email));
        toast.success(`Loaded ${data.length} contacts`);
      }
    } catch { toast.error('Failed to parse file. Use CSV or XLSX format.'); }
  };

  const handlePreview = async () => {
    if (!htmlContent) { toast.error('Add email content first'); return; }
    setPreviewLoading(true);
    setPreviewOpen(true);
    try {
      const sample = contacts[0] || { Email: 'test@example.com', FirstName: 'John', LastName: 'Doe' };
      const res = await sendApi.preview({ htmlContent, contact: sample });
      setPreviewHtml(res.data?.html || htmlContent);
    } catch {
      // manual replace fallback
      let preview = htmlContent;
      const sample = contacts[0] || { FirstName: 'John', LastName: 'Doe', Email: 'test@example.com' };
      Object.entries(sample).forEach(([k, v]) => {
        preview = preview.replace(new RegExp(`{{${k}}}`, 'g'), v || '');
      });
      setPreviewHtml(preview);
    }
    setPreviewLoading(false);
  };

  const handleSend = async () => {
    if (!smtpId) { toast.error('Select an SMTP config'); return; }
    if (!subject.trim()) { toast.error('Subject is required'); return; }
    if (!htmlContent.trim()) { toast.error('Email content is required'); return; }
    if (!contacts.length) { toast.error('Upload a contact list'); return; }
    if (mode === 'scheduled' && !scheduledTime) { toast.error('Set a scheduled time'); return; }

    setSending(true);
    try {
      const payload: any = {
        smtpConfigId: smtpId,
        subject,
        htmlContent,
        contacts: JSON.stringify(contacts),
        mode,
      };
      if (mode !== 'immediate') {
        payload.batchConfig = JSON.stringify({
          batchSize: parseInt(batchSize),
          emailDelay: parseInt(emailDelay),
          batchDelay: parseInt(batchDelay),
        });
      }
      if (mode === 'scheduled') {
        payload.scheduledTime = scheduledTime;
        if (notifyEmail) payload.notifyEmail = notifyEmail;
      }
      await sendApi.send(payload);
      toast.success(mode === 'scheduled' ? '🗓️ Campaign scheduled!' : mode === 'batch' ? '🚀 Batch send started!' : '✅ Emails sent!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Send failed');
    }
    setSending(false);
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: 860 }}>
      <div>
        <h1 style={{ fontWeight: 700, fontSize: '1.4rem', marginBottom: '0.2rem' }}>Send Email</h1>
        <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>Upload contacts, compose your message, and launch your campaign</p>
      </div>

      {/* SMTP + Subject */}
      <Card>
        <h2 style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '1rem' }}>Campaign Settings</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
          <Select label="SMTP Account" value={smtpId} onChange={e => setSmtpId(e.target.value)}
            options={configs.length
              ? configs.map(c => ({ value: c._id, label: `${c.name}${c.isDefault ? ' ★' : ''}` }))
              : [{ value: '', label: 'No configs — add one first' }]} />
          <Input label="Subject" placeholder="Your email subject..." value={subject} onChange={e => setSubject(e.target.value)} />
        </div>
      </Card>

      {/* Contact Upload */}
      <Card>
        <h2 style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '1rem' }}>Contact List</h2>
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={async e => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) await handleFileChange({ target: { files: [file] } } as any);
          }}
          style={{
            border: `2px dashed ${fileName ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: 'var(--radius)', padding: '2rem', textAlign: 'center',
            cursor: 'pointer', background: fileName ? 'var(--primary-dim)' : 'transparent', transition: 'all 0.2s',
          }}>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleFileChange} />
          {fileName ? (
            <div>
              <FileSpreadsheet size={32} color="var(--primary)" style={{ margin: '0 auto 0.5rem' }} />
              <p style={{ fontWeight: 600 }}>{fileName}</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>{contacts.length} contacts loaded</p>
              <button onClick={e => { e.stopPropagation(); setContacts([]); setFileName(''); if (fileRef.current) fileRef.current.value = ''; }}
                style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', marginTop: '0.5rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Trash2 size={12} /> Remove
              </button>
            </div>
          ) : (
            <div>
              <Upload size={32} color="var(--text-muted)" style={{ margin: '0 auto 0.5rem' }} />
              <p style={{ fontWeight: 500 }}>Drop your Excel / CSV file here</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>Supports .xlsx .xls .csv · Must have an "Email" column</p>
            </div>
          )}
        </div>

        {contacts.length > 0 && (
          <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
            <p style={{ fontSize: '0.77rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Preview (first 3 rows)</p>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr>{Object.keys(contacts[0]).slice(0, 5).map(k =>
                  <th key={k} style={{ padding: '0.4rem 0.6rem', background: 'var(--bg3)', textAlign: 'left', color: 'var(--text-dim)', fontWeight: 500 }}>{k}</th>)}</tr>
              </thead>
              <tbody>
                {contacts.slice(0, 3).map((c, i) =>
                  <tr key={i}>{Object.values(c).slice(0, 5).map((v, j) =>
                    <td key={j} style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid var(--border)', color: 'var(--text-dim)' }}>{String(v)}</td>)}
                  </tr>)}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* HTML Editor */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <h2 style={{ fontWeight: 600, fontSize: '0.95rem' }}>Email Content (HTML)</h2>
          <Button variant="ghost" size="sm" onClick={handlePreview}><Eye size={14} />Preview</Button>
        </div>
        <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
          Use <code style={{ background: 'var(--bg3)', padding: '0.1rem 0.4rem', borderRadius: 4 }}>{'{{FirstName}}'}</code> to insert contact variables
        </p>
        <textarea value={htmlContent} onChange={e => setHtmlContent(e.target.value)}
          style={{ width: '100%', minHeight: 220, background: 'var(--bg3)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)', color: 'var(--text)', padding: '0.75rem',
            fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem', resize: 'vertical', outline: 'none', lineHeight: 1.6 }}
          onFocus={e => { e.target.style.borderColor = 'var(--primary)'; }}
          onBlur={e => { e.target.style.borderColor = 'var(--border)'; }}
          placeholder="<h1>Hello {{FirstName}},</h1>..." />
      </Card>

      {/* Send Mode */}
      <Card>
        <h2 style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '1rem' }}>Send Mode</h2>
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          {(['immediate', 'batch', 'scheduled'] as const).map(m => (
            <button key={m} onClick={() => { setMode(m); if (m !== 'immediate') setShowBatchConfig(true); }}
              style={{ padding: '0.5rem 1.1rem', borderRadius: 'var(--radius-sm)',
                border: `1px solid ${mode === m ? 'var(--primary)' : 'var(--border)'}`,
                background: mode === m ? 'var(--primary-dim)' : 'transparent',
                color: mode === m ? 'var(--primary)' : 'var(--text-dim)',
                cursor: 'pointer', fontWeight: mode === m ? 600 : 400,
                fontSize: '0.85rem', textTransform: 'capitalize', fontFamily: 'Inter, sans-serif' }}>
              {m}
            </button>
          ))}
        </div>

        {(mode === 'batch' || mode === 'scheduled') && (
          <div>
            <button onClick={() => setShowBatchConfig(p => !p)}
              style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', marginBottom: '0.75rem' }}>
              {showBatchConfig ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {showBatchConfig ? 'Hide' : 'Show'} batch settings
            </button>
            {showBatchConfig && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(155px,1fr))', gap: '1rem' }}>
                <Input label="Batch Size" type="number" min="1" value={batchSize} onChange={e => setBatchSize(e.target.value)} hint="Emails per batch" />
                <Input label="Email Delay (ms)" type="number" min="0" value={emailDelay} onChange={e => setEmailDelay(e.target.value)} hint="Gap between emails" />
                <Input label="Batch Delay (ms)" type="number" min="0" value={batchDelay} onChange={e => setBatchDelay(e.target.value)} hint="Gap between batches" />
              </div>
            )}
            {mode === 'scheduled' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                <Input label="Scheduled Time" type="datetime-local" value={scheduledTime} onChange={e => setScheduledTime(e.target.value)} />
                <Input label="Notify Email (optional)" type="email" placeholder="notify@example.com" value={notifyEmail} onChange={e => setNotifyEmail(e.target.value)} />
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Send Button */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '1rem' }}>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>{contacts.length} recipients selected</span>
        <Button size="lg" loading={sending} onClick={handleSend} style={{ minWidth: 170, justifyContent: 'center' }}>
          <Send size={16} />
          {mode === 'scheduled' ? 'Schedule Campaign' : mode === 'batch' ? 'Start Batch Send' : 'Send Now'}
        </Button>
      </div>

      {/* Preview Modal */}
      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="Email Preview">
        {previewLoading
          ? <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}><Spinner /></div>
          : <div style={{ background: '#fff', borderRadius: 'var(--radius-sm)', padding: '1rem', maxHeight: 420, overflowY: 'auto' }}>
              <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </div>
        }
      </Modal>
    </div>
  );
}
