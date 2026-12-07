import type {
  DomainVerificationResult,
  EmailAngle,
  GeneratedEmail,
  MatchedFounder,
  OutreachRecord,
  OutreachStatus,
  Startup,
  UserProfile,
} from './shared/types';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const apiUrl = (path: string) => `${API_BASE}${path}`;

async function handleJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    if (!res.ok) {
      throw new Error(`Request failed with status ${res.status}`);
    }
    throw new Error('Invalid JSON response from server');
  }
  if (!res.ok) {
    const errMsg = typeof data.error === 'string' ? data.error : `Request failed with status ${res.status}`;
    throw new Error(errMsg);
  }
  return data as T;
}

export const api = {
  async getSmtpStatus(): Promise<{
    configured: boolean;
    host: string;
    port: number;
    user: string;
  }> {
    return handleJson(await fetch(apiUrl('/api/smtp-status')));
  },

  async getStartups(): Promise<{ startups: Startup[]; totalStartups: number; totalFounders: number }> {
    return handleJson(await fetch(apiUrl('/api/startups')));
  },

  async getProfile(): Promise<UserProfile> {
    return handleJson(await fetch(apiUrl('/api/profile')));
  },

  async saveProfile(profile: Partial<UserProfile> & { reExtract?: boolean }): Promise<UserProfile> {
    return handleJson(
      await fetch(apiUrl('/api/profile'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      })
    );
  },

  async loadSampleProfile(): Promise<UserProfile> {
    return handleJson(await fetch(apiUrl('/api/profile/sample'), { method: 'POST' }));
  },

  async resetProfile(): Promise<UserProfile> {
    return handleJson(await fetch(apiUrl('/api/profile/reset'), { method: 'POST' }));
  },

  async uploadCvFile(file: File): Promise<{ profile: UserProfile }> {
    const form = new FormData();
    form.append('cv', file);
    return handleJson(await fetch(apiUrl('/api/profile/upload-cv'), { method: 'POST', body: form }));
  },

  async uploadCvText(rawCvText: string): Promise<{ profile: UserProfile }> {
    return handleJson(
      await fetch(apiUrl('/api/profile/upload-cv'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawCvText }),
      })
    );
  },

  async getMatches(): Promise<{ matches: MatchedFounder[]; profileUpdatedAt: string }> {
    return handleJson(await fetch(apiUrl('/api/matches')));
  },

  async generateEmail(
    founderId: string,
    angle: EmailAngle
  ): Promise<{ generated: GeneratedEmail; match: MatchedFounder }> {
    return handleJson(
      await fetch(apiUrl('/api/emails/generate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ founderId, angle }),
      })
    );
  },

  async generateFollowUp(outreachId: string): Promise<{ subject: string; body: string }> {
    return handleJson(
      await fetch(apiUrl('/api/emails/follow-up'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outreachId }),
      })
    );
  },

  async testSendEmail(payload: {
    founderId: string;
    angle: EmailAngle;
    subject: string;
    body: string;
    groundingFacts: string[];
    mode: 'ethereal' | 'custom-smtp' | 'local-simulated';
    testRecipient: string;
    smtpConfig?: { host: string; port: number; secure: boolean; user: string; pass: string };
    outreachId?: string;
  }): Promise<{
    sendResult: {
      ok: boolean;
      deliveryMode: string;
      actualRecipient: string;
      previewUrl?: string;
      messageId: string;
      note: string;
    };
    record: OutreachRecord;
    records: OutreachRecord[];
  }> {
    return handleJson(
      await fetch(apiUrl('/api/emails/test-send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    );
  },

  async sendAllEmails(payload: {
    founderIds: string[];
    recipients?: { founderId: string; email: string }[];
    angle: EmailAngle;
    subject: string;
    body: string;
    groundingFacts: string[];
    smtpConfig?: { host: string; port: number; secure: boolean; user: string; pass: string };
  }): Promise<{
    results: {
      founderId: string;
      recipient: string;
      ok: boolean;
      messageId?: string;
      note?: string;
      error?: string;
    }[];
    records: OutreachRecord[];
  }> {
    return handleJson(
      await fetch(apiUrl('/api/emails/send-all'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    );
  },

  async getOutreach(): Promise<{ records: OutreachRecord[] }> {
    return handleJson(await fetch(apiUrl('/api/outreach')));
  },

  async updateOutreach(
    id: string,
    patch: {
      status?: OutreachStatus;
      notes?: string;
      followUpDate?: string;
      subject?: string;
      body?: string;
    }
  ): Promise<{ record: OutreachRecord; records: OutreachRecord[] }> {
    return handleJson(
      await fetch(apiUrl(`/api/outreach/${encodeURIComponent(id)}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
    );
  },

  async deleteOutreach(id: string): Promise<{ records: OutreachRecord[] }> {
    return handleJson(
      await fetch(apiUrl(`/api/outreach/${encodeURIComponent(id)}`), { method: 'DELETE' })
    );
  },

  async verifyDomain(
    domain: string,
    founderName?: string
  ): Promise<{ dnsResult: DomainVerificationResult; permutations: string[] }> {
    return handleJson(
      await fetch(apiUrl('/api/verify-domain'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain, founderName }),
      })
    );
  },
};
