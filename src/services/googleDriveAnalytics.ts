import { workspaceApiFetch, WorkspaceAuthError } from './googleWorkspaceAuth';

export interface DriveStorageSummary {
  usageBytes: number;
  limitBytes: number;
  usageInDriveBytes: number;
  usageInTrashBytes: number;
  usagePct: number;
  ownerEmail: string;
  ownerName: string;
}

export interface DriveAssetBreakdown {
  totalFiles: number;
  audioMasters: number;
  folders: number;
  docsAndSheets: number;
  artworkAndMedia: number;
  otherFiles: number;
}

export interface DriveActivityEntry {
  id: string;
  title: string;
  action: string;
  timestamp: string;
  actor: string;
  webViewLink?: string;
}

export interface DriveAnalyticsSnapshot {
  storage: DriveStorageSummary;
  assets: DriveAssetBreakdown;
  recentActivities: DriveActivityEntry[];
  activitySource: 'drive-activity-api' | 'drive-files-timeline';
}

interface RawDriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  owners?: Array<{ displayName?: string; emailAddress?: string }>;
}

interface RawDriveAbout {
  user?: { displayName?: string; emailAddress?: string };
  storageQuota?: {
    usage?: string;
    limit?: string;
    usageInDrive?: string;
    usageInDriveTrash?: string;
  };
}

interface RawDriveActivityResponse {
  activities?: Array<{
    timestamp?: string;
    timeRange?: { endTime?: string };
    primaryActionDetail?: Record<string, unknown>;
    targets?: Array<{
      driveItem?: {
        name?: string;
        title?: string;
      };
    }>;
  }>;
}

export function formatStorageBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function describePrimaryAction(detail?: Record<string, unknown>): string {
  if (!detail) return 'Updated';
  if ('create' in detail) return 'Created';
  if ('edit' in detail) return 'Edited';
  if ('move' in detail) return 'Moved';
  if ('rename' in detail) return 'Renamed';
  if ('permissionChange' in detail) return 'Shared / Permissions';
  if ('comment' in detail) return 'Commented';
  if ('delete' in detail) return 'Moved to Trash';
  if ('restore' in detail) return 'Restored';
  return 'Updated';
}

export async function fetchDriveAnalytics(): Promise<DriveAnalyticsSnapshot> {
  const [about, filesData] = await Promise.all([
    workspaceApiFetch<RawDriveAbout>(
      'https://www.googleapis.com/drive/v3/about?fields=storageQuota,user'
    ),
    workspaceApiFetch<{ files?: RawDriveFile[] }>(
      'https://www.googleapis.com/drive/v3/files?pageSize=60&orderBy=modifiedTime%20desc&supportsAllDrives=true&includeItemsFromAllDrives=true&q=trashed%20%3D%20false&fields=files(id,name,mimeType,modifiedTime,size,webViewLink,owners(displayName,emailAddress))'
    ),
  ]);

  const usageBytes = Number(about.storageQuota?.usage || 0) || 0;
  const limitBytes = Number(about.storageQuota?.limit || 0) || 0;
  const usageInDriveBytes = Number(about.storageQuota?.usageInDrive || 0) || 0;
  const usageInTrashBytes = Number(about.storageQuota?.usageInDriveTrash || 0) || 0;
  const usagePct = limitBytes > 0 ? Math.min(100, Math.round((usageBytes / limitBytes) * 100)) : 0;

  const files = Array.isArray(filesData.files) ? filesData.files : [];
  let audioMasters = 0;
  let folders = 0;
  let docsAndSheets = 0;
  let artworkAndMedia = 0;
  let otherFiles = 0;

  for (const f of files) {
    const mt = (f.mimeType || '').toLowerCase();
    const nm = (f.name || '').toLowerCase();
    if (mt === 'application/vnd.google-apps.folder') {
      folders += 1;
    } else if (
      mt.startsWith('audio/') ||
      /\.(wav|mp3|flac|aiff|m4a|stem|zip)$/i.test(nm)
    ) {
      audioMasters += 1;
    } else if (
      mt.startsWith('image/') ||
      mt.startsWith('video/') ||
      /\.(jpg|jpeg|png|webp|mp4|mov)$/i.test(nm)
    ) {
      artworkAndMedia += 1;
    } else if (
      mt.includes('document') ||
      mt.includes('spreadsheet') ||
      mt.includes('presentation') ||
      mt.includes('pdf') ||
      mt.includes('csv') ||
      /\.(csv|pdf|doc|docx|xls|xlsx|txt)$/i.test(nm)
    ) {
      docsAndSheets += 1;
    } else {
      otherFiles += 1;
    }
  }

  let recentActivities: DriveActivityEntry[] = [];
  let activitySource: DriveAnalyticsSnapshot['activitySource'] = 'drive-files-timeline';

  try {
    const activityRes = await workspaceApiFetch<RawDriveActivityResponse>(
      'https://driveactivity.googleapis.com/v2/activity:query',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageSize: 8 }),
      }
    );
    const items = Array.isArray(activityRes.activities) ? activityRes.activities : [];
    if (items.length > 0) {
      activitySource = 'drive-activity-api';
      recentActivities = items.map((act, idx) => {
        const target = act.targets?.[0]?.driveItem;
        const ts = act.timestamp || act.timeRange?.endTime || '';
        return {
          id: `act-${idx}-${ts}`,
          title: target?.title || 'Google Drive Item',
          action: describePrimaryAction(act.primaryActionDetail),
          timestamp: ts ? ts.slice(0, 16).replace('T', ' ') : 'Recent',
          actor: about.user?.displayName || about.user?.emailAddress || 'Workspace User',
        };
      });
    }
  } catch (err) {
    if (err instanceof WorkspaceAuthError) throw err;
    // Fallback cleanly to recent Drive file modification timeline if Drive Activity API is not enabled on the GCP project
  }

  if (recentActivities.length === 0) {
    recentActivities = files.slice(0, 6).map((f) => ({
      id: f.id,
      title: f.name,
      action: f.mimeType === 'application/vnd.google-apps.folder' ? 'Folder Updated' : 'Modified',
      timestamp: f.modifiedTime ? f.modifiedTime.slice(0, 16).replace('T', ' ') : 'Recent',
      actor: f.owners?.[0]?.displayName || f.owners?.[0]?.emailAddress || 'Drive Owner',
      webViewLink: f.webViewLink,
    }));
  }

  return {
    storage: {
      usageBytes,
      limitBytes,
      usageInDriveBytes,
      usageInTrashBytes,
      usagePct,
      ownerEmail: about.user?.emailAddress || '',
      ownerName: about.user?.displayName || '',
    },
    assets: {
      totalFiles: files.length,
      audioMasters,
      folders,
      docsAndSheets,
      artworkAndMedia,
      otherFiles,
    },
    recentActivities,
    activitySource,
  };
}
