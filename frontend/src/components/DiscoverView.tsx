import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Eye,
  Filter,
  Mail,
  MapPin,
  Search,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { MatchedFounder } from '../shared/types';

interface DiscoverViewProps {
  matches: MatchedFounder[];
  loading: boolean;
  onSelectProfile: (match: MatchedFounder) => void;
  onProceedToPreview: (founderIds: string[]) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  matches,
  loading,
  onSelectProfile,
  onProceedToPreview,
}) => {
  const [query, setQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [sharedOnly, setSharedOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const sectors = useMemo(
    () => ['All', ...Array.from(new Set(matches.map((m) => m.founder.sector)))],
    [matches]
  );
  const stages = useMemo(
    () => ['All', ...Array.from(new Set(matches.map((m) => m.founder.stage)))],
    [matches]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matches.filter((m) => {
      if (sectorFilter !== 'All' && m.founder.sector !== sectorFilter) return false;
      if (stageFilter !== 'All' && m.founder.stage !== stageFilter) return false;
      if (sharedOnly && m.sharedEducation.length === 0 && m.sharedCompanies.length === 0) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        m.founder.name,
        m.founder.role,
        m.founder.startupName,
        m.founder.city,
        m.founder.sector,
        ...m.founder.candidateEmails,
        ...m.founder.education,
        ...m.founder.pastCompanies,
        ...m.founder.techAndSkills,
        m.primaryWhyRelevant,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [matches, query, sectorFilter, stageFilter, sharedOnly]);

  const filteredIds = useMemo(() => filtered.map((m) => m.founder.id), [filtered]);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const toggleOne = (founderId: string) => {
    setSelectedIds((prev) =>
      prev.includes(founderId) ? prev.filter((id) => id !== founderId) : [...prev, founderId]
    );
  };

  const scoreBadgeClass = (score: number) => {
    if (score >= 70) return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    if (score >= 45) return 'border-indigo-200 bg-indigo-50 text-indigo-800';
    return 'border-slate-200 bg-slate-100 text-slate-700';
  };

  const selectedVisibleCount = selectedIds.filter((id) => filteredIds.includes(id)).length;

  return (
    <div className="space-y-5">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
          Step 2 · Top Companies & Personal Test Emails
        </span>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">
          Find the right people to reach out to
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Showing {matches.length} top Indian startup profiles mapped strictly to your personal emails. Select checkboxes and click Send to preview your message.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search startup, founder, personal email, skill..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {sectors.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Sectors' : s}
              </option>
            ))}
          </select>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            {stages.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Stages' : s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSharedOnly((v) => !v)}
            className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
              sharedOnly
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            Shared Alumni / Co. Only
          </button>
        </div>
      </div>

      {/* Select All & Send Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-800">
          <input
            type="checkbox"
            checked={allFilteredSelected}
            onChange={toggleSelectAll}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>
            Select All ({selectedVisibleCount} / {filtered.length})
          </span>
        </label>

        <button
          type="button"
          disabled={selectedVisibleCount === 0}
          onClick={() =>
            onProceedToPreview(selectedIds.filter((id) => filteredIds.includes(id)))
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          Send ({selectedVisibleCount})
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Ranked Company + Founder Cards */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading top companies...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No profiles match your current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((match, index) => {
            const { founder } = match;
            const personalEmail = founder.candidateEmails[0] || '';
            const checked = selectedIds.includes(founder.id);

            return (
              <div
                key={founder.id}
                className={`group rounded-xl border p-4 transition hover:shadow-sm ${
                  checked
                    ? 'border-indigo-400 bg-indigo-50/20'
                    : 'border-slate-200 bg-white hover:border-indigo-300'
                }`}
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOne(founder.id)}
                      aria-label={`Select ${founder.startupName} (${personalEmail})`}
                      className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          #{index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectProfile(match)}
                          className="text-left text-base font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {founder.startupName}
                        </button>
                        <span className="text-xs font-medium text-slate-500">
                          {founder.name} · {founder.role}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${scoreBadgeClass(
                            match.score
                          )}`}
                        >
                          <TrendingUp className="h-3 w-3" />
                          {match.score} match
                        </span>
                      </div>

                      {/* Metadata & Personal Email line */}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-800">
                          <Mail className="h-3 w-3 text-indigo-600" />
                          {personalEmail}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 text-slate-400" />
                          {founder.sector} · {founder.stage}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {founder.city}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {founder.startupDomain}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600">{founder.oneLiner}</p>

                      {/* Why relevant highlight */}
                      <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                        <div>
                          <span className="font-semibold text-slate-900">Why relevant: </span>
                          <span>{match.primaryWhyRelevant}</span>
                        </div>
                      </div>

                      {/* Reason pills */}
                      <div className="flex flex-wrap gap-1.5">
                        {match.sharedEducation.map((edu) => (
                          <span
                            key={edu}
                            className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-800"
                          >
                            Alum: {edu}
                          </span>
                        ))}
                        {match.sharedCompanies.map((comp) => (
                          <span
                            key={comp}
                            className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                          >
                            Ex-{comp}
                          </span>
                        ))}
                        {match.matchedSkills.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex shrink-0 items-center gap-2 self-start md:self-center">
                    <button
                      type="button"
                      onClick={() => onSelectProfile(match)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Profile View
                    </button>
                    <button
                      type="button"
                      onClick={() => onProceedToPreview([founder.id])}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
