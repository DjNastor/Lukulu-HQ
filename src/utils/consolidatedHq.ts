import { ConsolidatedTrack } from '../data/consolidatedCatalog464';
import { csvEscape } from './browserActions';

export type ProBodyKey =
  | 'SAMRO Deed'
  | 'SAMRO Work'
  | 'CAPASSO'
  | 'SAMPRA'
  | 'Sheer Downtown';

export type HqTabKey =
  | 'Overview'
  | 'SAMRO Deed'
  | 'SAMRO Work'
  | 'CAPASSO'
  | 'SAMPRA'
  | 'Sheer Downtown'
  | 'Calendar'
  | 'Scheduler';

export const HQ_TABS: HqTabKey[] = [
  'Overview',
  'SAMRO Deed',
  'SAMRO Work',
  'CAPASSO',
  'SAMPRA',
  'Sheer Downtown',
  'Calendar',
  'Scheduler',
];

export interface ProBodyMeta {
  key: ProBodyKey;
  label: string;
  dotColor: string;
  tone: 'coral' | 'blue' | 'green' | 'amber' | 'gold';
  toEmail: string;
  cc: string;
  isolated: boolean;
}

export const PRO_BODIES: ProBodyMeta[] = [
  {
    key: 'SAMRO Deed',
    label: 'SAMRO Deed of Assignment',
    dotColor: '#ff6b5a',
    tone: 'coral',
    toEmail: 'customerservices@samro.org.za',
    cc: 'none',
    isolated: false,
  },
  {
    key: 'SAMRO Work',
    label: 'SAMRO Notification of Work',
    dotColor: '#a78bfa',
    tone: 'blue',
    toEmail: 'customerservices@samro.org.za',
    cc: 'none',
    isolated: false,
  },
  {
    key: 'CAPASSO',
    label: 'CAPASSO Mechanicals',
    dotColor: '#4ade80',
    tone: 'green',
    toEmail: 'notifications@capasso.co.za',
    cc: 'none',
    isolated: false,
  },
  {
    key: 'SAMPRA',
    label: 'SAMPRA Needletime',
    dotColor: '#7aa8ff',
    tone: 'blue',
    toEmail: 'info@sampra.org.za',
    cc: 'none',
    isolated: false,
  },
  {
    key: 'Sheer Downtown',
    label: 'Sheer Downtown Publishing',
    dotColor: '#d8b165',
    tone: 'gold',
    toEmail: '', // Resolved strictly inside the isolated Sheer Downtown tab helper
    cc: 'Samukelo, info',
    isolated: true,
  },
];

export function getProBodyMeta(key: ProBodyKey): ProBodyMeta {
  return PRO_BODIES.find((b) => b.key === key) ?? PRO_BODIES[0];
}

export interface SamroDeedState {
  assignor: string;
  fullName: string;
  companyReg: string;
  assignee: string;
  place: string;
  declaration: boolean;
}

export interface SamroWorkState {
  trackId: string;
  title: string;
  altTitle: string;
  duration: string;
  instrumentation: string;
  iswc: string;
  isType: string;
  performingArtist: string;
  recordCompany: string;
  rightsHolder1: string;
  share1: number;
  ipi1: string;
  rightsHolder2: string;
  share2: number;
  ipi2: string;
  capacity: string;
}

export interface SignatureState {
  dataUrl: string | null;
  typed: string;
  styleIndex: 0 | 1 | 2;
  signedAtIso: string | null;
  isSigned: boolean;
}

export interface ScheduleItem {
  id: string;
  date: string;
  trackId: string;
  title: string;
  artist: string;
  isrc: string;
  upc: string;
  body: ProBodyKey;
  share: string;
  status: 'QUEUED' | 'SIGNED' | 'DRAFTED';
}

export interface ConsolidatedHqPersistedState {
  deed: SamroDeedState;
  work: SamroWorkState;
  signature: SignatureState;
  schedule: ScheduleItem[];
  paceMode: 'steady' | 'aggressive' | 'custom';
  customRate: number;
  startDate: string;
  endDate: string;
  enabledBodies: ProBodyKey[];
  lastUpdatedIso: string;
}

export const CONSOLIDATED_HQ_STORAGE_KEY = 'lukulu_consolidated_hq_state_v1';

export const DEFAULT_DEED_PLACE = '20 De Korte Street, Braamfontein, Johannesburg, 2001';
export const DEFAULT_SPLIT_LABEL = 'Phushi Plan Music 50% AUTO';

