import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Circle,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { TaskEntity } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { buildIcsEvent, downloadTextFile } from '../utils/browserActions';
import { LukuluGlassCard, ModalDialog, SelectablePill, StatusPill } from '../components/LukuluUI';

const ORG_FILTERS = ['All', 'SAMRO Work', 'CAPASSO', 'SAMPRA', 'Metadata', 'Splits'];
const PAGE_SIZE = 50;

export const CalendarTasksScreen: React.FC = () => {
  const { tasks, addTask, toggleTaskStatus, markTasksDone, deleteTask, exportTasksIcs, setRoute, notify } = useLukulu();
  const { setCalendarPrefill, setTaskPrefill } = useWorkspace();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Open' | 'Done' | 'All'>('Open');
  const [orgFilter, setOrgFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);

  // Add task form
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [org, setOrg] = useState('SAMRO Work');
  const [owner, setOwner] = useState('DJ Nastor');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter === 'Open' && t.status === 'Done') return false;
      if (statusFilter === 'Done' && t.status !== 'Done') return false;
      if (orgFilter !== 'All' && t.organization !== orgFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q) ||
        t.organization.toLowerCase().includes(q) ||
        t.owner.toLowerCase().includes(q)
      );
    });
  }, [tasks, query, statusFilter, orgFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addTask({
      title: title.trim(),
      date,
      status: 'Open',
      owner: owner.trim() || 'DJ Nastor',
      source: 'manual',
      notes: notes.trim(),
      trackId: '',
      organization: org,
      generated: false,
    });
    setTitle('');
    setNotes('');
    setAddOpen(false);
  };

  const exportSingleIcs = (task: TaskEntity) => {
    const ics = buildIcsEvent(task.title, task.notes || task.source, task.date);
    downloadTextFile(ics, `task-${task.id}.ics`, 'text/calendar;charset=utf-8');
    notify('Task exported to .ics calendar event.', 'success');
  };

  return (
    <div className="space-y-4">
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-[#f4eae0]">
              CALENDAR & TASKS ({filtered.length.toLocaleString()})
            </h1>
            <p className="text-[10px] text-[#cbb8a4]">
              Total queue: {tasks.length.toLocaleString()} • Bulk completion & ICS export
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next25 = filtered.filter((t) => t.status !== 'Done').slice(0, 25).map((t) => t.id);
                markTasksDone(next25);
              }}
              className="rounded-xl border border-[#4ADE80]/40 bg-[#4ADE80]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#4ADE80] hover:bg-[#4ADE80] hover:text-black cursor-pointer"
            >
              Mark Next 25 Done
            </button>
            <button
              type="button"
              onClick={() => exportTasksIcs(filtered.slice(0, 100))}
              className="inline-flex items-center gap-1 rounded-xl border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[11px] font-semibold text-[#b38b42] hover:border-[#b38b42] cursor-pointer"
            >
              <CalendarPlus className="h-3.5 w-3.5" /> Export ICS
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#e8863c] px-3 py-1.5 text-[11px] font-bold text-black hover:bg-[#f09a56] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Task
            </button>
          </div>
        </div>

        <div className="mt-3 relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#cbb8a4]" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search tasks, orgs, owners, or notes..."
            className="w-full rounded-[12px] border border-[#2e221b] bg-[#120d0a] py-2 pl-9 pr-3 text-xs text-[#f4eae0] focus:border-[#e8863c] focus:outline-none"
          />
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {(['Open', 'Done', 'All'] as const).map((st) => (
            <SelectablePill
              key={st}
              label={st}
              selected={statusFilter === st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
            />
          ))}
        </div>

        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {ORG_FILTERS.map((o) => (
            <SelectablePill
              key={o}
              label={o}
              selected={orgFilter === o}
              onClick={() => {
                setOrgFilter(o);
                setPage(1);
              }}
            />
          ))}
        </div>
      </LukuluGlassCard>

      <div className="space-y-2">
        {paged.map((task) => {
          const isDone = task.status === 'Done';
          return (
            <div
              key={task.id}
              className="flex items-start justify-between gap-3 rounded-[16px] border border-[#2e221b] bg-[#18120e] p-3"
            >
              <button
                type="button"
                onClick={() => toggleTaskStatus(task)}
                className="mt-0.5 shrink-0 cursor-pointer"
                title={isDone ? 'Reopen task' : 'Mark Done'}
              >
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5 text-[#4ADE80]" />
                ) : (
                  <Circle className="h-5 w-5 text-[#826f5e] hover:text-[#e8863c]" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <div className={`text-xs font-semibold ${isDone ? 'text-[#cbb8a4] line-through' : 'text-[#f4eae0]'}`}>
                  {task.title}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-[#cbb8a4]">
                  <span>{task.date || 'No date'}</span>
                  <span>• {task.owner}</span>
                  {task.organization && <StatusPill text={task.organization} tone="gold" />}
                  {task.generated && <StatusPill text="AUTO" tone="lime" />}
                </div>
                {task.notes && <div className="mt-1 text-[10px] text-[#826f5e]">{task.notes}</div>}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCalendarPrefill({
                      summary: task.title,
                      description: `${task.organization ? `[${task.organization}] ` : ''}${task.notes || task.source}`,
                      date: task.date || new Date().toISOString().slice(0, 10),
                    });
                    setRoute('GoogleWorkspace');
                  }}
                  className="rounded-xl border border-[#e8863c]/40 bg-[#e8863c]/15 px-2 py-1.5 text-[10px] font-bold text-[#e8863c] hover:bg-[#e8863c] hover:text-[#120d0a] cursor-pointer"
                  title="Schedule in Google Calendar"
                >
                  + GCal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTaskPrefill({
                      title: task.title,
                      notes: `${task.organization ? `[${task.organization}] ` : ''}${task.notes || task.source}`,
                      due: task.date || new Date().toISOString().slice(0, 10),
                    });
                    setRoute('GoogleWorkspace');
                  }}
                  className="rounded-xl border border-[#7aa8ff]/40 bg-[#7aa8ff]/15 px-2 py-1.5 text-[10px] font-bold text-[#7aa8ff] hover:bg-[#7aa8ff] hover:text-[#120d0a] cursor-pointer"
                  title="Add to Google Tasks"
                >
                  + GTask
                </button>
                <button
                  type="button"
                  onClick={() => exportSingleIcs(task)}
                  className="rounded-xl border border-[#2e221b] bg-[#211813] p-2 text-[#b38b42] hover:border-[#b38b42] cursor-pointer"
                  title="Export calendar event"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteTask(task.id)}
                  className="rounded-xl border border-[#2e221b] bg-[#211813] p-2 text-[#FF6B5A] hover:border-[#FF6B5A] cursor-pointer"
                  title="Delete task"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {paged.length === 0 && (
          <LukuluGlassCard className="py-10 text-center text-xs text-[#cbb8a4]">
            No tasks match your filters.
          </LukuluGlassCard>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-[16px] border border-[#2e221b] bg-[#18120e] px-4 py-2.5 text-xs">
          <span className="text-[#cbb8a4]">
            Page <strong className="text-[#f4eae0]">{safePage}</strong> of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#463327] bg-[#211813] px-3 py-1 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-[#463327] bg-[#211813] px-3 py-1 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <ModalDialog open={addOpen} onClose={() => setAddOpen(false)} title="Add Task" subtitle="Log a scheduled item to the HQ queue">
        <form onSubmit={handleAdd} className="space-y-3">
          <label className="block text-[11px] text-[#cbb8a4]">
            Task Title *
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-[12px] border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
              placeholder="Submit Digital Retro splits to CAPASSO"
              required
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[11px] text-[#cbb8a4]">
              Due Date
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-[12px] border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
              />
            </label>
            <label className="block text-[11px] text-[#cbb8a4]">
              Owner
              <input
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="mt-1 w-full rounded-[12px] border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
              />
            </label>
          </div>
          <div>
            <div className="mb-1.5 text-[11px] text-[#cbb8a4]">Organization</div>
            <div className="flex flex-wrap gap-1.5">
              {ORG_FILTERS.filter((o) => o !== 'All').map((o) => (
                <SelectablePill key={o} label={o} selected={org === o} onClick={() => setOrg(o)} />
              ))}
            </div>
          </div>
          <label className="block text-[11px] text-[#cbb8a4]">
            Notes
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-[12px] border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-[#463327] px-4 py-2 text-xs cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#e8863c] px-4 py-2 text-xs font-bold text-black cursor-pointer">
              Save Task
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
