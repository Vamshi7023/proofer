import { createRequire } from 'node:module';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import type { EmailAngle, OutreachRecord, OutreachStatus, UserProfile } from '../shared/types.js';
import { extractFactsFromText, normalizeExtractedProfile } from './lib/cvParser.js';
import { flattenFounders, matchFounders } from './lib/matcher.js';
import { generateFollowUpEmail, generatePersonalizedEmail } from './lib/emailGenerator.js';
import { generateEmailPermutations, verifyDomainDns } from './lib/domainVerifier.js';
import {
  getSmtpStatus,
  loadDotEnvValues,
  sendDirectSmtpBatch,
  sendSafeTestEmail,
} from './lib/mailer.js';
import {
  CUSTOM_MATCHED_PROFILES,
  EMPTY_PROFILE,
  SAMPLE_PROFILE,
  loadOutreach,
  loadProfile,
  loadStartups,
  saveOutreach,
  saveProfile,
} from './lib/store.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js') as (
  dataBuffer: Buffer
) => Promise<{ text: string }>;

const dotEnv = loadDotEnvValues();
const app = express();
const PORT = Number(process.env.PORT || dotEnv.PORT) || 5000;

const allowedOrigins = (process.env.CORS_ORIGIN || dotEnv.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors(
    allowedOrigins.length > 0
      ? { origin: allowedOrigins }
      : undefined
  )
);
app.use(express.json({ limit: '2mb' }));

app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'signalreach-backend' });
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: 'zero-api-key-local' });
});

app.get('/api/smtp-status', (_req, res) => {
  res.json(getSmtpStatus());
});

app.get('/api/startups', async (_req, res) => {
  try {
    const startups = await loadStartups();
    res.json({ startups, totalStartups: startups.length, totalFounders: flattenFounders(startups).length });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load startups' });
  }
});

app.get('/api/profile', async (_req, res) => {
  try {
    const profile = await loadProfile();
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load profile' });
  }
});

app.post('/api/profile', async (req, res) => {
  try {
    const body = req.body as Partial<UserProfile> & { reExtract?: boolean };
    const current = await loadProfile();
    let merged: UserProfile = {
      ...current,
      ...body,
      updatedAt: new Date().toISOString(),
    };

    if (body.reExtract) {
      const extracted = extractFactsFromText({
        rawCvText: merged.rawCvText,
        bioAnswer: merged.bioAnswer,
        whyStartupsAnswer: merged.whyStartupsAnswer,
        proofPointAnswer: merged.proofPointAnswer,
        targetRole: merged.targetRole,
      });
      merged = normalizeExtractedProfile(merged, extracted);
    }

    const saved = await saveProfile(merged);
    res.json(saved);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to save profile' });
  }
});

app.post('/api/profile/sample', async (_req, res) => {
  const saved = await saveProfile({ ...SAMPLE_PROFILE, updatedAt: new Date().toISOString() });
  res.json(saved);
});

app.post('/api/profile/reset', async (_req, res) => {
  const saved = await saveProfile({ ...EMPTY_PROFILE, updatedAt: new Date().toISOString() });
  res.json(saved);
});

app.post('/api/profile/upload-cv', upload.single('cv'), async (req, res) => {
  try {
    const current = await loadProfile();
    let rawText = '';
    let fileName = req.file?.originalname;

    if (req.file) {
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (ext === '.pdf' || req.file.mimetype === 'application/pdf') {
        const parsed = await pdfParse(req.file.buffer);
        rawText = parsed.text || '';
      } else {
        rawText = req.file.buffer.toString('utf-8');
      }
    } else if (typeof req.body?.rawCvText === 'string') {
      rawText = req.body.rawCvText;
      fileName = 'pasted-cv.txt';
    } else {
      res.status(400).json({ error: 'Please upload a PDF/TXT CV or paste CV text.' });
      return;
    }

    const extracted = extractFactsFromText({
      rawCvText: rawText,
      bioAnswer: current.bioAnswer,
      whyStartupsAnswer: current.whyStartupsAnswer,
      proofPointAnswer: current.proofPointAnswer,
      targetRole: current.targetRole,
    });

    const nextProfile: UserProfile = {
      ...current,
      rawCvText: rawText,
      cvFileName: fileName,
      education: extracted.education,
      pastCompanies: extracted.pastCompanies,
      skills: extracted.skills,
      interests: extracted.interests,
      proofPoints: extracted.proofPoints,
      updatedAt: new Date().toISOString(),
    };

    const saved = await saveProfile(nextProfile);
    res.json({ profile: saved, extracted });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not parse CV file' });
  }
});

