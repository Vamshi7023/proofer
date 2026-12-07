import type {
  EmailAngle,
  GeneratedEmail,
  MatchedFounder,
  UserProfile,
} from '../../shared/types.js';

const CLICHE_PHRASES = [
  'hope this email finds you well',
  'i hope you are doing well',
  'delighted to reach out',
  'synergy',
  'rockstar',
  'passionate self-starter',
  'to whom it may concern',
];

function firstName(fullName: string): string {
  const cleaned = fullName.replace(/^Dr\.\s+|^Prof\.\s+/i, '').trim();
  return cleaned.split(/\s+/)[0] || fullName;
}

function pickProofPoint(profile: UserProfile): { text: string; isFallback: boolean } {
  if (profile.proofPoints.length > 0) {
    return { text: profile.proofPoints[0], isFallback: false };
  }
  if (profile.proofPointAnswer.trim()) {
    return { text: profile.proofPointAnswer.trim(), isFallback: false };
  }
  if (profile.skills.length > 0) {
    return {
      text: `hands-on experience shipping with ${profile.skills.slice(0, 3).join(', ')}`,
      isFallback: true,
    };
  }
  return {
    text: `background working toward ${profile.targetRole}`,
    isFallback: true,
  };
}

function auditEmail(
  subject: string,
  body: string,
  hasProofPoint: boolean
): { wordCount: number; warnings: string[] } {
  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
  const warnings: string[] = [];
  const lower = `${subject} ${body}`.toLowerCase();

  for (const phrase of CLICHE_PHRASES) {
    if (lower.includes(phrase)) {
      warnings.push(`Avoid generic filler: "${phrase}"`);
    }
  }
  if (wordCount > 130) {
    warnings.push(`Email is ${wordCount} words — aim for under 120 words for higher founder reply rates.`);
  }
  if (!hasProofPoint) {
    warnings.push('Add a concrete metric or project proof point in your profile to strengthen this email.');
  }

  return { wordCount, warnings };
}

