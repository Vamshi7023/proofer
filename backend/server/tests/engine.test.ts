import test from 'node:test';
import assert from 'node:assert/strict';
import { extractFactsFromText, normalizeExtractedProfile } from '../lib/cvParser.js';
import { flattenFounders, matchFounders } from '../lib/matcher.js';
import { generatePersonalizedEmail } from '../lib/emailGenerator.js';
import { generateEmailPermutations } from '../lib/domainVerifier.js';
import {
  assertSafeTestRecipient,
  createSmtpTransporter,
  getSmtpStatus,
  resolveSmtpConfig,
} from '../lib/mailer.js';
import { CUSTOM_MATCHED_PROFILES, loadStartups, SAMPLE_PROFILE } from '../lib/store.js';

test('CV parser extracts education, past companies, skills, interests, and proof points', () => {
  const cv = `
    Ananya Verma
    B.Tech Computer Science, IIT Bombay (2022)
    Software Engineer at Razorpay (2022-2025)
    - Built TypeScript and Go microservices processing 50k requests/min with 99.98% uptime.
    - Shipped AI Agents and MCP tool integrations in Python and Kubernetes.
    Interested in Developer Tools and FinTech infrastructure.
  `;
  const facts = extractFactsFromText({ rawCvText: cv });
  assert.ok(facts.education.includes('IIT Bombay'));
  assert.ok(facts.pastCompanies.includes('Razorpay'));
  assert.ok(facts.skills.includes('TypeScript'));
  assert.ok(facts.skills.includes('Go'));
  assert.ok(facts.skills.includes('Kubernetes'));
  assert.ok(facts.skills.includes('AI Agents'));
  assert.ok(facts.proofPoints.length >= 1);
});

test('Matcher ranks shared alumni and shared company founders highest with transparent reasons', async () => {
  const startups = await loadStartups();
  const founders = flattenFounders(startups);
  const profile = normalizeExtractedProfile(SAMPLE_PROFILE, {
    education: ['IIT Madras'],
    pastCompanies: ['Flipkart'],
    skills: ['TypeScript', 'Python', 'AI Agents', 'MCP'],
    interests: ['AI Agents & Tooling', 'Developer Tools & Open Source'],
    proofPoints: SAMPLE_PROFILE.proofPoints,
  });

  const matches = matchFounders(profile, founders);
  assert.ok(matches.length >= 30);
  // Top matches should include founders with IIT Madras or Flipkart or TypeScript/AI Agents overlap
  const topFiveNames = matches.slice(0, 5).map((m) => m.founder.name);
  assert.ok(
    topFiveNames.some((n) => ['Sahil Kini', 'Ramanathan RV', 'Dr. Pratyush Kumar', 'Lalit Keshre', 'Soham Ganatra'].includes(n)),
    `Expected top 5 to reflect IIT Madras / Flipkart / AI Agents fit, got: ${topFiveNames.join(', ')}`
  );
  assert.ok(matches[0].reasons.length > 0);
  assert.ok(matches[0].primaryWhyRelevant.length > 10);
});

test('Email generator produces grounded short cold emails without hallucination', async () => {
  const startups = await loadStartups();
  const founders = flattenFounders(startups);
  const matches = matchFounders(SAMPLE_PROFILE, founders);
  const top = matches[0];

  const email = generatePersonalizedEmail(SAMPLE_PROFILE, top, 'shared-ground');
  assert.ok(email.subject.length > 5);
  assert.ok(email.wordCount < 140, `Expected concise email, got ${email.wordCount} words`);
  assert.ok(email.groundingFacts.length >= 2);
  assert.ok(email.body.includes(top.founder.startupName));
});

test('Safety guard blocks real founder emails and startup domains', async () => {
  const startups = await loadStartups();
  assert.throws(() => assertSafeTestRecipient('vivek@sarvam.ai', startups), /Safety guard blocked/);
  assert.throws(() => assertSafeTestRecipient('anyone@razorpay.com', startups), /Safety guard blocked/);
  assert.doesNotThrow(() => assertSafeTestRecipient('candidate.test@gmail.com', startups));
});

test('Email permutation generator builds standard corporate patterns', () => {
  const perms = generateEmailPermutations('Dr. Vivek Raghavan', 'sarvam.ai');
  assert.deepEqual(perms.slice(0, 3), [
    'vivek@sarvam.ai',
    'vivek.raghavan@sarvam.ai',
    'vraghavan@sarvam.ai',
  ]);
});

test('Custom matched profiles include exactly the 6 target emails and pass safety guard', async () => {
  const expectedEmails = [
    't.k.vamshikrishna34@gmail.com',
    't.k.vamshi34@gmail.com',
    'tirumalagirivamshikrishna@gmail.com',
    'krishna.21mic7023@vitapstudent.ac.in',
    'vamshi.danfoss@gmail.com',
    'vamshi.krishna.vit1@gmail.com',
  ];
  assert.equal(CUSTOM_MATCHED_PROFILES.length, 6);
  const actualEmails = CUSTOM_MATCHED_PROFILES.map((p) => p.candidateEmails[0]);
  assert.deepEqual(actualEmails, expectedEmails);

  const startups = await loadStartups();
  for (const email of expectedEmails) {
    assert.doesNotThrow(() => assertSafeTestRecipient(email, startups));
  }

  const matches = matchFounders(SAMPLE_PROFILE, CUSTOM_MATCHED_PROFILES);
  assert.equal(matches.length, 6);
});

test('Anonymous SMTP relay config resolves with host and port only (no user/password)', () => {
  const cfg = resolveSmtpConfig({ host: '127.0.0.1', port: 25 });
  assert.equal(cfg.host, '127.0.0.1');
  assert.equal(cfg.port, 25);
  assert.equal(cfg.secure, false);
  assert.equal(cfg.user, undefined);
  assert.equal(cfg.pass, undefined);

  const transporter = createSmtpTransporter(cfg);
  assert.ok(transporter);

  const status = getSmtpStatus();
  assert.equal(status.host, 'smtp.gmail.com');
  assert.equal(status.port, 587);
  assert.equal(typeof status.configured, 'boolean');
});
