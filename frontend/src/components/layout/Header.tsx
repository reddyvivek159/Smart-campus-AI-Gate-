import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services';
import { Button } from '@/components/ui/button';
import { getRoleLabel } from '@/lib/utils';
import { LogOut, Menu, Loader2 } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { GlobalSearch } from './GlobalSearch';

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const navigate  = useNavigate();
  const { user, logout } = useAuthStore();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return; // prevent double-click race
    setLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      /* ignore API errors — still log out locally */
    } finally {
      logout();
      navigate('/');
      setLoggingOut(false);
    }
  };

  const initials = (() => {
    const name = user?.profile?.fullName || user?.profile?.name || '';
    return name.split(' ').slice(0, 2).map((w: string) => w[0]).join('').toUpperCase() || '?';
  })();

  return (
    <header
      id="app-header"
      data-testid="app-header"
      className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-border bg-card/95 backdrop-blur-md px-4 md:px-6"
    >
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Live global search */}
      <GlobalSearch />

      {/* Right side */}
      <div className="flex items-center gap-2 ml-auto">
        <NotificationBell />

        {/* Profile link — always renders when user exists */}
        {user && (
          <Link
            to={`/${user.role}/profile`}
            id="user-profile-link"
            data-testid="user-profile-link"
            aria-label={`View profile for ${user.profile?.fullName || user.email}`}
            className="hidden sm:flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-accent transition-all duration-200 group"
          >
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold shadow-sm shrink-0">
              {initials}
            </div>
            <div className="flex flex-col items-start leading-none">
              <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors duration-150">
                {user.profile?.fullName || user.profile?.name || user.email}
              </span>
              <span className="text-[11px] text-muted-foreground mt-0.5">
                {getRoleLabel(user.role)}
              </span>
            </div>
          </Link>
        )}

        {/* WEB-118: logout button — always rendered when authenticated, stable ID */}
        <Button
          id="logout-btn"
          data-testid="logout-btn"
          aria-label="Logout"
          variant="ghost"
          size="icon"
          onClick={handleLogout}
          disabled={loggingOut}
          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200"
          title="Logout"
        >
          {loggingOut
            ? <Loader2 className="h-5 w-5 animate-spin" />
            : <LogOut className="h-5 w-5" />
          }
        </Button>
      </div>
    </header>
  );
}
