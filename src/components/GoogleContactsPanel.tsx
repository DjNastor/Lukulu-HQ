import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Loader2,
  Mail,
  Phone,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  GoogleContactItem,
  createGoogleContact,
  deleteGoogleContact,
  fetchGoogleContacts,
  fetchOtherContacts,
  searchGoogleContacts,
} from '../services/googleContacts';
import { WorkspaceAuthError } from '../services/googleWorkspaceAuth';
import { copyTextToClipboard } from '../utils/browserActions';
import { LukuluGlassCard, ModalDialog, SelectablePill, StatusPill } from './LukuluUI';

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
}

export const GoogleContactsPanel: React.FC = () => {
  const { addRadioPitch, addInvite, notify } = useLukulu();
  const { setActiveTab, setGmailPrefill, markAuthExpired } = useWorkspace();

  const [sourceTab, setSourceTab] = useState<'connections' | 'other'>('connections');
  const [contacts, setContacts] = useState<GoogleContactItem[]>([]);
  const [otherContacts, setOtherContacts] = useState<GoogleContactItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [queryText, setQueryText] = useState('');
  const [remoteSearching, setRemoteSearching] = useState(false);
  const [remoteResults, setRemoteResults] = useState<GoogleContactItem[] | null>(null);

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [givenName, setGivenName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [notes, setNotes] = useState('');

  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof WorkspaceAuthError) {
        markAuthExpired(err.message);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load Google Contacts.');
    },
    [markAuthExpired]
  );

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setRemoteResults(null);
    try {
      const [primary, other] = await Promise.all([
        fetchGoogleContacts(),
        fetchOtherContacts().catch(() => [] as GoogleContactItem[]),
      ]);
      setContacts(primary);
      setOtherContacts(other);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);

  const handleRemoteSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = queryText.trim();
    if (!q) {
      setRemoteResults(null);
      return;
    }
    setRemoteSearching(true);
    setErrorMsg(null);
    try {
      const results = await searchGoogleContacts(q);
      setRemoteResults(results);
    } catch (err) {
      handleError(err);
    } finally {
      setRemoteSearching(false);
    }
  };

  const activeList = useMemo(() => {
    if (remoteResults !== null) return remoteResults;
    const base = sourceTab === 'connections' ? contacts : otherContacts;
    const q = queryText.trim().toLowerCase();
    if (!q) return base;
    return base.filter((c) =>
      [c.displayName, c.email, c.phone, c.organization, c.jobTitle, c.notes]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [remoteResults, sourceTab, contacts, otherContacts, queryText]);

  const handlePitchGmail = (contact: GoogleContactItem) => {
    if (!contact.email) {
      notify('This contact has no email address.', 'info');
      return;
    }
    setGmailPrefill({
      to: contact.email,
      subject: 'Lukulu Recordings — New Release & Collaboration',
      body: `Hi ${contact.givenName || contact.displayName},\n\nHope you're well! Reaching out from Lukulu Recordings / Phushi Plan Music regarding our upcoming releases and collaborations.\n\nLet me know if you'd like the private preview link.\n\nBest,\nDJ Nastor — Lukulu Recordings`,
    });
    setActiveTab('GMAIL');
  };

  const handleAddToRadio = async (contact: GoogleContactItem) => {
    await addRadioPitch({
      track: 'Digital Retro (Lead Single)',
      outlet: contact.organization || contact.displayName,
      recipientEmail: contact.email || '',
      status: 'Planned',
      followUpDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      notes: [contact.displayName, contact.jobTitle, contact.phone].filter(Boolean).join(' • '),
    });
    notify(`Added ${contact.displayName} to Radio Plug Desk.`, 'success');
  };

  const handleLogCrm = async (contact: GoogleContactItem) => {
    await addInvite({
      name: contact.displayName,
      platform: contact.email ? 'Email' : 'Phone',
      dateInvited: new Date().toISOString().slice(0, 10),
      source: 'Google Contacts',
      notes: [contact.organization, contact.jobTitle, contact.email, contact.phone]
        .filter(Boolean)
        .join(' • '),
      status: 'Invited',
    });
    notify(`Logged ${contact.displayName} into Invite CRM.`, 'success');
  };

  const promptCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!givenName.trim()) {
      notify('Enter at least a first name.', 'info');
      return;
    }
    const payload = {
      givenName: givenName.trim(),
      familyName: familyName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      organization: organization.trim(),
      jobTitle: jobTitle.trim(),
      notes: notes.trim(),
    };
    setConfirmState({
      title: 'Create Google Contact',
      description: `Add "${[payload.givenName, payload.familyName].filter(Boolean).join(' ')}"${payload.email ? ` (${payload.email})` : ''} to your Google Contacts?`,
      confirmLabel: 'Create Contact',
      onConfirm: async () => {
        const created = await createGoogleContact(payload);
        setContacts((prev) => [created, ...prev]);
        setNewModalOpen(false);
        setGivenName('');
        setFamilyName('');
        setEmail('');
        setPhone('');
        setOrganization('');
        setJobTitle('');
        setNotes('');
        notify(`Saved ${created.displayName} to Google Contacts.`, 'success');
      },
    });
  };

  const promptDeleteContact = (contact: GoogleContactItem) => {
    setConfirmState({
      title: 'Delete Google Contact',
      description: `Permanently delete "${contact.displayName}" from your Google Contacts? This cannot be undone.`,
      confirmLabel: 'Delete Permanently',
      destructive: true,
      onConfirm: async () => {
        await deleteGoogleContact(contact.resourceName);
        setContacts((prev) => prev.filter((c) => c.resourceName !== contact.resourceName));
        setRemoteResults((prev) =>
          prev ? prev.filter((c) => c.resourceName !== contact.resourceName) : null
        );
        notify(`Deleted ${contact.displayName}.`, 'success');
      },
    });
  };

  const executeConfirmed = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err) {
      handleError(err);
      notify(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <LukuluGlassCard borderAccent="border-[#c87a32]/35">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#f4eae0]">GOOGLE CONTACTS</h2>
              <StatusPill text={`${contacts.length} SAVED`} tone="gold" />
              {otherContacts.length > 0 && (
                <StatusPill text={`${otherContacts.length} OTHER`} tone="muted" />
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#cbb8a4]">
              Sync contacts directly into Gmail pitches, Radio Plug Desk, and Invite Follow-Up CRM.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadContacts()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#463327] bg-[#211813] px-3 py-1.5 text-xs font-semibold text-[#d6c2ae] hover:border-[#c87a32] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#c87a32]/60 bg-[#c87a32]/20 px-3 py-1.5 text-xs font-semibold text-[#f2aa6b] hover:bg-[#c87a32]/30 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Contact
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#2e221b] pt-3">
          <div className="flex flex-wrap gap-2">
            <SelectablePill
              label={`My Contacts (${contacts.length})`}
              selected={sourceTab === 'connections' && remoteResults === null}
              onClick={() => {
                setRemoteResults(null);
                setSourceTab('connections');
              }}
            />
            <SelectablePill
              label={`Other Contacts (${otherContacts.length})`}
              selected={sourceTab === 'other' && remoteResults === null}
              onClick={() => {
                setRemoteResults(null);
                setSourceTab('other');
              }}
            />
          </div>

          <form onSubmit={handleRemoteSearch} className="flex w-full max-w-sm items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9c8774]" />
              <input
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  if (!e.target.value.trim()) setRemoteResults(null);
                }}
                placeholder="Search name, email, label..."
                className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] py-1.5 pl-8 pr-3 text-xs text-[#f4eae0] placeholder-[#826f5e] focus:border-[#c87a32] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={remoteSearching || !queryText.trim()}
              className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-xs font-semibold text-[#d8b165] hover:border-[#c87a32] cursor-pointer disabled:opacity-50"
            >
              {remoteSearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Search'}
            </button>
          </form>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-[#ff6b5a]/40 bg-[#ff6b5a]/10 px-3 py-2 text-xs text-[#ffb0a6]">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-[#cbb8a4]">
            <Loader2 className="h-4 w-4 animate-spin text-[#e8863c]" />
            Loading Google Contacts...
          </div>
        ) : activeList.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <Users className="h-7 w-7 text-[#6e5a49]" />
            <p className="text-xs text-[#b5a699]">
              {queryText.trim()
                ? 'No matching contacts found.'
                : 'No contacts returned for this list yet. Try refreshing or adding a contact.'}
            </p>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            {activeList.map((contact) => (
              <div
                key={`${contact.source}-${contact.resourceName || contact.email || contact.displayName}`}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#2e221b] bg-[#120d0a] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate font-semibold text-sm text-[#f4eae0]">
                        {contact.displayName}
                      </span>
                      {contact.organization && (
                        <StatusPill text={contact.organization} tone="muted" className="max-w-[160px] truncate" />
                      )}
                    </div>
                    {contact.jobTitle && (
                      <div className="mt-0.5 text-[11px] text-[#d8b165]">{contact.jobTitle}</div>
                    )}
                    <div className="mt-1 space-y-0.5 text-[11px] text-[#b5a699]">
                      {contact.email && (
                        <div className="flex items-center gap-1.5 truncate">
                          <Mail className="h-3 w-3 shrink-0 text-[#e8863c]" />
                          <span className="truncate">{contact.email}</span>
                        </div>
                      )}
                      {contact.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="h-3 w-3 shrink-0 text-[#c87a32]" />
                          <span>{contact.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  {contact.source === 'connections' && contact.resourceName && (
                    <button
                      type="button"
                      onClick={() => promptDeleteContact(contact)}
                      className="rounded-lg border border-[#3a2a20] bg-[#18120e] p-1.5 text-[#ff6b5a] hover:border-[#ff6b5a] cursor-pointer"
                      title="Delete contact"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-[#221914] pt-2">
                  <button
                    type="button"
                    onClick={() => handlePitchGmail(contact)}
                    disabled={!contact.email}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#c87a32]/40 bg-[#c87a32]/15 px-2 py-1 text-[11px] font-semibold text-[#f2aa6b] hover:bg-[#c87a32]/25 cursor-pointer disabled:opacity-40"
                  >
                    <Mail className="h-3 w-3" /> Gmail Pitch
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleAddToRadio(contact)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#18120e] px-2 py-1 text-[11px] font-semibold text-[#d6c2ae] hover:border-[#c87a32] cursor-pointer"
                  >
                    <Radio className="h-3 w-3" /> + Radio Desk
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLogCrm(contact)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#18120e] px-2 py-1 text-[11px] font-semibold text-[#d6c2ae] hover:border-[#c87a32] cursor-pointer"
                  >
                    <UserPlus className="h-3 w-3" /> Log CRM
                  </button>
                  {contact.email && (
                    <button
                      type="button"
                      onClick={() => {
                        void copyTextToClipboard(contact.email);
                        notify('Email copied.', 'success');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#18120e] px-2 py-1 text-[11px] font-semibold text-[#9c8774] hover:text-[#f4eae0] cursor-pointer"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </LukuluGlassCard>

      {/* New Contact Modal */}
      <ModalDialog
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="New Google Contact"
        subtitle="Save a collaborator, radio compiler, or brand contact to Google Contacts."
      >
        <form onSubmit={promptCreateContact} className="space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              required
              value={givenName}
              onChange={(e) => setGivenName(e.target.value)}
              placeholder="First name *"
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] placeholder-[#826f5e] focus:border-[#c87a32] focus:outline-none"
            />
            <input
              value={familyName}
              onChange={(e) => setFamilyName(e.target.value)}
              placeholder="Last name"
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] placeholder-[#826f5e] focus:border-[#c87a32] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] placeholder-[#826f5e] focus:border-[#c87a32] focus:outline-none"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone number"
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] placeholder-[#826f5e] focus:border-[#c87a32] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Station / Label / Brand"
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] placeholder-[#826f5e] focus:border-[#c87a32] focus:outline-none"
            />
            <input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Role / Title"
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] placeholder-[#826f5e] focus:border-[#c87a32] focus:outline-none"
            />
          </div>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] placeholder-[#826f5e] focus:border-[#c87a32] focus:outline-none"
          />
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setNewModalOpen(false)}
              className="rounded-[10px] border border-[#3a2a20] bg-[#211813] px-3 py-1.5 text-xs font-semibold text-[#cbb8a4] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-[10px] bg-[#c87a32] px-4 py-1.5 text-xs font-bold text-[#120d0a] hover:bg-[#e8863c] cursor-pointer"
            >
              Review &amp; Save
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Confirmation Dialog */}
      <ModalDialog
        open={Boolean(confirmState)}
        onClose={() => !confirmBusy && setConfirmState(null)}
        title={confirmState?.title || 'Confirm Action'}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#cbb8a4]">{confirmState?.description}</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={confirmBusy}
              onClick={() => setConfirmState(null)}
              className="rounded-[10px] border border-[#3a2a20] bg-[#211813] px-3 py-1.5 text-xs font-semibold text-[#cbb8a4] cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={confirmBusy}
              onClick={() => void executeConfirmed()}
              className={`inline-flex items-center gap-1.5 rounded-[10px] px-4 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50 ${
                confirmState?.destructive
                  ? 'bg-[#ff6b5a] text-[#120d0a] hover:bg-[#ff8577]'
                  : 'bg-[#c87a32] text-[#120d0a] hover:bg-[#e8863c]'
              }`}
            >
              {confirmBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {confirmState?.confirmLabel || 'Confirm'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};