export function generatePersonalizedEmail(
  profile: UserProfile,
  match: MatchedFounder,
  angle: EmailAngle = 'shared-ground'
): GeneratedEmail {
  const { founder } = match;
  const fFirst = firstName(founder.name);
  const userFirst = firstName(profile.name);
  const proof = pickProofPoint(profile);
  const groundingFacts: string[] = [];

  // Build authentic shared-ground opener
  let connectionLine = '';
  if (match.sharedEducation.length > 0 && match.sharedCompanies.length > 0) {
    connectionLine = `Fellow ${match.sharedEducation[0]} alum and ex-${match.sharedCompanies[0]} here — following what you're building at ${founder.startupName}.`;
    groundingFacts.push(`Shared education: ${match.sharedEducation[0]}`);
    groundingFacts.push(`Shared past company: ${match.sharedCompanies[0]}`);
  } else if (match.sharedEducation.length > 0) {
    connectionLine = `Fellow ${match.sharedEducation[0]} alum here — been closely following ${founder.startupName}'s work on ${founder.tags[0] || founder.sector}.`;
    groundingFacts.push(`Shared education: ${match.sharedEducation[0]}`);
  } else if (match.sharedCompanies.length > 0) {
    connectionLine = `I saw you previously built at ${match.sharedCompanies[0]} — I also worked at ${match.sharedCompanies[0]} and have been tracking ${founder.startupName}.`;
    groundingFacts.push(`Shared past company: ${match.sharedCompanies[0]}`);
  } else if (match.reasons.some((r) => r.type === 'education')) {
    connectionLine = `Fellow ${founder.education[0]?.includes('IIT') ? 'IIT' : 'engineering'} alum here — impressed by ${founder.startupName}'s momentum in ${founder.sector}.`;
    groundingFacts.push(`Peer alumni network: ${founder.education[0]}`);
  } else {
    connectionLine = `Been following ${founder.startupName}'s recent push (${founder.recentSignal.replace(/\.$/, '')}).`;
  }

  groundingFacts.push(`Startup signal: ${founder.recentSignal}`);
  if (match.matchedSkills.length > 0) {
    groundingFacts.push(`Overlapping skills: ${match.matchedSkills.slice(0, 4).join(', ')}`);
  }
  if (!proof.isFallback) {
    groundingFacts.push(`Your proof point: ${proof.text}`);
  }

  const stackPhrase =
    match.matchedSkills.length > 0
      ? `especially around ${match.matchedSkills.slice(0, 3).join(', ')}`
      : `for your ${founder.sector.toLowerCase()} stack`;

  const whyStartupLine =
    profile.whyStartupsAnswer.trim() ||
    `I'm looking to join an early/high-velocity team like ${founder.startupName} where I can own outcomes end-to-end.`;

  let subject = '';
  let body = '';

  if (angle === 'shared-ground') {
    const sharedTag =
      match.sharedEducation[0] ||
      match.sharedCompanies[0] ||
      match.matchedSkills[0] ||
      founder.sector;
    subject = `${sharedTag} → ${profile.targetRole} at ${founder.startupName}`;
    body = [
      `Hi ${fFirst},`,
      '',
      connectionLine,
      '',
      `I'm a ${profile.targetRole} (${[...profile.education.slice(0, 1), ...profile.pastCompanies.slice(0, 1)].filter(Boolean).join(', ') || 'builder'}). Most recently: ${proof.text}.`,
      '',
      `${founder.recentSignal} That caught my eye ${stackPhrase}. ${whyStartupLine}`,
      '',
      `Open to a quick 15-min chat next week to see if I can help ship on your roadmap?`,
      '',
      `Best,`,
      `${profile.name}`,
    ].join('\n');
  } else if (angle === 'builder-proof') {
    subject = `Quick note on ${founder.startupName} (${match.matchedSkills.slice(0, 2).join(' + ') || profile.targetRole})`;
    body = [
      `Hi ${fFirst},`,
      '',
      `Saw ${founder.startupName}'s work on ${founder.oneLiner.charAt(0).toLowerCase() + founder.oneLiner.slice(1)} (${founder.recentSignal.replace(/\.$/, '')}).`,
      '',
      `Relevant proof from my side: ${proof.text}.`,
      '',
      `${match.sharedEducation[0] ? `Also a fellow ${match.sharedEducation[0]} alum — ` : match.sharedCompanies[0] ? `Also ex-${match.sharedCompanies[0]} — ` : ''}I'd love to bring my ${match.matchedSkills.slice(0, 3).join(', ') || profile.skills.slice(0, 3).join(', ') || 'product & engineering'} experience to ${founder.startupName} as a ${profile.targetRole}.`,
      '',
      `Worth a brief 15-min call this week?`,
      '',
      `Cheers,`,
      `${userFirst}`,
    ].join('\n');
  } else {
    // concise-backdoor
    subject = `${profile.targetRole} · ${founder.startupName}`;
    body = [
      `Hi ${fFirst},`,
      '',
      `${connectionLine}`,
      '',
      `Proof point: ${proof.text}. Stack fit: ${match.matchedSkills.slice(0, 3).join(', ') || profile.skills.slice(0, 3).join(', ') || profile.targetRole}.`,
      '',
      `If you're hiring or open to high-ownership ${profile.targetRole} talent at ${founder.startupName}, could we grab 15 mins?`,
      '',
      `— ${profile.name}`,
    ].join('\n');
  }

  const { wordCount, warnings } = auditEmail(subject, body, !proof.isFallback);

  return {
    subject,
    body,
    angle,
    wordCount,
    groundingFacts,
    warnings,
  };
}

export function generateFollowUpEmail(
  profile: UserProfile,
  founderName: string,
  startupName: string,
  originalSubject: string
): { subject: string; body: string } {
  const fFirst = firstName(founderName);
  const subject = originalSubject.startsWith('Re:')
    ? originalSubject
    : `Re: ${originalSubject}`;
  const body = [
    `Hi ${fFirst},`,
    '',
    `Bumping this briefly in case it got buried — still excited about what ${startupName} is building and would love to contribute as a ${profile.targetRole}.`,
    '',
    `Happy to share a short teardown or code sample relevant to your roadmap if helpful.`,
    '',
    `Best,`,
    `${profile.name}`,
  ].join('\n');

  return { subject, body };
}
