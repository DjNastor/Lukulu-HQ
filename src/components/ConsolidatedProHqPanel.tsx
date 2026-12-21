import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  FileSignature,
  FileSpreadsheet,
  Lock,
  Mail,
  MonitorSmartphone,
  PenTool,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  CONSOLIDATED_CATALOG_464,
  CONSOLIDATED_CATALOG_STATS,
  ConsolidatedTrack,
} from '../data/consolidatedCatalog464';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { downloadTextFile } from '../utils/browserActions';
import {
  ConsolidatedHqPersistedState,
  DEFAULT_SPLIT_LABEL,
  HQ_TABS,
  HqTabKey,
  PRO_BODIES,
  ProBodyKey,
  SAMRO_LEGAL_CLAUSES,
  SIGNATURE_STYLES,
  buildFullSampraCsv,
  buildFullScheduleIcs,
  buildScheduleCsv,
  buildSubmissionEmailBody,
  generateBatchSchedule,
  getProBodyMeta,
  loadConsolidatedHqState,
  renderTypedSignatureDataUrl,
  saveConsolidatedHqState,
} from '../utils/consolidatedHq';
import { LukuluGlassCard, SelectablePill, StatusPill } from './LukuluUI';

const STANDALONE_HTML_URL = '/assets/aistudio/Lukulu-Consolidated-Final-Hq_c1fbfac9.html';

function monthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const d = new Date(Date.UTC(y, (m || 1) - 1, 1));
  return d.toLocaleDateString('en-ZA', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function getMonthGridDays(yearMonth: string): Array<string | null> {
  const [y, m] = yearMonth.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const startDow = first.getUTCDay(); // 0 = Sun
  const cells: Array<string | null> = [];
  for (let i = 0; i < startDow; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${yearMonth}-${String(day).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function shiftMonth(yearMonth: string, delta: number): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Isolated sub-component: Sheer Downtown publishing recipient details
 * are strictly scoped here and never rendered in any other tab.
 */
const SheerDowntownTab: React.FC<{
  state: ConsolidatedHqPersistedState;
  catalogCount: number;
  onDraftEmail: (to: string, bodyKey: ProBodyKey) => void;
  onLogApproval: (bodyKey: ProBodyKey) => void;
}> = ({ state, catalogCount, onDraftEmail, onLogApproval }) => {
  const isolatedRecipient = 'tracey-lee@sheer.co.za';
  const isolatedContactName = 'Tracy-Lee Koopman';
  const isolatedCc = 'Samukelo, info';

  return (
    <div className="space-y-4">
      <LukuluGlassCard hero borderAccent="border-[#b38b42]/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#d8b165]">
              <Lock className="h-3.5 w-3.5" /> Isolated Publishing Channel
            </div>
            <h3 className="mt-1 font-display text-lg font-bold text-[#f4eae0]">
              Sheer Downtown Publishing Desk
            </h3>
            <p className="mt-0.5 text-xs text-[#cbb8a4]">
              Dedicated strictly to Sheer Downtown correspondence. This contact is excluded from all other PRO tabs and tables.
            </p>
          </div>
          <StatusPill
            text={state.signature.isSigned ? 'SIGNED' : 'SIGNATURE NEEDED'}
            tone={state.signature.isSigned ? 'green' : 'amber'}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Primary Contact</div>
            <div className="mt-1 text-xs font-bold text-[#f4eae0]">{isolatedContactName}</div>
          </div>
          <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Direct Email</div>
            <div className="mt-1 font-mono text-xs text-[#d8b165] break-all">{isolatedRecipient}</div>
          </div>
          <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">CC Desk</div>
            <div className="mt-1 text-xs text-[#f4eae0]">{isolatedCc}</div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[#2e221b] bg-[#120d0a] p-3.5 text-xs text-[#cbb8a4]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#f4eae0]">Active Work Summary</span>
            <StatusPill text={DEFAULT_SPLIT_LABEL} tone="gold" />
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>Assignor / Publisher: <span className="text-[#f4eae0]">{state.deed.assignor}</span></div>
            <div>Catalog Size: <span className="text-[#f4eae0]">{catalogCount} unique ISRCs</span></div>
            <div>Lead Work: <span className="text-[#f4eae0]">{state.work.title}</span></div>
            <div>Split: <span className="text-[#f4eae0]">{state.work.rightsHolder1} {state.work.share1}% / {state.work.rightsHolder2} {state.work.share2}%</span></div>
          </div>
        </div>

        {state.signature.dataUrl && (
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2">
            <img
              src={state.signature.dataUrl}
              alt="Applied authorized signature"
              className="h-10 rounded border border-[#463327] bg-[#18120e] px-2"
            />
            <div className="text-[11px] text-[#cbb8a4]">
              Signature watermark active for <span className="text-[#f4eae0]">{state.deed.fullName}</span>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onDraftEmail(isolatedRecipient, 'Sheer Downtown')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#e8863c] px-4 py-2.5 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
          >
            <Mail className="h-3.5 w-3.5" /> Draft Email in Gmail
          </button>
          <button
            type="button"
            onClick={() => onLogApproval('Sheer Downtown')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#b38b42]/50 bg-[#b38b42]/15 px-4 py-2.5 text-xs font-bold text-[#d8b165] hover:bg-[#b38b42] hover:text-[#120d0a] cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Log for Approval
          </button>
        </div>
      </LukuluGlassCard>
    </div>
  );
};

export const ConsolidatedProHqPanel: React.FC = () => {
  const { addApproval, addTask, notify, setRoute } = useLukulu();
  const { setActiveTab: setWorkspaceTab, setGmailPrefill } = useWorkspace();
  const { isInstallable, isInstalled, isEmbedded, install } = usePWAInstall();

  const firstTrack = CONSOLIDATED_CATALOG_464[0];
  const [hqState, setHqState] = useState<ConsolidatedHqPersistedState>(() =>
    loadConsolidatedHqState(firstTrack)
  );
  const [activeTab, setActiveTab] = useState<HqTabKey>('Overview');

  // Signature pad canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  // Table search / filter / pagination state
  const [trackSearch, setTrackSearch] = useState('');
  const [genreFilter, setGenreFilter] = useState('ALL');
  const [trackPage, setTrackPage] = useState(0);
  const PAGE_SIZE = 25;

  // Calendar state
  const initialMonth = (hqState.startDate || new Date().toISOString().slice(0, 10)).slice(0, 7);
  const [calMonth, setCalMonth] = useState(initialMonth);
  const [selectedDay, setSelectedDay] = useState<string>(hqState.startDate || new Date().toISOString().slice(0, 10));
  const [onlySignedCal, setOnlySignedCal] = useState(false);

  // Scheduler queue search
  const [queueFilterBody, setQueueFilterBody] = useState<string>('ALL');
  const [queueSearch, setQueueSearch] = useState('');
  const [queuePage, setQueuePage] = useState(0);

  // Persist every meaningful state change to localStorage
  useEffect(() => {
    saveConsolidatedHqState(hqState);
  }, [hqState]);

  // Draw persisted signature image onto canvas when viewing SAMRO Deed
  useEffect(() => {
    if (activeTab !== 'SAMRO Deed') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (hqState.signature.dataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = hqState.signature.dataUrl;
    }
  }, [activeTab, hqState.signature.dataUrl]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    ctx.strokeStyle = '#f4eae0';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    setHqState((prev) => ({
      ...prev,
      signature: {
        ...prev.signature,
        dataUrl,
        isSigned: true,
        signedAtIso: new Date().toISOString(),
      },
      schedule: prev.schedule.map((it) =>
        it.status === 'QUEUED' ? { ...it, status: 'SIGNED' } : it
      ),
    }));
  };

  const handleClearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHqState((prev) => ({
      ...prev,
      signature: {
        ...prev.signature,
        dataUrl: null,
        isSigned: false,
        signedAtIso: null,
      },
    }));
    notify('Signature pad cleared.', 'info');
  };

  const handleApplyTypedSignature = (styleIndexOverride?: 0 | 1 | 2) => {
    const styleIdx = styleIndexOverride ?? hqState.signature.styleIndex;
    const name = hqState.signature.typed.trim() || hqState.deed.fullName.trim();
    if (!name) {
      notify('Enter a signer name first.', 'error');
      return;
    }
    const dataUrl = renderTypedSignatureDataUrl(name, styleIdx);
    if (!dataUrl) {
      notify('Could not render signature image.', 'error');
      return;
    }
    setHqState((prev) => ({
      ...prev,
      signature: {
        ...prev.signature,
        typed: name,
        styleIndex: styleIdx,
        dataUrl,
        isSigned: true,
        signedAtIso: new Date().toISOString(),
      },
      schedule: prev.schedule.map((it) =>
        it.status === 'QUEUED' ? { ...it, status: 'SIGNED' } : it
      ),
    }));
    notify(`Applied ${SIGNATURE_STYLES[styleIdx].label} signature across all PRO forms.`, 'success');
  };

  const handleDownloadSignaturePng = () => {
    if (!hqState.signature.dataUrl) {
      notify('Sign or generate a signature first.', 'error');
      return;
    }
    const a = document.createElement('a');
    a.href = hqState.signature.dataUrl;
    a.download = `lukulu-signature-${new Date().toISOString().slice(0, 10)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    notify('Signature PNG downloaded.', 'success');
  };

  const handleSelectCatalogTrack = useCallback((track: ConsolidatedTrack) => {
    setHqState((prev) => ({
      ...prev,
      work: {
        ...prev.work,
        trackId: track.id,
        title: track.title,
        performingArtist: track.artist || 'Dj Nastor',
        instrumentation: track.genre ? `Electronic / ${track.genre}` : prev.work.instrumentation,
      },
    }));
    notify(`Loaded "${track.title}" into PRO work forms.`, 'success');
  }, [notify]);

  const handleDraftInGmail = useCallback(
    (to: string, bodyKey: ProBodyKey) => {
      const body = buildSubmissionEmailBody({
        body: bodyKey,
        deed: hqState.deed,
        work: hqState.work,
        isSigned: hqState.signature.isSigned,
        trackCount: CONSOLIDATED_CATALOG_464.length,
      });
      setGmailPrefill({
        to,
        subject: `Lukulu Recordings — ${bodyKey}: ${hqState.work.title}`,
        body,
      });
      setWorkspaceTab('GMAIL');
      setRoute('GoogleWorkspace');
      notify(`Draft opened in Gmail Workspace for ${bodyKey}.`, 'success');
    },
    [hqState.deed, hqState.work, hqState.signature.isSigned, setGmailPrefill, setWorkspaceTab, setRoute, notify]
  );

  const handleLogApproval = useCallback(
    async (bodyKey: ProBodyKey) => {
      await addApproval({
        title: `${bodyKey}: ${hqState.work.title} (${hqState.signature.isSigned ? 'SIGNED' : 'Pending Sign'})`,
        area: 'Rights',
        owner: hqState.deed.fullName || 'DJ Nastor',
        dueDate: hqState.startDate || new Date().toISOString().slice(0, 10),
        status: 'Pending',
      });
    },
    [addApproval, hqState.work.title, hqState.signature.isSigned, hqState.deed.fullName, hqState.startDate]
  );

  const handleGenerateSchedule = () => {
    const items = generateBatchSchedule({
      tracks: CONSOLIDATED_CATALOG_464,
      paceMode: hqState.paceMode,
      customRate: hqState.customRate,
      startDate: hqState.startDate,
      endDate: hqState.endDate,
      enabledBodies: hqState.enabledBodies,
      isSigned: hqState.signature.isSigned,
    });
    if (items.length === 0) {
      notify('Check start and end dates before generating the schedule.', 'error');
      return;
    }
    setHqState((prev) => ({ ...prev, schedule: items }));
    setCalMonth(items[0].date.slice(0, 7));
    setSelectedDay(items[0].date);
    setQueuePage(0);
    notify(`Generated ${items.length} scheduled submissions (${hqState.paceMode} pace).`, 'success');
  };

  const handleExportScheduleCsv = () => {
    if (hqState.schedule.length === 0) {
      notify('Generate a submission schedule first.', 'error');
      return;
    }
    downloadTextFile(
      buildScheduleCsv(hqState.schedule),
      `lukulu-pro-schedule-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8'
    );
    notify(`Exported ${hqState.schedule.length} queued items to CSV.`, 'success');
  };

  const handleExportFullIcs = () => {
    if (hqState.schedule.length === 0) {
      notify('Generate a submission schedule first.', 'error');
      return;
    }
    downloadTextFile(
      buildFullScheduleIcs(hqState.schedule),
      `lukulu-pro-schedule-full-${new Date().toISOString().slice(0, 10)}.ics`,
      'text/calendar;charset=utf-8'
    );
    notify(`Exported ALL ${hqState.schedule.length} scheduled events to .ics calendar.`, 'success');
  };

  const handleExportFullSampraCsv = () => {
    downloadTextFile(
      buildFullSampraCsv(CONSOLIDATED_CATALOG_464),
      `lukulu-sampra-464-catalog-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8'
    );
    notify(`Exported all ${CONSOLIDATED_CATALOG_464.length} deduplicated tracks for SAMPRA.`, 'success');
  };

  const handlePushTodayBatchToTasks = async () => {
    const today = new Date().toISOString().slice(0, 10);
    const todayItems = hqState.schedule.filter((it) => it.date === today);
    const batch = (todayItems.length > 0 ? todayItems : hqState.schedule).slice(0, 10);
    if (batch.length === 0) {
      notify('Generate a submission schedule first.', 'error');
      return;
    }
    for (const item of batch) {
      await addTask({
        title: `[${item.body}] ${item.title}`,
        date: item.date,
        status: 'Open',
        owner: hqState.deed.fullName || 'DJ Nastor',
        source: 'consolidated-pro-hq',
        notes: `ISRC: ${item.isrc || 'N/A'} • ${item.share} • ${item.status}`,
        trackId: item.trackId,
        organization: item.body,
        generated: true,
      });
    }
    notify(`Queued ${batch.length} PRO submission tasks into your Workspace Tasks.`, 'success');
  };

  const toggleBody = (key: ProBodyKey) => {
    setHqState((prev) => {
      const exists = prev.enabledBodies.includes(key);
      if (exists && prev.enabledBodies.length === 1) return prev;
      return {
        ...prev,
        enabledBodies: exists
          ? prev.enabledBodies.filter((b) => b !== key)
          : [...prev.enabledBodies, key],
      };
    });
  };

  const workShareSum = (Number(hqState.work.share1) || 0) + (Number(hqState.work.share2) || 0);
  const workShareValid = workShareSum === 100;

  // Filtered 464-track catalog
  const genres = useMemo(() => {
    const set = new Set<string>();
    for (const t of CONSOLIDATED_CATALOG_464) {
      set.add(t.genre || 'Unclassified');
    }
    return ['ALL', ...Array.from(set).sort()];
  }, []);

  const filteredCatalog = useMemo(() => {
    const q = trackSearch.trim().toLowerCase();
    return CONSOLIDATED_CATALOG_464.filter((t) => {
      const g = t.genre || 'Unclassified';
      if (genreFilter !== 'ALL' && g !== genreFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.isrc.toLowerCase().includes(q) ||
        t.upc.toLowerCase().includes(q)
      );
    });
  }, [trackSearch, genreFilter]);

  const totalCatalogPages = Math.max(1, Math.ceil(filteredCatalog.length / PAGE_SIZE));
  const pagedCatalog = filteredCatalog.slice(trackPage * PAGE_SIZE, (trackPage + 1) * PAGE_SIZE);

  // Filtered schedule queue
  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return hqState.schedule.filter((it) => {
      if (queueFilterBody !== 'ALL' && it.body !== queueFilterBody) return false;
      if (!q) return true;
      return (
        it.title.toLowerCase().includes(q) ||
        it.artist.toLowerCase().includes(q) ||
        it.isrc.toLowerCase().includes(q) ||
        it.date.includes(q)
      );
    });
  }, [hqState.schedule, queueFilterBody, queueSearch]);

  const totalQueuePages = Math.max(1, Math.ceil(filteredQueue.length / PAGE_SIZE));
  const pagedQueue = filteredQueue.slice(queuePage * PAGE_SIZE, (queuePage + 1) * PAGE_SIZE);

  // Calendar map
  const calendarByDay = useMemo(() => {
    const map = new Map<string, typeof hqState.schedule>();
    for (const it of hqState.schedule) {
      if (onlySignedCal && it.status !== 'SIGNED') continue;
      const arr = map.get(it.date) ?? [];
      arr.push(it);
      map.set(it.date, arr);
    }
    return map;
  }, [hqState.schedule, onlySignedCal]);

  const monthCells = useMemo(() => getMonthGridDays(calMonth), [calMonth]);
  const selectedDayItems = calendarByDay.get(selectedDay) ?? [];

  const dailyPacePreview =
    hqState.paceMode === 'aggressive' ? 93 : hqState.paceMode === 'steady' ? 37 : hqState.customRate;

  const daysEstimate = Math.max(1, Math.ceil(CONSOLIDATED_CATALOG_464.length / Math.max(1, dailyPacePreview)));

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <LukuluGlassCard hero borderAccent="border-[#c87a32]/40">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8863c]">
              Lukulu Recordings • Consolidated Rights HQ
            </div>
            <h1 className="mt-0.5 font-display text-xl font-bold text-[#f4eae0]">
              PRO Submissions &amp; 464-Track Master Backlog
            </h1>
            <p className="mt-0.5 text-xs text-[#cbb8a4]">
              Deduplicated from {CONSOLIDATED_CATALOG_STATS.original_total.toLocaleString()} source rows • Auto-saved locally on this device
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusPill
              text={`${CONSOLIDATED_CATALOG_STATS.unique_isrc} Unique ISRCs`}
              tone="gold"
            />
            <StatusPill
              text={hqState.signature.isSigned ? 'SIGNED' : 'Unsigned'}
              tone={hqState.signature.isSigned ? 'green' : 'amber'}
            />
            <StatusPill
              text={`${hqState.schedule.length} Queued`}
              tone={hqState.schedule.length > 0 ? 'lime' : 'muted'}
            />
          </div>
        </div>

        {/* Sub-tab Strip */}
        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
          {HQ_TABS.map((tab) => (
            <SelectablePill
              key={tab}
              label={tab}
              selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
            />
          ))}
        </div>
      </LukuluGlassCard>

      {/* OVERVIEW */}
      {activeTab === 'Overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Unique ISRCs', value: CONSOLIDATED_CATALOG_STATS.unique_isrc.toLocaleString(), sub: `${CONSOLIDATED_CATALOG_STATS.duplicates_removed} duplicates merged` },
              { label: 'Total PRO Actions', value: (CONSOLIDATED_CATALOG_STATS.unique_isrc * 3 + 2).toLocaleString(), sub: 'SAMRO • CAPASSO • SAMPRA' },
              { label: 'Steady / Aggressive', value: '37 / 93', sub: 'submissions per day' },
              { label: 'Data Completeness', value: `${CONSOLIDATED_CATALOG_STATS.missing_upc_after_merge} missing UPC`, sub: `${CONSOLIDATED_CATALOG_STATS.missing_genre_after_merge} genre • ${CONSOLIDATED_CATALOG_STATS.missing_date_after_merge} date` },
            ].map((kpi) => (
              <LukuluGlassCard key={kpi.label} className="!p-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#b5a699]">
                  {kpi.label}
                </div>
                <div className="mt-1 font-display text-lg font-bold text-[#f4eae0]">{kpi.value}</div>
                <div className="mt-0.5 text-[10px] text-[#cbb8a4]">{kpi.sub}</div>
              </LukuluGlassCard>
            ))}
          </div>

          {/* Install & Local Desktop Run Strip */}
          <LukuluGlassCard borderAccent="border-[#b38b42]/40">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#d8b165]">
                  <MonitorSmartphone className="h-3.5 w-3.5" /> Install &amp; Run Locally on Your Machine
                </div>
                <p className="mt-1 text-xs text-[#cbb8a4]">
                  {isInstalled
                    ? 'Lukulu Recordings HQ is installed as a standalone app on this device and works offline with persisted catalog & signature data.'
                    : isEmbedded
                      ? 'Open the app URL in its own Chrome or Edge tab, then click the address bar Install icon to install it as a standalone desktop app.'
                      : 'Install directly as a standalone Windows/Mac desktop app with offline caching and local persistence — no installer .exe needed.'}
                </p>
                <div className="mt-2 font-mono text-[10px] text-[#b5a699]">
                  Run from source locally: <span className="text-[#f4eae0]">npm install &amp;&amp; npm run dev</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {isInstallable && (
                  <button
                    type="button"
                    onClick={() => install()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#e8863c] px-3.5 py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Install Desktop App
                  </button>
                )}
                <a
                  href={STANDALONE_HTML_URL}
                  download="Lukulu-Consolidated-Final-Hq.html"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#463327] bg-[#221914] px-3.5 py-2 text-xs font-semibold text-[#f4eae0] hover:border-[#d8b165]"
                >
                  <Download className="h-3.5 w-3.5 text-[#d8b165]" /> Download Attached HTML
                </a>
              </div>
            </div>
          </LukuluGlassCard>

          {/* Email Routing Table (Downtown Strictly Isolated) */}
          <LukuluGlassCard>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#f4eae0]">
                  PRO Routing Table • Strict Isolation Enforced
                </h2>
                <p className="text-[11px] text-[#cbb8a4]">
                  Publishing desk contact details are strictly isolated inside the Sheer Downtown tab only.
                </p>
              </div>
              <StatusPill text={DEFAULT_SPLIT_LABEL} tone="gold" />
            </div>

            <div className="mt-3 overflow-x-auto rounded-xl border border-[#2e221b]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#211813] text-[10px] uppercase tracking-wider text-[#b5a699]">
                  <tr>
                    <th className="px-3 py-2.5">Body</th>
                    <th className="px-3 py-2.5">Routing Email</th>
                    <th className="px-3 py-2.5">CC</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2e221b] bg-[#120d0a]">
                  {PRO_BODIES.map((b) => (
                    <tr key={b.key}>
                      <td className="px-3 py-2.5 font-semibold text-[#f4eae0]">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: b.dotColor }}
                          />
                          {b.key}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#cbb8a4]">
                        {b.isolated ? 'Isolated in Sheer Downtown tab' : b.toEmail}
                      </td>
                      <td className="px-3 py-2.5 text-[#b5a699]">{b.cc}</td>
                      <td className="px-3 py-2.5">
                        <StatusPill
                          text={hqState.signature.isSigned ? 'SIGNED' : 'READY'}
                          tone={hqState.signature.isSigned ? 'green' : 'muted'}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setActiveTab(b.key)}
                          className="rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1 text-[10px] font-semibold text-[#e8863c] hover:border-[#e8863c] cursor-pointer"
                        >
                          Open Tab
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </LukuluGlassCard>

          {/* Breakdown: Genres & Top Artists */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <LukuluGlassCard>
              <h3 className="font-display text-sm font-bold text-[#f4eae0]">Catalog by Genre (Top 8)</h3>
              <div className="mt-3 space-y-2">
                {CONSOLIDATED_CATALOG_STATS.by_genre.slice(0, 8).map(([genre, count]) => {
                  const pct = Math.max(2, Math.round((count / CONSOLIDATED_CATALOG_STATS.unique_isrc) * 100));
                  return (
                    <div key={genre || 'unclassified'}>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#f4eae0]">{genre || 'Unclassified'}</span>
                        <span className="font-mono text-[#cbb8a4]">{count}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#2e221b]">
                        <div className="h-full rounded-full bg-[#e8863c]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </LukuluGlassCard>

            <LukuluGlassCard>
              <h3 className="font-display text-sm font-bold text-[#f4eae0]">Top Credited Artists (Top 8)</h3>
              <div className="mt-3 space-y-2">
                {CONSOLIDATED_CATALOG_STATS.top_artists.slice(0, 8).map(([artist, count]) => {
                  const pct = Math.max(2, Math.round((count / CONSOLIDATED_CATALOG_STATS.unique_isrc) * 100));
                  return (
                    <div key={artist}>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#f4eae0]">{artist}</span>
                        <span className="font-mono text-[#d8b165]">{count}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#2e221b]">
                        <div className="h-full rounded-full bg-[#d8b165]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </LukuluGlassCard>
          </div>
        </div>
      )}

      {/* SAMRO DEED + SIGNATURE PAD */}
      {activeTab === 'SAMRO Deed' && (
        <div className="space-y-4">
          <LukuluGlassCard hero>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#f4eae0]">
                  SAMRO Deed of Assignment
                </h2>
                <p className="text-[11px] text-[#cbb8a4]">
                  To: <span className="font-mono text-[#f4eae0]">customerservices@samro.org.za</span> • Signature persists across sessions
                </p>
              </div>
              <StatusPill
                text={hqState.signature.isSigned ? 'SIGNED' : 'SIGNATURE REQUIRED'}
                tone={hqState.signature.isSigned ? 'green' : 'coral'}
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { label: 'Assignor (Publisher / Label)', key: 'assignor' as const },
                { label: 'Full Legal Name', key: 'fullName' as const },
                { label: 'Company / Registration #', key: 'companyReg' as const },
                { label: 'Assignee', key: 'assignee' as const },
              ].map((field) => (
                <label key={field.key} className="block text-[11px] text-[#cbb8a4]">
                  {field.label}
                  <input
                    value={hqState.deed[field.key]}
                    onChange={(e) =>
                      setHqState((prev) => ({
                        ...prev,
                        deed: { ...prev.deed, [field.key]: e.target.value },
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
                  />
                </label>
              ))}
              <label className="block text-[11px] text-[#cbb8a4] sm:col-span-2">
                Place of Execution
                <input
                  value={hqState.deed.place}
                  onChange={(e) =>
                    setHqState((prev) => ({
                      ...prev,
                      deed: { ...prev.deed, place: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
                />
              </label>
            </div>

            {/* Scrollable Legal Clauses */}
            <div className="mt-4">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#b5a699]">
                Legal Clauses 1–4 • Scrollable Reference
              </div>
              <div className="h-[190px] overflow-y-auto rounded-xl border border-[#2e221b] bg-[#120d0a] p-3.5 text-xs leading-relaxed text-[#cbb8a4]">
                {SAMRO_LEGAL_CLAUSES.map((clause) => (
                  <div key={clause.title} className="mb-3 last:mb-0">
                    <div className="font-semibold text-[#f4eae0]">{clause.title}</div>
                    <p className="mt-0.5">{clause.body}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Signature Pad (Freehand + Typed + 3 Auto-Generate Script Styles) */}
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#d8b165]">
                    <PenTool className="h-3.5 w-3.5" /> Freehand Signature Pad
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleClearSignature}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2 py-1 text-[10px] text-[#cbb8a4] hover:text-[#f4eae0] cursor-pointer"
                    >
                      <Eraser className="h-3 w-3" /> Clear
                    </button>
                    {hqState.signature.dataUrl && (
                      <button
                        type="button"
                        onClick={handleDownloadSignaturePng}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2 py-1 text-[10px] text-[#d8b165] hover:border-[#d8b165] cursor-pointer"
                      >
                        <Download className="h-3 w-3" /> PNG
                      </button>
                    )}
                  </div>
                </div>
                <div className="relative overflow-hidden rounded-xl border border-[#b38b42]/50 bg-[#120d0a]">
                  <canvas
                    ref={canvasRef}
                    width={480}
                    height={160}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                    className="h-[156px] w-full touch-none cursor-crosshair"
                  />
                  {!hqState.signature.dataUrl && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-[#826f5e]">
                      Sign with mouse or touch, or auto-generate →
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3">
                <div>
                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#d8b165]">
                    Typed / Auto-Generate Signature
                  </div>
                  <input
                    value={hqState.signature.typed}
                    onChange={(e) =>
                      setHqState((prev) => ({
                        ...prev,
                        signature: { ...prev.signature, typed: e.target.value },
                      }))
                    }
                    placeholder="Full legal signer name"
                    className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {SIGNATURE_STYLES.map((st) => (
                      <SelectablePill
                        key={st.id}
                        label={st.label}
                        selected={hqState.signature.styleIndex === st.id}
                        onClick={() => handleApplyTypedSignature(st.id)}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyTypedSignature()}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#e8863c]/50 bg-[#e8863c]/15 px-3 py-2 text-xs font-bold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Apply Signature to All Forms
                  </button>
                </div>

                {hqState.signature.isSigned && (
                  <div className="rounded-xl border border-[#4ade80]/40 bg-[#4ade80]/10 px-3 py-2 text-[11px] text-[#4ade80]">
                    <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />
                    Authorized signature saved locally
                    {hqState.signature.signedAtIso
                      ? ` (${hqState.signature.signedAtIso.slice(0, 10)})`
                      : ''}
                    .
                  </div>
                )}
              </div>
            </div>

            <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#2e221b] bg-[#120d0a] p-3 text-xs text-[#cbb8a4] cursor-pointer">
              <input
                type="checkbox"
                checked={hqState.deed.declaration}
                onChange={(e) =>
                  setHqState((prev) => ({
                    ...prev,
                    deed: { ...prev.deed, declaration: e.target.checked },
                  }))
                }
                className="mt-0.5 accent-[#e8863c]"
              />
              <span>
                I confirm Assignor is <strong className="text-[#f4eae0]">{hqState.deed.assignor}</strong>, Assignee is <strong className="text-[#f4eae0]">{hqState.deed.assignee}</strong>, Place is <strong className="text-[#f4eae0]">{hqState.deed.place}</strong>, legal clauses are understood, and signature is authentic.
              </span>
            </label>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!hqState.signature.isSigned || !hqState.deed.declaration}
                onClick={() => handleDraftInGmail('customerservices@samro.org.za', 'SAMRO Deed')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#e8863c] px-4 py-2.5 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] disabled:opacity-40 cursor-pointer"
              >
                <Mail className="h-3.5 w-3.5" /> Draft Signed Deed in Gmail
              </button>
              <button
                type="button"
                disabled={!hqState.signature.isSigned}
                onClick={() => handleLogApproval('SAMRO Deed')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#b38b42]/50 bg-[#b38b42]/15 px-4 py-2.5 text-xs font-bold text-[#d8b165] hover:bg-[#b38b42] hover:text-[#120d0a] disabled:opacity-40 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Log Approval
              </button>
            </div>
          </LukuluGlassCard>
        </div>
      )}

      {/* SAMRO WORK */}
      {activeTab === 'SAMRO Work' && (
        <div className="space-y-4">
          <LukuluGlassCard hero>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#f4eae0]">
                  SAMRO Notification of Work
                </h2>
                <p className="text-[11px] text-[#cbb8a4]">
                  To: <span className="font-mono text-[#f4eae0]">customerservices@samro.org.za</span> • Phushi Plan Music 50% AUTO default
                </p>
              </div>
              <StatusPill
                text={`Total ${workShareSum}%`}
                tone={workShareValid ? 'green' : 'coral'}
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block text-[11px] text-[#cbb8a4]">
                Quick Load From 464 Catalog
                <select
                  value={hqState.work.trackId}
                  onChange={(e) => {
                    const tr = CONSOLIDATED_CATALOG_464.find((t) => t.id === e.target.value);
                    if (tr) handleSelectCatalogTrack(tr);
                  }}
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
                >
                  {CONSOLIDATED_CATALOG_464.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} — {t.isrc}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-[11px] text-[#cbb8a4]">
                Work Title
                <input
                  value={hqState.work.title}
                  onChange={(e) =>
                    setHqState((prev) => ({ ...prev, work: { ...prev.work, title: e.target.value } }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                />
              </label>
              <label className="block text-[11px] text-[#cbb8a4]">
                Performing Artist
                <input
                  value={hqState.work.performingArtist}
                  onChange={(e) =>
                    setHqState((prev) => ({
                      ...prev,
                      work: { ...prev.work, performingArtist: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                />
              </label>
              <label className="block text-[11px] text-[#cbb8a4]">
                Alternative Title
                <input
                  value={hqState.work.altTitle}
                  onChange={(e) =>
                    setHqState((prev) => ({ ...prev, work: { ...prev.work, altTitle: e.target.value } }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                />
              </label>
              <label className="block text-[11px] text-[#cbb8a4]">
                Duration
                <input
                  value={hqState.work.duration}
                  onChange={(e) =>
                    setHqState((prev) => ({ ...prev, work: { ...prev.work, duration: e.target.value } }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                />
              </label>
              <label className="block text-[11px] text-[#cbb8a4]">
                ISWC
                <input
                  value={hqState.work.iswc}
                  onChange={(e) =>
                    setHqState((prev) => ({ ...prev, work: { ...prev.work, iswc: e.target.value } }))
                  }
                  placeholder="T-000.000.000-0"
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs font-mono text-[#f4eae0]"
                />
              </label>
              <label className="block text-[11px] text-[#cbb8a4]">
                Record Company
                <input
                  value={hqState.work.recordCompany}
                  onChange={(e) =>
                    setHqState((prev) => ({
                      ...prev,
                      work: { ...prev.work, recordCompany: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                />
              </label>
              <label className="block text-[11px] text-[#cbb8a4]">
                Instrumentation / Style
                <input
                  value={hqState.work.instrumentation}
                  onChange={(e) =>
                    setHqState((prev) => ({
                      ...prev,
                      work: { ...prev.work, instrumentation: e.target.value },
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                />
              </label>
              <label className="block text-[11px] text-[#cbb8a4]">
                Work Type
                <input
                  value={hqState.work.isType}
                  onChange={(e) =>
                    setHqState((prev) => ({ ...prev, work: { ...prev.work, isType: e.target.value } }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                />
              </label>
            </div>

            {/* 50/50 Auto Rights Holders */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#d8b165]">
                  Rights Holder 1 (Composer / Author)
                </div>
                <input
                  value={hqState.work.rightsHolder1}
                  onChange={(e) =>
                    setHqState((prev) => ({
                      ...prev,
                      work: { ...prev.work, rightsHolder1: e.target.value },
                    }))
                  }
                  className="mt-2 w-full rounded-lg border border-[#2e221b] bg-[#18120e] px-2.5 py-1.5 text-xs text-[#f4eae0]"
                />
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <input
                    value={hqState.work.ipi1}
                    onChange={(e) =>
                      setHqState((prev) => ({ ...prev, work: { ...prev.work, ipi1: e.target.value } }))
                    }
                    placeholder="IPI #"
                    className="col-span-2 rounded-lg border border-[#2e221b] bg-[#18120e] px-2.5 py-1.5 text-[11px] font-mono text-[#f4eae0]"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={hqState.work.share1}
                    onChange={(e) =>
                      setHqState((prev) => ({
                        ...prev,
                        work: { ...prev.work, share1: Number(e.target.value) || 0 },
                      }))
                    }
                    className="rounded-lg border border-[#2e221b] bg-[#18120e] px-2 py-1.5 text-center text-xs text-[#f4eae0]"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#b38b42]/40 bg-[#120d0a] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#e8863c]">
                    Rights Holder 2 (Publisher AUTO)
                  </span>
                  <StatusPill text="50% DEFAULT" tone="gold" />
                </div>
                <input
                  value={hqState.work.rightsHolder2}
                  onChange={(e) =>
                    setHqState((prev) => ({
                      ...prev,
                      work: { ...prev.work, rightsHolder2: e.target.value },
                    }))
                  }
                  className="mt-2 w-full rounded-lg border border-[#2e221b] bg-[#18120e] px-2.5 py-1.5 text-xs text-[#f4eae0]"
                />
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <input
                    value={hqState.work.ipi2}
                    onChange={(e) =>
                      setHqState((prev) => ({ ...prev, work: { ...prev.work, ipi2: e.target.value } }))
                    }
                    placeholder="IPI #"
                    className="col-span-2 rounded-lg border border-[#2e221b] bg-[#18120e] px-2.5 py-1.5 text-[11px] font-mono text-[#f4eae0]"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={hqState.work.share2}
                    onChange={(e) =>
                      setHqState((prev) => ({
                        ...prev,
                        work: { ...prev.work, share2: Number(e.target.value) || 0 },
                      }))
                    }
                    className="rounded-lg border border-[#2e221b] bg-[#18120e] px-2 py-1.5 text-center text-xs text-[#f4eae0]"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!workShareValid}
                onClick={() => handleDraftInGmail('customerservices@samro.org.za', 'SAMRO Work')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#e8863c] px-4 py-2.5 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] disabled:opacity-40 cursor-pointer"
              >
                <Mail className="h-3.5 w-3.5" /> Draft Work Notification in Gmail
              </button>
              <button
                type="button"
                onClick={() => handleLogApproval('SAMRO Work')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#b38b42]/50 bg-[#b38b42]/15 px-4 py-2.5 text-xs font-bold text-[#d8b165] hover:bg-[#b38b42] hover:text-[#120d0a] cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Log Approval
              </button>
            </div>
          </LukuluGlassCard>
        </div>
      )}

      {/* CAPASSO */}
      {activeTab === 'CAPASSO' && (
        <LukuluGlassCard hero>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f4eae0]">
                CAPASSO Mechanical Rights Notification
              </h2>
              <p className="text-[11px] text-[#cbb8a4]">
                To: <span className="font-mono text-[#f4eae0]">notifications@capasso.co.za</span> • {CONSOLIDATED_CATALOG_464.length} deduplicated works ready
              </p>
            </div>
            <StatusPill
              text={hqState.signature.isSigned ? 'SIGNED' : 'READY'}
              tone={hqState.signature.isSigned ? 'green' : 'amber'}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Lead Work</div>
              <div className="mt-1 text-xs font-bold text-[#f4eae0]">{hqState.work.title}</div>
              <div className="text-[10px] text-[#cbb8a4]">{hqState.work.performingArtist}</div>
            </div>
            <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Publisher Split</div>
              <div className="mt-1 text-xs font-bold text-[#d8b165]">{DEFAULT_SPLIT_LABEL}</div>
              <div className="text-[10px] text-[#cbb8a4]">
                {hqState.work.rightsHolder1} {hqState.work.share1}% / {hqState.work.rightsHolder2} {hqState.work.share2}%
              </div>
            </div>
            <div className="rounded-xl border border-[#2e221b] bg-[#120d0a] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#b5a699]">Batch Export</div>
              <div className="mt-1 text-xs font-bold text-[#f4eae0]">{CONSOLIDATED_CATALOG_464.length} Tracks</div>
              <div className="text-[10px] text-[#cbb8a4]">Attach CSV to Gmail notification</div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleDraftInGmail('notifications@capasso.co.za', 'CAPASSO')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#e8863c] px-4 py-2.5 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
            >
              <Mail className="h-3.5 w-3.5" /> Draft CAPASSO Email in Gmail
            </button>
            <button
              type="button"
              onClick={handleExportFullSampraCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#463327] bg-[#221914] px-4 py-2.5 text-xs font-semibold text-[#f4eae0] hover:border-[#4ade80] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#4ade80]" /> Export 464-Track CSV
            </button>
            <button
              type="button"
              onClick={() => handleLogApproval('CAPASSO')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#b38b42]/50 bg-[#b38b42]/15 px-4 py-2.5 text-xs font-bold text-[#d8b165] hover:bg-[#b38b42] hover:text-[#120d0a] cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Log Approval
            </button>
          </div>
        </LukuluGlassCard>
      )}

      {/* SAMPRA FULL 464 TABLE */}
      {activeTab === 'SAMPRA' && (
        <LukuluGlassCard hero>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#f4eae0]">
                SAMPRA Needletime Master Sheet (All {CONSOLIDATED_CATALOG_464.length} Tracks)
              </h2>
              <p className="text-[11px] text-[#cbb8a4]">
                To: <span className="font-mono text-[#f4eae0]">info@sampra.org.za</span> • Search, filter &amp; click any track to load into SAMRO Work
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportFullSampraCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#463327] bg-[#221914] px-3 py-2 text-xs font-semibold text-[#f4eae0] hover:border-[#7aa8ff] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#7aa8ff]" /> Export All 464 CSV
              </button>
              <button
                type="button"
                onClick={() => handleDraftInGmail('info@sampra.org.za', 'SAMPRA')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#e8863c] px-3 py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
              >
                <Mail className="h-3.5 w-3.5" /> Draft in Gmail
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#826f5e]" />
              <input
                value={trackSearch}
                onChange={(e) => {
                  setTrackSearch(e.target.value);
                  setTrackPage(0);
                }}
                placeholder="Search title, artist, ISRC, or UPC..."
                className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] py-2 pl-9 pr-3 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
              />
            </div>
            <select
              value={genreFilter}
              onChange={(e) => {
                setGenreFilter(e.target.value);
                setTrackPage(0);
              }}
              className="rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
            >
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g === 'ALL' ? 'All Genres' : g}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 overflow-x-auto rounded-xl border border-[#2e221b]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#211813] text-[10px] uppercase tracking-wider text-[#b5a699]">
                <tr>
                  <th className="px-3 py-2.5">Track</th>
                  <th className="px-3 py-2.5">Artist</th>
                  <th className="px-3 py-2.5">ISRC</th>
                  <th className="px-3 py-2.5">UPC</th>
                  <th className="px-3 py-2.5">Genre</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5 text-right">Use</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2e221b] bg-[#120d0a]">
                {pagedCatalog.map((t) => (
                  <tr key={t.id} className="hover:bg-[#1a130f]">
                    <td className="px-3 py-2 font-medium text-[#f4eae0]">{t.title}</td>
                    <td className="px-3 py-2 text-[#cbb8a4]">{t.artist}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-[#e8863c]">{t.isrc}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-[#b5a699]">{t.upc}</td>
                    <td className="px-3 py-2 text-[#cbb8a4]">{t.genre || 'Unclassified'}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-[#b5a699]">{t.date || '—'}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectCatalogTrack(t);
                          setActiveTab('SAMRO Work');
                        }}
                        className="rounded-lg border border-[#463327] bg-[#221914] px-2 py-1 text-[10px] font-semibold text-[#d8b165] hover:border-[#d8b165] cursor-pointer"
                      >
                        Load
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#cbb8a4]">
            <span>
              Showing {filteredCatalog.length === 0 ? 0 : trackPage * PAGE_SIZE + 1}–
              {Math.min((trackPage + 1) * PAGE_SIZE, filteredCatalog.length)} of {filteredCatalog.length} tracks
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={trackPage === 0}
                onClick={() => setTrackPage((p) => Math.max(0, p - 1))}
                className="rounded-lg border border-[#2e221b] bg-[#221914] px-2.5 py-1 disabled:opacity-35 cursor-pointer"
              >
                Prev
              </button>
              <span className="px-2 font-mono">
                {trackPage + 1} / {totalCatalogPages}
              </span>
              <button
                type="button"
                disabled={trackPage + 1 >= totalCatalogPages}
                onClick={() => setTrackPage((p) => Math.min(totalCatalogPages - 1, p + 1))}
                className="rounded-lg border border-[#2e221b] bg-[#221914] px-2.5 py-1 disabled:opacity-35 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </LukuluGlassCard>
      )}

      {/* SHEER DOWNTOWN — STRICTLY ISOLATED */}
      {activeTab === 'Sheer Downtown' && (
        <SheerDowntownTab
          state={hqState}
          catalogCount={CONSOLIDATED_CATALOG_464.length}
          onDraftEmail={handleDraftInGmail}
          onLogApproval={handleLogApproval}
        />
      )}

      {/* CALENDAR */}
      {activeTab === 'Calendar' && (
        <div className="space-y-4">
          <LukuluGlassCard hero>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-[#e8863c]" />
                <h2 className="font-display text-lg font-bold text-[#f4eae0]">
                  {monthLabel(calMonth)}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SelectablePill
                  label={onlySignedCal ? 'Signed Only: ON' : 'All Statuses'}
                  selected={onlySignedCal}
                  onClick={() => setOnlySignedCal((v) => !v)}
                />
                <button
                  type="button"
                  onClick={() => setCalMonth((m) => shiftMonth(m, -1))}
                  className="rounded-lg border border-[#2e221b] bg-[#221914] p-1.5 text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCalMonth((m) => shiftMonth(m, 1))}
                  className="rounded-lg border border-[#2e221b] bg-[#221914] p-1.5 text-[#f4eae0] hover:border-[#e8863c] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {hqState.schedule.length === 0 ? (
              <div className="mt-4 rounded-xl border border-[#2e221b] bg-[#120d0a] p-5 text-center text-xs text-[#cbb8a4]">
                No schedule generated yet. Open the <strong className="text-[#f4eae0]">Scheduler</strong> tab to populate all {CONSOLIDATED_CATALOG_464.length} tracks across your target dates.
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('Scheduler')}
                    className="rounded-xl bg-[#e8863c] px-4 py-2 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
                  >
                    Open Scheduler
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[#b5a699]">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="mt-1.5 grid grid-cols-7 gap-1.5">
                  {monthCells.map((dayIso, idx) => {
                    if (!dayIso) {
                      return <div key={`empty-${idx}`} className="h-16 rounded-lg bg-[#120d0a]/40" />;
                    }
                    const items = calendarByDay.get(dayIso) ?? [];
                    const uniqueColors = Array.from(
                      new Set(items.map((it) => getProBodyMeta(it.body).dotColor))
                    );
                    const isSelected = selectedDay === dayIso;
                    return (
                      <button
                        key={dayIso}
                        type="button"
                        onClick={() => setSelectedDay(dayIso)}
                        className={`flex h-16 flex-col items-start justify-between rounded-lg border p-1.5 text-left transition cursor-pointer ${
                          isSelected
                            ? 'border-[#e8863c] bg-[#e8863c]/15'
                            : 'border-[#2e221b] bg-[#120d0a] hover:border-[#b38b42]/60'
                        }`}
                      >
                        <span className="font-mono text-[10px] text-[#f4eae0]">
                          {Number(dayIso.slice(8, 10))}
                        </span>
                        {items.length > 0 && (
                          <div className="flex w-full items-center justify-between gap-1">
                            <div className="flex gap-0.5">
                              {uniqueColors.slice(0, 4).map((c) => (
                                <span
                                  key={c}
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: c }}
                                />
                              ))}
                            </div>
                            <span className="font-mono text-[9px] text-[#d8b165]">
                              {items.length}
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Day Drilldown */}
                <div className="mt-4 rounded-xl border border-[#2e221b] bg-[#120d0a] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#f4eae0]">
                      {selectedDay} • {selectedDayItems.length} scheduled submission{selectedDayItems.length === 1 ? '' : 's'}
                    </div>
                    <button
                      type="button"
                      onClick={handleExportFullIcs}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#463327] bg-[#221914] px-2.5 py-1 text-[10px] font-semibold text-[#d8b165] cursor-pointer"
                    >
                      <Download className="h-3 w-3" /> Export Full .ICS
                    </button>
                  </div>
                  {selectedDayItems.length === 0 ? (
                    <p className="mt-2 text-xs text-[#b5a699]">No items scheduled for this date.</p>
                  ) : (
                    <div className="mt-2 max-h-60 space-y-1.5 overflow-y-auto">
                      {selectedDayItems.map((it) => {
                        const meta = getProBodyMeta(it.body);
                        return (
                          <div
                            key={it.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2e221b] bg-[#18120e] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-[#f4eae0]">{it.title}</div>
                              <div className="truncate text-[10px] text-[#cbb8a4]">
                                {it.artist} • <span className="font-mono">{it.isrc}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <StatusPill text={meta.key} tone={meta.tone} />
                              <StatusPill
                                text={it.status}
                                tone={it.status === 'SIGNED' ? 'green' : 'muted'}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </LukuluGlassCard>
        </div>
      )}

      {/* SCHEDULER */}
      {activeTab === 'Scheduler' && (
        <div className="space-y-4">
          <LukuluGlassCard hero>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#f4eae0]">
                  Batch Submission Scheduler &amp; Export
                </h2>
                <p className="text-[11px] text-[#cbb8a4]">
                  Est. {daysEstimate} days at {dailyPacePreview}/day to clear all {CONSOLIDATED_CATALOG_464.length} unique-ISRC tracks
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleApplyTypedSignature()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#b38b42]/50 bg-[#b38b42]/15 px-3 py-1.5 text-[11px] font-bold text-[#d8b165] hover:bg-[#b38b42] hover:text-[#120d0a] cursor-pointer"
                >
                  <FileSignature className="h-3.5 w-3.5" /> Auto-Sign All
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#b5a699]">
                    Submission Pace
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <SelectablePill
                      label="Steady (37/day)"
                      selected={hqState.paceMode === 'steady'}
                      onClick={() => setHqState((prev) => ({ ...prev, paceMode: 'steady' }))}
                    />
                    <SelectablePill
                      label="Aggressive (93/day)"
                      selected={hqState.paceMode === 'aggressive'}
                      onClick={() => setHqState((prev) => ({ ...prev, paceMode: 'aggressive' }))}
                    />
                    <SelectablePill
                      label={`Custom (${hqState.customRate}/day)`}
                      selected={hqState.paceMode === 'custom'}
                      onClick={() => setHqState((prev) => ({ ...prev, paceMode: 'custom' }))}
                    />
                  </div>
                  {hqState.paceMode === 'custom' && (
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={hqState.customRate}
                      onChange={(e) =>
                        setHqState((prev) => ({ ...prev, customRate: Number(e.target.value) }))
                      }
                      className="mt-2 w-full accent-[#e8863c]"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-[11px] text-[#cbb8a4]">
                    Start Date
                    <input
                      type="date"
                      value={hqState.startDate}
                      onChange={(e) =>
                        setHqState((prev) => ({ ...prev, startDate: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                    />
                  </label>
                  <label className="block text-[11px] text-[#cbb8a4]">
                    Target End Date
                    <input
                      type="date"
                      value={hqState.endDate}
                      onChange={(e) =>
                        setHqState((prev) => ({ ...prev, endDate: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
                    />
                  </label>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#b5a699]">
                  Target Bodies in Rotation
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRO_BODIES.map((b) => (
                    <SelectablePill
                      key={b.key}
                      label={b.key}
                      selected={hqState.enabledBodies.includes(b.key)}
                      onClick={() => toggleBody(b.key)}
                    />
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateSchedule}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#e8863c] px-4 py-2.5 text-xs font-bold text-[#120d0a] hover:bg-[#f09a56] cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Generate 464-Track Schedule
                  </button>
                  {hqState.schedule.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHqState((prev) => ({ ...prev, schedule: [] }))}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#463327] bg-[#221914] px-3 py-2.5 text-xs text-[#cbb8a4] hover:text-[#f4eae0] cursor-pointer"
                      title="Clear schedule"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-[#2e221b] pt-4">
              <button
                type="button"
                disabled={hqState.schedule.length === 0}
                onClick={handleExportScheduleCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#463327] bg-[#221914] px-3.5 py-2 text-xs font-semibold text-[#f4eae0] hover:border-[#e8863c] disabled:opacity-40 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#4ade80]" /> Export Schedule CSV
              </button>
              <button
                type="button"
                disabled={hqState.schedule.length === 0}
                onClick={handleExportFullIcs}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#463327] bg-[#221914] px-3.5 py-2 text-xs font-semibold text-[#f4eae0] hover:border-[#d8b165] disabled:opacity-40 cursor-pointer"
              >
                <CalendarIcon className="h-3.5 w-3.5 text-[#d8b165]" /> Export Full .ICS ({hqState.schedule.length})
              </button>
              <button
                type="button"
                disabled={hqState.schedule.length === 0}
                onClick={handlePushTodayBatchToTasks}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#b38b42]/50 bg-[#b38b42]/15 px-3.5 py-2 text-xs font-bold text-[#d8b165] hover:bg-[#b38b42] hover:text-[#120d0a] disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" /> Push Today Batch (up to 10) to Tasks
              </button>
            </div>
          </LukuluGlassCard>

          {hqState.schedule.length > 0 && (
            <LukuluGlassCard>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#f4eae0]">
                  Generated Submission Queue ({filteredQueue.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={queueSearch}
                    onChange={(e) => {
                      setQueueSearch(e.target.value);
                      setQueuePage(0);
                    }}
                    placeholder="Filter track, ISRC, date..."
                    className="rounded-lg border border-[#2e221b] bg-[#120d0a] px-2.5 py-1.5 text-xs text-[#f4eae0]"
                  />
                  <select
                    value={queueFilterBody}
                    onChange={(e) => {
                      setQueueFilterBody(e.target.value);
                      setQueuePage(0);
                    }}
                    className="rounded-lg border border-[#2e221b] bg-[#120d0a] px-2.5 py-1.5 text-xs text-[#f4eae0]"
                  >
                    <option value="ALL">All Bodies</option>
                    {PRO_BODIES.map((b) => (
                      <option key={b.key} value={b.key}>
                        {b.key}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 overflow-x-auto rounded-xl border border-[#2e221b]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#211813] text-[10px] uppercase tracking-wider text-[#b5a699]">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Track</th>
                      <th className="px-3 py-2">ISRC</th>
                      <th className="px-3 py-2">Body</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2e221b] bg-[#120d0a]">
                    {pagedQueue.map((it) => {
                      const meta = getProBodyMeta(it.body);
                      return (
                        <tr key={it.id}>
                          <td className="px-3 py-2 font-mono text-[11px] text-[#cbb8a4]">{it.date}</td>
                          <td className="px-3 py-2 font-medium text-[#f4eae0]">{it.title}</td>
                          <td className="px-3 py-2 font-mono text-[11px] text-[#e8863c]">{it.isrc}</td>
                          <td className="px-3 py-2">
                            <StatusPill text={meta.key} tone={meta.tone} />
                          </td>
                          <td className="px-3 py-2">
                            <StatusPill
                              text={it.status}
                              tone={it.status === 'SIGNED' ? 'green' : 'muted'}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-[#cbb8a4]">
                <span>
                  Page {queuePage + 1} of {totalQueuePages}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={queuePage === 0}
                    onClick={() => setQueuePage((p) => Math.max(0, p - 1))}
                    className="rounded-lg border border-[#2e221b] bg-[#221914] px-2.5 py-1 disabled:opacity-35 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={queuePage + 1 >= totalQueuePages}
                    onClick={() => setQueuePage((p) => Math.min(totalQueuePages - 1, p + 1))}
                    className="rounded-lg border border-[#2e221b] bg-[#221914] px-2.5 py-1 disabled:opacity-35 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            </LukuluGlassCard>
          )}
        </div>
      )}
    </div>
  );
};
