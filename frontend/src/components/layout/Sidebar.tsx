import { NavLink } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { roleNavItems } from './navConfig';
import { GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Sidebar() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  const items = roleNavItems[user.role] || [];

  return (
    <aside className="hidden md:flex w-64 flex-col min-h-screen bg-card border-r border-border">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-border">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/30">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-bold text-base leading-tight tracking-tight text-foreground">
            SMARTCAMPUS
          </h1>
          <p className="text-[11px] text-primary font-semibold tracking-wide uppercase">
            AI Portal
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {items.map((item) => (
          <NavLink
            key={item.href}
            to={item.href}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/30'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-200',
                    !isActive && 'group-hover:scale-110'
                  )}
                />
                <span className="truncate">{item.title}</span>
                {isActive && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary-foreground/70" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-border">
        <div className="rounded-lg bg-primary/10 border border-primary/20 px-3 py-2.5">
          <p className="text-[11px] font-bold text-primary uppercase tracking-wider">SmartCampus</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Powered by AI</p>
        </div>
      </div>
    </aside>
  );
}