app.get('/api/matches', async (_req, res) => {
  try {
    const profile = await loadProfile();
    const matches = matchFounders(profile, CUSTOM_MATCHED_PROFILES);
    res.json({ matches, profileUpdatedAt: profile.updatedAt });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to compute matches' });
  }
});

app.post('/api/emails/generate', async (req, res) => {
  try {
    const { founderId, angle } = req.body as { founderId: string; angle?: EmailAngle };
    const [profile, startups] = await Promise.all([loadProfile(), loadStartups()]);
    const founders = [...CUSTOM_MATCHED_PROFILES, ...flattenFounders(startups)];
    const matches = matchFounders(profile, founders);
    const match = matches.find((m) => m.founder.id === founderId);

    if (!match) {
      res.status(404).json({ error: 'Founder not found' });
      return;
    }

    const generated = generatePersonalizedEmail(profile, match, angle || 'shared-ground');
    res.json({ generated, match });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate email' });
  }
});

app.post('/api/emails/follow-up', async (req, res) => {
  try {
    const { outreachId } = req.body as { outreachId: string };
    const [profile, records] = await Promise.all([loadProfile(), loadOutreach()]);
    const existing = records.find((r) => r.id === outreachId);
    if (!existing) {
      res.status(404).json({ error: 'Outreach record not found' });
      return;
    }
    const followUp = generateFollowUpEmail(
      profile,
      existing.founderName,
      existing.startupName,
      existing.subject
    );
    res.json(followUp);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate follow-up' });
  }
});

app.post('/api/emails/test-send', async (req, res) => {
  try {
    const {
      founderId,
      angle,
      subject,
      body,
      groundingFacts,
      mode,
      testRecipient,
      smtpConfig,
      outreachId,
    } = req.body as {
      founderId: string;
      angle: EmailAngle;
      subject: string;
      body: string;
      groundingFacts?: string[];
      mode: 'ethereal' | 'custom-smtp' | 'local-simulated';
      testRecipient: string;
      smtpConfig?: { host: string; port: number; secure: boolean; user: string; pass: string };
      outreachId?: string;
    };

    const [profile, startups, records] = await Promise.all([
      loadProfile(),
      loadStartups(),
      loadOutreach(),
    ]);
    const founder = [...CUSTOM_MATCHED_PROFILES, ...flattenFounders(startups)].find(
      (f) => f.id === founderId
    );
    if (!founder) {
      res.status(404).json({ error: 'Founder not found' });
      return;
    }

    const sendResult = await sendSafeTestEmail(
      {
        mode: 'custom-smtp',
        testRecipient: testRecipient || founder.candidateEmails[0] || profile.email || '',
        subject,
        body,
        senderName: profile.name || 'Candidate',
        senderEmail: profile.email || undefined,
      },
      startups
    );

    const now = new Date().toISOString();
    const followUpDate = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    let updatedRecord: OutreachRecord;
    const existingIdx = outreachId ? records.findIndex((r) => r.id === outreachId) : -1;
    if (existingIdx >= 0) {
      updatedRecord = {
        ...records[existingIdx],
        angle,
        subject,
        body,
        groundingFacts: groundingFacts || records[existingIdx].groundingFacts,
        status: 'Test Sent',
        testRecipient: sendResult.actualRecipient,
        deliveryMode: sendResult.deliveryMode,
        previewUrl: sendResult.previewUrl,
        sentAt: now,
        followUpDate,
        updatedAt: now,
      };
      records[existingIdx] = updatedRecord;
    } else {
      updatedRecord = {
        id: `out_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        founderId: founder.id,
        founderName: founder.name,
        founderRole: founder.role,
        startupId: founder.startupId,
        startupName: founder.startupName,
        startupDomain: founder.startupDomain,
        angle: angle || 'shared-ground',
        subject,
        body,
        groundingFacts: groundingFacts || [],
        status: 'Test Sent',
        testRecipient: sendResult.actualRecipient,
        deliveryMode: sendResult.deliveryMode,
        previewUrl: sendResult.previewUrl,
        notes: sendResult.note,
        followUpDate,
        sentAt: now,
        createdAt: now,
        updatedAt: now,
      };
      records.unshift(updatedRecord);
    }

    await saveOutreach(records);
    res.json({ sendResult, record: updatedRecord, records });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Test send failed' });
  }
});

app.post('/api/emails/send-all', async (req, res) => {
  try {
    const { founderIds, recipients, angle, subject, body, groundingFacts, smtpConfig } = req.body as {
      founderIds: string[];
      recipients?: { founderId: string; email: string }[];
      angle: EmailAngle;
      subject: string;
      body: string;
      groundingFacts?: string[];
      smtpConfig?: { host: string; port: number; secure: boolean; user: string; pass: string };
    };

    if (!Array.isArray(founderIds) || founderIds.length === 0) {
      res.status(400).json({ error: 'Select at least one email recipient.' });
      return;
    }

    const [profile, startups, records] = await Promise.all([
      loadProfile(),
      loadStartups(),
      loadOutreach(),
    ]);
    const allFounders = [...CUSTOM_MATCHED_PROFILES, ...flattenFounders(startups)];
    const targets = founderIds
      .map((id) => allFounders.find((f) => f.id === id))
      .filter((f): f is NonNullable<typeof f> => Boolean(f));

    if (targets.length === 0) {
      res.status(404).json({ error: 'No matching recipients found.' });
      return;
    }

    const emailOverrideMap = new Map((recipients || []).map((r) => [r.founderId, r.email]));
    const batchItems = targets.map((founder) => ({
      founderId: founder.id,
      recipient: emailOverrideMap.get(founder.id) || founder.candidateEmails[0] || '',
      subject,
      body,
    }));

    const results = await sendDirectSmtpBatch(
      batchItems,
      profile.name || 'Candidate',
      profile.email || undefined,
      undefined,
      startups
    );

    const now = new Date().toISOString();
    const followUpDate = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    for (const r of results) {
      if (!r.ok) continue;
      const founder = targets.find((f) => f.id === r.founderId);
      if (!founder) continue;
      const newRecord: OutreachRecord = {
        id: `out_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        founderId: founder.id,
        founderName: founder.name,
        founderRole: founder.role,
        startupId: founder.startupId,
        startupName: founder.startupName,
        startupDomain: founder.startupDomain,
        angle: angle || 'shared-ground',
        subject,
        body,
        groundingFacts: groundingFacts || [],
        status: 'Test Sent',
        testRecipient: r.recipient,
        deliveryMode: 'custom-smtp',
        notes: r.note || `Delivered via SMTP to ${r.recipient}`,
        followUpDate,
        sentAt: now,
        createdAt: now,
        updatedAt: now,
      };
      records.unshift(newRecord);
    }

    await saveOutreach(records);
    res.json({ results, records });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Direct send all failed' });
  }
});

