import type { UserProfile } from '../../shared/types.js';

const KNOWN_INSTITUTIONS: { canonical: string; patterns: RegExp[] }[] = [
  { canonical: 'IIT Madras', patterns: [/\biit[\s-]?madras\b/i, /\biitm\b/i, /\bindian institute of technology[\s,]+madras\b/i] },
  { canonical: 'IIT Bombay', patterns: [/\biit[\s-]?bombay\b/i, /\biitb\b/i, /\bindian institute of technology[\s,]+bombay\b/i] },
  { canonical: 'IIT Delhi', patterns: [/\biit[\s-]?delhi\b/i, /\biitd\b/i, /\bindian institute of technology[\s,]+delhi\b/i] },
  { canonical: 'IIT Kharagpur', patterns: [/\biit[\s-]?kharagpur\b/i, /\biitkgp\b/i, /\bindian institute of technology[\s,]+kharagpur\b/i] },
  { canonical: 'IIT Kanpur', patterns: [/\biit[\s-]?kanpur\b/i, /\biitk\b/i, /\bindian institute of technology[\s,]+kanpur\b/i] },
  { canonical: 'IIT Roorkee', patterns: [/\biit[\s-]?roorkee\b/i, /\biitr\b/i, /\bindian institute of technology[\s,]+roorkee\b/i] },
  { canonical: 'IIT Guwahati', patterns: [/\biit[\s-]?guwahati\b/i, /\biitg\b/i, /\bindian institute of technology[\s,]+guwahati\b/i] },
  { canonical: 'IIT Hyderabad', patterns: [/\biit[\s-]?hyderabad\b/i, /\biith\b/i] },
  { canonical: 'IIT BHU', patterns: [/\biit[\s-]?bhu\b/i, /\biit[\s-]?varanasi\b/i] },
  { canonical: 'BITS Pilani', patterns: [/\bbits[\s-]?pilani\b/i, /\bbits[\s-]?goa\b/i, /\bbits[\s-]?hyderabad\b/i, /\bbirla institute of technology and science\b/i] },
  { canonical: 'IIIT Hyderabad', patterns: [/\biiit[\s-]?hyderabad\b/i, /\biiith\b/i] },
  { canonical: 'NIT Kurukshetra', patterns: [/\bnit[\s-]?kurukshetra\b/i] },
  { canonical: 'NIT Trichy', patterns: [/\bnit[\s-]?trichy\b/i, /\bnit[\s-]?tiruchirappalli\b/i] },
  { canonical: 'NIT Surathkal', patterns: [/\bnit[\s-]?surathkal\b/i, /\bnitk\b/i] },
  { canonical: 'NIT Warangal', patterns: [/\bnit[\s-]?warangal\b/i, /\bnitw\b/i] },
  { canonical: 'MNNIT Allahabad', patterns: [/\bmnnit\b/i] },
  { canonical: 'NSIT Delhi', patterns: [/\bnsit\b/i, /\bnsut\b/i] },
  { canonical: 'DTU Delhi', patterns: [/\bdtu\b/i, /\bdelhi technological university\b/i, /\bdce\b/i] },
  { canonical: 'CEG Chennai', patterns: [/\bceg\b/i, /\bcollege of engineering[\s,]+guindy\b/i, /\banna university\b/i] },
  { canonical: 'VIT Vellore', patterns: [/\bvit\b/i, /\bvellore institute of technology\b/i] },
  { canonical: 'SRM University', patterns: [/\bsrm\b/i] },
  { canonical: 'Manipal Institute of Technology', patterns: [/\bmanipal\b/i] },
  { canonical: 'RV College of Engineering', patterns: [/\brvce\b/i, /\brv college\b/i] },
  { canonical: 'PES University', patterns: [/\bpes university\b/i, /\bpesit\b/i] },
  { canonical: 'IIM Ahmedabad', patterns: [/\biim[\s-]?ahmedabad\b/i, /\biima\b/i] },
  { canonical: 'IIM Bangalore', patterns: [/\biim[\s-]?bangalore\b/i, /\biimb\b/i] },
  { canonical: 'IIM Calcutta', patterns: [/\biim[\s-]?calcutta\b/i, /\biimc\b/i] },
  { canonical: 'IIM Lucknow', patterns: [/\biim[\s-]?lucknow\b/i, /\biiml\b/i] },
  { canonical: 'ISB', patterns: [/\bisb\b/i, /\bindian school of business\b/i] },
  { canonical: 'XLRI Jamshedpur', patterns: [/\bxlri\b/i] },
  { canonical: 'Stanford University', patterns: [/\bstanford\b/i] },
  { canonical: 'UC Berkeley', patterns: [/\buc berkeley\b/i, /\buniversity of california[\s,]+berkeley\b/i] },
  { canonical: 'UC San Diego', patterns: [/\buc san diego\b/i, /\bucsd\b/i] },
  { canonical: 'Carnegie Mellon University', patterns: [/\bcarnegie mellon\b/i, /\bcmu\b/i] },
  { canonical: 'Columbia University', patterns: [/\bcolumbia university\b/i, /\bcolumbia engineering\b/i] },
  { canonical: 'University of Oxford', patterns: [/\boxford\b/i] },
  { canonical: 'ETH Zurich', patterns: [/\beth zurich\b/i] },
  { canonical: 'Penn State University', patterns: [/\bpenn state\b/i] },
  { canonical: 'Northwestern University', patterns: [/\bnorthwestern\b/i] },
];