export const SAMRO_LEGAL_CLAUSES = [
  {
    title: 'Clause 1: Definitions',
    body: '“ballet” means a choreographic work, “cinematograph film” means any fixation of sequence of visual images, “communicating to the public” includes diffusion service, “dramatico-musical work” means opera, operetta etc, “film sync right” means right to synchronise musical work in film, “musical work” includes any melody with or without lyrics, “performance” includes audible rendition, “performing right” means right to perform in public.',
  },
  {
    title: 'Exclusions',
    body: 'Assignment excludes grand rights where dramatico-musical work is performed in entirety, and excludes rental rights where specifically reserved.',
  },
  {
    title: 'Clause 2: Assignment',
    body: 'Assignor hereby assigns to SAMRO all performing rights, diffusion rights, and reproduction rights for purposes of public performance in all musical works now existing or hereafter composed, including film sync rights for non-dramatic use, for territories as defined.',
  },
  {
    title: 'Clause 3: Payment',
    body: 'SAMRO shall pay Assignor such royalties as determined by distribution rules, after deduction of administration fees.',
  },
  {
    title: 'Clause 4: Warranty',
    body: 'Assignor warrants sole ownership, no prior encumbrance, and undertakes to indemnify SAMRO against breach.',
  },
  {
    title: 'Execution',
    body: 'Signature blocks below • Assignor • Witness • Date • Place: 20 De Korte Street, Braamfontein, Johannesburg, 2001.',
  },
];

export const SIGNATURE_STYLES = [
  { id: 0 as const, label: 'Executive Script', font: 'italic 46px "Georgia", "Times New Roman", serif', slant: -0.14 },
  { id: 1 as const, label: 'Editorial Brush', font: 'italic 600 40px "Brush Script MT", "Segoe Script", "Georgia", serif', slant: -0.1 },
  { id: 2 as const, label: 'Formal Calligraphic', font: 'italic 500 38px "Palatino Linotype", "Book Antiqua", serif', slant: -0.2 },
];

export function renderTypedSignatureDataUrl(text: string, styleIndex: 0 | 1 | 2): string | null {
  const clean = text.trim();
  if (!clean) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const style = SIGNATURE_STYLES[styleIndex] ?? SIGNATURE_STYLES[0];
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle baseline rule
  ctx.strokeStyle = 'rgba(216, 177, 101, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(28, 122);
  ctx.lineTo(452, 122);
  ctx.stroke();

  // Signature stroke in warm ivory/gold ink
  ctx.save();
  ctx.translate(canvas.width / 2, 92);
  ctx.transform(1, 0, style.slant, 1, 0, 0);
  ctx.fillStyle = '#f4eae0';
  ctx.font = style.font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clean, 0, 0, 420);
  ctx.restore();

  // Flourish underline
  ctx.strokeStyle = '#e8863c';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(70, 118);
  ctx.bezierCurveTo(180, 106, 300, 130, 412, 110);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

