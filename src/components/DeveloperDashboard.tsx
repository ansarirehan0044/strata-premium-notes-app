import React, { useState, useEffect } from 'react';
import { accountApi, type UserProfile } from '../services/api';
import { Check, X, LogOut, RefreshCw, Users, ShieldAlert, Star, MessageSquare } from 'lucide-react';

interface DeveloperDashboardProps {
  currentUser: UserProfile;
  onSignOut: () => void;
  darkMode: boolean;
}

export const DeveloperDashboard: React.FC<DeveloperDashboardProps> = ({ currentUser, onSignOut }) => {
  const [pendings, setPendings] = useState<UserProfile[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    setMsg(null);
    try {
      const [pendingData, feedbackData] = await Promise.all([
        accountApi.getPendingSignups(),
        accountApi.getFeedbackList(),
      ]);
      setPendings(pendingData);
      setFeedback(feedbackData);
    } catch (e: any) {
      setMsg({ type: 'error', text: e.message || 'Failed to load developer dashboard data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApprove = async (userId: string, userName: string) => {
    try {
      setLoading(true);
      await accountApi.approveSignup(userId);
      setMsg({ type: 'success', text: `Approved account for "${userName}".` });
      const data = await accountApi.getPendingSignups();
      setPendings(data);
    } catch (e: any) {
      setMsg({ type: 'error', text: e.message || 'Failed to approve signup.' });
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (userId: string, userName: string) => {
    try {
      setLoading(true);
      await accountApi.rejectSignup(userId);
      setMsg({ type: 'success', text: `Rejected signup request for "${userName}".` });
      const data = await accountApi.getPendingSignups();
      setPendings(data);
    } catch (e: any) {
      setMsg({ type: 'error', text: e.message || 'Failed to reject signup.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#101112] text-[#E8E5DE] flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-[#2B2E31] shrink-0 bg-[#151618]">
        <div className="flex items-center gap-3">
          <div className="p-2 border border-[#C5A46D] bg-[#101112] text-[#C5A46D]">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold uppercase tracking-wider text-[#E8E5DE]">Developer Console</h1>
            <p className="text-xs text-[#A3A3A3]">
              Signed in as {currentUser.name} ({currentUser.noteId})
            </p>
          </div>
        </div>
        <button
          onClick={onSignOut}
          className="flex items-center gap-1.5 px-4 py-2 border border-[#2B2E31] hover:border-[#C5A46D] text-[#E8E5DE] text-xs font-medium cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 text-[#C5A46D]" /> Sign Out
        </button>
      </header>

      <main className="flex-1 p-6 md:p-10 max-w-6xl w-full mx-auto space-y-6 overflow-y-auto">
        {msg && (
          <div className="p-4 border border-[#C5A46D] bg-[#1C1E20] text-xs flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#E8E5DE]">
              <ShieldAlert className="w-4 h-4 text-[#C5A46D]" />
              <span>{msg.text}</span>
            </div>
            <button onClick={() => setMsg(null)} className="font-semibold text-[#C5A46D] hover:underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#1C1E20] border border-[#2B2E31] p-6 flex flex-col min-h-[420px]">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-[#2B2E31] shrink-0">
              <div>
                <h2 className="text-sm font-semibold text-[#E8E5DE]">Pending Signups ({pendings.length})</h2>
                <p className="text-xs text-[#A3A3A3]">Approve or reject local workspace registrations.</p>
              </div>
              <button
                onClick={loadData}
                disabled={loading}
                className="p-2 border border-[#2B2E31] hover:border-[#C5A46D] cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 text-[#C5A46D] ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {loading && pendings.length === 0 ? (
                <div className="text-xs text-[#A3A3A3] text-center py-20">Loading signups...</div>
              ) : pendings.length === 0 ? (
                <div className="text-xs text-[#6E7175] text-center py-20 bg-[#101112] border border-dashed border-[#2B2E31]">
                  No pending registrations.
                </div>
              ) : (
                pendings.map((user) => (
                  <div
                    key={user.id}
                    className="border border-[#2B2E31] p-4 bg-[#101112] flex flex-col sm:flex-row justify-between sm:items-center gap-4"
                  >
                    <div>
                      <div className="font-semibold text-sm text-[#E8E5DE]">{user.name}</div>
                      <div className="text-xs font-mono text-[#C5A46D] mt-0.5">Note ID: {user.noteId}</div>
                      <div className="text-[10px] font-mono text-[#6E7175] mt-1">
                        Requested: {new Date(user.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => handleApprove(user.id, user.name)}
                        disabled={loading}
                        className="px-3.5 py-1.5 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold cursor-pointer flex items-center gap-1 disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleReject(user.id, user.name)}
                        disabled={loading}
                        className="px-3.5 py-1.5 border border-[#2B2E31] hover:border-[#C5A46D] text-[#A3A3A3] hover:text-[#E8E5DE] text-xs font-medium cursor-pointer flex items-center gap-1 disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-[#1C1E20] border border-[#2B2E31] p-6 flex flex-col min-h-[420px]">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-[#2B2E31] shrink-0">
              <div>
                <h2 className="text-sm font-semibold text-[#E8E5DE] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#C5A46D]" /> Feedback ({feedback.length})
                </h2>
                <p className="text-xs text-[#A3A3A3]">User feedback submissions.</p>
              </div>
              <button
                onClick={loadData}
                disabled={loading}
                className="p-2 border border-[#2B2E31] hover:border-[#C5A46D] cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 text-[#C5A46D] ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {loading && feedback.length === 0 ? (
                <div className="text-xs text-[#A3A3A3] text-center py-20">Loading feedback...</div>
              ) : feedback.length === 0 ? (
                <div className="text-xs text-[#6E7175] text-center py-20 bg-[#101112] border border-dashed border-[#2B2E31]">
                  No feedback received yet.
                </div>
              ) : (
                feedback.map((fb) => (
                  <div key={fb.id} className="border border-[#2B2E31] p-4 bg-[#101112] flex flex-col gap-2.5">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold text-sm text-[#E8E5DE]">{fb.userName}</div>
                        <div className="text-[10px] font-mono text-[#6E7175] mt-0.5">Note ID: {fb.userNoteId}</div>
                      </div>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <Star
                            key={starVal}
                            className={`w-3.5 h-3.5 ${
                              starVal <= fb.rating ? 'fill-[#C5A46D] text-[#C5A46D]' : 'text-[#3A3E42]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {fb.comment && (
                      <p className="text-xs text-[#E8E5DE] bg-[#1C1E20] p-3 border border-[#2B2E31]">{fb.comment}</p>
                    )}

                    <div className="flex justify-between items-center text-[10px] font-mono text-[#6E7175]">
                      <span className="px-2 py-0.5 border border-[#C5A46D]/40 bg-[#C5A46D]/10 text-[#C5A46D] uppercase">
                        {fb.tag || 'feedback'}
                      </span>
                      <span>{new Date(fb.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