const KNOWN_COMPANIES: string[] = [
  'Flipkart',
  'Amazon',
  'Google',
  'Meta',
  'Facebook',
  'Microsoft',
  'NVIDIA',
  'Razorpay',
  'Juspay',
  'Ather Energy',
  'Zepto',
  'Dunzo',
  'Freshworks',
  'Zomato',
  'Swiggy',
  'PhonePe',
  'CRED',
  'Paytm',
  'Postman',
  'Hasura',
  'BrowserStack',
  'Groww',
  'Zerodha',
  'Exotel',
  'CleverTap',
  'Cure.fit',
  'McKinsey',
  'Sequoia',
  'Peak XV',
  'iSPIRT',
  'Delhivery',
  'Yahoo',
  'Adobe',
  'SAP',
  'IBM',
  'Oracle',
  'Uber',
  'Atlassian',
  'Stripe',
  'Infosys',
  'TCS',
  'Fractal Analytics',
  'Tally Solutions',
  'Goldman Sachs',
  'Morgan Stanley',
  'EY',
  'Verizon',
  'HSBC',
  'Kotak',
  'ICICI',
  'AI4Bharat',
  'UIDAI',
];

const SKILL_TAXONOMY: { canonical: string; patterns: RegExp[] }[] = [
  { canonical: 'TypeScript', patterns: [/\btypescript\b/i, /\bts\b/i] },
  { canonical: 'JavaScript', patterns: [/\bjavascript\b/i, /\bjs\b/i] },
  { canonical: 'Python', patterns: [/\bpython\b/i] },
  { canonical: 'Go', patterns: [/\bgolang\b/i, /\bGo\b/] },
  { canonical: 'Rust', patterns: [/\brust\b/i] },
  { canonical: 'Java', patterns: [/\bjava\b/i] },
  { canonical: 'C++', patterns: [/\bc\+\+/i, /\bcpp\b/i] },
  { canonical: 'Embedded C', patterns: [/\bembedded c\b/i, /\bfirmware\b/i, /\brtos\b/i] },
  { canonical: 'Haskell', patterns: [/\bhaskell\b/i, /\bpurescript\b/i, /\bfunctional programming\b/i] },
  { canonical: 'React', patterns: [/\breact\b/i, /\breact\.js\b/i] },
  { canonical: 'Next.js', patterns: [/\bnext\.js\b/i, /\bnextjs\b/i] },
  { canonical: 'Vue.js', patterns: [/\bvue\b/i, /\bvue\.js\b/i] },
  { canonical: 'Node.js', patterns: [/\bnode\.js\b/i, /\bnodejs\b/i, /\bexpress\b/i] },
  { canonical: 'React Native', patterns: [/\breact native\b/i] },
  { canonical: 'Django', patterns: [/\bdjango\b/i, /\bfastapi\b/i, /\bflask\b/i] },
  { canonical: 'Ruby on Rails', patterns: [/\bruby on rails\b/i, /\brails\b/i, /\bruby\b/i] },
  { canonical: 'PostgreSQL', patterns: [/\bpostgres\b/i, /\bpostgresql\b/i, /\bsql\b/i] },
  { canonical: 'Redis', patterns: [/\bredis\b/i] },
  { canonical: 'Kafka', patterns: [/\bkafka\b/i] },
  { canonical: 'ClickHouse', patterns: [/\bclickhouse\b/i] },
  { canonical: 'GraphQL', patterns: [/\bgraphql\b/i] },
  { canonical: 'REST APIs', patterns: [/\brest\s*apis?\b/i, /\bopenapi\b/i, /\bapis?\b/i] },
  { canonical: 'Docker', patterns: [/\bdocker\b/i, /\bcontainers?\b/i] },
  { canonical: 'Kubernetes', patterns: [/\bkubernetes\b/i, /\bk8s\b/i, /\bhelm\b/i] },
  { canonical: 'AWS', patterns: [/\baws\b/i, /\bamazon web services\b/i, /\bgcp\b/i] },
  { canonical: 'Terraform', patterns: [/\bterraform\b/i] },
  { canonical: 'CI/CD', patterns: [/\bci\/cd\b/i, /\bgithub actions\b/i, /\bdevops\b/i] },
  { canonical: 'Distributed Systems', patterns: [/\bdistributed systems\b/i, /\bmicroservices\b/i, /\bhigh[- ]scale\b/i] },
  { canonical: 'PyTorch', patterns: [/\bpytorch\b/i, /\btensorflow\b/i, /\bjax\b/i] },
  { canonical: 'LLMs', patterns: [/\bllms?\b/i, /\blarge language models?\b/i, /\bgenerative ai\b/i, /\bgenai\b/i, /\brag\b/i] },
  { canonical: 'AI Agents', patterns: [/\bai agents?\b/i, /\bagentic\b/i, /\blanggraph\b/i, /\btool calling\b/i] },
  { canonical: 'MCP', patterns: [/\bmcp\b/i, /\bmodel context protocol\b/i] },
  { canonical: 'Speech AI', patterns: [/\bspeech\b/i, /\bvoice ai\b/i, /\btts\b/i, /\basr\b/i, /\baudio\b/i] },
  { canonical: 'Computer Vision', patterns: [/\bcomputer vision\b/i, /\bopencv\b/i, /\byolo\b/i, /\bimage segmentation\b/i] },
  { canonical: 'MLOps', patterns: [/\bmlops\b/i, /\bvllm\b/i, /\binference\b/i, /\bmodel serving\b/i] },
  { canonical: 'CUDA', patterns: [/\bcuda\b/i, /\bgpu\b/i, /\btriton\b/i] },
  { canonical: 'Security', patterns: [/\bsecurity\b/i, /\boauth\b/i, /\bsoc\s?2\b/i, /\bauthentication\b/i] },
  { canonical: 'Robotics', patterns: [/\brobotics\b/i, /\bros2?\b/i, /\bslam\b/i, /\blidar\b/i] },
  { canonical: 'Embedded Systems', patterns: [/\bembedded\b/i, /\bavionics\b/i, /\bbms\b/i, /\biot\b/i] },
  { canonical: 'Product Management', patterns: [/\bproduct management\b/i, /\bproduct manager\b/i, /\bgtm\b/i, /\bplg\b/i] },
  { canonical: 'Open Source', patterns: [/\bopen[- ]source\b/i, /\boss\b/i, /\bgithub stars?\b/i] },
  { canonical: 'Payments', patterns: [/\bpayments?\b/i, /\bupi\b/i, /\bfintech\b/i, /\bcredit\b/i] },
  { canonical: 'Product Design', patterns: [/\bui\/ux\b/i, /\bfigma\b/i, /\bproduct design\b/i, /\bdesign systems?\b/i] },
];

