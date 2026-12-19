import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  clearAccessToken,
  googleSignIn,
  initWorkspaceAuth,
  logoutWorkspace,
} from '../services/googleWorkspaceAuth';

export type WorkspaceTab = 'DRIVE' | 'CALENDAR' | 'GMAIL';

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
  handleLogin: () => Promise<boolean>;
  handleLogout: () => Promise<void>;
  markAuthExpired: (reason?: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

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

  const handleLogin = useCallback(async (): Promise<boolean> => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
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
