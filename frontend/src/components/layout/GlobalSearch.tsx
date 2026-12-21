import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, User, BookOpen, FileText, X, LayoutDashboard,
  ClipboardCheck, Shield, BarChart3, Settings, Clock, ArrowRight,
  Building2, Bell,
} from 'lucide-react';
import { searchService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import { matchModules, resolveHref, type ModuleItem } from '@/lib/searchModules';

// ── Types ──────────────────────────────────────────────────────────
interface ApiResults {
  students: { _id: string; fullName: string; registerNumber: string; department?: { name: string } }[];
  courses:  { _id: string; courseCode: string; courseName: string }[];
  leaves:   { _id: string; reason: string; student?: { fullName: string } }[];
  users:    { _id: string; email: string; role: string; profile?: { fullName?: string; name?: string } }[];
}

const RECENT_KEY = 'smartcampus_recent_searches';
const MAX_RECENT = 6;

function loadRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); } catch { return []; }
}
function saveRecent(q: string) {
  const list = [q, ...loadRecent().filter((x) => x !== q)].slice(0, MAX_RECENT);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list));
}
function clearRecent() { localStorage.removeItem(RECENT_KEY); }

// Category icon map
function CategoryIcon({ cat }: { cat: string }) {
  const cls = 'h-3.5 w-3.5';
  if (cat === 'Dashboards')      return <LayoutDashboard className={cls} />;
  if (cat === 'Attendance')      return <ClipboardCheck className={cls} />;
  if (cat === 'Leave')           return <FileText className={cls} />;
  if (cat === 'Security')        return <Shield className={cls} />;
  if (cat === 'Analytics')       return <BarChart3 className={cls} />;
  if (cat === 'Courses')         return <BookOpen className={cls} />;
  if (cat === 'Users')           return <User className={cls} />;
  if (cat === 'Administration')  return <Settings className={cls} />;
  if (cat === 'Academic')        return <BookOpen className={cls} />;
  if (cat === 'Notifications')   return <Bell className={cls} />;
  return <ArrowRight className={cls} />;
}

function categoryColor(cat: string): string {
  const map: Record<string, string> = {
    Dashboards:     'bg-primary/15 text-primary',
    Attendance:     'bg-emerald-500/15 text-emerald-500',
    Leave:          'bg-amber-500/15 text-amber-500',
    Security:       'bg-red-500/15 text-red-500',
    Analytics:      'bg-violet-500/15 text-violet-500',
    Courses:        'bg-blue-500/15 text-blue-500',
    Users:          'bg-teal-500/15 text-teal-500',
    Administration: 'bg-muted text-muted-foreground',
    Academic:       'bg-indigo-500/15 text-indigo-500',
  };
  return map[cat] ?? 'bg-muted text-muted-foreground';
}

// Group array by key
function groupBy<T>(arr: T[], key: (item: T) => string): Record<string, T[]> {
  return arr.reduce<Record<string, T[]>>((acc, item) => {
    const k = key(item);
    (acc[k] ??= []).push(item);
    return acc;
  }, {});
}

