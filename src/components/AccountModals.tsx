import React, { useState, useEffect } from 'react';
import { User, Lock, Mail, Calendar, Key, AlertTriangle, CheckCircle, X, List } from 'lucide-react';
import { accountApi, type UserProfile, type AuditLogItem } from '../services/api';

interface AccountModalsProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onAuthSuccess: (user: UserProfile) => void;
  onLogout: () => void;
}

export const AccountModals: React.FC<AccountModalsProps> = ({
  isOpen,
  onClose,
  currentUser,
  onAuthSuccess,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'forgot'>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [tosAccepted, setTosAccepted] = useState(false);
  const [ppAccepted, setPpAccepted] = useState(false);

  const [newName, setNewName] = useState('');
  const [newNoteId, setNewNoteId] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [activeSettingsTab, setActiveSettingsTab] = useState<'profile' | 'password' | 'logs'>('profile');

  useEffect(() => {
    if (currentUser) {
      setNewName(currentUser.name);
      setNewNoteId(currentUser.noteId);
      loadLogs();
    } else {
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [currentUser, isOpen]);

  const loadLogs = async () => {
    try {
      const logs = await accountApi.getAuditLog();
      setAuditLogs(logs);
    } catch (e) {
      console.error('Failed to load audit logs', e);
    }
  };

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await accountApi.login({ noteId: email, password });
      onAuthSuccess(res.data);
      setSuccessMsg('Logged in successfully.');
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 900);
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const birthYear = new Date(dob).getFullYear();
    const currentYear = new Date().getFullYear();
    if (currentYear - birthYear < 13) {
      setErrorMsg('Registration is not permitted for individuals under 13.');
      setLoading(false);
      return;
    }

    try {
      await accountApi.register({
        name,
        noteId: email,
        dateOfBirth: dob,
        password,
        tosAccepted,
        ppAccepted,
      });
      setSuccessMsg('Your sign-up request has been sent for approval.');
      setName('');
      setEmail('');
      setDob('');
      setPassword('');
      setTosAccepted(false);
      setPpAccepted(false);
      setTimeout(() => {
        setSuccessMsg(null);
        setActiveTab('login');
      }, 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      await accountApi.forgotPassword(email);
      setSuccessMsg('Password reset request submitted.');
      setEmail('');
      setTimeout(() => {
        setSuccessMsg(null);
        setActiveTab('login');
      }, 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit reset request.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await accountApi.updateProfile({
        name: newName !== currentUser?.name ? newName : undefined,
        noteId: newNoteId !== currentUser?.noteId ? newNoteId : undefined,
      });
      onAuthSuccess(updated);
      setSuccessMsg('Profile updated.');
      loadLogs();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await accountApi.changePassword({ currentPassword, newPassword });
      setSuccessMsg('Password changed. Logging out...');
      setTimeout(() => {
        onLogout();
        onClose();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to change password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#101112]/85 flex items-center justify-center p-4 text-[#E8E5DE] select-none">
      <div className="bg-[#1C1E20] border border-[#3A3E42] overflow-hidden max-w-2xl w-full flex flex-col md:flex-row h-[550px]">
        <div className="md:w-1/3 bg-[#151618] border-b md:border-b-0 md:border-r border-[#2B2E31] p-7 flex flex-col justify-between shrink-0">
          <div>
            <div className="w-8 h-8 border border-[#C5A46D] bg-[#101112] flex items-center justify-center text-[#C5A46D] font-semibold text-xs mb-5">
              S
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-[#E8E5DE] mb-2">
              {currentUser ? 'Account Profile' : 'Strata Account'}
            </h2>
            <p className="text-xs text-[#A3A3A3] leading-relaxed">
              {currentUser
                ? 'Manage security settings, credentials, and activity logs.'
                : 'Authenticate to manage your workspace credentials and local audit logs.'}
            </p>
          </div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#C5A46D]">Local Security</div>
        </div>

        <div className="flex-1 p-7 flex flex-col overflow-y-auto relative text-[#E8E5DE]">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 border border-transparent hover:border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {errorMsg && (
            <div className="mb-4 p-3 bg-[#101112] border border-[#C5A46D] text-[#E8E5DE] text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C5A46D]" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="mb-4 p-3 bg-[#C5A46D]/10 border border-[#C5A46D] text-[#C5A46D] text-xs flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {!currentUser ? (
            <div className="flex-1 flex flex-col">
              <div className="flex border-b border-[#2B2E31] mb-6 shrink-0">
                <button
                  onClick={() => {
                    setActiveTab('login');
                    setErrorMsg(null);
                  }}
                  className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'login' ? 'border-[#C5A46D] text-[#C5A46D]' : 'border-transparent text-[#A3A3A3] hover:text-[#E8E5DE]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    setActiveTab('register');
                    setErrorMsg(null);
                  }}
                  className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'register' ? 'border-[#C5A46D] text-[#C5A46D]' : 'border-transparent text-[#A3A3A3] hover:text-[#E8E5DE]'
                  }`}
                >
                  Register
                </button>
              </div>

              {activeTab === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">
                        Note ID / Email
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A3A3A3]" />
                        <input
                          type="text"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="user123"
                          className="w-full pl-10 pr-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none text-[#E8E5DE]"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A3A3A3]">
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('forgot');
                            setErrorMsg(null);
                            setSuccessMsg(null);
                          }}
                          className="text-[10px] font-semibold text-[#C5A46D] hover:underline cursor-pointer"
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A3A3A3]" />
                        <input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full pl-10 pr-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none text-[#E8E5DE]"
                        />
                      </div>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    {loading ? 'Signing In...' : 'Access Account'}
                  </button>
                </form>
              )}

              {activeTab === 'register' && (
                <form onSubmit={handleRegister} className="space-y-3.5 flex-1 flex flex-col justify-between overflow-y-auto pr-1">
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold uppercase text-[#A3A3A3]">Full Name</label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Jane Doe"
                          className="w-full px-3 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold uppercase text-[#A3A3A3]">Date of Birth</label>
                        <input
                          type="date"
                          required
                          value={dob}
                          onChange={(e) => setDob(e.target.value)}
                          className="w-full px-3 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold uppercase text-[#A3A3A3]">Note ID / Email</label>
                      <input
                        type="text"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jane@domain.com"
                        className="w-full px-3 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold uppercase text-[#A3A3A3]">Password</label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 12 characters"
                        className="w-full px-3 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none"
                      />
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#2B2E31]">
                      <label className="flex items-start gap-2 text-[11px] text-[#A3A3A3] cursor-pointer">
                        <input
                          type="checkbox"
                          required
                          checked={tosAccepted}
                          onChange={(e) => setTosAccepted(e.target.checked)}
                          className="mt-0.5 accent-[#C5A46D] cursor-pointer"
                        />
                        <span>I accept the Terms of Service</span>
                      </label>
                      <label className="flex items-start gap-2 text-[11px] text-[#A3A3A3] cursor-pointer">
                        <input
                          type="checkbox"
                          required
                          checked={ppAccepted}
                          onChange={(e) => setPpAccepted(e.target.checked)}
                          className="mt-0.5 accent-[#C5A46D] cursor-pointer"
                        />
                        <span>I consent to local data storage under the Privacy Policy</span>
                      </label>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors mt-3 cursor-pointer"
                  >
                    {loading ? 'Creating...' : 'Register Workspace'}
                  </button>
                </form>
              )}

              {activeTab === 'forgot' && (
                <form onSubmit={handleForgotPassword} className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-[#E8E5DE]">Reset Password</h3>
                    <p className="text-xs text-[#A3A3A3] leading-relaxed">
                      Enter your Note ID or email address to submit a reset request.
                    </p>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-[#A3A3A3]">Email / Note ID</label>
                      <input
                        type="text"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@domain.com"
                        className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 mt-6">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] py-2.5 text-xs font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      {loading ? 'Sending...' : 'Send Request'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('login');
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className="w-full border border-[#2B2E31] text-[#E8E5DE] py-2 text-xs font-medium cursor-pointer"
                    >
                      Back to Sign In
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              <div className="flex border-b border-[#2B2E31] mb-5 shrink-0 overflow-x-auto">
                <button
                  onClick={() => {
                    setActiveSettingsTab('profile');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`pb-2.5 px-3.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    activeSettingsTab === 'profile' ? 'border-[#C5A46D] text-[#C5A46D]' : 'border-transparent text-[#A3A3A3]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" /> Details
                </button>
                <button
                  onClick={() => {
                    setActiveSettingsTab('password');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`pb-2.5 px-3.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    activeSettingsTab === 'password' ? 'border-[#C5A46D] text-[#C5A46D]' : 'border-transparent text-[#A3A3A3]'
                  }`}
                >
                  <Key className="w-3.5 h-3.5" /> Security
                </button>
                <button
                  onClick={() => {
                    setActiveSettingsTab('logs');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                    loadLogs();
                  }}
                  className={`pb-2.5 px-3.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    activeSettingsTab === 'logs' ? 'border-[#C5A46D] text-[#C5A46D]' : 'border-transparent text-[#A3A3A3]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" /> Audit Log
                </button>
              </div>

              {activeSettingsTab === 'profile' && (
                <form onSubmit={handleUpdateProfile} className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-[#A3A3A3]">Name</label>
                      <input
                        type="text"
                        required
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-[#A3A3A3]">Note ID</label>
                      <input
                        type="text"
                        required
                        value={newNoteId}
                        onChange={(e) => setNewNoteId(e.target.value)}
                        className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none"
                      />
                    </div>
                    <div className="text-[11px] font-mono text-[#A3A3A3] flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#C5A46D]" /> Member Since:{' '}
                      {new Date(currentUser.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading || (newName === currentUser.name && newNoteId === currentUser.noteId)}
                    className="w-full bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] py-2.5 text-xs font-semibold uppercase tracking-wider disabled:opacity-40 cursor-pointer"
                  >
                    {loading ? 'Saving...' : 'Update Profile'}
                  </button>
                </form>
              )}

              {activeSettingsTab === 'password' && (
                <form onSubmit={handleChangePassword} className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-[#A3A3A3]">Current Password</label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold uppercase text-[#A3A3A3]">New Password</label>
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 12 characters"
                        className="w-full px-3.5 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] py-2.5 text-xs font-semibold uppercase tracking-wider cursor-pointer"
                  >
                    {loading ? 'Updating...' : 'Update Password'}
                  </button>
                </form>
              )}

              {activeSettingsTab === 'logs' && (
                <div className="flex-1 flex flex-col min-h-0">
                  <h4 className="text-[10px] font-semibold uppercase text-[#A3A3A3] mb-2 shrink-0">Activity Log</h4>
                  <div className="flex-1 overflow-y-auto space-y-2 border border-[#2B2E31] p-3 bg-[#101112]">
                    {auditLogs.length === 0 ? (
                      <p className="text-xs text-[#6E7175] text-center py-6">No historical logs found.</p>
                    ) : (
                      auditLogs.map((log) => (
                        <div key={log.id} className="text-[11px] border-b border-[#2B2E31] pb-1.5 last:border-b-0 flex justify-between items-start gap-4">
                          <div>
                            <span className="font-mono font-semibold text-[#C5A46D] mr-1.5">{log.eventType}</span>
                            {log.metadata?.fields_changed && (
                              <span className="text-[10px] text-[#A3A3A3]">
                                ({log.metadata.fields_changed.join(', ')})
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-[#6E7175] whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
