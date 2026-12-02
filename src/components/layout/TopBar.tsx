import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Building2, ChevronDown, LogOut, Menu, Plus, Sparkles, User } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logout } from '../../app/slices/authSlice';
import { Button } from '../ui/Button';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

function getPageTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/invoices') return 'Invoices';
  if (pathname === '/invoices/new') return 'AI Invoice Generator';
  if (pathname.startsWith('/invoices/')) return 'Invoice Details';
  if (pathname === '/clients') return 'Clients';
  if (pathname.startsWith('/clients/')) return 'Client Details';
  if (pathname === '/settings') return 'Settings';
  return 'PromptToInvoice';
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const isDemoSession = useAppSelector((state) => state.auth.isDemoSession);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = (user?.name || 'AR')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="h-14 bg-white border-b border-[#E5E7EB] px-4 sm:px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 rounded-md"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-sm sm:text-base font-semibold text-[#111827] truncate">
          {getPageTitle(location.pathname)}
        </h1>
        {isDemoSession && (
          <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full bg-indigo-50 text-[#4F46E5] border border-indigo-100">
            Demo Session
          </span>
        )}
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {location.pathname !== '/invoices/new' && (
          <Button
            size="sm"
            onClick={() => navigate('/invoices/new')}
            className="hidden sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5" />
            New AI Invoice
          </Button>
        )}
        {location.pathname !== '/invoices/new' && (
          <Button
            size="sm"
            onClick={() => navigate('/invoices/new')}
            aria-label="Create new invoice"
            className="sm:hidden px-2.5"
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 py-1 px-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="h-7 w-7 rounded-full object-cover border border-[#E5E7EB]"
              />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4F46E5] text-xs font-semibold border border-indigo-200">
                {initials}
              </span>
            )}
            <span className="hidden md:block text-xs font-medium text-[#111827] max-w-[120px] truncate">
              {user?.name || 'Demo User'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-56 bg-white border border-[#E5E7EB] rounded-lg shadow-lg py-1 z-40"
            >
              <div className="px-3 py-2 border-b border-[#E5E7EB]">
                <p className="text-xs font-semibold text-[#111827] truncate">{user?.name}</p>
                <p className="text-[11px] text-[#6B7280] truncate">{user?.email}</p>
              </div>

              <Link
                to="/settings?tab=profile"
                onClick={() => setMenuOpen(false)}
                role="menuitem"
                className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#374151] hover:bg-gray-50"
              >
                <User className="h-3.5 w-3.5 text-[#6B7280]" />
                Profile Settings
              </Link>
              <Link
                to="/settings?tab=business"
                onClick={() => setMenuOpen(false)}
                role="menuitem"
                className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#374151] hover:bg-gray-50"
              >
                <Building2 className="h-3.5 w-3.5 text-[#6B7280]" />
                Business Profile
              </Link>

              <div className="my-1 border-t border-[#E5E7EB]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  dispatch(logout());
                  navigate('/login');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-600 hover:bg-red-50 text-left"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
