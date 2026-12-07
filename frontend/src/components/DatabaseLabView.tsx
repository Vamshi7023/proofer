import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  DollarSign,
  Globe,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { DomainVerificationResult, Startup } from '../shared/types';
import { api } from '../api';

interface DatabaseLabViewProps {
  startups: Startup[];
}

export const DatabaseLabView: React.FC<DatabaseLabViewProps> = ({ startups }) => {
  const [selectedStartupId, setSelectedStartupId] = useState(startups[0]?.id || '');
  const [customDomain, setCustomDomain] = useState(startups[0]?.domain || 'sarvam.ai');
  const [founderName, setFounderName] = useState(
    startups[0]?.founders[0]?.name || 'Vivek Raghavan'
  );
  const [result, setResult] = useState<{
    dnsResult: DomainVerificationResult;
    permutations: string[];
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const totalFounders = startups.reduce((acc, s) => acc + s.founders.length, 0);

  const handleSelectStartup = (id: string) => {
    setSelectedStartupId(id);
    const s = startups.find((item) => item.id === id);
    if (s) {
      setCustomDomain(s.domain);
      setFounderName(s.founders[0]?.name || '');
    }
  };

  const runVerification = async () => {
    setLoading(true);
    try {
      const data = await api.verifyDomain(customDomain, founderName);
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
          Curated Dataset & Email-Finding Lab
        </span>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">
          Indian Startup Pool & Founder Email Verification
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {startups.length} hand-curated Indian startups ({totalFounders} founders) across AI, DevTools, FinTech, DeepTech, SaaS & HealthTech—plus a live DNS MX + pattern permutation tester.
        </p>
      </div>

      {/* Live Email Permutation + DNS MX Lab */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Live Founder Email Pattern & DNS MX Verifier
          </div>
          <p className="text-xs text-slate-600">
            Uses Node’s native <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">dns.resolveMx</code> and TXT inspection to verify domain mail servers (Google Workspace, M365, Zoho), SPF, and DMARC without sending spammy SMTP probes.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Pick Curated Startup
              </label>
              <select
                value={selectedStartupId}
                onChange={(e) => handleSelectStartup(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
              >
                {startups.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.domain})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Startup Domain
              </label>
              <input
                type="text"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Founder Name
              </label>
              <input
                type="text"
                value={founderName}
                onChange={(e) => setFounderName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-800"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={runVerification}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Search className="h-3.5 w-3.5" />
            {loading ? 'Running DNS Lookup...' : 'Verify Domain & Generate Patterns'}
          </button>

          {result && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <CheckCircle2
                    className={`h-4 w-4 ${
                      result.dnsResult.hasMx ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  />
                  <span>
                    {result.dnsResult.domain} · {result.dnsResult.mailProvider}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  SPF: {result.dnsResult.hasSpf ? 'Yes' : 'No'} · DMARC:{' '}
                  {result.dnsResult.hasDmarc ? 'Yes' : 'No'}
                </span>
              </div>

              {result.dnsResult.mxHosts.length > 0 && (
                <div>
                  <span className="font-semibold text-slate-700">MX Records:</span>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {result.dnsResult.mxHosts.slice(0, 3).map((mx, i) => (
                      <span
                        key={i}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-700"
                      >
                        {mx.priority} {mx.exchange}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="font-semibold text-slate-700">
                  Ranked Candidate Permutations:
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {result.permutations.map((email, idx) => (
                    <span
                      key={email}
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                        idx === 0
                          ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {idx === 0 ? `★ ${email}` : email}
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Catch-all note: {result.dnsResult.isCatchAllRisk}
              </p>
            </div>
          )}
        </div>

        {/* Cost per 1,000 Founders Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <DollarSign className="h-4 w-4 text-indigo-600" />
            Cost Breakdown per 1,000 Founders
          </div>
          <p className="text-xs text-slate-600">
            Frugal 4-step pipeline combining free DNS/public signals with low-cost verification only where needed:
          </p>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
              <span>1. Pattern generation + DNS MX/SPF check</span>
              <span className="font-mono font-semibold text-emerald-700">$0.00</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
              <span>2. GitHub commit / public site / press email match</span>
              <span className="font-mono font-semibold text-emerald-700">$0.00</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
              <span>3. Bulk SMTP/catch-all API verify (MillionVerifier / Reoon)</span>
              <span className="font-mono font-semibold text-slate-900">~$0.50 – $1.50</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
              <span>4. Fallback enrichment (Apollo/Prospeo) for ~15% misses</span>
              <span className="font-mono font-semibold text-slate-900">~$1.00 – $3.00</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2.5 font-semibold text-indigo-950">
              <span>Total Frugal Cost / 1,000 Founders</span>
              <span className="font-mono">~$1.50 – $4.50</span>
            </div>
          </div>
        </div>
      </div>

      {/* Curated Startup Directory Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Database className="h-4 w-4 text-indigo-600" />
            Curated Indian Startup Database ({startups.length} companies)
          </div>
          <span className="text-xs text-slate-500">
            Sourced via YC India, IIT/BITS ecosystems, Peak XV/Lightspeed & OSS India
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Startup</th>
                <th className="px-4 py-3">Sector & Stage</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Founders Included</th>
                <th className="px-4 py-3">Why Work Here</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {startups.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 align-top">
                    <div className="font-semibold text-slate-900">{s.name}</div>
                    <div className="inline-flex items-center gap-1 font-mono text-[11px] text-indigo-600">
                      <Globe className="h-3 w-3" />
                      {s.domain}
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium text-slate-800">{s.sector}</div>
                    <div className="text-[11px] text-slate-500">{s.stage}</div>
                  </td>
                  <td className="px-4 py-3 align-top text-slate-700">{s.city}</td>
                  <td className="px-4 py-3 align-top">
                    <div className="space-y-1">
                      {s.founders.map((f) => (
                        <div key={f.id}>
                          <span className="font-medium text-slate-900">{f.name}</span>{' '}
                          <span className="text-[11px] text-slate-500">({f.role})</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="max-w-xs px-4 py-3 align-top text-slate-600">{s.whyJoin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
