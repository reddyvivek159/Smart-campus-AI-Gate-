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
    <aside className="hidden md:flex w-64 flex-col border-r border-sky-100 bg-white min-h-screen shadow-sm">
      <div className="flex items-center gap-2 p-6 border-b">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-bold text-lg leading-tight">SMARTCAMPUS</h1>
          <p className="text-xs text-muted-foreground">AI Portal</p>
        </div>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {items.map((item) => (
          <NavLink
            key={item.href}
            to={item.href}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.title}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
