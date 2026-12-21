import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Circle,
  Edit3,
  ExternalLink,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Inbox,
  Link2,
  ListTodo,
  LogOut,
  Mail,
  MailOpen,
  Plus,
  RefreshCw,
  Search,
  Send,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLukulu } from '../context/LukuluContext';
import { LinkedProjectGoogleAccount, useWorkspace } from '../context/WorkspaceContext';
import { WorkspaceAuthError, workspaceApiFetch } from '../services/googleWorkspaceAuth';
import {
  DriveAnalyticsSnapshot,
  fetchDriveAnalytics,
  formatStorageBytes,
} from '../services/googleDriveAnalytics';
import { openExternalUrl } from '../utils/browserActions';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { FirebaseCloudSyncCard } from '../components/FirebaseCloudSyncCard';
import { GoogleContactsPanel } from '../components/GoogleContactsPanel';
import { LukuluGlassCard, ModalDialog, SelectablePill, StatusPill } from '../components/LukuluUI';

function parseDriveFolderId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : trimmed;
}

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

interface CalendarListEntry {
  id: string;
  summary: string;
  primary?: boolean;
}

interface CalendarEventItem {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

interface GmailMessageHeader {
  name: string;
  value: string;
}

interface GmailMessagePart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailMessagePart[];
}

interface GmailMessage {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet?: string;
  payload?: {
    headers?: GmailMessageHeader[];
    mimeType?: string;
    body?: { data?: string };
    parts?: GmailMessagePart[];
  };
}

interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
}

interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  completed?: string;
  updated?: string;
}

interface ConfirmActionState {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void>;
}

