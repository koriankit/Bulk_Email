export interface User {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
  lastLogin?: string;
}

export interface SmtpConfig {
  _id: string;
  name: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  fromEmail: string;
  fromName?: string;
  isDefault: boolean;
  createdAt: string;
}

export interface EmailLog {
  _id: string;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  status: 'Sent' | 'Failed' | 'Error';
  errorMessage?: string;
  smtpConfig?: string;
  sentAt: string;
}

export interface ReportStats {
  total: number;
  sent: number;
  failed: number;
  success_rate: number;
}

export interface BatchStatus {
  isRunning: boolean;
  isPaused: boolean;
  total: number;
  sent: number;
  failed: number;
  currentBatch: number;
  totalBatches: number;
  nextBatchAt?: string;
  jobId?: string;
}

export interface DashboardStats {
  total_sent: number;
  total_failed: number;
  success_rate: number;
  active_jobs: number;
  scheduled_jobs: number;
}

export interface ScheduledJob {
  _id: string;
  subject: string;
  scheduledTime: string;
  status: 'scheduled' | 'running' | 'completed' | 'cancelled' | 'failed';
  contactCount: number;
  configName?: string;
  useBatch: boolean;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  notifyEmail?: string;
}

export interface Contact {
  Email: string;
  FirstName?: string;
  LastName?: string;
  Company?: string;
  [key: string]: string | undefined;
}
