import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  Server,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  EmailAngle,
  GeneratedEmail,
  MatchedFounder,
  OutreachRecord,
  UserProfile,
} from '../shared/types';
import { api } from '../api';

type RecipientStatus = 'ready' | 'queued' | 'sending' | 'sent' | 'failed';

interface ComposerViewProps {
  profile: UserProfile;
  matches: MatchedFounder[];
  selectedRecipientIds: string[];
  onChangeRecipientIds: (ids: string[]) => void;
  onOutreachUpdated: (records: OutreachRecord[]) => void;
  onShowEmailToast: (email: string) => void;
  onGoToTracker: () => void;
}

const ANGLE_OPTIONS: { id: EmailAngle; title: string; desc: string }[] = [
  {
    id: 'shared-ground',
    title: 'Shared Ground',
    desc: 'Leads with mutual college, past company, or peer alumni network.',
  },
  {
    id: 'builder-proof',
    title: 'Builder Proof',
    desc: 'Leads with their recent signal + your concrete project/metric.',
  },
  {
    id: 'concise-backdoor',
    title: 'Concise Backdoor',
    desc: 'Ultra-short 4-line founder note optimized for mobile reading.',
  },
];

export const ComposerView: React.FC<ComposerViewProps> = ({
  matches,
  selectedRecipientIds,
  onChangeRecipientIds,
  onOutreachUpdated,
  onShowEmailToast,
  onGoToTracker,
}) => {
  const effectiveIds = useMemo(() => {
    if (selectedRecipientIds.length > 0) return selectedRecipientIds;
    return matches.map((m) => m.founder.id);
  }, [selectedRecipientIds, matches]);

  const targetMatches = useMemo(
    () => matches.filter((m) => effectiveIds.includes(m.founder.id)),
    [matches, effectiveIds]
  );

  const primaryMatch = targetMatches[0] || matches[0] || null;

  const [angle, setAngle] = useState<EmailAngle>('shared-ground');
  const [generated, setGenerated] = useState<GeneratedEmail | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [loadingDraft, setLoadingDraft] = useState(false);

  const [smtpStatus, setSmtpStatus] = useState<{
    configured: boolean;
    host: string;
    port: number;
    user: string;
  } | null>(null);
  const [checkingSmtp, setCheckingSmtp] = useState(false);

  const [sendingMode, setSendingMode] = useState<'queue' | 'direct-all' | null>(null);
  const [statusByFounder, setStatusByFounder] = useState<
    Record<string, { state: RecipientStatus; error?: string }>
  >({});
  const [sendBanner, setSendBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const refreshSmtpStatus = useCallback(async () => {
    setCheckingSmtp(true);
    try {
      const status = await api.getSmtpStatus();
      setSmtpStatus(status);
    } catch {
      setSmtpStatus(null);
    } finally {
      setCheckingSmtp(false);
    }
  }, []);

  useEffect(() => {
    refreshSmtpStatus();
  }, [refreshSmtpStatus]);

  useEffect(() => {
    if (!primaryMatch) return;
    let cancelled = false;
    setLoadingDraft(true);
    setSendBanner(null);

    api
      .generateEmail(primaryMatch.founder.id, angle)
      .then(({ generated: g }) => {
        if (cancelled) return;
        setGenerated(g);
        setSubject(g.subject);
        setBody(g.body);
      })
      .catch((err) => {
        if (cancelled) return;
        setSendBanner({
          type: 'error',
          text: err instanceof Error ? err.message : 'Failed to generate preview',
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingDraft(false);
      });

    return () => {
      cancelled = true;
    };
  }, [primaryMatch?.founder.id, angle]);

  if (!primaryMatch) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        No email recipients available. Go to Find Right People to select emails first.
      </div>
    );
  }

  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;

  const toggleRecipient = (id: string) => {
    if (sendingMode !== null) return;
    if (effectiveIds.includes(id)) {
      const next = effectiveIds.filter((item) => item !== id);
      if (next.length > 0) onChangeRecipientIds(next);
    } else {
      onChangeRecipientIds([...effectiveIds, id]);
    }
  };

  // Button 1: Send (queue one by one and send sequentially)
  const handleQueuedSend = async () => {
    if (targetMatches.length === 0) return;
    setSendingMode('queue');
    setSendBanner(null);

    const initialStatuses: Record<string, { state: RecipientStatus }> = {};
    for (const m of targetMatches) {
      initialStatuses[m.founder.id] = { state: 'queued' };
    }
    setStatusByFounder(initialStatuses);

    const sentEmails: string[] = [];
    const failedErrors: { email: string; error: string }[] = [];

    for (const match of targetMatches) {
      const recipientEmail = match.founder.candidateEmails[0] || '';
      setStatusByFounder((prev) => ({
        ...prev,
        [match.founder.id]: { state: 'sending' },
      }));

      try {
        const res = await api.testSendEmail({
          founderId: match.founder.id,
          angle,
          subject,
          body,
          groundingFacts: generated?.groundingFacts || [],
          mode: 'custom-smtp',
          testRecipient: recipientEmail,
        });
        onOutreachUpdated(res.records);
        onShowEmailToast(recipientEmail);
        sentEmails.push(recipientEmail);
        setStatusByFounder((prev) => ({
          ...prev,
          [match.founder.id]: { state: 'sent' },
        }));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'SMTP send failed';
        failedErrors.push({ email: recipientEmail, error: message });
        setStatusByFounder((prev) => ({
          ...prev,
          [match.founder.id]: { state: 'failed', error: message },
        }));
      }
    }

    setSendingMode(null);
    if (failedErrors.length === 0) {
      setSendBanner({
        type: 'success',
        text: `Email sent to: ${sentEmails.join(', ')} — please check spam folder also.`,
      });
    } else if (sentEmails.length > 0) {
      setSendBanner({
        type: 'error',
        text: `Email sent to: ${sentEmails.join(', ')} — please check spam folder also. Failed: ${failedErrors
          .map((f) => `${f.email} (${f.error})`)
          .join('; ')}`,
      });
    } else {
      setSendBanner({
        type: 'error',
        text: `SMTP send failed: ${failedErrors.map((f) => `${f.email} — ${f.error}`).join('; ')}`,
      });
    }
  };

  // Button 2: Direct Send All (send directly to everyone at once)
  const handleDirectSendAll = async () => {
    if (targetMatches.length === 0) return;
    setSendingMode('direct-all');
    setSendBanner(null);

    const sendingStatuses: Record<string, { state: RecipientStatus }> = {};
    for (const m of targetMatches) {
      sendingStatuses[m.founder.id] = { state: 'sending' };
    }
    setStatusByFounder(sendingStatuses);

    try {
      const res = await api.sendAllEmails({
        founderIds: targetMatches.map((m) => m.founder.id),
        recipients: targetMatches.map((m) => ({
          founderId: m.founder.id,
          email: m.founder.candidateEmails[0] || '',
        })),
        angle,
        subject,
        body,
        groundingFacts: generated?.groundingFacts || [],
      });
      onOutreachUpdated(res.records);

      const nextStatuses: Record<string, { state: RecipientStatus; error?: string }> = {};
      const sentEmails: string[] = [];
      const failedErrors: { email: string; error: string }[] = [];

      for (const r of res.results) {
        if (r.ok) {
          sentEmails.push(r.recipient);
          nextStatuses[r.founderId] = { state: 'sent' };
          onShowEmailToast(r.recipient);
        } else {
          const errText = r.error || 'SMTP send failed';
          failedErrors.push({ email: r.recipient, error: errText });
          nextStatuses[r.founderId] = { state: 'failed', error: errText };
        }
      }
      setStatusByFounder(nextStatuses);

      if (failedErrors.length === 0) {
        setSendBanner({
          type: 'success',
          text: `Email sent to: ${sentEmails.join(', ')} — please check spam folder also.`,
        });
      } else if (sentEmails.length > 0) {
        setSendBanner({
          type: 'error',
          text: `Email sent to: ${sentEmails.join(', ')} — please check spam folder also. Failed: ${failedErrors
            .map((f) => `${f.email} (${f.error})`)
            .join('; ')}`,
        });
      } else {
        setSendBanner({
          type: 'error',
          text: `SMTP send failed: ${failedErrors.map((f) => `${f.email} — ${f.error}`).join('; ')}`,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Direct Send All failed';
      const failedStatuses: Record<string, { state: RecipientStatus; error?: string }> = {};
      for (const m of targetMatches) {
        failedStatuses[m.founder.id] = { state: 'failed', error: msg };
      }
      setStatusByFounder(failedStatuses);
      setSendBanner({ type: 'error', text: msg });
    } finally {
      setSendingMode(null);
    }
  };

  const renderStatusBadge = (founderId: string) => {
    const status = statusByFounder[founderId];
    if (!status || status.state === 'ready') return null;
    if (status.state === 'queued') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
          <Clock className="h-3 w-3" /> Queued
        </span>
      );
    }
    if (status.state === 'sending') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
          <Loader2 className="h-3 w-3 animate-spin" /> Sending
        </span>
      );
    }
    if (status.state === 'sent') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
          <CheckCircle2 className="h-3 w-3" /> Sent
        </span>
      );
    }
    return (
      <span
        title={status.error}
        className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800"
      >
        <AlertTriangle className="h-3 w-3" /> Failed
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
          Step 3 · Message Preview & Gmail SMTP Dispatch
        </span>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">
          Preview message & send via Gmail (.env)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Uses the Gmail credentials configured in <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">.env</code> only. Choose <strong>Send</strong> to queue one by one, or <strong>Direct Send All</strong> to send to everyone at once.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Recipients Queue + Angle + Grounding */}
        <div className="space-y-4 lg:col-span-5">
          {/* Recipients List */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Mail className="h-3.5 w-3.5 text-indigo-600" />
                Recipients ({targetMatches.length})
              </div>
              <span className="text-[11px] text-slate-500">Click to include/exclude</span>
            </div>

            <div className="space-y-1.5">
              {matches.map((m) => {
                const email = m.founder.candidateEmails[0] || '';
                const active = effectiveIds.includes(m.founder.id);
                const statusInfo = statusByFounder[m.founder.id];
                return (
                  <div
                    key={m.founder.id}
                    className={`rounded-lg border px-2.5 py-2 text-xs transition ${
                      active
                        ? 'border-indigo-300 bg-indigo-50/50 text-slate-900'
                        : 'border-slate-200 bg-slate-50 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={active}
                          disabled={sendingMode !== null}
                          onChange={() => toggleRecipient(m.founder.id)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-slate-800">
                            {m.founder.startupName} · {m.founder.name}
                          </div>
                          <div className="truncate font-mono text-[11px] text-indigo-700">
                            {email}
                          </div>
                        </div>
                      </label>
                      {renderStatusBadge(m.founder.id)}
                    </div>
                    {statusInfo?.state === 'failed' && statusInfo.error && (
                      <p className="mt-1 pl-5 text-[11px] text-rose-700">{statusInfo.error}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Angle Picker */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Message Angle
            </h2>
            <div className="space-y-2">
              {ANGLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAngle(opt.id)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    angle === opt.id
                      ? 'border-indigo-600 bg-indigo-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">{opt.title}</span>
                    {angle === opt.id && (
                      <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              Verified Common Ground
            </div>
            <ul className="space-y-1.5">
              {(generated?.groundingFacts || []).map((fact, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Message Preview + .env Gmail SMTP Status + 2 Send Buttons */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold text-slate-800">Message Preview</p>
                <p className="text-[11px] text-slate-500">
                  Sending to {targetMatches.length} selected personal email(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    wordCount <= 120
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {wordCount} words
                </span>
                <button
                  type="button"
                  disabled={loadingDraft}
                  onClick={() => {
                    setLoadingDraft(true);
                    api
                      .generateEmail(primaryMatch.founder.id, angle)
                      .then(({ generated: g }) => {
                        setGenerated(g);
                        setSubject(g.subject);
                        setBody(g.body);
                      })
                      .finally(() => setLoadingDraft(false));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RefreshCw className={`h-3 w-3 ${loadingDraft ? 'animate-spin' : ''}`} />
                  Regenerate
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Subject Line</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email Body</label>
              <textarea
                rows={10}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/40 p-3 text-sm leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            {/* .env Gmail SMTP Status & Send Actions */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Server className="h-4 w-4 text-indigo-600" />
                  Gmail SMTP Server (from <code className="font-mono">.env</code>)
                </div>
                <button
                  type="button"
                  disabled={checkingSmtp}
                  onClick={refreshSmtpStatus}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  <RefreshCw className={`h-3 w-3 ${checkingSmtp ? 'animate-spin' : ''}`} />
                  Refresh .env
                </button>
              </div>

              {smtpStatus?.configured ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    Ready: sending from <strong className="font-mono">{smtpStatus.user}</strong> via{' '}
                    <code className="font-mono">
                      {smtpStatus.host}:{smtpStatus.port}
                    </code>
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>
                    Add your Gmail address to <code className="font-mono">EMAIL_USER</code> and your 16-character App Password to <code className="font-mono">EMAIL_PASS</code> inside the <code className="font-mono">.env</code> file, then click <strong>Refresh .env</strong>.
                  </span>
                </div>
              )}

              {/* Two Send Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={
                    sendingMode !== null ||
                    targetMatches.length === 0 ||
                    !subject.trim() ||
                    !body.trim()
                  }
                  onClick={handleQueuedSend}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-600 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sendingMode === 'queue'
                    ? 'Queuing & Sending...'
                    : `Send (Queue One by One · ${targetMatches.length})`}
                </button>

                <button
                  type="button"
                  disabled={
                    sendingMode !== null ||
                    targetMatches.length === 0 ||
                    !subject.trim() ||
                    !body.trim()
                  }
                  onClick={handleDirectSendAll}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Zap className="h-3.5 w-3.5" />
                  {sendingMode === 'direct-all'
                    ? 'Sending to All...'
                    : `Direct Send All (${targetMatches.length})`}
                </button>
              </div>
            </div>

            {sendBanner && (
              <div
                className={`rounded-lg border px-3.5 py-3 text-xs ${
                  sendBanner.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{sendBanner.text}</span>
                  {sendBanner.type === 'success' && (
                    <button
                      type="button"
                      onClick={onGoToTracker}
                      className="font-semibold text-indigo-700 underline"
                    >
                      View in Outreach Tracker →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