function decodeBase64UrlUtf8(data?: string): string {
  if (!data) return '';
  try {
    const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const bin = atob(base64 + pad);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

function encodeBase64UrlUtf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function extractGmailBody(payload?: GmailMessage['payload']): string {
  if (!payload) return '';
  const walk = (part: GmailMessagePart, targetMime: string): string => {
    if (part.mimeType === targetMime && part.body?.data) {
      return decodeBase64UrlUtf8(part.body.data);
    }
    if (Array.isArray(part.parts)) {
      for (const child of part.parts) {
        const res = walk(child, targetMime);
        if (res) return res;
      }
    }
    return '';
  };

  const plain = walk(payload, 'text/plain');
  if (plain) return plain;
  const html = walk(payload, 'text/html');
  if (html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    return doc.body?.textContent?.replace(/\n{3,}/g, '\n\n').trim() || '';
  }
  if (payload.body?.data) {
    return decodeBase64UrlUtf8(payload.body.data);
  }
  return '';
}

function getGmailHeader(msg: GmailMessage, name: string): string {
  const found = msg.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase());
  return found?.value || '';
}

function formatBytes(sizeStr?: string): string {
  const n = Number(sizeStr);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export const GoogleWorkspaceScreen: React.FC = () => {
  const { tracks, notify } = useLukulu();
  const {
    isCheckingAuth,
    needsAuth,
    user,
    isLoggingIn,
    authNotice,
    activeTab,
    setActiveTab,
    gmailPrefill,
    setGmailPrefill,
    calendarPrefill,
    setCalendarPrefill,
    taskPrefill,
    setTaskPrefill,
    linkedAccounts,
    updateLinkedAccount,
    handleLogin,
    handleLogout,
    markAuthExpired,
  } = useWorkspace();

  const [confirmState, setConfirmState] = useState<ConfirmActionState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // --- Drive State ---
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [driveAnalytics, setDriveAnalytics] = useState<DriveAnalyticsSnapshot | null>(null);
  const [driveBreadcrumbs, setDriveBreadcrumbs] = useState<Array<{ id: string; name: string }>>([]);
  const [driveQuery, setDriveQuery] = useState('');
  const [driveAccountFilter, setDriveAccountFilter] = useState<string>('ALL');
  const [driveFolderFilter, setDriveFolderFilter] = useState<string>('');
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [pinFolderAccount, setPinFolderAccount] = useState<LinkedProjectGoogleAccount | null>(null);
  const [pinFolderInput, setPinFolderInput] = useState('');
  const [pinFolderLabelInput, setPinFolderLabelInput] = useState('');
  const [shareFileTarget, setShareFileTarget] = useState<DriveFile | null>(null);
  const [shareEmail, setShareEmail] = useState('lukulurecordings@gmail.com');
  const [shareRole, setShareRole] = useState<'writer' | 'reader'>('writer');
  const driveUploadRef = useRef<HTMLInputElement>(null);

  // --- Calendar State ---
  const [calendars, setCalendars] = useState<CalendarListEntry[]>([]);
  const [selectedCalId, setSelectedCalId] = useState('primary');
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [calLoading, setCalLoading] = useState(false);
  const [calError, setCalError] = useState<string | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evSummary, setEvSummary] = useState('');
  const [evDate, setEvDate] = useState(new Date().toISOString().slice(0, 10));
  const [evTime, setEvTime] = useState('10:00');
  const [evDescription, setEvDescription] = useState('');

  // --- Gmail State ---
  const [gmailLabel, setGmailLabel] = useState<'INBOX' | 'SENT' | 'ALL'>('INBOX');
  const [gmailQuery, setGmailQuery] = useState('');
  const [messages, setMessages] = useState<GmailMessage[]>([]);
  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [mailTo, setMailTo] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');

  // --- Google Tasks State ---
  const [taskLists, setTaskLists] = useState<GoogleTaskList[]>([]);
  const [selectedTaskListId, setSelectedTaskListId] = useState('@default');
  const [googleTasks, setGoogleTasks] = useState<GoogleTaskItem[]>([]);
  const [taskFilter, setTaskFilter] = useState<'ALL' | 'OPEN' | 'COMPLETED'>('OPEN');
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const [newListModalOpen, setNewListModalOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [gTaskTitle, setGTaskTitle] = useState('');
  const [gTaskNotes, setGTaskNotes] = useState('');
  const [gTaskDue, setGTaskDue] = useState(new Date().toISOString().slice(0, 10));

  const handleApiError = useCallback(
    (err: unknown, setter: (msg: string | null) => void) => {
      if (err instanceof WorkspaceAuthError) {
        markAuthExpired(err.message);
        setter(err.message);
        return;
      }
      const msg = err instanceof Error ? err.message : 'Google Workspace request failed.';
      setter(msg);
    },
    [markAuthExpired]
  );

  // Sync incoming pre-fills from other Lukulu HQ screens
  useEffect(() => {
    if (gmailPrefill) {
      setActiveTab('GMAIL');
      setMailTo(gmailPrefill.to);
      setMailSubject(gmailPrefill.subject);
      setMailBody(gmailPrefill.body);
      setComposeOpen(true);
      setGmailPrefill(null);
    }
  }, [gmailPrefill, setActiveTab, setGmailPrefill]);

  useEffect(() => {
    if (calendarPrefill) {
      setActiveTab('CALENDAR');
      setEditingEventId(null);
      setEvSummary(calendarPrefill.summary);
      setEvDate(calendarPrefill.date || new Date().toISOString().slice(0, 10));
      setEvTime('10:00');
      setEvDescription(calendarPrefill.description);
      setEventModalOpen(true);
      setCalendarPrefill(null);
    }
  }, [calendarPrefill, setActiveTab, setCalendarPrefill]);

  useEffect(() => {
    if (taskPrefill) {
      setActiveTab('TASKS');
      setEditingTaskId(null);
      setGTaskTitle(taskPrefill.title);
      setGTaskNotes(taskPrefill.notes);
      setGTaskDue(taskPrefill.due || new Date().toISOString().slice(0, 10));
      setTaskModalOpen(true);
      setTaskPrefill(null);
    }
  }, [taskPrefill, setActiveTab, setTaskPrefill]);

  // --- Fetch Drive Files ---
  const loadDriveFiles = useCallback(async () => {
    if (needsAuth) return;
    setDriveLoading(true);
    setDriveError(null);
    try {
      const qParts = ['trashed = false'];
      if (driveFolderFilter.trim()) {
        const safeFolder = driveFolderFilter.trim().replace(/'/g, "\\'");
        qParts.push(`'${safeFolder}' in parents`);
      } else if (driveAccountFilter !== 'ALL') {
        const safeEmail = driveAccountFilter.trim().replace(/'/g, "\\'");
        qParts.push(`('${safeEmail}' in readers or '${safeEmail}' in writers or '${safeEmail}' in owners)`);
      }
      if (driveQuery.trim()) {
        const safeQ = driveQuery.trim().replace(/'/g, "\\'");
        qParts.push(`name contains '${safeQ}'`);
      }
      const url = new URL('https://www.googleapis.com/drive/v3/files');
      url.searchParams.set('pageSize', '25');
      url.searchParams.set('orderBy', 'modifiedTime desc');
      url.searchParams.set('supportsAllDrives', 'true');
      url.searchParams.set('includeItemsFromAllDrives', 'true');
      url.searchParams.set('q', qParts.join(' and '));
      url.searchParams.set('fields', 'files(id,name,mimeType,modifiedTime,size,webViewLink)');

      const [data, analyticsData] = await Promise.all([
        workspaceApiFetch<{ files?: DriveFile[] }>(url.toString()),
        fetchDriveAnalytics().catch((err) => {
          if (err instanceof WorkspaceAuthError) throw err;
          return null;
        }),
      ]);
      setDriveFiles(Array.isArray(data.files) ? data.files : []);
      if (analyticsData) setDriveAnalytics(analyticsData);
    } catch (err) {
      handleApiError(err, setDriveError);
    } finally {
      setDriveLoading(false);
    }
  }, [needsAuth, driveQuery, driveAccountFilter, driveFolderFilter, handleApiError]);

  // --- Fetch Calendar List & Events ---
  const loadCalendarData = useCallback(async () => {
    if (needsAuth) return;
    setCalLoading(true);
    setCalError(null);
    try {
      const [listData, evData] = await Promise.all([
        workspaceApiFetch<{ items?: CalendarListEntry[] }>(
          'https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=20'
        ),
        workspaceApiFetch<{ items?: CalendarEventItem[] }>(
          `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
            selectedCalId
          )}/events?timeMin=${encodeURIComponent(
            new Date(Date.now() - 7 * 86400000).toISOString()
          )}&singleEvents=true&orderBy=startTime&maxResults=30`
        ),
      ]);
      setCalendars(Array.isArray(listData.items) ? listData.items : []);
      setEvents(Array.isArray(evData.items) ? evData.items : []);
    } catch (err) {
      handleApiError(err, setCalError);
    } finally {
      setCalLoading(false);
    }
  }, [needsAuth, selectedCalId, handleApiError]);

  // --- Fetch Gmail Messages ---
  const loadGmailMessages = useCallback(async () => {
    if (needsAuth) return;
    setGmailLoading(true);
    setGmailError(null);
    try {
      const listUrl = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages');
      listUrl.searchParams.set('maxResults', '15');
      if (gmailLabel !== 'ALL') {
        listUrl.searchParams.set('labelIds', gmailLabel);
      }
      if (gmailQuery.trim()) {
        listUrl.searchParams.set('q', gmailQuery.trim());
      }
      const listData = await workspaceApiFetch<{ messages?: Array<{ id: string }> }>(listUrl.toString());
      const ids = (listData.messages || []).slice(0, 15).map((m) => m.id);
      if (ids.length === 0) {
        setMessages([]);
        setSelectedMsgId(null);
        return;
      }
      const detailed = await Promise.all(
        ids.map((id) =>
          workspaceApiFetch<GmailMessage>(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`
          )
        )
      );
      setMessages(detailed);
      setSelectedMsgId((prev) => (prev && detailed.some((m) => m.id === prev) ? prev : detailed[0]?.id ?? null));
    } catch (err) {
      handleApiError(err, setGmailError);
    } finally {
      setGmailLoading(false);
    }
  }, [needsAuth, gmailLabel, gmailQuery, handleApiError]);

  // --- Fetch Google Tasks Lists & Tasks ---
  const loadGoogleTasks = useCallback(async () => {
    if (needsAuth) return;
    setTasksLoading(true);
    setTasksError(null);
    try {
      const listsRes = await workspaceApiFetch<{ items?: GoogleTaskList[] }>(
        'https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=25'
      );
      const lists = Array.isArray(listsRes.items) ? listsRes.items : [];
      setTaskLists(lists);

      const activeListId =
        lists.length > 0 && selectedTaskListId !== '@default' && lists.some((l) => l.id === selectedTaskListId)
          ? selectedTaskListId
          : lists[0]?.id || '@default';

      if (lists.length > 0 && selectedTaskListId === '@default') {
        setSelectedTaskListId(lists[0].id);
      }

      const tasksRes = await workspaceApiFetch<{ items?: GoogleTaskItem[] }>(
        `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(
          activeListId
        )}/tasks?showCompleted=true&showHidden=true&maxResults=50`
      );
      setGoogleTasks(Array.isArray(tasksRes.items) ? tasksRes.items : []);
    } catch (err) {
      handleApiError(err, setTasksError);
    } finally {
      setTasksLoading(false);
    }
  }, [needsAuth, selectedTaskListId, handleApiError]);

  useEffect(() => {
    if (needsAuth) return;
    if (activeTab === 'DRIVE') loadDriveFiles();
    else if (activeTab === 'CALENDAR') loadCalendarData();
    else if (activeTab === 'GMAIL') loadGmailMessages();
    else if (activeTab === 'TASKS') loadGoogleTasks();
  }, [needsAuth, activeTab, loadDriveFiles, loadCalendarData, loadGmailMessages, loadGoogleTasks]);

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err) {
      const setter =
        activeTab === 'DRIVE'
          ? setDriveError
          : activeTab === 'CALENDAR'
            ? setCalError
            : activeTab === 'TASKS'
              ? setTasksError
              : setGmailError;
      handleApiError(err, setter);
      notify(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setConfirmBusy(false);
    }
  };

  // --- Drive Mutations (always confirmation-gated) ---
  const promptCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = folderName.trim();
    if (!cleanName) return;
    setConfirmState({
      title: `Create Drive Folder "${cleanName}"?`,
      description: `This will create a new folder named "${cleanName}" in your Google Drive root.`,
      confirmLabel: 'Create Folder',
      onConfirm: async () => {
        await workspaceApiFetch('https://www.googleapis.com/drive/v3/files', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            mimeType: 'application/vnd.google-apps.folder',
          }),
        });
        setFolderName('');
        setNewFolderOpen(false);
        notify(`Created Drive folder "${cleanName}".`, 'success');
        await loadDriveFiles();
      },
    });
  };

  const uploadBlobToDrive = (name: string, mimeType: string, content: Blob | string) => {
    setConfirmState({
      title: `Upload "${name}" to Google Drive?`,
      description: `This will save "${name}" (${mimeType}) into your Google Drive.`,
      confirmLabel: 'Upload File',
      onConfirm: async () => {
        const metadata = { name, mimeType };
        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.append('file', content instanceof Blob ? content : new Blob([content], { type: mimeType }));

        await workspaceApiFetch(
          'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
          { method: 'POST', body: form }
        );
        notify(`Uploaded "${name}" to Google Drive.`, 'success');
        await loadDriveFiles();
      },
    });
  };

  const handleDriveFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadBlobToDrive(file.name, file.type || 'application/octet-stream', file);
    e.target.value = '';
  };

  const handleUploadCatalogSnapshot = () => {
    const header = ['Title', 'Artist', 'ISRC', 'Release Date', 'Genre', 'UPC', 'Stage'];
    const esc = (v: string) => (v.includes(',') || v.includes('"') ? `"${v.replace(/"/g, '""')}"` : v);
    const csv = [
      header.join(','),
      ...tracks.map((t) =>
        [t.title, t.artist, t.isrc, t.releaseDate, t.genre, t.upc, t.stage].map(esc).join(',')
      ),
    ].join('\r\n');
    const filename = `lukulu-catalog-${new Date().toISOString().slice(0, 10)}.csv`;
    uploadBlobToDrive(filename, 'text/csv', csv);
  };

  const promptTrashDriveFile = (file: DriveFile) => {
    setConfirmState({
      title: `Move "${file.name}" to Google Drive Trash?`,
      description: `This will move "${file.name}" out of your active Drive files into Trash.`,
      confirmLabel: 'Move to Trash',
      destructive: true,
      onConfirm: async () => {
        await workspaceApiFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trashed: true }),
        });
        notify(`Moved "${file.name}" to Trash.`, 'info');
        await loadDriveFiles();
      },
    });
  };

  // --- Calendar Mutations (always confirmation-gated) ---
  const promptSaveCalendarEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = evSummary.trim();
    if (!cleanTitle) return;
    const isUpdate = Boolean(editingEventId);
    const startIso = new Date(`${evDate}T${evTime}:00`).toISOString();
    const endIso = new Date(new Date(`${evDate}T${evTime}:00`).getTime() + 60 * 60 * 1000).toISOString();

    setConfirmState({
      title: isUpdate ? `Update event "${cleanTitle}"?` : `Create Calendar event "${cleanTitle}"?`,
      description: `${isUpdate ? 'Updates' : 'Schedules'} "${cleanTitle}" on ${evDate} at ${evTime} in your Google Calendar.`,
      confirmLabel: isUpdate ? 'Update Event' : 'Create Event',
      onConfirm: async () => {
        const endpoint = isUpdate
          ? `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
              selectedCalId
            )}/events/${encodeURIComponent(editingEventId!)}`
          : `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(selectedCalId)}/events`;
        await workspaceApiFetch(endpoint, {
          method: isUpdate ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            summary: cleanTitle,
            description: evDescription.trim(),
            start: { dateTime: startIso },
            end: { dateTime: endIso },
          }),
        });
        setEventModalOpen(false);
        setEditingEventId(null);
        notify(isUpdate ? `Updated "${cleanTitle}".` : `Scheduled "${cleanTitle}".`, 'success');
        await loadCalendarData();
      },
    });
  };

  const promptDeleteCalendarEvent = (ev: CalendarEventItem) => {
    const title = ev.summary || '(Untitled Event)';
    setConfirmState({
      title: `Delete "${title}" from Google Calendar?`,
      description: `This will permanently remove "${title}" from your selected Google Calendar.`,
      confirmLabel: 'Delete Event',
      destructive: true,
      onConfirm: async () => {
        await workspaceApiFetch(
          `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
            selectedCalId
          )}/events/${encodeURIComponent(ev.id)}`,
          { method: 'DELETE' }
        );
        notify(`Deleted "${title}".`, 'info');
        await loadCalendarData();
      },
    });
  };

  // --- Linked Project Account Helpers (Calendar Subscription + Drive File Sharing) ---
  const promptSubscribeLinkedCalendar = (acc: LinkedProjectGoogleAccount) => {
    setConfirmState({
      title: `Link "${acc.calendarId}" calendar permanently?`,
      description: `Subscribes your connected Google Calendar list to ${acc.calendarId} (${acc.label}) so its events load directly inside Lukulu HQ.`,
      confirmLabel: 'Link Calendar',
      onConfirm: async () => {
        await workspaceApiFetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: acc.calendarId }),
        });
        setSelectedCalId(acc.calendarId);
        setActiveTab('CALENDAR');
        notify(`Linked ${acc.calendarId} to your Google Calendar list.`, 'success');
        await loadCalendarData();
      },
    });
  };

  const promptShareDriveFileWithAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareFileTarget || !shareEmail.trim()) return;
    const cleanEmail = shareEmail.trim();
    const target = shareFileTarget;
    setConfirmState({
      title: `Share "${target.name}" with ${cleanEmail}?`,
      description: `Grants permanent Google Drive ${shareRole === 'writer' ? 'Editor' : 'Viewer'} access on "${target.name}" to ${cleanEmail}.`,
      confirmLabel: 'Share Drive File',
      onConfirm: async () => {
        await workspaceApiFetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(target.id)}/permissions?supportsAllDrives=true`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'user',
              role: shareRole,
              emailAddress: cleanEmail,
            }),
          }
        );
        setShareFileTarget(null);
        notify(`Linked "${target.name}" with ${cleanEmail}.`, 'success');
      },
    });
  };

  // --- Gmail Mutations (always confirmation-gated) ---
  const promptSendGmail = (e: React.FormEvent) => {
    e.preventDefault();
    const to = mailTo.trim();
    const subject = mailSubject.trim();
    const body = mailBody.trim();
    if (!to || !subject) return;

    setConfirmState({
      title: `Send email to ${to}?`,
      description: `Subject: "${subject}". This will send an email directly from your connected Gmail account.`,
      confirmLabel: 'Send Email',
      onConfirm: async () => {
        const rawEmail = [
          `To: ${to}`,
          `Subject: ${subject}`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset="UTF-8"',
          '',
          body,
        ].join('\r\n');
        await workspaceApiFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ raw: encodeBase64UrlUtf8(rawEmail) }),
        });
        setComposeOpen(false);
        setMailTo('');
        setMailSubject('');
        setMailBody('');
        notify(`Email sent to ${to}.`, 'success');
        await loadGmailMessages();
      },
    });
  };

  const promptToggleRead = (msg: GmailMessage) => {
    const isUnread = msg.labelIds?.includes('UNREAD');
    const subject = getGmailHeader(msg, 'Subject') || '(No Subject)';
    setConfirmState({
      title: isUnread ? `Mark "${subject}" as read?` : `Mark "${subject}" as unread?`,
      description: 'This updates the read/unread status of the message in your Gmail mailbox.',
      confirmLabel: isUnread ? 'Mark Read' : 'Mark Unread',
      onConfirm: async () => {
        await workspaceApiFetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(msg.id)}/modify`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(isUnread ? { removeLabelIds: ['UNREAD'] } : { addLabelIds: ['UNREAD'] }),
          }
        );
        await loadGmailMessages();
      },
    });
  };

  const promptTrashGmail = (msg: GmailMessage) => {
    const subject = getGmailHeader(msg, 'Subject') || '(No Subject)';
    setConfirmState({
      title: `Move "${subject}" to Gmail Trash?`,
      description: 'This message will be moved from your mailbox into Gmail Trash.',
      confirmLabel: 'Move to Trash',
      destructive: true,
      onConfirm: async () => {
        await workspaceApiFetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(msg.id)}/trash`,
          { method: 'POST' }
        );
        notify('Moved message to Gmail Trash.', 'info');
        await loadGmailMessages();
      },
    });
  };

  // --- Google Tasks Mutations (always confirmation-gated) ---
  const promptCreateTaskList = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newListTitle.trim();
    if (!cleanTitle) return;
    setConfirmState({
      title: `Create Google Task List "${cleanTitle}"?`,
      description: `This creates a new task list named "${cleanTitle}" in your Google Tasks account.`,
      confirmLabel: 'Create Task List',
      onConfirm: async () => {
        const created = await workspaceApiFetch<GoogleTaskList>(
          'https://tasks.googleapis.com/tasks/v1/users/@me/lists',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: cleanTitle }),
          }
        );
        setNewListTitle('');
        setNewListModalOpen(false);
        if (created?.id) setSelectedTaskListId(created.id);
        notify(`Created task list "${cleanTitle}".`, 'success');
        await loadGoogleTasks();
      },
    });
  };

  const promptSaveGoogleTask = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = gTaskTitle.trim();
    if (!cleanTitle) return;
    const isUpdate = Boolean(editingTaskId);
    const dueIso = gTaskDue ? `${gTaskDue}T00:00:00.000Z` : undefined;

    setConfirmState({
      title: isUpdate ? `Update task "${cleanTitle}"?` : `Create Google Task "${cleanTitle}"?`,
      description: `${isUpdate ? 'Updates' : 'Adds'} "${cleanTitle}"${
        gTaskDue ? ` (due ${gTaskDue})` : ''
      } in your selected Google Tasks list.`,
      confirmLabel: isUpdate ? 'Update Task' : 'Create Task',
      onConfirm: async () => {
        const base = `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(selectedTaskListId)}/tasks`;
        const endpoint = isUpdate ? `${base}/${encodeURIComponent(editingTaskId!)}` : base;
        await workspaceApiFetch(endpoint, {
          method: isUpdate ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: cleanTitle,
            notes: gTaskNotes.trim(),
            ...(dueIso ? { due: dueIso } : {}),
          }),
        });
        setTaskModalOpen(false);
        setEditingTaskId(null);
        notify(isUpdate ? `Updated "${cleanTitle}".` : `Added "${cleanTitle}" to Google Tasks.`, 'success');
        await loadGoogleTasks();
      },
    });
  };

  const promptToggleGoogleTask = (task: GoogleTaskItem) => {
    const markDone = task.status !== 'completed';
    setConfirmState({
      title: markDone ? `Complete task "${task.title}"?` : `Reopen task "${task.title}"?`,
      description: markDone
        ? `Marks "${task.title}" as completed in your Google Tasks list.`
        : `Moves "${task.title}" back to active tasks in Google Tasks.`,
      confirmLabel: markDone ? 'Mark Completed' : 'Reopen Task',
      onConfirm: async () => {
        await workspaceApiFetch(
          `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(
            selectedTaskListId
          )}/tasks/${encodeURIComponent(task.id)}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              status: markDone ? 'completed' : 'needsAction',
            }),
          }
        );
        await loadGoogleTasks();
      },
    });
  };

  const promptDeleteGoogleTask = (task: GoogleTaskItem) => {
    setConfirmState({
      title: `Delete "${task.title}" from Google Tasks?`,
      description: `This will permanently remove "${task.title}" from your selected Google Tasks list.`,
      confirmLabel: 'Delete Task',
      destructive: true,
      onConfirm: async () => {
        await workspaceApiFetch(
          `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(
            selectedTaskListId
          )}/tasks/${encodeURIComponent(task.id)}`,
          { method: 'DELETE' }
        );
        notify(`Deleted "${task.title}".`, 'info');
        await loadGoogleTasks();
      },
    });
  };

  const filteredGoogleTasks = useMemo(
    () =>
      googleTasks.filter((t) => {
        if (taskFilter === 'OPEN') return t.status !== 'completed';
        if (taskFilter === 'COMPLETED') return t.status === 'completed';
        return true;
      }),
    [googleTasks, taskFilter]
  );

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedMsgId) ?? null,
    [messages, selectedMsgId]
  );

  if (isCheckingAuth) {
    return (
      <LukuluGlassCard hero className="py-12 text-center">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3">
          <RefreshCw className="h-6 w-6 animate-spin text-[#e8863c]" />
          <div className="font-display text-lg font-bold text-[#f4eae0]">Checking Google Workspace session...</div>
        </div>
      </LukuluGlassCard>
    );
  }

  if (needsAuth) {
    return (
      <LukuluGlassCard hero borderAccent="border-[#c87a32]/50" className="py-10">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e8863c]">
            Lukulu Recordings · Google Workspace
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-[#f4eae0] sm:text-3xl">
            Connect Google Drive, Calendar, Gmail &amp; Tasks
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#cbb8a4]">
            Sign in with your Google account to browse and upload files in{' '}
            <strong className="text-[#f4eae0]">Google Drive</strong>, schedule releases in{' '}
            <strong className="text-[#f4eae0]">Google Calendar</strong>, manage emails in{' '}
            <strong className="text-[#f4eae0]">Gmail</strong>, and track deliverables in{' '}
            <strong className="text-[#f4eae0]">Google Tasks</strong> — with your explicit confirmation before every change.
          </p>

          <div className="mt-5 grid w-full grid-cols-1 gap-2.5 text-left sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: HardDrive, title: 'Google Drive', desc: 'Browse folders, upload masters & CSVs' },
              { icon: CalendarIcon, title: 'Google Calendar', desc: 'Sync release dates & sprints' },
              { icon: Mail, title: 'Gmail', desc: 'Read inbox, radio pitches & invoices' },
              { icon: ListTodo, title: 'Google Tasks', desc: 'Manage label checklists & due dates' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                  <Icon className="h-4 w-4 text-[#e8863c]" />
                  <div className="mt-1.5 text-xs font-bold text-[#f4eae0]">{item.title}</div>
                  <div className="mt-0.5 text-[11px] text-[#cbb8a4]">{item.desc}</div>
                </div>
              );
            })}
          </div>

          {authNotice && (
            <div className="mt-4 w-full rounded-xl border border-[#ff6b5a]/40 bg-[#ff6b5a]/10 px-4 py-2.5 text-xs text-[#ffb0a6]">
              {authNotice}
            </div>
          )}

          <div className="mt-6">
            <GoogleSignInButton onClick={() => handleLogin()} loading={isLoggingIn} />
          </div>

          <div className="mt-6 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] p-3.5 text-left">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#d8b165]">
              Permanently Linked Project Google Accounts
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {linkedAccounts.map((acc) => (
                <div
                  key={acc.email}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#2e221b] bg-[#18120e] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[#f4eae0]">{acc.email}</div>
                    <div className="truncate text-[10px] text-[#9c8774]">{acc.label}</div>
                  </div>
                  <button
                    type="button"
                    disabled={isLoggingIn}
                    onClick={() => handleLogin(acc.email)}
                    className="shrink-0 rounded-lg border border-[#e8863c]/50 bg-[#e8863c]/15 px-2.5 py-1 text-[11px] font-bold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] disabled:opacity-50 cursor-pointer"
                  >
                    Connect
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </LukuluGlassCard>
    );
  }

  return (
    <div className="space-y-4">
      <FirebaseCloudSyncCard />
      {/* Connected Header */}
      <LukuluGlassCard hero borderAccent="border-[#c87a32]/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8863c]">
              Connected Google Workspace
            </div>
            <h1 className="mt-0.5 font-display text-xl font-bold text-[#f4eae0]">
              DRIVE · CALENDAR · GMAIL · TASKS · CONTACTS
            </h1>
            <p className="text-xs text-[#cbb8a4]">
              Signed in as <strong className="text-[#f4eae0]">{user?.email || user?.displayName}</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#463327] bg-[#211813] px-3 py-1.5 text-xs font-semibold text-[#cbb8a4] hover:border-[#ff6b5a] hover:text-[#ff6b5a] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Disconnect
            </button>
          </div>
        </div>

        {/* Permanently Linked Project Google Accounts, Calendars & Drive Hubs */}
        <div className="mt-3 rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#d8b165]">
              <Link2 className="h-3.5 w-3.5 text-[#e8863c]" />
              Linked Label Accounts, Calendars &amp; Drive Hubs
            </span>
            <span className="font-tech text-[10px] text-[#9c8774]">
              lukulurecordings@gmail.com · phushiplan@gmail.com
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            {linkedAccounts.map((acc) => {
              const isCurrent = user?.email?.toLowerCase() === acc.email.toLowerCase();
              const calSubscribed =
                isCurrent || calendars.some((c) => c.id.toLowerCase() === acc.calendarId.toLowerCase());
              return (
                <div
                  key={acc.email}
                  className={`rounded-xl border p-3 ${
                    isCurrent ? 'border-[#4ade80]/40 bg-[#181612]' : 'border-[#2e221b] bg-[#18120e]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-xs font-bold text-[#f4eae0]">{acc.email}</span>
                        {isCurrent && <StatusPill text="ACTIVE" tone="green" />}
                      </div>
                      <div className="text-[10px] text-[#9c8774]">{acc.label} · {acc.role}</div>
                    </div>
                    {!isCurrent && (
                      <button
                        type="button"
                        disabled={isLoggingIn}
                        onClick={() => handleLogin(acc.email)}
                        className="rounded-lg border border-[#e8863c]/50 bg-[#e8863c]/15 px-2.5 py-1 text-[11px] font-bold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] cursor-pointer"
                      >
                        Switch Account
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {calSubscribed ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCalId(isCurrent ? 'primary' : acc.calendarId);
                          setActiveTab('CALENDAR');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#211813] px-2 py-1 text-[10px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                      >
                        <CalendarIcon className="h-3 w-3 text-[#e8863c]" /> View Calendar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => promptSubscribeLinkedCalendar(acc)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#e8863c]/40 bg-[#e8863c]/15 px-2 py-1 text-[10px] font-bold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] cursor-pointer"
                      >
                        <CalendarIcon className="h-3 w-3" /> Link Calendar
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setDriveFolderFilter('');
                        setDriveAccountFilter(acc.email);
                        setActiveTab('DRIVE');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#211813] px-2 py-1 text-[10px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                    >
                      <HardDrive className="h-3 w-3 text-[#7aa8ff]" /> Shared Drive Files
                    </button>

                    {acc.driveFolderId && (
                      <button
                        type="button"
                        onClick={() => {
                          setDriveAccountFilter('ALL');
                          setDriveFolderFilter(acc.driveFolderId);
                          setActiveTab('DRIVE');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#b38b42]/40 bg-[#b38b42]/10 px-2 py-1 text-[10px] font-semibold text-[#d8b165] hover:border-[#e8863c] cursor-pointer"
                      >
                        <Folder className="h-3 w-3" /> {acc.driveFolderLabel || 'Pinned Folder'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setPinFolderAccount(acc);
                        setPinFolderInput(acc.driveFolderId);
                        setPinFolderLabelInput(acc.driveFolderLabel);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#3a2a20] bg-[#140e0b] px-2 py-1 text-[10px] text-[#b5a699] hover:border-[#e8863c] hover:text-[#f4eae0] cursor-pointer"
                    >
                      {acc.driveFolderId ? 'Edit Folder Link' : 'Pin Drive Folder'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Service Tabs */}
        <div className="mt-3 flex flex-wrap gap-2 border-t border-[#2e221b] pt-3">
          <SelectablePill
            label="Google Drive"
            selected={activeTab === 'DRIVE'}
            onClick={() => setActiveTab('DRIVE')}
          />
          <SelectablePill
            label="Google Calendar"
            selected={activeTab === 'CALENDAR'}
            onClick={() => setActiveTab('CALENDAR')}
          />
          <SelectablePill
            label="Gmail"
            selected={activeTab === 'GMAIL'}
            onClick={() => setActiveTab('GMAIL')}
          />
          <SelectablePill
            label="Google Tasks"
            selected={activeTab === 'TASKS'}
            onClick={() => setActiveTab('TASKS')}
          />
          <SelectablePill
            label="Google Contacts"
            selected={activeTab === 'CONTACTS'}
            onClick={() => setActiveTab('CONTACTS')}
          />
        </div>
      </LukuluGlassCard>

      {/* TAB 1: GOOGLE DRIVE */}
      {activeTab === 'DRIVE' && (
        <div className="space-y-4">
          {driveAnalytics && (
            <LukuluGlassCard borderAccent="border-[#b38b42]/35">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#d8b165]">
                    Google Drive Performance &amp; Activity
                  </div>
                  <h2 className="font-display text-base font-bold text-[#f4eae0]">
                    CLOUD STORAGE &amp; CATALOG ASSETS
                  </h2>
                </div>
                <StatusPill
                  text={driveAnalytics.activitySource === 'drive-activity-api' ? 'LIVE DRIVE ACTIVITY' : 'DRIVE TIMELINE'}
                  tone="green"
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                  <div className="text-[10px] text-[#cbb8a4]">Storage Used</div>
                  <div className="font-tech mt-1 text-base font-bold text-[#e8863c]">
                    {formatStorageBytes(driveAnalytics.storage.usageBytes)}
                  </div>
                  <div className="text-[10px] text-[#9c8774]">
                    {driveAnalytics.storage.limitBytes > 0
                      ? `${driveAnalytics.storage.usagePct}% of ${formatStorageBytes(driveAnalytics.storage.limitBytes)}`
                      : 'Active Drive storage'}
                  </div>
                </div>
                <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                  <div className="text-[10px] text-[#cbb8a4]">Audio / Masters</div>
                  <div className="font-tech mt-1 text-base font-bold text-[#4ade80]">
                    {driveAnalytics.assets.audioMasters}
                  </div>
                  <div className="text-[10px] text-[#9c8774]">
                    {driveAnalytics.assets.folders} folders · {driveAnalytics.assets.artworkAndMedia} artwork
                  </div>
                </div>
                <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                  <div className="text-[10px] text-[#cbb8a4]">Docs, Splits &amp; CSVs</div>
                  <div className="font-tech mt-1 text-base font-bold text-[#d8b165]">
                    {driveAnalytics.assets.docsAndSheets}
                  </div>
                  <div className="text-[10px] text-[#9c8774]">of {driveAnalytics.assets.totalFiles} recent items</div>
                </div>
                <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                  <div className="text-[10px] text-[#cbb8a4]">Recent Activity</div>
                  <div className="font-tech mt-1 text-base font-bold text-[#7aa8ff]">
                    {driveAnalytics.recentActivities.length}
                  </div>
                  <div className="truncate text-[10px] text-[#9c8774]">
                    {driveAnalytics.recentActivities[0]?.title || 'Synced'}
                  </div>
                </div>
              </div>

              {driveAnalytics.recentActivities.length > 0 && (
                <div className="mt-3 rounded-xl border border-[#2e221b] bg-[#120d0a] p-2.5">
                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#9c8774]">
                    Recent Drive Changes
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {driveAnalytics.recentActivities.slice(0, 4).map((act) => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#241a14] bg-[#18120e] px-2.5 py-1.5 text-[11px]"
                      >
                        <div className="min-w-0 truncate">
                          <span className="font-semibold text-[#f4eae0]">{act.title}</span>
                          <span className="ml-1.5 text-[10px] text-[#d8b165]">{act.action}</span>
                        </div>
                        <span className="shrink-0 font-tech text-[10px] text-[#9c8774]">{act.timestamp.slice(0, 10)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </LukuluGlassCard>
          )}

          <LukuluGlassCard>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#f4eae0]">GOOGLE DRIVE FILES</h2>
              <div className="flex flex-wrap gap-1.5">
                <input ref={driveUploadRef} type="file" className="hidden" onChange={handleDriveFilePick} />
                <button
                  type="button"
                  onClick={loadDriveFiles}
                  className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${driveLoading ? 'animate-spin' : ''}`} /> Refresh
                </button>
                <button
                  type="button"
                  onClick={() => setNewFolderOpen(true)}
                  className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-[#e8863c]" /> New Folder
                </button>
                <button
                  type="button"
                  onClick={handleUploadCatalogSnapshot}
                  className="inline-flex items-center gap-1 rounded-[10px] border border-[#b38b42]/50 bg-[#b38b42]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-[#b38b42]" /> Save Catalog CSV to Drive
                </button>
                <button
                  type="button"
                  onClick={() => driveUploadRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-[10px] bg-[#e8863c] px-3 py-1.5 text-[11px] font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" /> Upload File
                </button>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadDriveFiles();
              }}
              className="mt-3 flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c8774]" />
                <input
                  value={driveQuery}
                  onChange={(e) => setDriveQuery(e.target.value)}
                  placeholder="Search Drive files by name..."
                  className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] py-2 pl-9 pr-3 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-[10px] border border-[#463327] bg-[#211813] px-3 py-2 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                Search
              </button>
            </form>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <SelectablePill
                label="All Drive Files"
                selected={driveAccountFilter === 'ALL' && !driveFolderFilter}
                onClick={() => {
                  setDriveAccountFilter('ALL');
                  setDriveFolderFilter('');
                  setDriveBreadcrumbs([]);
                }}
              />
              {linkedAccounts.map((acc) => (
                <SelectablePill
                  key={acc.email}
                  label={acc.email}
                  selected={driveAccountFilter === acc.email && !driveFolderFilter}
                  onClick={() => {
                    setDriveFolderFilter('');
                    setDriveBreadcrumbs([]);
                    setDriveAccountFilter(acc.email);
                  }}
                />
              ))}
              {driveFolderFilter && driveBreadcrumbs.length === 0 && (
                <SelectablePill
                  label="Pinned Folder Active ×"
                  selected
                  onClick={() => setDriveFolderFilter('')}
                />
              )}
            </div>

            {driveBreadcrumbs.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-[#2e221b] bg-[#120d0a] px-3 py-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setDriveBreadcrumbs([]);
                    setDriveFolderFilter('');
                  }}
                  className="font-semibold text-[#e8863c] hover:underline cursor-pointer"
                >
                  Drive Root
                </button>
                {driveBreadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={crumb.id}>
                    <span className="text-[#847366]">/</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDriveBreadcrumbs((prev) => prev.slice(0, idx + 1));
                        setDriveFolderFilter(crumb.id);
                      }}
                      className={`cursor-pointer ${
                        idx === driveBreadcrumbs.length - 1
                          ? 'font-bold text-[#f4eae0]'
                          : 'text-[#cbb8a4] hover:text-[#e8863c]'
                      }`}
                    >
                      {crumb.name}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            )}

            {driveError && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-[#ff6b5a]/40 bg-[#ff6b5a]/10 px-3 py-2 text-xs text-[#ffb0a6]">
                <span>{driveError}</span>
                <button type="button" onClick={loadDriveFiles} className="font-bold underline cursor-pointer">
                  Retry
                </button>
              </div>
            )}

            {driveLoading ? (
              <div className="mt-3 space-y-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-14 animate-pulse rounded-xl border border-[#2e221b] bg-[#211813]" />
                ))}
              </div>
            ) : driveFiles.length === 0 ? (
              <div className="mt-4 rounded-xl border border-[#2e221b] bg-[#120d0a] py-10 text-center text-xs text-[#cbb8a4]">
                No Google Drive files matched this search.
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {driveFiles.map((file) => {
                  const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
                  return (
                    <div
                      key={file.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#2e221b] bg-[#211813] p-3"
                    >
                      <button
                        type="button"
                        disabled={!isFolder}
                        onClick={() => {
                          if (!isFolder) return;
                          setDriveBreadcrumbs((prev) => [...prev, { id: file.id, name: file.name }]);
                          setDriveFolderFilter(file.id);
                        }}
                        className={`flex min-w-0 flex-1 items-center gap-2.5 text-left ${
                          isFolder ? 'cursor-pointer hover:opacity-90' : ''
                        }`}
                      >
                        {isFolder ? (
                          <Folder className="h-4 w-4 shrink-0 text-[#e8863c]" />
                        ) : (
                          <FileText className="h-4 w-4 shrink-0 text-[#b38b42]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-[#f4eae0]">
                            {file.name}
                            {isFolder && <span className="ml-1.5 text-[10px] font-normal text-[#e8863c]">Open →</span>}
                          </div>
                          <div className="font-tech text-[10px] text-[#9c8774]">
                            {isFolder ? 'Folder' : formatBytes(file.size) || 'Workspace Doc'} ·{' '}
                            {file.modifiedTime ? file.modifiedTime.slice(0, 10) : ''}
                          </div>
                        </div>
                      </button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShareFileTarget(file);
                          setShareEmail('lukulurecordings@gmail.com');
                          setShareRole('writer');
                        }}
                        className="rounded-lg border border-[#3a2a20] bg-[#18120e] p-2 text-[#d8b165] hover:border-[#e8863c] cursor-pointer"
                        title="Share permanently with Lukulu / Phushi Plan"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                      {file.webViewLink && (
                        <button
                          type="button"
                          onClick={() => openExternalUrl(file.webViewLink!)}
                          className="rounded-lg border border-[#3a2a20] bg-[#18120e] p-2 text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
                          title="Open in Google Drive"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => promptTrashDriveFile(file)}
                        className="rounded-lg border border-[#3a2a20] bg-[#18120e] p-2 text-[#ff6b5a] hover:border-[#ff6b5a] cursor-pointer"
                        title="Move to Trash"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </LukuluGlassCard>
        </div>
      )}

      {/* TAB 2: GOOGLE CALENDAR */}
      {activeTab === 'CALENDAR' && (
        <LukuluGlassCard>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f4eae0]">GOOGLE CALENDAR EVENTS</h2>
              <p className="text-xs text-[#cbb8a4]">Schedule releases, radio follow-ups &amp; label deadlines</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {calendars.length > 0 && (
                <select
                  value={selectedCalId}
                  onChange={(e) => setSelectedCalId(e.target.value)}
                  className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-2.5 py-1.5 text-xs text-[#f4eae0]"
                >
                  {calendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.primary ? `${c.summary} (Primary)` : c.summary}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={loadCalendarData}
                className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${calLoading ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingEventId(null);
                  setEvSummary('');
                  setEvDate(new Date().toISOString().slice(0, 10));
                  setEvTime('10:00');
                  setEvDescription('');
                  setEventModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-[10px] bg-[#e8863c] px-3 py-1.5 text-[11px] font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> New Event
              </button>
            </div>
          </div>

          {calError && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-[#ff6b5a]/40 bg-[#ff6b5a]/10 px-3 py-2 text-xs text-[#ffb0a6]">
              <span>{calError}</span>
              <button type="button" onClick={loadCalendarData} className="font-bold underline cursor-pointer">
                Retry
              </button>
            </div>
          )}

          {calLoading ? (
            <div className="mt-3 space-y-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-16 animate-pulse rounded-xl border border-[#2e221b] bg-[#211813]" />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#2e221b] bg-[#120d0a] py-10 text-center text-xs text-[#cbb8a4]">
              No upcoming events on this calendar.
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {events.map((ev) => {
                const startRaw = ev.start?.dateTime || ev.start?.date || '';
                const datePart = startRaw.slice(0, 10);
                const timePart = startRaw.includes('T') ? startRaw.slice(11, 16) : 'All day';
                return (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2e221b] bg-[#211813] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#f4eae0]">{ev.summary || '(Untitled Event)'}</span>
                        <StatusPill text={`${datePart} ${timePart}`} tone="gold" />
                      </div>
                      {ev.description && (
                        <div className="mt-1 truncate text-[11px] text-[#cbb8a4]">{ev.description}</div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEventId(ev.id);
                          setEvSummary(ev.summary || '');
                          setEvDate(datePart || new Date().toISOString().slice(0, 10));
                          setEvTime(startRaw.includes('T') ? startRaw.slice(11, 16) : '10:00');
                          setEvDescription(ev.description || '');
                          setEventModalOpen(true);
                        }}
                        className="rounded-lg border border-[#3a2a20] bg-[#18120e] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                      >
                        Edit
                      </button>
                      {ev.htmlLink && (
                        <button
                          type="button"
                          onClick={() => openExternalUrl(ev.htmlLink!)}
                          className="rounded-lg border border-[#3a2a20] bg-[#18120e] p-1.5 text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
                          title="Open in Google Calendar"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => promptDeleteCalendarEvent(ev)}
                        className="rounded-lg border border-[#3a2a20] bg-[#18120e] p-1.5 text-[#ff6b5a] hover:border-[#ff6b5a] cursor-pointer"
                        title="Delete event"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </LukuluGlassCard>
      )}

      {/* TAB 3: GMAIL */}
      {activeTab === 'GMAIL' && (
        <LukuluGlassCard>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f4eae0]">GMAIL INBOX &amp; DISPATCH</h2>
              <p className="text-xs text-[#cbb8a4]">Read, triage, and send label correspondence directly</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={loadGmailMessages}
                className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${gmailLoading ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  setMailTo('');
                  setMailSubject('');
                  setMailBody('');
                  setComposeOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-[10px] bg-[#e8863c] px-3 py-1.5 text-[11px] font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" /> Compose Email
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <div className="flex gap-1.5">
              {(['INBOX', 'SENT', 'ALL'] as const).map((lbl) => (
                <SelectablePill
                  key={lbl}
                  label={lbl === 'INBOX' ? 'Inbox' : lbl === 'SENT' ? 'Sent' : 'All Mail'}
                  selected={gmailLabel === lbl}
                  onClick={() => setGmailLabel(lbl)}
                />
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadGmailMessages();
              }}
              className="flex flex-1 gap-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c8774]" />
                <input
                  value={gmailQuery}
                  onChange={(e) => setGmailQuery(e.target.value)}
                  placeholder="Search Gmail (e.g. Symphonic, SAMRO, Hollard)..."
                  className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] py-2 pl-9 pr-3 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-[10px] border border-[#463327] bg-[#211813] px-3 py-2 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                Search
              </button>
            </form>
          </div>

          {gmailError && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-[#ff6b5a]/40 bg-[#ff6b5a]/10 px-3 py-2 text-xs text-[#ffb0a6]">
              <span>{gmailError}</span>
              <button type="button" onClick={loadGmailMessages} className="font-bold underline cursor-pointer">
                Retry
              </button>
            </div>
          )}

          {gmailLoading ? (
            <div className="mt-3 space-y-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-16 animate-pulse rounded-xl border border-[#2e221b] bg-[#211813]" />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#2e221b] bg-[#120d0a] py-10 text-center text-xs text-[#cbb8a4]">
              No Gmail messages found in this view.
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-5">
                {messages.map((msg) => {
                  const isUnread = msg.labelIds?.includes('UNREAD');
                  const selected = msg.id === selectedMsgId;
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => setSelectedMsgId(msg.id)}
                      className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                        selected
                          ? 'border-[#e8863c] bg-[#261b13]'
                          : 'border-[#2e221b] bg-[#211813] hover:border-[#c87a32]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`truncate text-xs ${isUnread ? 'font-bold text-[#e8863c]' : 'font-semibold text-[#f4eae0]'}`}>
                          {getGmailHeader(msg, 'From') || 'Unknown Sender'}
                        </span>
                        {isUnread && <StatusPill text="UNREAD" tone="lime" className="!px-1.5 !py-0 !text-[9px]" />}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-medium text-[#f4eae0]">
                        {getGmailHeader(msg, 'Subject') || '(No Subject)'}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[#9c8774]">{msg.snippet || ''}</div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-4 lg:col-span-7">
                {selectedMessage ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#2e221b] pb-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-base font-bold text-[#f4eae0]">
                          {getGmailHeader(selectedMessage, 'Subject') || '(No Subject)'}
                        </h3>
                        <div className="mt-1 text-xs text-[#cbb8a4]">
                          From: <strong className="text-[#f4eae0]">{getGmailHeader(selectedMessage, 'From')}</strong>
                        </div>
                        <div className="text-[11px] text-[#9c8774]">
                          {getGmailHeader(selectedMessage, 'Date')}
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const fromAddr = getGmailHeader(selectedMessage, 'From');
                            const match = fromAddr.match(/<([^>]+)>/);
                            setMailTo(match ? match[1] : fromAddr);
                            const subj = getGmailHeader(selectedMessage, 'Subject');
                            setMailSubject(subj.startsWith('Re:') ? subj : `Re: ${subj}`);
                            setMailBody('');
                            setComposeOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
                        >
                          <Send className="h-3 w-3" /> Reply
                        </button>
                        <button
                          type="button"
                          onClick={() => promptToggleRead(selectedMessage)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#211813] p-1.5 text-[#cbb8a4] hover:text-[#f4eae0] cursor-pointer"
                          title="Toggle Read / Unread"
                        >
                          {selectedMessage.labelIds?.includes('UNREAD') ? (
                            <MailOpen className="h-3.5 w-3.5" />
                          ) : (
                            <Inbox className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => promptTrashGmail(selectedMessage)}
                          className="rounded-lg border border-[#3a2a20] bg-[#211813] p-1.5 text-[#ff6b5a] hover:border-[#ff6b5a] cursor-pointer"
                          title="Move to Trash"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <pre className="max-h-[380px] overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#f4eae0]">
                      {extractGmailBody(selectedMessage.payload) || selectedMessage.snippet || '(Empty message body)'}
                    </pre>
                  </div>
                ) : (
                  <div className="py-12 text-center text-xs text-[#cbb8a4]">Select an email to read.</div>
                )}
              </div>
            </div>
          )}
        </LukuluGlassCard>
      )}

      {/* TAB 4: GOOGLE TASKS */}
      {activeTab === 'TASKS' && (
        <LukuluGlassCard>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f4eae0]">GOOGLE TASKS CHECKLISTS</h2>
              <p className="text-xs text-[#cbb8a4]">Track label deliverables, splits, mastering &amp; radio actions</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {taskLists.length > 0 && (
                <select
                  value={selectedTaskListId}
                  onChange={(e) => setSelectedTaskListId(e.target.value)}
                  className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-2.5 py-1.5 text-xs text-[#f4eae0]"
                >
                  {taskLists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.title}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={loadGoogleTasks}
                className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${tasksLoading ? 'animate-spin' : ''}`} /> Refresh
              </button>
              <button
                type="button"
                onClick={() => setNewListModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-[10px] border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#d8b165] hover:border-[#e8863c] cursor-pointer"
              >
                <ListTodo className="h-3.5 w-3.5" /> New List
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingTaskId(null);
                  setGTaskTitle('');
                  setGTaskNotes('');
                  setGTaskDue(new Date().toISOString().slice(0, 10));
                  setTaskModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-[10px] bg-[#e8863c] px-3 py-1.5 text-[11px] font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> New Task
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(['OPEN', 'COMPLETED', 'ALL'] as const).map((f) => (
              <SelectablePill
                key={f}
                label={f === 'OPEN' ? 'Needs Action' : f === 'COMPLETED' ? 'Completed' : 'All Tasks'}
                selected={taskFilter === f}
                onClick={() => setTaskFilter(f)}
              />
            ))}
          </div>

          {tasksError && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-[#ff6b5a]/40 bg-[#ff6b5a]/10 px-3 py-2 text-xs text-[#ffb0a6]">
              <span>{tasksError}</span>
              <button type="button" onClick={loadGoogleTasks} className="font-bold underline cursor-pointer">
                Retry
              </button>
            </div>
          )}

          {tasksLoading ? (
            <div className="mt-3 space-y-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-14 animate-pulse rounded-xl border border-[#2e221b] bg-[#211813]" />
              ))}
            </div>
          ) : filteredGoogleTasks.length === 0 ? (
            <div className="mt-4 rounded-xl border border-[#2e221b] bg-[#120d0a] py-10 text-center text-xs text-[#cbb8a4]">
              No Google Tasks found in this filter.
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {filteredGoogleTasks.map((t) => {
                const isDone = t.status === 'completed';
                return (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-2.5 rounded-xl border border-[#2e221b] bg-[#211813] p-3"
                  >
                    <button
                      type="button"
                      onClick={() => promptToggleGoogleTask(t)}
                      className="mt-0.5 shrink-0 cursor-pointer"
                      title={isDone ? 'Reopen task' : 'Mark completed'}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5 text-[#4ade80]" />
                      ) : (
                        <Circle className="h-5 w-5 text-[#826f5e] hover:text-[#e8863c]" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-xs font-bold ${isDone ? 'text-[#9c8774] line-through' : 'text-[#f4eae0]'}`}>
                          {t.title || '(Untitled Task)'}
                        </span>
                        {t.due && <StatusPill text={`Due ${t.due.slice(0, 10)}`} tone="gold" />}
                      </div>
                      {t.notes && (
                        <div className="mt-1 whitespace-pre-wrap text-[11px] text-[#cbb8a4]">{t.notes}</div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(t.id);
                          setGTaskTitle(t.title || '');
                          setGTaskNotes(t.notes || '');
                          setGTaskDue(t.due ? t.due.slice(0, 10) : '');
                          setTaskModalOpen(true);
                        }}
                        className="rounded-lg border border-[#3a2a20] bg-[#18120e] p-1.5 text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                        title="Edit task"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => promptDeleteGoogleTask(t)}
                        className="rounded-lg border border-[#3a2a20] bg-[#18120e] p-1.5 text-[#ff6b5a] hover:border-[#ff6b5a] cursor-pointer"
                        title="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </LukuluGlassCard>
      )}

      {/* TAB 5: GOOGLE CONTACTS */}
      {activeTab === 'CONTACTS' && <GoogleContactsPanel />}

      {/* Create Drive Folder Modal */}
      <ModalDialog open={newFolderOpen} onClose={() => setNewFolderOpen(false)} title="New Google Drive Folder">
        <form onSubmit={promptCreateFolder} className="space-y-3">
          <input
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="Folder name (e.g. Digital Retro 2026 Masters)"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            required
          />
          <button
            type="submit"
            className="w-full rounded-[10px] bg-[#e8863c] py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
          >
            Review &amp; Create Folder
          </button>
        </form>
      </ModalDialog>

      {/* Create / Edit Calendar Event Modal */}
      <ModalDialog
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={editingEventId ? 'Edit Google Calendar Event' : 'Schedule Google Calendar Event'}
      >
        <form onSubmit={promptSaveCalendarEvent} className="space-y-3">
          <input
            value={evSummary}
            onChange={(e) => setEvSummary(e.target.value)}
            placeholder="Event title *"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            required
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={evDate}
              onChange={(e) => setEvDate(e.target.value)}
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
              required
            />
            <input
              type="time"
              value={evTime}
              onChange={(e) => setEvTime(e.target.value)}
              className="rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
              required
            />
          </div>
          <textarea
            value={evDescription}
            onChange={(e) => setEvDescription(e.target.value)}
            rows={3}
            placeholder="Release notes, Symphonic UPC, PRO details..."
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
          />
          <button
            type="submit"
            className="w-full rounded-[10px] bg-[#e8863c] py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
          >
            {editingEventId ? 'Review & Update Event' : 'Review & Schedule Event'}
          </button>
        </form>
      </ModalDialog>

      {/* Compose Gmail Modal */}
      <ModalDialog open={composeOpen} onClose={() => setComposeOpen(false)} title="Compose Gmail Message">
        <form onSubmit={promptSendGmail} className="space-y-3">
          <input
            type="email"
            value={mailTo}
            onChange={(e) => setMailTo(e.target.value)}
            placeholder="Recipient email *"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            required
          />
          <input
            value={mailSubject}
            onChange={(e) => setMailSubject(e.target.value)}
            placeholder="Subject *"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            required
          />
          <textarea
            value={mailBody}
            onChange={(e) => setMailBody(e.target.value)}
            rows={6}
            placeholder="Write your email..."
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
          />
          <button
            type="submit"
            className="w-full rounded-[10px] bg-[#e8863c] py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
          >
            Review &amp; Send Email
          </button>
        </form>
      </ModalDialog>

      {/* Create Google Task List Modal */}
      <ModalDialog open={newListModalOpen} onClose={() => setNewListModalOpen(false)} title="New Google Task List">
        <form onSubmit={promptCreateTaskList} className="space-y-3">
          <input
            value={newListTitle}
            onChange={(e) => setNewListTitle(e.target.value)}
            placeholder="Task list title (e.g. Digital Retro 2026 Rollout)"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            required
          />
          <button
            type="submit"
            className="w-full rounded-[10px] bg-[#e8863c] py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
          >
            Review &amp; Create List
          </button>
        </form>
      </ModalDialog>

      {/* Create / Edit Google Task Modal */}
      <ModalDialog
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTaskId ? 'Edit Google Task' : 'New Google Task'}
      >
        <form onSubmit={promptSaveGoogleTask} className="space-y-3">
          <input
            value={gTaskTitle}
            onChange={(e) => setGTaskTitle(e.target.value)}
            placeholder="Task title *"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            required
          />
          <label className="block text-[11px] text-[#b5a699]">
            Due Date
            <input
              type="date"
              value={gTaskDue}
              onChange={(e) => setGTaskDue(e.target.value)}
              className="mt-1 w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            />
          </label>
          <textarea
            value={gTaskNotes}
            onChange={(e) => setGTaskNotes(e.target.value)}
            rows={3}
            placeholder="Task notes, PRO details, release links..."
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
          />
          <button
            type="submit"
            className="w-full rounded-[10px] bg-[#e8863c] py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
          >
            {editingTaskId ? 'Review & Update Task' : 'Review & Create Task'}
          </button>
        </form>
      </ModalDialog>

      {/* Pin Drive Folder to Linked Label Account */}
      <ModalDialog
        open={Boolean(pinFolderAccount)}
        onClose={() => setPinFolderAccount(null)}
        title={`Link Drive Folder — ${pinFolderAccount?.email || ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!pinFolderAccount) return;
            const folderId = parseDriveFolderId(pinFolderInput);
            updateLinkedAccount(pinFolderAccount.email, {
              driveFolderId: folderId,
              driveFolderLabel: pinFolderLabelInput.trim() || `${pinFolderAccount.label} Drive`,
            });
            setPinFolderAccount(null);
            notify(`Saved permanent Drive folder link for ${pinFolderAccount.email}.`, 'success');
          }}
          className="space-y-3"
        >
          <input
            value={pinFolderLabelInput}
            onChange={(e) => setPinFolderLabelInput(e.target.value)}
            placeholder="Folder label (e.g. Phushi Plan Masters)"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
          />
          <input
            value={pinFolderInput}
            onChange={(e) => setPinFolderInput(e.target.value)}
            placeholder="Paste Google Drive folder URL or Folder ID..."
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
          />
          <button
            type="submit"
            className="w-full rounded-[10px] bg-[#e8863c] py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
          >
            Save Permanent Folder Link
          </button>
        </form>
      </ModalDialog>

      {/* Share Drive File With Linked Label Accounts */}
      <ModalDialog
        open={Boolean(shareFileTarget)}
        onClose={() => setShareFileTarget(null)}
        title="Link Drive File with Label Account"
        subtitle={shareFileTarget?.name}
      >
        <form onSubmit={promptShareDriveFileWithAccount} className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {linkedAccounts.map((acc) => (
              <SelectablePill
                key={acc.email}
                label={acc.email}
                selected={shareEmail === acc.email}
                onClick={() => setShareEmail(acc.email)}
              />
            ))}
          </div>
          <input
            type="email"
            value={shareEmail}
            onChange={(e) => setShareEmail(e.target.value)}
            placeholder="Google account email *"
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            required
          />
          <select
            value={shareRole}
            onChange={(e) => setShareRole(e.target.value as 'writer' | 'reader')}
            className="w-full rounded-[10px] border border-[#3a2a20] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
          >
            <option value="writer">Editor access (Permanent Collaborator)</option>
            <option value="reader">Viewer access (Read-only)</option>
          </select>
          <button
            type="submit"
            className="w-full rounded-[10px] bg-[#e8863c] py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
          >
            Review &amp; Grant Access
          </button>
        </form>
      </ModalDialog>

      {/* Explicit Confirmation Modal Before Every Mutating / Destructive Google API Call */}
      <ModalDialog
        open={Boolean(confirmState)}
        onClose={() => {
          if (!confirmBusy) setConfirmState(null);
        }}
        title="Confirm Google Workspace Action"
      >
        {confirmState && (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#b38b42]/40 bg-[#120d0a] p-3">
              <AlertTriangle
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  confirmState.destructive ? 'text-[#ff6b5a]' : 'text-[#e8863c]'
                }`}
              />
              <div>
                <div className="text-sm font-bold text-[#f4eae0]">{confirmState.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#cbb8a4]">{confirmState.description}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmState(null)}
                className="flex-1 rounded-[10px] border border-[#463327] bg-[#211813] py-2 text-xs font-semibold text-[#f4eae0] hover:border-[#cbb8a4] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={executeConfirmedAction}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] py-2 text-xs font-bold disabled:opacity-50 cursor-pointer ${
                  confirmState.destructive
                    ? 'bg-[#ff6b5a] text-[#120d0a] hover:bg-[#ff8577]'
                    : 'bg-[#e8863c] text-[#120d0a] hover:bg-[#f09a56]'
                }`}
              >
                {confirmBusy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
