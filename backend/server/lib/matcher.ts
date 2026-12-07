import type {
  FlatFounder,
  MatchReason,
  MatchedFounder,
  Startup,
  UserProfile,
} from '../../shared/types.js';

export function flattenFounders(startups: Startup[]): FlatFounder[] {
  const flat: FlatFounder[] = [];
  for (const startup of startups) {
    for (const founder of startup.founders) {
      flat.push({
        ...founder,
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
      });
    }
  }
  return flat;
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9+.#\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function tokenize(text: string): Set<string> {
  const stopWords = new Set([
    'and', 'the', 'for', 'with', 'from', 'into', 'that', 'this', 'your', 'our',
    'are', 'was', 'were', 'have', 'has', 'building', 'built', 'startup', 'startups',
    'india', 'indian', 'platform', 'tools', 'system', 'systems', 'work', 'working',
  ]);
  const tokens = normalizeToken(text)
    .split(' ')
    .filter((t) => t.length >= 2 && !stopWords.has(t));
  return new Set(tokens);
}

function isIit(inst: string): boolean {
  return /\biit\b/i.test(inst);
}

function isBits(inst: string): boolean {
  return /\bbits\b/i.test(inst);
}

function isNitOrIiit(inst: string): boolean {
  return /\bnit\b|\biiit\b/i.test(inst);
}

function isIim(inst: string): boolean {
  return /\biim\b|\bxlri\b|\bisb\b/i.test(inst);
}