const INTEREST_TAXONOMY: { canonical: string; patterns: RegExp[] }[] = [
  { canonical: 'AI Agents & Tooling', patterns: [/\bagent/i, /\bmcp\b/i, /\btool[- ]calling\b/i, /\bautonomous\b/i] },
  { canonical: 'Voice AI & Speech', patterns: [/\bvoice\b/i, /\bspeech\b/i, /\btts\b/i, /\basr\b/i, /\bmultilingual\b/i] },
  { canonical: 'Foundation Models & Indic AI', patterns: [/\bllm/i, /\bfoundation model/i, /\bindic\b/i, /\bsovereign ai\b/i] },
  { canonical: 'Developer Tools & Open Source', patterns: [/\bdevtool/i, /\bdeveloper tool/i, /\bopen[- ]source\b/i, /\bsdk\b/i, /\bapi\b/i] },
  { canonical: 'AI Infra & Kubernetes', patterns: [/\bmlops\b/i, /\bkubernetes\b/i, /\bgpu\b/i, /\binfra/i, /\bobservability\b/i] },
  { canonical: 'FinTech & India Stack', patterns: [/\bfintech\b/i, /\bupi\b/i, /\bpayments?\b/i, /\bindia stack\b/i, /\bcredit\b/i, /\bwealth\b/i] },
  { canonical: 'SpaceTech & Aerospace', patterns: [/\bspace\b/i, /\bsatellite/i, /\brocket/i, /\bevtol\b/i, /\bdrone/i, /\buav\b/i] },
  { canonical: 'EV, Energy & Climate', patterns: [/\bev\b/i, /\belectric vehicle/i, /\bbattery\b/i, /\bclimate\b/i, /\bcharging\b/i] },
  { canonical: 'Robotics & Physical AI', patterns: [/\brobot/i, /\bautonomous/i, /\bhardware\b/i, /\bwearable\b/i] },
  { canonical: 'B2B SaaS & Security', patterns: [/\bsaas\b/i, /\bsecurity\b/i, /\bcompliance\b/i, /\bplg\b/i, /\benterprise\b/i] },
  { canonical: 'HealthTech & Medical AI', patterns: [/\bhealth/i, /\bmedical\b/i, /\bclinical\b/i, /\bwearable\b/i] },
  { canonical: 'Consumer & Quick Commerce', patterns: [/\bconsumer\b/i, /\bquick commerce\b/i, /\blogistics\b/i, /\bretail\b/i] },
];

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

