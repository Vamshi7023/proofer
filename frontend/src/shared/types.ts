export type OutreachStatus =
  | 'Drafted'
  | 'Test Sent'
  | 'Replied'
  | 'Intro Call'
  | 'Follow-up Due'
  | 'Archived';

export type EmailAngle = 'shared-ground' | 'builder-proof' | 'concise-backdoor';

export interface UserProfile {
  name: string;
  email: string;
  targetRole: string;
  preferredCities: string[];
  preferredStages: string[];
  bioAnswer: string;
  whyStartupsAnswer: string;
  proofPointAnswer: string;
  education: string[];
  pastCompanies: string[];
  skills: string[];
  interests: string[];
  proofPoints: string[];
  rawCvText: string;
  cvFileName?: string;
  updatedAt: string;
}

export interface Founder {
  id: string;
  name: string;
  role: string;
  bio: string;
  education: string[];
  pastCompanies: string[];
  focusAreas: string[];
  linkedinUrl: string;
  xHandle?: string;
  emailPatternHint: string;
  candidateEmails: string[];
}

export interface Startup {
  id: string;
  name: string;
  domain: string;
  city: string;
  stage: 'Seed' | 'Series A' | 'Series B' | 'Series C+' | 'Growth / Pre-IPO';
  sector:
    | 'AI & Voice'
    | 'DevTools & Open Source'
    | 'FinTech & Infra'
    | 'DeepTech, Space & Mobility'
    | 'B2B SaaS & Security'
    | 'HealthTech & Consumer';
  oneLiner: string;
  whyJoin: string;
  recentSignal: string;
  techAndSkills: string[];
  tags: string[];
  sourceNote: string;
  founders: Founder[];
}

export interface FlatFounder extends Founder {
  startupId: string;
  startupName: string;
  startupDomain: string;
  city: string;
  stage: Startup['stage'];
  sector: Startup['sector'];
  oneLiner: string;
  whyJoin: string;
  recentSignal: string;
  techAndSkills: string[];
  tags: string[];
  sourceNote: string;
}

export interface MatchReason {
  type: 'education' | 'company' | 'skill' | 'interest' | 'role';
  label: string;
  detail: string;
  points: number;
}

export interface ScoreBreakdown {
  education: number;
  company: number;
  skills: number;
  interests: number;
  roleStage: number;
}

export interface MatchedFounder {
  founder: FlatFounder;
  score: number;
  breakdown: ScoreBreakdown;
  reasons: MatchReason[];
  sharedEducation: string[];
  sharedCompanies: string[];
  matchedSkills: string[];
  matchedInterests: string[];
  primaryWhyRelevant: string;
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  angle: EmailAngle;
  wordCount: number;
  groundingFacts: string[];
  warnings: string[];
}

export interface OutreachRecord {
  id: string;
  founderId: string;
  founderName: string;
  founderRole: string;
  startupId: string;
  startupName: string;
  startupDomain: string;
  angle: EmailAngle;
  subject: string;
  body: string;
  groundingFacts: string[];
  status: OutreachStatus;
  testRecipient?: string;
  deliveryMode?: 'ethereal' | 'custom-smtp' | 'local-simulated';
  previewUrl?: string;
  notes: string;
  followUpDate?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DomainVerificationResult {
  domain: string;
  hasMx: boolean;
  mxHosts: { exchange: string; priority: number }[];
  mailProvider: string;
  hasSpf: boolean;
  hasDmarc: boolean;
  isCatchAllRisk: string;
  checkedAt: string;
  error?: string;
}