export function matchFounders(
  profile: UserProfile,
  founders: FlatFounder[]
): MatchedFounder[] {
  const userEduNorm = profile.education.map(normalizeToken);
  const userCompNorm = profile.pastCompanies.map(normalizeToken);
  const userSkillsNorm = profile.skills.map(normalizeToken);
  const userInterestText = [
    ...profile.interests,
    profile.bioAnswer,
    profile.whyStartupsAnswer,
    profile.targetRole,
  ].join(' ');
  const userInterestTokens = tokenize(userInterestText);
  const userRoleLower = profile.targetRole.toLowerCase();

  const results: MatchedFounder[] = founders.map((founder) => {
    const reasons: MatchReason[] = [];
    const sharedEducation: string[] = [];
    const sharedCompanies: string[] = [];
    const matchedSkills: string[] = [];
    const matchedInterests: string[] = [];

    // 1. Education matching (max 25 pts)
    let eduScore = 0;
    for (const fEdu of founder.education) {
      const fNorm = normalizeToken(fEdu);
      const exact = userEduNorm.some(
        (u) => u === fNorm || u.includes(fNorm) || fNorm.includes(u)
      );
      if (exact) {
        sharedEducation.push(fEdu);
        eduScore = 25;
      }
    }
    if (sharedEducation.length > 0) {
      reasons.push({
        type: 'education',
        label: `Shared alma mater: ${sharedEducation.join(', ')}`,
        detail: `Both you and ${founder.name} studied at ${sharedEducation.join(', ')}.`,
        points: 25,
      });
    } else {
      // Check peer alumni network (e.g. IIT <-> IIT, NIT <-> NIT, IIM <-> IIM)
      const peerMatch =
        (profile.education.some(isIit) && founder.education.some(isIit) && 'IIT alumni network') ||
        (profile.education.some(isBits) && founder.education.some(isBits) && 'BITS alumni network') ||
        (profile.education.some(isNitOrIiit) && founder.education.some(isNitOrIiit) && 'NIT/IIIT engineering network') ||
        (profile.education.some(isIim) && founder.education.some(isIim) && 'IIM/B-school network');
      if (peerMatch) {
        eduScore = 10;
        reasons.push({
          type: 'education',
          label: `Peer ${peerMatch}`,
          detail: `Shared ${peerMatch} background (${founder.education.join(', ')}).`,
          points: 10,
        });
      }
    }

    // 2. Past company / ecosystem overlap (max 25 pts)
    let compScore = 0;
    for (const fComp of founder.pastCompanies) {
      const fNorm = normalizeToken(fComp);
      if (fNorm === normalizeToken(founder.startupName)) continue;
      const exact = userCompNorm.some(
        (u) => u === fNorm || (u.length > 3 && (u.includes(fNorm) || fNorm.includes(u)))
      );
      if (exact) {
        sharedCompanies.push(fComp);
        compScore = 25;
      }
    }
    if (sharedCompanies.length > 0) {
      reasons.push({
        type: 'company',
        label: `Shared company alumni: ${sharedCompanies.join(', ')}`,
        detail: `${founder.name} previously worked at ${sharedCompanies.join(', ')}, matching your background.`,
        points: 25,
      });
    }

    // 3. Skill & technical stack fit (max 28 pts)
    const founderSkillPool = [...founder.techAndSkills, ...founder.focusAreas];
    for (const target of founderSkillPool) {
      const tNorm = normalizeToken(target);
      const hit = userSkillsNorm.some(
        (u) => u === tNorm || (u.length >= 3 && (tNorm.includes(u) || u.includes(tNorm)))
      );
      if (hit && !matchedSkills.includes(target)) {
        matchedSkills.push(target);
      }
    }
    const skillScore = Math.min(28, matchedSkills.length * 7);
    if (matchedSkills.length > 0) {
      reasons.push({
        type: 'skill',
        label: `${matchedSkills.length} matching stack/skills`,
        detail: `Direct overlap on ${matchedSkills.slice(0, 4).join(', ')}.`,
        points: skillScore,
      });
    }

    // 4. Domain & interest alignment (max 22 pts)
    const startupInterestText = [
      founder.sector,
      ...founder.tags,
      ...founder.focusAreas,
      founder.oneLiner,
    ].join(' ');
    const startupTokens = tokenize(startupInterestText);

    const tokenHits: string[] = [];
    for (const tok of userInterestTokens) {
      if (startupTokens.has(tok)) {
        tokenHits.push(tok);
      }
    }
    for (const tag of [...founder.tags, founder.sector]) {
      const tagNorm = normalizeToken(tag);
      const matchesUserInterest = profile.interests.some((ui) => {
        const uiNorm = normalizeToken(ui);
        return (
          uiNorm.includes(tagNorm) ||
          tagNorm.includes(uiNorm) ||
          tagNorm.split(' ').some((w) => w.length >= 4 && uiNorm.includes(w))
        );
      });
      if (matchesUserInterest && !matchedInterests.includes(tag)) {
        matchedInterests.push(tag);
      }
    }

    const interestScore = Math.min(
      22,
      matchedInterests.length * 7 + Math.min(8, tokenHits.length * 2)
    );
    if (matchedInterests.length > 0 || tokenHits.length >= 2) {
      const summaryItems =
        matchedInterests.length > 0
          ? matchedInterests.slice(0, 3).join(', ')
          : tokenHits.slice(0, 3).join(', ');
      reasons.push({
        type: 'interest',
        label: `Domain fit: ${summaryItems}`,
        detail: `Aligns with your stated interest in ${summaryItems}.`,
        points: interestScore,
      });
    }

    // 5. Role, stage & city fit (max 10 pts)
    let roleStageScore = 0;
    const isTechnicalUser = /engineer|developer|ml|ai|research|architect|data|systems|swe/i.test(
      userRoleLower
    );
    const isProductUser = /product|pm|growth|founder|chief of staff|strategy|ops|design/i.test(
      userRoleLower
    );
    const isTechFounder = /cto|chief technology|tech/i.test(founder.role);
    const isCeoFounder = /ceo|co-founder|founder/i.test(founder.role);

    if ((isTechnicalUser && isTechFounder) || (isProductUser && isCeoFounder)) {
      roleStageScore += 4;
    } else if (isCeoFounder) {
      roleStageScore += 2;
    }

    if (
      profile.preferredCities.length === 0 ||
      profile.preferredCities.some((c) => founder.city.toLowerCase().includes(c.toLowerCase()))
    ) {
      roleStageScore += 3;
    }

    if (
      profile.preferredStages.length === 0 ||
      profile.preferredStages.some((s) => founder.stage.toLowerCase().includes(s.toLowerCase()))
    ) {
      roleStageScore += 3;
    }

    if (roleStageScore >= 6) {
      reasons.push({
        type: 'role',
        label: `${founder.stage} · ${founder.city}`,
        detail: `${founder.role} is a high-signal point of contact for ${profile.targetRole}.`,
        points: roleStageScore,
      });
    }

    const rawTotal = eduScore + compScore + skillScore + interestScore + roleStageScore;
    const score = Math.min(99, Math.max(12, rawTotal));

    // Build crisp one-line summary of why this person is relevant
    const topParts: string[] = [];
    if (sharedEducation.length > 0) {
      topParts.push(`Both ${sharedEducation[0]} alumni`);
    } else if (eduScore >= 10) {
      topParts.push(`Peer ${founder.education[0]} network`);
    }
    if (sharedCompanies.length > 0) {
      topParts.push(`Ex-${sharedCompanies[0]} overlap`);
    }
    if (matchedSkills.length > 0) {
      topParts.push(`${matchedSkills.slice(0, 3).join(' + ')} stack match`);
    }
    if (matchedInterests.length > 0 && topParts.length < 2) {
      topParts.push(`Shared focus in ${matchedInterests.slice(0, 2).join(' & ')}`);
    }
    if (topParts.length === 0) {
      topParts.push(`${founder.sector} (${founder.stage}) aligned with ${profile.targetRole}`);
    }

    return {
      founder,
      score,
      breakdown: {
        education: eduScore,
        company: compScore,
        skills: skillScore,
        interests: interestScore,
        roleStage: roleStageScore,
      },
      reasons: reasons.sort((a, b) => b.points - a.points),
      sharedEducation,
      sharedCompanies,
      matchedSkills,
      matchedInterests,
      primaryWhyRelevant: topParts.join(' · '),
    };
  });

  return results.sort((a, b) => b.score - a.score);
}
