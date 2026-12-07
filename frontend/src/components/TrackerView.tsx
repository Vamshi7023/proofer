import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Copy,
  Download,
  ExternalLink,
  MessageSquarePlus,
  Trash2,
} from 'lucide-react';
import type { OutreachRecord, OutreachStatus } from '../shared/types';
import { api } from '../api';

interface TrackerViewProps {
  records: OutreachRecord[];
  onRecordsChange: (next: OutreachRecord[]) => void;
  onOpenComposerForFounder: (founderId: string) => void;
}

const STATUS_OPTIONS: OutreachStatus[] = [
  'Drafted',
  'Test Sent',
  'Replied',
  'Intro Call',
  'Follow-up Due',
  'Archived',
];

const STATUS_STYLE: Record<OutreachStatus, string> = {
  Drafted: 'border-slate-200 bg-slate-100 text-slate-700',
  'Test Sent': 'border-indigo-200 bg-indigo-50 text-indigo-800',
  Replied: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  'Intro Call': 'border-violet-200 bg-violet-50 text-violet-800',
  'Follow-up Due': 'border-amber-200 bg-amber-50 text-amber-900',
  Archived: 'border-slate-200 bg-slate-50 text-slate-500',
};

export const TrackerView: React.FC<TrackerViewProps> = ({
  records,
  onRecordsChange,
  onOpenComposerForFounder,
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [followUpDraft, setFollowUpDraft] = useState<{
    id: string;
    subject: string;
    body: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: records.length };
    for (const s of STATUS_OPTIONS) {
      map[s] = records.filter((r) => r.status === s).length;
    }
    return map;
  }, [records]);

  const visible = useMemo(
    () =>
      filterStatus === 'All'
        ? records
        : records.filter((r) => r.status === filterStatus),
    [records, filterStatus]
  );

  const handlePatch = async (
    id: string,
    patch: Partial<Pick<OutreachRecord, 'status' | 'notes' | 'followUpDate'>>
  ) => {
    const res = await api.updateOutreach(id, patch);
    onRecordsChange(res.records);
  };

  const handleDelete = async (id: string) => {
    const res = await api.deleteOutreach(id);
    onRecordsChange(res.records);
  };

  const handleFollowUp = async (id: string) => {
    const draft = await api.generateFollowUp(id);
    setFollowUpDraft({ id, ...draft });
  };

  const handleExportCsv = () => {
    const headers = ['Founder', 'Role', 'Startup', 'Status', 'Subject', 'DeliveryMode', 'FollowUpDate', 'Notes'];
    const escape = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
    const rows = records.map((r) =>
      [
        r.founderName,
        r.founderRole,
        r.startupName,
        r.status,
        r.subject,
        r.deliveryMode || 'draft',
        r.followUpDate || '',
        r.notes || '',
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'signalreach-outreach-tracker.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            Step 5 · Outreach Tracker
          </span>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">
            Track who you contacted and what happened next
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage draft statuses, follow-up dates, notes, and Ethereal test previews in one place.
          </p>
        </div>

        <button
          type="button"
          disabled={records.length === 0}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Pipeline Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', ...STATUS_OPTIONS].map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilterStatus(status)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              filterStatus === status
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span>{status}</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
              {counts[status] || 0}
            </span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No outreach items yet. Send an email to see it reflected in the database here.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((rec) => (
            <div
              key={rec.id}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenComposerForFounder(rec.founderId)}
                      className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {rec.founderName}
                    </button>
                    <span className="text-xs text-slate-500">
                      {rec.founderRole} · <strong>{rec.startupName}</strong>
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        STATUS_STYLE[rec.status]
                      }`}
                    >
                      {rec.status}
                    </span>
                    {rec.deliveryMode && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                        {rec.deliveryMode}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-800">
                    Subject: {rec.subject}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Updated {new Date(rec.updatedAt).toLocaleString()}
                    {rec.testRecipient ? ` · Test Inbox: ${rec.testRecipient}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={rec.status}
                    onChange={(e) =>
                      handlePatch(rec.id, { status: e.target.value as OutreachStatus })
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleFollowUp(rec.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Follow-up
                  </button>

                  {rec.previewUrl && (
                    <a
                      href={rec.previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                    >
                      Preview <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(rec.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete record"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-12">
                <div className="sm:col-span-8">
                  <label className="mb-1 block text-[11px] font-medium text-slate-500">
                    Outcome / Next-Step Notes
                  </label>
                  <input
                    type="text"
                    value={rec.notes}
                    onChange={(e) => handlePatch(rec.id, { notes: e.target.value })}
                    placeholder="Add reply summary, intro call notes, or next step..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                    <Calendar className="h-3 w-3" />
                    Follow-up Reminder Date
                  </label>
                  <input
                    type="date"
                    value={rec.followUpDate || ''}
                    onChange={(e) => handlePatch(rec.id, { followUpDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {followUpDraft?.id === rec.id && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-950">
                      Generated Follow-Up Bump
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `Subject: ${followUpDraft.subject}\n\n${followUpDraft.body}`
                        );
                        setCopiedId(rec.id);
                        setTimeout(() => setCopiedId(null), 1500);
                      }}
                      className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 text-[11px] font-medium text-indigo-700 shadow-xs"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedId === rec.id ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs font-medium text-slate-800">
                    Subject: {followUpDraft.subject}
                  </p>
                  <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700">
                    {followUpDraft.body}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
