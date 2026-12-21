import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  clearAccessToken,
  googleSignIn,
  initWorkspaceAuth,
  logoutWorkspace,
} from '../services/googleWorkspaceAuth';

export type WorkspaceTab = 'DRIVE' | 'CALENDAR' | 'GMAIL' | 'TASKS' | 'CONTACTS';

export interface GmailDraftPrefill {
  to: string;
  subject: string;
  body: string;
}

export interface CalendarEventPrefill {
  summary: string;
  description: string;
  date: string;
}

export interface TaskPrefill {
  title: string;
  notes: string;
  due: string;
}

export interface LinkedProjectGoogleAccount {
  email: string;
  label: string;
  role: string;
  calendarId: string;
  driveFolderId: string;
  driveFolderLabel: string;
}

export const DEFAULT_LINKED_PROJECT_ACCOUNTS: LinkedProjectGoogleAccount[] = [
  {
    email: 'lukulurecordings@gmail.com',
    label: 'Lukulu Recordings Desk',
    role: 'Label Operations & Master Hub',
    calendarId: 'lukulurecordings@gmail.com',
    driveFolderId: '16LVFypCvQ8MzEhLheVG7CZD805pCFZ8M',
    driveFolderLabel: 'Lukulu Master Drive Hub',
  },
  {
    email: 'phushiplan@gmail.com',
    label: 'Phushi Plan Music (DJ Nastor)',
    role: 'Founder / Publishing & A&R',
    calendarId: 'phushiplan@gmail.com',
    driveFolderId: '',
    driveFolderLabel: 'Phushi Plan Shared Drive',
  },
];

interface WorkspaceContextValue {
  isCheckingAuth: boolean;
  needsAuth: boolean;
  user: User | null;
  token: string | null;
  isLoggingIn: boolean;
  authNotice: string | null;
  activeTab: WorkspaceTab;
  setActiveTab: (tab: WorkspaceTab) => void;
  gmailPrefill: GmailDraftPrefill | null;
  setGmailPrefill: (draft: GmailDraftPrefill | null) => void;
  calendarPrefill: CalendarEventPrefill | null;
  setCalendarPrefill: (ev: CalendarEventPrefill | null) => void;
  taskPrefill: TaskPrefill | null;
  setTaskPrefill: (task: TaskPrefill | null) => void;
  linkedAccounts: LinkedProjectGoogleAccount[];
  updateLinkedAccount: (email: string, patch: Partial<LinkedProjectGoogleAccount>) => void;
  handleLogin: (loginHint?: string) => Promise<boolean>;
  handleLogout: () => Promise<void>;
  markAuthExpired: (reason?: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const LINKED_ACCOUNTS_STORAGE_KEY = 'lukulu_hq_linked_google_accounts_v1';

function loadSavedLinkedAccounts(): LinkedProjectGoogleAccount[] {
  try {
    const raw = localStorage.getItem(LINKED_ACCOUNTS_STORAGE_KEY);
    if (!raw) return DEFAULT_LINKED_PROJECT_ACCOUNTS;
    const parsed = JSON.parse(raw) as LinkedProjectGoogleAccount[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_LINKED_PROJECT_ACCOUNTS;
    const byEmail = new Map(parsed.map((item) => [item.email.toLowerCase(), item]));
    return DEFAULT_LINKED_PROJECT_ACCOUNTS.map((def) => ({
      ...def,
      ...(byEmail.get(def.email.toLowerCase()) || {}),
    }));
  } catch {
    return DEFAULT_LINKED_PROJECT_ACCOUNTS;
  }
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('DRIVE');
  const [gmailPrefill, setGmailPrefill] = useState<GmailDraftPrefill | null>(null);
  const [calendarPrefill, setCalendarPrefill] = useState<CalendarEventPrefill | null>(null);
  const [taskPrefill, setTaskPrefill] = useState<TaskPrefill | null>(null);
  const [linkedAccounts, setLinkedAccounts] = useState<LinkedProjectGoogleAccount[]>(loadSavedLinkedAccounts);

  const updateLinkedAccount = useCallback(
    (email: string, patch: Partial<LinkedProjectGoogleAccount>) => {
      setLinkedAccounts((prev) => {
        const next = prev.map((acc) =>
          acc.email.toLowerCase() === email.toLowerCase() ? { ...acc, ...patch } : acc
        );
        try {
          localStorage.setItem(LINKED_ACCOUNTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    []
  );

  useEffect(() => {
    const unsubscribe = initWorkspaceAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        setAuthNotice(null);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleLogin = useCallback(async (loginHint?: string): Promise<boolean> => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn(loginHint);
      setToken(result.accessToken);
      setUser(result.user);
      setNeedsAuth(false);
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Please allow popups and try again.';
      setAuthNotice(msg);
      return false;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    await logoutWorkspace();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice(null);
  }, []);

  const markAuthExpired = useCallback((reason?: string) => {
    clearAccessToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice(reason || 'Your Google Workspace session expired. Please sign in again.');
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      isCheckingAuth,
      needsAuth,
      user,
      token,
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
    }),
    [
      isCheckingAuth,
      needsAuth,
      user,
      token,
      isLoggingIn,
      authNotice,
      activeTab,
      gmailPrefill,
      calendarPrefill,
      taskPrefill,
      linkedAccounts,
      updateLinkedAccount,
      handleLogin,
      handleLogout,
      markAuthExpired,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
