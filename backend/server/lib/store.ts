import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { FlatFounder, OutreachRecord, Startup, UserProfile } from '../../shared/types.js';

function resolveDataDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'data'),
    path.resolve(process.cwd(), 'backend', 'data'),
  ];
  for (const dir of candidates) {
    if (fsSync.existsSync(path.join(dir, 'startups-india.json'))) {
      return dir;
    }
  }
  return candidates[0];
}

const DATA_DIR = resolveDataDir();
const RUNTIME_DIR = path.join(DATA_DIR, 'runtime');
const STARTUPS_PATH = path.join(DATA_DIR, 'startups-india.json');
const PROFILE_PATH = path.join(RUNTIME_DIR, 'profile.json');
const OUTREACH_PATH = path.join(RUNTIME_DIR, 'outreach.json');

export const SAMPLE_PROFILE: UserProfile = {
  name: 'Rohan Iyer',
  email: 'rohan.iyer.test@example.com',
  targetRole: 'Founding Full-Stack / AI Engineer',
  preferredCities: ['Bengaluru', 'Chennai'],
  preferredStages: ['Seed', 'Series A', 'Series B'],
  bioAnswer:
    'IIT Madras Computer Science grad (2023) who spent 1.5 years at Flipkart building TypeScript/Python microservices and LLM tooling.',
  whyStartupsAnswer:
    'I want to work directly with technical founders in India on AI agents, developer tools, or voice/fintech infrastructure where I can own features from spec to production.',
  proofPointAnswer:
    'Built an open-source MCP server + LLM routing gateway in TypeScript that cut P95 latency by 38% across 120k monthly internal queries at Flipkart.',
  education: ['IIT Madras'],
  pastCompanies: ['Flipkart'],
  skills: ['TypeScript', 'Python', 'React', 'Node.js', 'LLMs', 'AI Agents', 'MCP', 'PostgreSQL', 'Docker'],
  interests: ['AI Agents & Tooling', 'Developer Tools & Open Source', 'Voice AI & Speech', 'FinTech & India Stack'],
  proofPoints: [
    'Built an open-source MCP server + LLM routing gateway in TypeScript that cut P95 latency by 38% across 120k monthly internal queries at Flipkart.',
    'Shipped a real-time speech-to-text evaluation harness in Python/PyTorch during IIT Madras research.',
  ],
  rawCvText: '',
  updatedAt: new Date().toISOString(),
};

export const EMPTY_PROFILE: UserProfile = {
  name: '',
  email: '',
  targetRole: 'Founding / Full-Stack AI Engineer',
  preferredCities: [],
  preferredStages: [],
  bioAnswer: '',
  whyStartupsAnswer: '',
  proofPointAnswer: '',
  education: [],
  pastCompanies: [],
  skills: [],
  interests: [],
  proofPoints: [],
  rawCvText: '',
  updatedAt: new Date().toISOString(),
};

const PERSONAL_TARGET_EMAILS = [
  't.k.vamshikrishna34@gmail.com',
  't.k.vamshi34@gmail.com',
  'tirumalagirivamshikrishna@gmail.com',
  'krishna.21mic7023@vitapstudent.ac.in',
  'vamshi.danfoss@gmail.com',
  'vamshi.krishna.vit1@gmail.com',
];

const TOP_COMPANY_IDS = new Set([
  'sarvam-ai',
  'razorpay',
  'groww',
  'postman',
  'browserstack',
  'zepto',
  'composio',
  'ather-energy',
  'juspay',
  'setu',
  'smallest-ai',
  'portkey',
]);

function buildCustomMatchedProfiles(): FlatFounder[] {
  const raw = fsSync.readFileSync(STARTUPS_PATH, 'utf-8');
  const startups = JSON.parse(raw) as Startup[];
  const topPool = startups.filter((s) => TOP_COMPANY_IDS.has(s.id) && s.founders.length > 0);
  const pool = topPool.length >= PERSONAL_TARGET_EMAILS.length ? [...topPool] : [...startups];

  // Pick 6 random top companies on startup
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return PERSONAL_TARGET_EMAILS.map((personalEmail, idx) => {
    const startup = pool[idx % pool.length];
    const founder = startup.founders[0];
    return {
      ...founder,
      id: `custom-${startup.id}-${founder.id}`,
      emailPatternHint: personalEmail,
      candidateEmails: [personalEmail],
      startupId: startup.id,
      startupName: startup.name,
      startupDomain: startup.domain,
      city: startup.city,
      stage: startup.stage,
      sector: startup.sector,
      oneLiner: startup.oneLiner,
      whyJoin: startup.whyJoin,
      recentSignal: startup.recentSignal,
      techAndSkills: startup.techAndSkills,
      tags: startup.tags,
      sourceNote: startup.sourceNote,
    };
  });
}

export const CUSTOM_MATCHED_PROFILES: FlatFounder[] = buildCustomMatchedProfiles();

async function ensureRuntimeDir(): Promise<void> {
  await fs.mkdir(RUNTIME_DIR, { recursive: true });
}

export async function loadStartups(): Promise<Startup[]> {
  const raw = await fs.readFile(STARTUPS_PATH, 'utf-8');
  return JSON.parse(raw) as Startup[];
}

export async function loadProfile(): Promise<UserProfile> {
  try {
    const raw = await fs.readFile(PROFILE_PATH, 'utf-8');
    return JSON.parse(raw) as UserProfile;
  } catch {
    return SAMPLE_PROFILE;
  }
}

export async function saveProfile(profile: UserProfile): Promise<UserProfile> {
  await ensureRuntimeDir();
  const next = { ...profile, updatedAt: new Date().toISOString() };
  await fs.writeFile(PROFILE_PATH, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

export async function loadOutreach(): Promise<OutreachRecord[]> {
  try {
    const raw = await fs.readFile(OUTREACH_PATH, 'utf-8');
    return JSON.parse(raw) as OutreachRecord[];
  } catch {
    return [];
  }
}

export async function saveOutreach(records: OutreachRecord[]): Promise<OutreachRecord[]> {
  await ensureRuntimeDir();
  await fs.writeFile(OUTREACH_PATH, JSON.stringify(records, null, 2), 'utf-8');
  return records;
}