export function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function buildDefaultHqState(firstTrack?: ConsolidatedTrack): ConsolidatedHqPersistedState {
  const today = new Date().toISOString().slice(0, 10);
  const end = addDaysIso(today, 38);
  return {
    deed: {
      assignor: 'Phushi Plan Music',
      fullName: 'Nhlakanipho Ntobeko Dlamini',
      companyReg: 'Phushi Plan Music / 2023/XXXXXX/07',
      assignee: 'SAMRO',
      place: DEFAULT_DEED_PLACE,
      declaration: false,
    },
    work: {
      trackId: firstTrack?.id ?? '',
      title: firstTrack?.title ?? 'iPatte',
      altTitle: '',
      duration: '05:48',
      instrumentation: 'Electronic / Afro House',
      iswc: '',
      isType: 'Musical Work',
      performingArtist: firstTrack?.artist ?? 'Dj Nastor',
      recordCompany: 'Phushi Plan Music',
      rightsHolder1: 'Nhlakanipho Ntobeko Dlamini',
      share1: 50,
      ipi1: '00234567890',
      rightsHolder2: 'Phushi Plan Music',
      share2: 50,
      ipi2: '00987654321',
      capacity: 'PR',
    },
    signature: {
      dataUrl: null,
      typed: 'Nhlakanipho Ntobeko Dlamini',
      styleIndex: 0,
      signedAtIso: null,
      isSigned: false,
    },
    schedule: [],
    paceMode: 'steady',
    customRate: 37,
    startDate: today,
    endDate: end,
    enabledBodies: ['SAMRO Deed', 'SAMRO Work', 'CAPASSO', 'SAMPRA', 'Sheer Downtown'],
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function loadConsolidatedHqState(firstTrack?: ConsolidatedTrack): ConsolidatedHqPersistedState {
  const fallback = buildDefaultHqState(firstTrack);
  try {
    const raw = localStorage.getItem(CONSOLIDATED_HQ_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ConsolidatedHqPersistedState>;
    return {
      ...fallback,
      ...parsed,
      deed: { ...fallback.deed, ...(parsed.deed ?? {}) },
      work: { ...fallback.work, ...(parsed.work ?? {}) },
      signature: { ...fallback.signature, ...(parsed.signature ?? {}) },
      schedule: Array.isArray(parsed.schedule) ? parsed.schedule : [],
      enabledBodies:
        Array.isArray(parsed.enabledBodies) && parsed.enabledBodies.length > 0
          ? parsed.enabledBodies
          : fallback.enabledBodies,
    };
  } catch {
    return fallback;
  }
}

export function saveConsolidatedHqState(state: ConsolidatedHqPersistedState): void {
  try {
    localStorage.setItem(
      CONSOLIDATED_HQ_STORAGE_KEY,
      JSON.stringify({ ...state, lastUpdatedIso: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function generateBatchSchedule(params: {
  tracks: ConsolidatedTrack[];
  paceMode: 'steady' | 'aggressive' | 'custom';
  customRate: number;
  startDate: string;
  endDate: string;
  enabledBodies: ProBodyKey[];
  isSigned: boolean;
}): ScheduleItem[] {
  const { tracks, paceMode, customRate, startDate, endDate, enabledBodies, isSigned } = params;
  if (tracks.length === 0) return [];
  const bodies: ProBodyKey[] = enabledBodies.length > 0 ? enabledBodies : ['SAMRO Work', 'CAPASSO', 'SAMPRA'];
  const dailyRate = paceMode === 'aggressive' ? 93 : paceMode === 'steady' ? 37 : Math.max(1, Math.min(150, customRate));

  const start = new Date(`${startDate || new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  const end = new Date(`${endDate || addDaysIso(start.toISOString().slice(0, 10), 38)}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return [];
  }

  const items: ScheduleItem[] = [];
  const status: ScheduleItem['status'] = isSigned ? 'SIGNED' : 'QUEUED';
  let idx = 0;
  const cursor = new Date(start);
  let safetyDays = 0;

  while (idx < tracks.length && cursor <= end && safetyDays < 366) {
    const dayIso = cursor.toISOString().slice(0, 10);
    for (let i = 0; i < dailyRate && idx < tracks.length; i += 1) {
      const tr = tracks[idx];
      const body = bodies[idx % bodies.length];
      items.push({
        id: `${dayIso}-${idx}-${tr.isrc || tr.id}`,
        date: dayIso,
        trackId: tr.id,
        title: tr.title,
        artist: tr.artist,
        isrc: tr.isrc,
        upc: tr.upc,
        body,
        share: DEFAULT_SPLIT_LABEL,
        status,
      });
      idx += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    safetyDays += 1;
  }

  // Assign any remaining tracks onto the target end date so all 464 tracks are accounted for
  const fallbackDate = end.toISOString().slice(0, 10);
  while (idx < tracks.length) {
    const tr = tracks[idx];
    const body = bodies[idx % bodies.length];
    items.push({
      id: `${fallbackDate}-ov-${idx}-${tr.isrc || tr.id}`,
      date: fallbackDate,
      trackId: tr.id,
      title: tr.title,
      artist: tr.artist,
      isrc: tr.isrc,
      upc: tr.upc,
      body,
      share: DEFAULT_SPLIT_LABEL,
      status,
    });
    idx += 1;
  }

  return items;
}

export function buildScheduleCsv(items: ScheduleItem[]): string {
  const header = ['Date', 'Track', 'Artist', 'ISRC', 'UPC', 'Body', 'Share', 'Status'];
  const rows = items.map((it) =>
    [it.date, it.title, it.artist, it.isrc, it.upc, it.body, it.share, it.status]
      .map(csvEscape)
      .join(',')
  );
  return [header.join(','), ...rows].join('\r\n');
}

export function buildFullSampraCsv(tracks: ConsolidatedTrack[]): string {
  const header = ['Title', 'Artist', 'ISRC', 'UPC', 'Release Date', 'Genre', 'Record Company', 'Share Default', 'Duplicates Merged'];
  const rows = tracks.map((t) =>
    [t.title, t.artist, t.isrc, t.upc, t.date, t.genre || 'Unclassified', 'Phushi Plan Music', DEFAULT_SPLIT_LABEL, t.duplicate_count]
      .map(csvEscape)
      .join(',')
  );
  return [header.join(','), ...rows].join('\r\n');
}

function escapeIcs(text: string): string {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildFullScheduleIcs(items: ScheduleItem[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lukulu Recordings HQ//Consolidated PRO Desk//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const it of items) {
    const dt = it.date.replace(/-/g, '');
    const summary = `[${it.body}] ${it.title} (${it.isrc || 'No ISRC'})`;
    const desc = `Artist: ${it.artist}\nUPC: ${it.upc || 'N/A'}\nSplit: ${it.share}\nStatus: ${it.status}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeIcs(it.id)}@lukuluhq.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dt}`,
      `SUMMARY:${escapeIcs(summary)}`,
      `DESCRIPTION:${escapeIcs(desc)}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function buildSubmissionEmailBody(params: {
  body: ProBodyKey;
  deed: SamroDeedState;
  work: SamroWorkState;
  isSigned: boolean;
  trackCount: number;
}): string {
  const { body, deed, work, isSigned, trackCount } = params;
  const sigLine = isSigned
    ? `Signature Status: SIGNED by ${deed.fullName} (${deed.assignor})`
    : 'Signature Status: PENDING SIGNATURE';

  if (body === 'SAMRO Deed') {
    return [
      'Good day SAMRO Customer Services,',
      '',
      'Please find attached our completed SAMRO Deed of Assignment submission:',
      `- Assignor: ${deed.assignor}`,
      `- Full Name: ${deed.fullName}`,
      `- Company / Reg: ${deed.companyReg}`,
      `- Assignee: ${deed.assignee}`,
      `- Place of Execution: ${deed.place}`,
      `- ${sigLine}`,
      '',
      'Kind regards,',
      `${deed.fullName}`,
      'Lukulu Recordings / Phushi Plan Music',
    ].join('\n');
  }

  if (body === 'SAMRO Work') {
    return [
      'Good day SAMRO Customer Services,',
      '',
      'Please register the following musical work notification:',
      `- Title: ${work.title}${work.altTitle ? ` (Alt: ${work.altTitle})` : ''}`,
      `- Performing Artist: ${work.performingArtist}`,
      `- Duration: ${work.duration} | Type: ${work.isType} | Instrumentation: ${work.instrumentation}`,
      `- ISWC: ${work.iswc || 'Pending'}`,
      `- Record Company: ${work.recordCompany}`,
      `- Rights Holder 1: ${work.rightsHolder1} (${work.share1}%, IPI: ${work.ipi1}, Capacity: ${work.capacity})`,
      `- Rights Holder 2: ${work.rightsHolder2} (${work.share2}%, IPI: ${work.ipi2})`,
      `- ${sigLine}`,
      '',
      'Kind regards,',
      `${deed.fullName}`,
      'Lukulu Recordings / Phushi Plan Music',
    ].join('\n');
  }

  if (body === 'CAPASSO') {
    return [
      'Good day CAPASSO Notifications Team,',
      '',
      'Please accept this mechanical rights work notification & catalog submission:',
      `- Primary Work: ${work.title} (${work.performingArtist})`,
      `- Publisher / Record Company: ${work.recordCompany}`,
      `- Default Split: ${work.rightsHolder1} ${work.share1}% / ${work.rightsHolder2} ${work.share2}%`,
      `- Deduplicated Catalog Size: ${trackCount} unique-ISRC tracks`,
      `- ${sigLine}`,
      '',
      'Kind regards,',
      `${deed.fullName}`,
      'Lukulu Recordings / Phushi Plan Music',
    ].join('\n');
  }

  if (body === 'SAMPRA') {
    return [
      'Good day SAMPRA Team,',
      '',
      'Please process our needletime recording registration batch:',
      `- Record Company: ${work.recordCompany}`,
      `- Total Unique-ISRC Recordings: ${trackCount}`,
      `- Lead Track Example: ${work.title} — ${work.performingArtist}`,
      `- ${sigLine}`,
      '',
      'Full CSV schedule exported and ready to attach.',
      '',
      'Kind regards,',
      `${deed.fullName}`,
      'Lukulu Recordings / Phushi Plan Music',
    ].join('\n');
  }

  // Sheer Downtown
  return [
    'Good day Publishing Team,',
    '',
    'Please find our Sheer Downtown publishing registration update:',
    `- Assignor / Publisher: ${deed.assignor}`,
    `- Primary Work: ${work.title} — ${work.performingArtist}`,
    `- Split Allocation: ${work.rightsHolder1} ${work.share1}% / ${work.rightsHolder2} ${work.share2}%`,
    `- Unique-ISRC Catalog Count: ${trackCount}`,
    `- ${sigLine}`,
    '',
    'Kind regards,',
    `${deed.fullName}`,
    'Lukulu Recordings / Phushi Plan Music',
  ].join('\n');
}
