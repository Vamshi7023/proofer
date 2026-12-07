import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { DomainVerificationResult, MatchedFounder } from '../shared/types';
import { api } from '../api';

interface FounderDrawerProps {
  match: MatchedFounder | null;
  onClose: () => void;
  onComposeEmail: (match: MatchedFounder) => void;
}

export const FounderDrawer: React.FC<FounderDrawerProps> = ({
  match,
  onClose,
  onComposeEmail,
}) => {
  const [dnsResult, setDnsResult] = useState<DomainVerificationResult | null>(null);
  const [checkingDns, setCheckingDns] = useState(false);

  useEffect(() => {
    setDnsResult(null);
  }, [match?.founder.id]);

  if (!match) return null;
  const { founder } = match;

  const handleCheckDns = async () => {
    setCheckingDns(true);
    try {
      const res = await api.verifyDomain(founder.startupDomain, founder.name);
      setDnsResult(res.dnsResult);
    } catch {
      // handled in UI
    } finally {
      setCheckingDns(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                Step 3 · Profile View
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                {match.score} / 100 Match
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-semibold text-slate-900">{founder.name}</h2>
            <p className="text-sm text-slate-600">
              {founder.role} · <span className="font-semibold text-slate-900">{founder.startupName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close profile"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Founder Bio */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Founder Background
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-800">{founder.bio}</p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />
                  Education
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {founder.education.map((edu) => (
                    <span
                      key={edu}
                      className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                        match.sharedEducation.includes(edu)
                          ? 'border-indigo-300 bg-indigo-100 text-indigo-900'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {edu}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Briefcase className="h-3.5 w-3.5 text-emerald-600" />
                  Past Companies
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {founder.pastCompanies.map((comp) => (
                    <span
                      key={comp}
                      className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                        match.sharedCompanies.includes(comp)
                          ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {comp}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3 pt-2 text-xs">
              <a
                href={founder.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
              >
                LinkedIn <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={`https://${founder.startupDomain}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-700 hover:underline"
              >
                {founder.startupDomain} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Match Breakdown */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-900">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              Why {founder.name} Matches Your Profile
            </div>
            <div className="mt-2.5 space-y-2">
              {match.reasons.map((r, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{r.label}</p>
                    <p className="text-slate-600">{r.detail}</p>
                  </div>
                  <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
                    +{r.points}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Company Deep Dive */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Building2 className="h-4 w-4 text-slate-500" />
                About {founder.startupName}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  {founder.stage}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {founder.city}
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-700">{founder.oneLiner}</p>

            <div className="rounded-lg bg-emerald-50/70 p-3 text-xs text-emerald-950">
              <span className="font-semibold">Why work here: </span>
              {founder.whyJoin}
            </div>

            <div className="rounded-lg bg-amber-50/70 p-3 text-xs text-amber-950">
              <span className="font-semibold">Recent signal: </span>
              {founder.recentSignal}
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Tech & Focus Stack
              </span>
              <div className="flex flex-wrap gap-1.5">
                {founder.techAndSkills.map((t) => (
                  <span
                    key={t}
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                      match.matchedSkills.includes(t)
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Candidate Email Patterns & DNS Check */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Personal Target Email (Safe Send Only)
              </div>
              <button
                type="button"
                disabled={checkingDns}
                onClick={handleCheckDns}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {checkingDns ? 'Checking MX...' : 'Run Live DNS MX Check'}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {founder.candidateEmails.map((email) => (
                <span
                  key={email}
                  className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700"
                >
                  {email}
                </span>
              ))}
            </div>

            {dnsResult && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700 space-y-1">
                <div className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${
                      dnsResult.hasMx ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  />
                  <span>
                    {dnsResult.hasMx
                      ? `MX Active · ${dnsResult.mailProvider}`
                      : `MX check unavailable (${dnsResult.error || 'offline'})`}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  SPF: {dnsResult.hasSpf ? 'Present' : 'Not detected'} · DMARC:{' '}
                  {dnsResult.hasDmarc ? 'Present' : 'Not detected'}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer CTA */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Back to List
          </button>
          <button
            type="button"
            onClick={() => onComposeEmail(match)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Mail className="h-4 w-4" />
            Review & Personalize Email
          </button>
        </div>
      </div>
    </div>
  );
};
