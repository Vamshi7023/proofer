import React, { useRef, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  FileText,
  GraduationCap,
  Plus,
  RotateCcw,
  Sparkles,
  Tag,
  Upload,
  Wrench,
  X,
  ArrowRight,
} from 'lucide-react';
import type { UserProfile } from '../shared/types';
import { api } from '../api';

interface ProfileViewProps {
  profile: UserProfile;
  onProfileChange: (next: UserProfile) => void;
  onContinueToMatches: () => void;
}

function FactChipGroup({
  title,
  icon,
  items,
  placeholder,
  accentClass,
  onAdd,
  onRemove,
}: {
  title: string;
  icon: React.ReactNode;
  items: string[];
  placeholder: string;
  accentClass: string;
  onAdd: (val: string) => void;
  onRemove: (idx: number) => void;
}) {
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const clean = draft.trim();
    if (!clean) return;
    onAdd(clean);
    setDraft('');
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          {icon}
          <span>{title}</span>
        </div>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
          {items.length}
        </span>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {items.length === 0 ? (
          <span className="text-xs italic text-slate-400">No items extracted yet — upload CV or add manually.</span>
        ) : (
          items.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${accentClass}`}
            >
              {item}
              <button
                type="button"
                onClick={() => onRemove(idx)}
                className="ml-0.5 rounded p-0.5 opacity-60 hover:bg-black/5 hover:opacity-100"
                aria-label={`Remove ${item}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))
        )}
      </div>

      <div className="flex gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onProfileChange,
  onContinueToMatches,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cvPaste, setCvPaste] = useState(profile.rawCvText || '');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await fn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = (file: File) => {
    runAction(async () => {
      const { profile: updated } = await api.uploadCvFile(file);
      setCvPaste(updated.rawCvText || '');
      onProfileChange(updated);
      setStatusMsg(`Parsed "${file.name}" and extracted structured facts locally (0 API keys used).`);
    });
  };

  const handleExtractAll = () => {
    runAction(async () => {
      const updated = await api.saveProfile({
        ...profile,
        rawCvText: cvPaste,
        reExtract: true,
      });
      onProfileChange(updated);
      setStatusMsg('Profile saved & facts re-extracted for matching.');
    });
  };

  const handleSaveOnly = (next: UserProfile) => {
    onProfileChange(next);
    api.saveProfile(next).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            Step 1 · Background & Fact Extraction
          </span>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">
            Tell us what you’ve built and where you’ve been
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload a PDF/TXT CV or paste your resume text. We extract your education, past companies, skills, and proof points locally—no external LLM keys required.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAction(async () => {
                const sample = await api.loadSampleProfile();
                setCvPaste(sample.rawCvText || '');
                onProfileChange(sample);
                setStatusMsg('Loaded sample IIT Madras + ex-Flipkart candidate profile.');
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            Load Sample Profile
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAction(async () => {
                const cleared = await api.resetProfile();
                setCvPaste('');
                onProfileChange(cleared);
                setStatusMsg('Cleared profile.');
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: CV Upload + Guided Questions */}
        <div className="space-y-5 lg:col-span-7">
          {/* CV Upload Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-semibold text-slate-900">Upload CV or Paste Resume Text</h2>
              </div>
              {profile.cvFileName && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                  {profile.cvFileName}
                </span>
              )}
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileUpload(file);
              }}
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30"
            >
              <Upload className="mb-2 h-5 w-5 text-slate-400" />
              <p className="text-xs font-medium text-slate-700">
                Drop your PDF or TXT resume here, or{' '}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-semibold text-indigo-600 underline underline-offset-2 hover:text-indigo-700"
                >
                  browse files
                </button>
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Parsed locally in Node (`pdf-parse`). Nothing leaves your machine.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                }}
              />
            </div>

            <div className="mt-3">
              <textarea
                rows={4}
                value={cvPaste}
                onChange={(e) => setCvPaste(e.target.value)}
                placeholder="Or paste resume text here (e.g., 'B.Tech CS at IIT Bombay. Software Engineer at Razorpay. Built TypeScript + Kubernetes services...')"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={handleExtractAll}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Save & Extract Facts
              </button>
              <button
                type="button"
                onClick={onContinueToMatches}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Find Matched Profiles
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Extracted Facts Inspector */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-900">
                Extracted Facts Used for Matching & Emails
              </h3>
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                Editable
              </span>
            </div>
            <p className="mt-1 text-xs text-indigo-800/80">
              Every cold email is grounded strictly in these verified facts—edit or add chips anytime.
            </p>
          </div>

          <FactChipGroup
            title="Education"
            icon={<GraduationCap className="h-3.5 w-3.5 text-indigo-600" />}
            items={profile.education}
            placeholder="Add college (e.g. IIT Bombay, BITS Pilani)"
            accentClass="border-indigo-200 bg-indigo-50 text-indigo-800"
            onAdd={(v) => handleSaveOnly({ ...profile, education: [...profile.education, v] })}
            onRemove={(idx) =>
              handleSaveOnly({
                ...profile,
                education: profile.education.filter((_, i) => i !== idx),
              })
            }
          />

          <FactChipGroup
            title="Past Companies"
            icon={<Briefcase className="h-3.5 w-3.5 text-emerald-600" />}
            items={profile.pastCompanies}
            placeholder="Add past company (e.g. Flipkart, Razorpay)"
            accentClass="border-emerald-200 bg-emerald-50 text-emerald-800"
            onAdd={(v) =>
              handleSaveOnly({ ...profile, pastCompanies: [...profile.pastCompanies, v] })
            }
            onRemove={(idx) =>
              handleSaveOnly({
                ...profile,
                pastCompanies: profile.pastCompanies.filter((_, i) => i !== idx),
              })
            }
          />

          <FactChipGroup
            title="Skills & Stack"
            icon={<Wrench className="h-3.5 w-3.5 text-amber-600" />}
            items={profile.skills}
            placeholder="Add skill (e.g. TypeScript, Rust, PyTorch)"
            accentClass="border-amber-200 bg-amber-50 text-amber-900"
            onAdd={(v) => handleSaveOnly({ ...profile, skills: [...profile.skills, v] })}
            onRemove={(idx) =>
              handleSaveOnly({
                ...profile,
                skills: profile.skills.filter((_, i) => i !== idx),
              })
            }
          />

          <FactChipGroup
            title="Interests & Domains"
            icon={<Tag className="h-3.5 w-3.5 text-sky-600" />}
            items={profile.interests}
            placeholder="Add domain (e.g. Voice AI, SpaceTech)"
            accentClass="border-sky-200 bg-sky-50 text-sky-800"
            onAdd={(v) => handleSaveOnly({ ...profile, interests: [...profile.interests, v] })}
            onRemove={(idx) =>
              handleSaveOnly({
                ...profile,
                interests: profile.interests.filter((_, i) => i !== idx),
              })
            }
          />

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Extracted Proof Points
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {profile.proofPoints.length}
              </span>
            </div>
            {profile.proofPoints.length === 0 ? (
              <p className="text-xs italic text-slate-400">
                No metric-backed proof points extracted yet. Upload or paste your CV to extract them.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {profile.proofPoints.map((pt, idx) => (
                  <li
                    key={idx}
                    className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
                  >
                    <span>{pt}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleSaveOnly({
                          ...profile,
                          proofPoints: profile.proofPoints.filter((_, i) => i !== idx),
                        })
                      }
                      className="shrink-0 text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