// ── Component ──────────────────────────────────────────────────────
export function GlobalSearch() {
  const navigate  = useNavigate();
  const user      = useAuthStore((s) => s.user);
  const role      = user?.role ?? 'student';

  const [query,   setQuery]   = useState('');
  const [api,     setApi]     = useState<ApiResults | null>(null);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [open,    setOpen]    = useState(false);
  const [loading, setLoading] = useState(false);
  const [recent,  setRecent]  = useState<string[]>(loadRecent);

  const containerRef  = useRef<HTMLDivElement>(null);
  const inputRef      = useRef<HTMLInputElement>(null);
  const debounceRef   = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close on outside click / Escape
  useEffect(() => {
    const outside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); }
    };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', esc); };
  }, []);

  // Search both modules + API
  const doSearch = useCallback(async (q: string) => {
    // Always run module search (instant)
    setModules(matchModules(q, role));

    // API search for live data
    setLoading(true);
    try {
      const res = await searchService.global(q);
      setApi(res.data);
    } catch {
      setApi(null);
    } finally {
      setLoading(false);
    }
    setOpen(true);
  }, [role]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!val.trim()) {
      setModules([]);
      setApi(null);
      // Still show dropdown with recents when input is empty but focused
      setOpen(true);
      return;
    }
    debounceRef.current = setTimeout(() => doSearch(val.trim()), 300);
  };

  const go = (path: string, label?: string) => {
    setOpen(false);
    setQuery('');
    setModules([]);
    setApi(null);
    if (label) { saveRecent(label); setRecent(loadRecent()); }
    navigate(path);
  };

  const clear = () => {
    setQuery('');
    setModules([]);
    setApi(null);
    setOpen(true);
    inputRef.current?.focus();
  };

  // Role-based navigation for API results
  const adminOrSelf = (fallback: string) =>
    (role === 'admin' || role === 'principal') ? '/admin/users' : fallback;

  const hasModules    = modules.length > 0;
  const hasStudents   = (api?.students ?? []).length > 0;
  const hasCourses    = (api?.courses  ?? []).length > 0;
  const hasLeaves     = (api?.leaves   ?? []).length > 0;
  const hasUsers      = (api?.users    ?? []).length > 0 && (role === 'admin' || role === 'principal');
  const hasAny        = hasModules || hasStudents || hasCourses || hasLeaves || hasUsers;
  const showRecents   = !query.trim() && recent.length > 0;

  // Group modules by category
  const moduleGroups = groupBy(modules, (m) => m.category);

  const placeholder =
    role === 'admin'      ? 'Search users, modules, courses, departments…' :
    role === 'principal'  ? 'Search analytics, leaves, faculty, reports…'  :
    role === 'faculty'    ? 'Search courses, attendance, leave approvals…'  :
    'Search students, courses, leaves…';

  return (
    <div ref={containerRef} className="relative flex-1 max-w-md hidden sm:block">

      {/* ── Input ─────────────────────────────────────────────────── */}
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none z-10" />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={handleChange}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        className={cn(
          'flex h-10 w-full rounded-lg border border-border bg-muted px-3 py-2 pl-9 text-sm',
          'placeholder:text-muted-foreground text-foreground',
          'transition-all duration-200',
          'focus:outline-none focus:ring-2 focus:ring-ring/60 focus:border-primary/50 focus:bg-card',
          query && 'pr-8'
        )}
        autoComplete="off"
        spellCheck={false}
      />
      {query && (
        <button
          onClick={clear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Clear"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {/* ── Dropdown ──────────────────────────────────────────────── */}
      {open && (
        <div className="absolute top-full mt-2 left-0 z-50 w-[520px] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card shadow-2xl shadow-black/40 overflow-hidden">
          <div className="max-h-[520px] overflow-y-auto">

            {/* Loading indicator (inline, not blocking) */}
            {loading && query && (
              <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-muted/30">
                <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                <span className="text-[11px] text-muted-foreground">Searching…</span>
              </div>
            )}

            {/* ── Recent Searches ──────────────────────────────────── */}
            {showRecents && (
              <div>
                <div className="flex items-center justify-between px-4 pt-3 pb-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                    <Clock className="h-3 w-3" /> Recent
                  </span>
                  <button
                    onClick={() => { clearRecent(); setRecent([]); }}
                    className="text-[10px] text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </button>
                </div>
                {recent.map((r) => (
                  <button
                    key={r}
                    onClick={() => { setQuery(r); doSearch(r); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent transition-colors text-left"
                  >
                    <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-sm text-foreground">{r}</span>
                  </button>
                ))}
                <div className="border-b border-border mx-4 my-1" />
              </div>
            )}

            {/* ── Module shortcuts (grouped by category) ────────────── */}
            {hasModules && (
              <div>
                <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Modules
                </p>
                {Object.entries(moduleGroups).map(([cat, items]) => (
                  <div key={cat}>
                    {Object.keys(moduleGroups).length > 1 && (
                      <p className="px-4 py-0.5 text-[10px] text-muted-foreground/70 font-medium">{cat}</p>
                    )}
                    {items.map((m) => {
                      const href = resolveHref(m.href, role);
                      return (
                        <button
                          key={m.href + m.title}
                          onClick={() => go(href, m.title)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent transition-colors text-left group"
                        >
                          <div className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', categoryColor(m.category))}>
                            <CategoryIcon cat={m.category} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{m.title}</p>
                            <p className="text-xs text-muted-foreground truncate">{m.description}</p>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}

            {/* ── Departments (from users API — matched by name) ─────── */}
            {(api?.users ?? []).filter((u) => u.role === 'hod').length > 0 && (
              <div>
                <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Departments
                </p>
                {api!.users.filter((u) => u.role === 'hod').slice(0, 3).map((u) => (
                  <button
                    key={u._id}
                    onClick={() => go('/admin/departments', u.email)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent transition-colors text-left"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-500">
                      <Building2 className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {u.profile?.name ?? u.email}
                      </p>
                      <p className="text-xs text-muted-foreground">HOD</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* ── Users (admin/principal only) ──────────────────────── */}
            {hasUsers && (
              <div>
                <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Users
                </p>
                {api!.users.slice(0, 5).map((u) => (
                  <button
                    key={u._id}
                    onClick={() => go(adminOrSelf('/admin/users'), u.profile?.fullName ?? u.profile?.name ?? u.email)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent transition-colors text-left"
                  >
                    <div className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                      u.role === 'student' ? 'bg-teal-500/15 text-teal-500' :
                      u.role === 'faculty' ? 'bg-blue-500/15 text-blue-500' :
                      'bg-muted text-muted-foreground'
                    )}>
                      <User className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {u.profile?.fullName ?? u.profile?.name ?? u.email}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">{u.role} · {u.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* ── Students ──────────────────────────────────────────── */}
            {hasStudents && (
              <div>
                <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Students
                </p>
                {api!.students.slice(0, 5).map((s) => (
                  <button
                    key={s._id}
                    onClick={() => go(adminOrSelf('/student/attendance'), s.fullName)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent transition-colors text-left"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-teal-500">
                      <User className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{s.fullName}</p>
                      <p className="text-xs text-muted-foreground">
                        {s.registerNumber}{s.department?.name ? ` · ${s.department.name}` : ''}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* ── Courses ───────────────────────────────────────────── */}
            {hasCourses && (
              <div>
                <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Courses
                </p>
                {api!.courses.slice(0, 5).map((c) => (
                  <button
                    key={c._id}
                    onClick={() => go(`/${role}/courses`, `${c.courseCode} ${c.courseName}`)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent transition-colors text-left"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-500">
                      <BookOpen className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {c.courseCode} — {c.courseName}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* ── Leaves ────────────────────────────────────────────── */}
            {hasLeaves && (
              <div>
                <p className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Leave Requests
                </p>
                {api!.leaves.slice(0, 4).map((l) => (
                  <button
                    key={l._id}
                    onClick={() => go(`/${role}/leaves`, l.reason)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-accent transition-colors text-left"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
                      <FileText className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{l.reason}</p>
                      {l.student?.fullName && (
                        <p className="text-xs text-muted-foreground">{l.student.fullName}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* ── No results ────────────────────────────────────────── */}
            {query.trim().length >= 2 && !loading && !hasAny && (
              <div className="px-4 py-6 text-center">
                <Search className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  No results for <span className="font-medium text-foreground">"{query}"</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try searching for a module name, user, course, or department
                </p>
              </div>
            )}

            {/* ── Empty state with hints ────────────────────────────── */}
            {!query.trim() && !showRecents && (
              <div className="px-4 py-4">
                <p className="text-xs text-muted-foreground mb-3">Try searching for:</p>
                <div className="flex flex-wrap gap-2">
                  {['attendance', 'leave', 'users', 'courses', 'analytics', 'security'].map((hint) => (
                    <button
                      key={hint}
                      onClick={() => { setQuery(hint); doSearch(hint); }}
                      className="px-2.5 py-1 rounded-full border border-border text-xs text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                    >
                      {hint}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Footer ──────────────────────────────────────────────── */}
          <div className="border-t border-border px-4 py-2 flex items-center justify-between bg-muted/30">
            <span className="text-[10px] text-muted-foreground">
              <kbd className="px-1 py-0.5 rounded bg-muted text-[10px] mr-1">↑↓</kbd> navigate
              <kbd className="px-1 py-0.5 rounded bg-muted text-[10px] ml-2 mr-1">Enter</kbd> open
              <kbd className="px-1 py-0.5 rounded bg-muted text-[10px] ml-2 mr-1">Esc</kbd> close
            </span>
            <span className="text-[10px] text-muted-foreground">SmartCampus AI Search</span>
          </div>
        </div>
      )}
    </div>
  );
}