app.get('/api/outreach', async (_req, res) => {
  const records = await loadOutreach();
  res.json({ records });
});

app.patch('/api/outreach/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes, followUpDate, subject, body } = req.body as {
      status?: OutreachStatus;
      notes?: string;
      followUpDate?: string;
      subject?: string;
      body?: string;
    };
    const records = await loadOutreach();
    const idx = records.findIndex((r) => r.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Outreach record not found' });
      return;
    }
    records[idx] = {
      ...records[idx],
      ...(status !== undefined ? { status } : {}),
      ...(notes !== undefined ? { notes } : {}),
      ...(followUpDate !== undefined ? { followUpDate } : {}),
      ...(subject !== undefined ? { subject } : {}),
      ...(body !== undefined ? { body } : {}),
      updatedAt: new Date().toISOString(),
    };
    await saveOutreach(records);
    res.json({ record: records[idx], records });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update record' });
  }
});

app.delete('/api/outreach/:id', async (req, res) => {
  const { id } = req.params;
  const records = await loadOutreach();
  const filtered = records.filter((r) => r.id !== id);
  await saveOutreach(filtered);
  res.json({ records: filtered });
});

app.post('/api/verify-domain', async (req, res) => {
  try {
    const { domain, founderName } = req.body as { domain: string; founderName?: string };
    if (!domain) {
      res.status(400).json({ error: 'Domain is required' });
      return;
    }
    const dnsResult = await verifyDomainDns(domain);
    const permutations = founderName ? generateEmailPermutations(founderName, dnsResult.domain) : [];
    res.json({ dnsResult, permutations });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Domain verification failed' });
  }
});

app.listen(PORT, () => {
  console.log(`SignalReach API listening on http://localhost:${PORT}`);
});
