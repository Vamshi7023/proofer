import dns from 'node:dns/promises';
import type { DomainVerificationResult } from '../../shared/types.js';

function detectMailProvider(mxHosts: { exchange: string; priority: number }[]): string {
  const joined = mxHosts.map((m) => m.exchange.toLowerCase()).join(' ');
  if (joined.includes('google.com') || joined.includes('googlemail.com') || joined.includes('aspmx.l.google')) {
    return 'Google Workspace';
  }
  if (joined.includes('outlook.com') || joined.includes('protection.outlook')) {
    return 'Microsoft 365';
  }
  if (joined.includes('zoho')) {
    return 'Zoho Mail';
  }
  if (joined.includes('protonmail') || joined.includes('proton.ch')) {
    return 'Proton Mail';
  }
  if (joined.includes('mimecast') || joined.includes('pphosted') || joined.includes('barracuda')) {
    return 'Enterprise Secure Gateway';
  }
  if (mxHosts.length > 0) {
    return `Custom MX (${mxHosts[0].exchange})`;
  }
  return 'No MX found';
}

export function generateEmailPermutations(fullName: string, domain: string): string[] {
  const cleaned = fullName
    .replace(/^Dr\.\s+|^Prof\.\s+/i, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return [];
  const first = parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  const f = first[0];
  const l = last ? last[0] : '';

  const patterns = [
    `${first}@${domain}`,
    ...(last
      ? [
          `${first}.${last}@${domain}`,
          `${f}${last}@${domain}`,
          `${first}${l}@${domain}`,
          `${f}.${last}@${domain}`,
        ]
      : []),
  ];
  return Array.from(new Set(patterns));
}

export async function verifyDomainDns(rawDomain: string): Promise<DomainVerificationResult> {
  const domain = rawDomain.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
  const checkedAt = new Date().toISOString();

  try {
    const mxRaw = await dns.resolveMx(domain);
    const mxHosts = [...mxRaw].sort((a, b) => a.priority - b.priority);
    let hasSpf = false;
    let hasDmarc = false;

    try {
      const txtRecords = await dns.resolveTxt(domain);
      hasSpf = txtRecords.some((chunks) => chunks.join('').toLowerCase().includes('v=spf1'));
    } catch {
      // ignore missing TXT
    }

    try {
      const dmarcRecords = await dns.resolveTxt(`_dmarc.${domain}`);
      hasDmarc = dmarcRecords.some((chunks) => chunks.join('').toLowerCase().includes('v=dmarc1'));
    } catch {
      // ignore missing DMARC
    }

    const mailProvider = detectMailProvider(mxHosts);
    const isCatchAllRisk =
      mailProvider === 'Google Workspace' || mailProvider === 'Microsoft 365'
        ? 'Low-Medium (Google/M365 frequently accept RCPT TO or throttle unauthenticated SMTP probes; pattern + bounce-monitor recommended)'
        : 'Unknown without safe SMTP/provider check';

    return {
      domain,
      hasMx: mxHosts.length > 0,
      mxHosts,
      mailProvider,
      hasSpf,
      hasDmarc,
      isCatchAllRisk,
      checkedAt,
    };
  } catch (err) {
    return {
      domain,
      hasMx: false,
      mxHosts: [],
      mailProvider: 'Unreachable / Offline',
      hasSpf: false,
      hasDmarc: false,
      isCatchAllRisk: 'DNS lookup failed in current network environment',
      checkedAt,
      error: err instanceof Error ? err.message : 'DNS lookup failed',
    };
  }
}
