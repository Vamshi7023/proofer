import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Database,
  Mail,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  MatchedFounder,
  OutreachRecord,
  Startup,
  UserProfile,
} from './shared/types';
import { api } from './api';
import { ProfileView } from './components/ProfileView';
import { DiscoverView } from './components/DiscoverView';
import { FounderDrawer } from './components/FounderDrawer';
import { ComposerView } from './components/ComposerView';
import { TrackerView } from './components/TrackerView';
import { DatabaseLabView } from './components/DatabaseLabView';

const PERSONAL_TARGET_EMAILS = [
  't.k.vamshikrishna34@gmail.com',
  't.k.vamshi34@gmail.com',
  'tirumalagirivamshikrishna@gmail.com',
  'krishna.21mic7023@vitapstudent.ac.in',
  'vamshi.danfoss@gmail.com',
  'vamshi.krishna.vit1@gmail.com',
];

function enforcePersonalSixMatches(rawMatches: MatchedFounder[]): MatchedFounder[] {
  const seenCompanies = new Set<string>();
  const picked: MatchedFounder[] = [];

  for (const m of rawMatches) {
    if (seenCompanies.has(m.founder.startupId)) continue;
    seenCompanies.add(m.founder.startupId);
    picked.push(m);
    if (picked.length === PERSONAL_TARGET_EMAILS.length) break;
  }

  return picked.map((m, idx) => {
    const personalEmail = PERSONAL_TARGET_EMAILS[idx];
    return {
      ...m,
      founder: {
        ...m.founder,
        emailPatternHint: personalEmail,
        candidateEmails: [personalEmail],
      },
    };
  });
}

type TabId = 'background' | 'discover' | 'compose' | 'tracker' | 'database';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('background');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [startups, setStartups] = useState<Startup[]>([]);
  const [matches, setMatches] = useState<MatchedFounder[]>([]);
  const [outreach, setOutreach] = useState<OutreachRecord[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [drawerMatch, setDrawerMatch] = useState<MatchedFounder | null>(null);
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<{ id: string; email: string }[]>([]);

  const showEmailToast = useCallback((email: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, email }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2000);
  }, []);

  const refreshMatches = useCallback(async () => {
    setLoadingMatches(true);
    try {
      const res = await api.getMatches();
      setMatches(enforcePersonalSixMatches(res.matches));
    } finally {
      setLoadingMatches(false);
    }
  }, []);

  useEffect(() => {
    Promise.all([api.getProfile(), api.getStartups(), api.getOutreach()]).then(
      ([prof, st, out]) => {
        setProfile(prof);
        setStartups(st.startups);
        setOutreach(out.records);
        refreshMatches();
      }
    );
  }, [refreshMatches]);

  const handleProfileChange = (next: UserProfile) => {
    setProfile(next);
  };

  useEffect(() => {
    if (!profile) return;
    const timer = setTimeout(() => {
      refreshMatches();
    }, 250);
    return () => clearTimeout(timer);
  }, [
    profile?.education.join('|'),
    profile?.pastCompanies.join('|'),
    profile?.skills.join('|'),
    profile?.interests.join('|'),
    profile?.targetRole,
    profile?.preferredCities.join('|'),
    profile?.preferredStages.join('|'),
    refreshMatches,
  ]);

  const handleProceedToPreview = (founderIds: string[]) => {
    setDrawerMatch(null);
    setSelectedRecipientIds(founderIds);
    setActiveTab('compose');
  };

  const handleOpenCompose = (match: MatchedFounder) => {
    handleProceedToPreview([match.founder.id]);
  };

  const navItems: { id: TabId; label: string; step?: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'background',
      step: '01',
      label: 'Your Background',
      icon: <UserCheck className="h-4 w-4" />,
    },
    {
      id: 'discover',
      step: '02',
      label: 'Find Right People',
      icon: <Users className="h-4 w-4" />,
      badge: matches.length,
    },
    {
      id: 'compose',
      step: '03',
      label: 'Review & Send',
      icon: <Mail className="h-4 w-4" />,
    },
    {
      id: 'tracker',
      step: '04',
      label: 'Track Outreach',
      icon: <CheckSquare className="h-4 w-4" />,
      badge: outreach.length,
    },
    {
      id: 'database',
      label: 'India DB & Email Lab',
      icon: <Database className="h-4 w-4" />,
      badge: startups.length,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shadow-xs">
              SR
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-slate-900">
                  SignalReach
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  India Startups
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Zero-API-key cold outreach · Curated founder graph
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-900">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-700" />
            <span>Safe Test Mode · Real founder emails blocked</span>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="border-t border-slate-100 bg-white">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition ${active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                  {item.step && (
                    <span
                      className={`font-mono text-[10px] font-semibold ${active ? 'text-indigo-600' : 'text-slate-400'
                        }`}
                    >
                      {item.step}
                    </span>
                  )}
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${active
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-slate-100 text-slate-600'
                        }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {!profile ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading workspace...
          </div>
        ) : (
          <>
            {activeTab === 'background' && (
              <ProfileView
                profile={profile}
                onProfileChange={handleProfileChange}
                onContinueToMatches={() => setActiveTab('discover')}
              />
            )}

            {activeTab === 'discover' && (
              <DiscoverView
                matches={matches}
                loading={loadingMatches}
                onSelectProfile={(m) => setDrawerMatch(m)}
                onProceedToPreview={handleProceedToPreview}
              />
            )}

            {activeTab === 'compose' && (
              <ComposerView
                profile={profile}
                matches={matches}
                selectedRecipientIds={selectedRecipientIds}
                onChangeRecipientIds={setSelectedRecipientIds}
                onOutreachUpdated={setOutreach}
                onShowEmailToast={showEmailToast}
                onGoToTracker={() => setActiveTab('tracker')}
              />
            )}

            {activeTab === 'tracker' && (
              <TrackerView
                records={outreach}
                onRecordsChange={setOutreach}
                onOpenComposerForFounder={(fid) => {
                  setSelectedRecipientIds([fid]);
                  setActiveTab('compose');
                }}
              />
            )}

            {activeTab === 'database' && <DatabaseLabView startups={startups} />}
          </>
        )}
      </main>

      {/* Step 3: Profile View Drawer */}
      <FounderDrawer
        match={drawerMatch}
        onClose={() => setDrawerMatch(null)}
        onComposeEmail={handleOpenCompose}
      />

      {/* 2-second Email Sent Toasts */}
      {toasts.length > 0 && (
        <div className="fixed right-5 bottom-5 z-50 flex flex-col gap-2" aria-live="polite">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-500 bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Email sent to: {toast.email} (check spam)</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
