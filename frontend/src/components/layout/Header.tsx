import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getRoleLabel } from '@/lib/utils';
import { LogOut, Search, Menu } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      /* ignore */
    }
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-sky-100 bg-white/95 backdrop-blur px-4 md:px-6 shadow-sm">
      <Button variant="ghost" size="icon" className="md:hidden" onClick={onMenuClick}>
        <Menu className="h-5 w-5" />
      </Button>
      <div className="relative flex-1 max-w-md hidden sm:block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search students, courses, leaves..." className="pl-9" />
      </div>
      <div className="flex items-center gap-2 ml-auto">
        <NotificationBell />
        <Link
          to={`/${user?.role}/profile`}
          className="hidden sm:flex flex-col items-end mr-2 hover:opacity-80"
        >
          <span className="text-sm font-medium">
            {user?.profile?.fullName || user?.profile?.name || user?.email}
          </span>
          <span className="text-xs text-muted-foreground">{user?.role && getRoleLabel(user.role)}</span>
        </Link>
        <Button variant="ghost" size="icon" onClick={handleLogout}>
          <LogOut className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
}