export function extractFactsFromText(input: {
  rawCvText?: string;
  bioAnswer?: string;
  whyStartupsAnswer?: string;
  proofPointAnswer?: string;
  targetRole?: string;
}): Pick<UserProfile, 'education' | 'pastCompanies' | 'skills' | 'interests' | 'proofPoints'> {
  const combined = [
    input.rawCvText || '',
    input.bioAnswer || '',
    input.whyStartupsAnswer || '',
    input.proofPointAnswer || '',
    input.targetRole || '',
  ]
    .join('\n')
    .trim();

  const education: string[] = [];
  for (const inst of KNOWN_INSTITUTIONS) {
    if (inst.patterns.some((p) => p.test(combined))) {
      education.push(inst.canonical);
    }
  }

  // Fallback regex for other colleges/universities
  const eduRegex =
    /\b(?:B\.?Tech|M\.?Tech|B\.?E\.?|M\.?S\.?|MBA|Ph\.?D\.?|B\.?Sc|Bachelor|Master)[^,\n]{0,45}?\b(?:at|from|,)\s+([A-Z][A-Za-z0-9&.\-\s]{3,42})/g;
  let eduMatch: RegExpExecArray | null;
  while ((eduMatch = eduRegex.exec(combined)) !== null) {
    const candidate = eduMatch[1].replace(/\s+(?:20\d{2}|19\d{2}|Class|Batch).*$/i, '').trim();
    if (candidate.length >= 4 && candidate.length <= 40) {
      education.push(candidate);
    }
  }

  const pastCompanies: string[] = [];
  for (const company of KNOWN_COMPANIES) {
    const escaped = company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(combined)) {
      pastCompanies.push(company);
    }
  }

  // Contextual work-history extraction
  const workRegex =
    /\b(?:Engineer|Developer|Intern|PM|Product Manager|Analyst|Lead|Architect|Founder|Researcher)\s+(?:at|@)\s+([A-Z][A-Za-z0-9&.\-\s]{2,28})/g;
  let workMatch: RegExpExecArray | null;
  while ((workMatch = workRegex.exec(combined)) !== null) {
    const candidate = workMatch[1].split(/[,(\n]/)[0].trim();
    if (candidate.length >= 2 && candidate.length <= 28) {
      pastCompanies.push(candidate);
    }
  }

  const skills: string[] = [];
  for (const skill of SKILL_TAXONOMY) {
    if (skill.patterns.some((p) => p.test(combined))) {
      skills.push(skill.canonical);
    }
  }

  const interests: string[] = [];
  for (const interest of INTEREST_TAXONOMY) {
    if (interest.patterns.some((p) => p.test(combined))) {
      interests.push(interest.canonical);
    }
  }

  // Extract concrete proof points (lines with metrics, numbers, or shipped impact)
  const lines = combined
    .split(/[\n•\u2022]+/)
    .map((l) => l.replace(/^[-*\s]+/, '').trim())
    .filter((l) => l.length >= 20 && l.length <= 220);

  const proofCandidates = lines.filter(
    (line) =>
      /\d+%|\d+x|\d+k|\d+M|\d+\s*(?:ms|users|requests|stars|downloads|customers|hours|devs)/i.test(line) ||
      /\b(?:built|shipped|launched|scaled|reduced|architected|open-sourced|published|won)\b/i.test(line)
  );

  const proofPoints = dedupe(
    [input.proofPointAnswer?.trim() || '', ...proofCandidates].filter(Boolean)
  ).slice(0, 4);

  return {
    education: dedupe(education).slice(0, 6),
    pastCompanies: dedupe(pastCompanies).slice(0, 8),
    skills: dedupe(skills).slice(0, 16),
    interests: dedupe(interests).slice(0, 8),
    proofPoints,
  };
}

