import React, { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import { toast } from '../ui/Toast';

interface UserSettingsData {
  user: {
    id: string;
    email: string;
    display_name: string | null;
    drive_connected: boolean;
    drive_email: string | null;
    monthly_cap_usd: number;
  };
  settings: {
    theme: string;
    font_size: string;
    billing_alert_pct: number;
  };
}

interface SettingsViewProps {
  userImageUrl: string;
}

export default function SettingsView({ userImageUrl }: SettingsViewProps) {
  const [data, setData] = useState<UserSettingsData | null>(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [displayName, setDisplayName] = useState('');
  const [monthlyCap, setMonthlyCap] = useState(10.00);
  const [alertPct, setAlertPct] = useState(80);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals state
  const [isDeleteChatsOpen, setIsDeleteChatsOpen] = useState(false);
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);

  async function loadSettings() {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const payload = await res.json();
        setData(payload);
        setDisplayName(payload.user.display_name || '');
        setMonthlyCap(Number(payload.user.monthly_cap_usd || 10.00));
        setAlertPct(Number(payload.settings.billing_alert_pct || 80));
      }
    } catch (e) {
      toast.error('Failed to load settings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  // Save Settings
  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          monthlyCap,
          billingAlertPct: alertPct
        })
      });

      if (res.ok) {
        toast.success('Preferences updated successfully.');
        loadSettings();
      } else {
        const err = await res.json();
        toast.error(`Update failed: ${err.error}`);
      }
    } catch (e) {
      toast.error('Failed to save settings.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Disconnect Google Drive
  const handleDisconnectDrive = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ disconnectDrive: true })
      });
      if (res.ok) {
        toast.success('Google Drive connection disconnected.');
        loadSettings();
      } else {
        toast.error('Failed to disconnect Drive.');
      }
    } catch (e) {
      toast.error('Error disconnecting Drive.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete all chat files from Google Drive
  const handleDeleteAllChats = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/settings?action=delete_files', {
        method: 'DELETE'
      });
      if (res.ok) {
        toast.success('All AfterIntelligence chat files successfully deleted from Google Drive.');
        setIsDeleteChatsOpen(false);
        loadSettings();
      } else {
        const err = await res.json();
        toast.error(`Deletion failed: ${err.error}`);
      }
    } catch (e) {
      toast.error('Failed to reset Google Drive files.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Account Permanently
  const handleDeleteAccount = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/settings?action=delete_account', {
        method: 'DELETE'
      });
      if (res.ok) {
        toast.success('Your account has been deleted. Redirecting...');
        // Force Clerk sign out redirect
        setTimeout(() => {
          window.location.href = '/';
        }, 1500);
      } else {
        const err = await res.json();
        toast.error(`Failed to delete account: ${err.error}`);
      }
    } catch (e) {
      toast.error('Failed to request account termination.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="skeleton-shimmer h-12 w-full rounded-xl"></div>
        <div className="skeleton-shimmer h-40 w-full rounded-2xl"></div>
        <div className="skeleton-shimmer h-40 w-full rounded-2xl"></div>
      </div>
    );
  }

  const { user, settings } = data;

  return (
    <div className="space-y-8 select-none max-w-4xl text-star">
      
      {/* Title */}
      <div>
        <h1 className="font-inter text-2xl font-bold tracking-tight text-star">
          SETTINGS
        </h1>
        <p className="text-xs text-dim font-inter mt-1">
          Manage your personal profile metadata, billing limits, and Google Drive token connection.
        </p>
      </div>

      <div className="space-y-6">
        
        {/* PROFILE SECTION */}
        <div className="p-6 rounded-2xl border border-border bg-nebula space-y-4 shadow-sm">
          <h2 className="font-mono text-xs font-bold tracking-wider text-star uppercase border-b border-border pb-2">
            1. Profile Details
          </h2>
          
          <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center">
            {/* Avatar */}
            <img
              src={userImageUrl || 'https://images.unsplash.com/photo-1518770660439-4636190af475'}
              alt="Avatar"
              className="h-16 w-16 rounded-full border border-border shadow-sm"
            />
            
            <div className="flex-1 space-y-4 w-full">
              {/* Display Name Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold tracking-wider text-dim uppercase">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Set your name..."
                  className="w-full max-w-md px-4 py-2.5 rounded-xl border border-border bg-void text-star text-sm focus:border-pulsar outline-none shadow-sm"
                />
              </div>

              {/* Read Only Email */}
              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold tracking-wider text-dim uppercase">
                  Email Address
                </label>
                <div className="text-sm font-semibold text-star font-mono">
                  {user.email || 'Email not loaded'}
                </div>
                <div className="text-[10px] text-dim font-inter mt-1">
                  Managed by Clerk. Want to update security credentials?{' '}
                  <a
                    href="https://dashboard.clerk.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-pulsar hover:underline transition-all"
                  >
                    Clerk Portal
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* GOOGLE DRIVE CONNECTION */}
        <div className="p-6 rounded-2xl border border-border bg-nebula space-y-4 shadow-sm">
          <h2 className="font-mono text-xs font-bold tracking-wider text-star uppercase border-b border-border pb-2">
            2. Google Drive Storage
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-star">Google Drive Integration</h3>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${user.drive_connected ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-dim/10 text-dim border border-border'}`}>
                    {user.drive_connected ? 'CONNECTED' : 'DISCONNECTED'}
                  </span>
                </div>
                
                {user.drive_connected && (
                  <p className="text-xs text-dim font-mono select-text">
                    Connected to: {user.drive_email}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              {user.drive_connected ? (
                <button
                  onClick={handleDisconnectDrive}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl border border-red-200 bg-void hover:bg-red-500/10 text-red-600 font-mono font-bold text-xs tracking-wider transition-colors cursor-pointer shadow-sm"
                >
                  DISCONNECT
                </button>
              ) : (
                <a
                  href="/api/drive/connect"
                  className="px-5 py-2.5 rounded-lg bg-star text-void font-mono font-bold text-xs tracking-wider transition-all cursor-pointer shadow-sm hover:bg-star/90"
                >
                  CONNECT DRIVE
                </a>
              )}
            </div>

            {user.drive_connected && (
              <div className="p-3 bg-void border border-border rounded-lg space-y-1 shadow-sm">
                <span className="text-[10px] text-dim font-mono font-bold">FOLDER LOCATION</span>
                <p className="text-xs font-mono text-pulsar select-text">
                  My Drive / AfterIntelligence / chats /
                </p>
              </div>
            )}

            <p className="text-xs text-dim leading-relaxed">
              <strong>Privacy Statement:</strong> Under the Google OAuth <code>drive.file</code> scope, AfterIntelligence is restricted to accessing ONLY documents it creates. We are fundamentally blocked by Google from viewing, listing, or modifying any other folders or documents on your Drive.
            </p>
          </div>
        </div>

        {/* BILLING PREFERENCES */}
        <div className="p-6 rounded-2xl border border-border bg-nebula space-y-6 shadow-sm">
          <h2 className="font-mono text-xs font-bold tracking-wider text-star uppercase border-b border-border pb-2">
            3. Spending Caps & Alert Preferences
          </h2>

          <form onSubmit={handleSavePreferences} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Cap Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold tracking-wider text-dim uppercase">
                  Monthly Cap (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={monthlyCap}
                  onChange={(e) => setMonthlyCap(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-void text-star text-sm focus:border-pulsar outline-none font-mono shadow-sm"
                  required
                />
                <p className="text-[10px] text-dim">
                  Prevents chats if logs exceed this dollar amount in the calendar month.
                </p>
              </div>

              {/* Slider Alert Percent */}
              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold tracking-wider text-dim uppercase">
                  Alert Threshold ({alertPct}%)
                </label>
                <div className="flex items-center gap-4 py-2">
                  <input
                    type="range"
                    min="50"
                    max="95"
                    value={alertPct}
                    onChange={(e) => setAlertPct(Number(e.target.value))}
                    className="flex-1 accent-pulsar cursor-pointer"
                  />
                </div>
                <p className="text-[10px] text-dim">
                  Triggers warning banner when spending reaches {alertPct}% of cap.
                </p>
              </div>

            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-lg bg-star text-void font-mono font-bold text-xs tracking-wider cursor-pointer hover:bg-star/90 disabled:opacity-50 transition-all shadow-sm"
            >
              {isSubmitting ? 'SAVING CHANGES...' : 'SAVE PREFERENCES'}
            </button>
          </form>
        </div>

        {/* DANGER ZONE */}
        <div className="p-6 rounded-2xl border border-red-200 bg-red-50/20 space-y-4 shadow-sm">
          <h2 className="font-mono text-xs font-bold tracking-wider text-red-600 uppercase border-b border-red-200 pb-2">
            🚨 Danger Zone
          </h2>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-2">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold text-star leading-normal">Delete chats from Google Drive</h3>
              <p className="text-xs text-dim">Deletes the AfterIntelligence folder and all stored logs from your Drive.</p>
            </div>
            <button
              onClick={() => setIsDeleteChatsOpen(true)}
              className="px-4 py-2 rounded-xl border border-red-200 bg-void text-red-600 font-mono font-bold text-xs hover:bg-red-50 shadow-sm cursor-pointer transition-colors"
            >
              DELETE DRIVE FILES
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-2 border-t border-red-200/50 pt-4">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold text-star leading-normal">Close Account</h3>
              <p className="text-xs text-dim">Deletes your keys and profile, removes files from Drive, and terminates access.</p>
            </div>
            <button
              onClick={() => setIsDeleteAccountOpen(true)}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-mono font-bold text-xs cursor-pointer transition-colors shadow-sm"
            >
              DELETE ACCOUNT
            </button>
          </div>
        </div>

      </div>

      {/* Delete Drive Files confirmation Modal */}
      <Modal
        isOpen={isDeleteChatsOpen}
        onClose={() => setIsDeleteChatsOpen(false)}
        title="DELETE ALL SAVED CHATS"
      >
        <div className="space-y-4 text-star">
          <p className="text-sm text-star leading-relaxed font-inter">
            This action will <strong className="text-star font-bold">permanently delete all AfterIntelligence files</strong> from your Google Drive.
          </p>
          <p className="text-xs text-dim">
            This includes the chats folder, all JSON records, and will immediately disconnect Drive. This cannot be undone.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsDeleteChatsOpen(false)}
              className="px-4 py-2 rounded-xl border border-border hover:bg-nebula text-xs font-mono font-bold text-star tracking-wider cursor-pointer bg-void shadow-sm"
            >
              CANCEL
            </button>
            <button
              onClick={handleDeleteAllChats}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-supernova text-void hover:bg-supernova/90 text-xs font-mono font-bold tracking-wider cursor-pointer shadow-sm"
            >
              {isSubmitting ? 'DELETING...' : 'DELETE FILES'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Close Account confirmation Modal */}
      <Modal
        isOpen={isDeleteAccountOpen}
        onClose={() => setIsDeleteAccountOpen(false)}
        title="TERMINATE ACCOUNT PERMANENTLY"
      >
        <div className="space-y-4 text-star">
          <p className="text-sm text-star leading-relaxed font-inter">
            Are you absolutely sure you want to delete your AfterIntelligence account?
          </p>
          <p className="text-xs text-dim">
            This will wipe your encrypted database credentials, delete your logs, delete all chat history files from Google Drive, and terminate your authentication login. This action is final.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsDeleteAccountOpen(false)}
              className="px-4 py-2 rounded-xl border border-border hover:bg-nebula text-xs font-mono font-bold text-star tracking-wider cursor-pointer bg-void shadow-sm"
            >
              CANCEL
            </button>
            <button
              onClick={handleDeleteAccount}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-supernova text-void hover:bg-supernova/90 text-xs font-mono font-bold tracking-wider cursor-pointer shadow-sm"
            >
              {isSubmitting ? 'TERMINATING...' : 'CLOSE ACCOUNT'}
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