export function normalizeExtractedProfile(
  partial: Partial<UserProfile>,
  extracted: Pick<UserProfile, 'education' | 'pastCompanies' | 'skills' | 'interests' | 'proofPoints'>
): UserProfile {
  return {
    name: partial.name?.trim() || 'Aarav Sharma',
    email: partial.email?.trim() || '',
    targetRole: partial.targetRole?.trim() || 'Founding / Full-Stack AI Engineer',
    preferredCities: partial.preferredCities?.length ? partial.preferredCities : [],
    preferredStages: partial.preferredStages?.length ? partial.preferredStages : [],
    bioAnswer: partial.bioAnswer?.trim() || '',
    whyStartupsAnswer: partial.whyStartupsAnswer?.trim() || '',
    proofPointAnswer: partial.proofPointAnswer?.trim() || '',
    education: dedupe([...(partial.education || []), ...extracted.education]),
    pastCompanies: dedupe([...(partial.pastCompanies || []), ...extracted.pastCompanies]),
    skills: dedupe([...(partial.skills || []), ...extracted.skills]),
    interests: dedupe([...(partial.interests || []), ...extracted.interests]),
    proofPoints: dedupe([...(partial.proofPoints || []), ...extracted.proofPoints]).slice(0, 4),
    rawCvText: partial.rawCvText || '',
    cvFileName: partial.cvFileName,
    updatedAt: new Date().toISOString(),
  };
}
