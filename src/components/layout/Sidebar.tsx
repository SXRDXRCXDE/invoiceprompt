import { Link, NavLink } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { toggleSidebar } from '../../app/slices/settingsSlice';
import { cn } from '../../utils/cn';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const navItems = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'AI Generator', to: '/invoices/new', icon: Sparkles, end: true },
  { label: 'Invoices', to: '/invoices', icon: FileText, end: true },
  { label: 'Clients', to: '/clients', icon: Users, end: false },
  { label: 'Settings', to: '/settings', icon: Settings, end: true },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const collapsed = useAppSelector((state) => state.settings.sidebarCollapsed);
  const dispatch = useAppDispatch();

  const renderLinks = (isCollapsed: boolean) => (
    <nav className="flex-1 px-2.5 py-4 space-y-1" aria-label="Main navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onCloseMobile}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                  : 'text-[#6B7280] hover:text-[#111827] hover:bg-gray-100/80',
                isCollapsed && 'justify-center px-2'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:shrink-0 bg-white border-r border-[#E5E7EB] transition-[width] duration-200',
          collapsed ? 'w-16' : 'w-60'
        )}
      >
        <div
          className={cn(
            'h-14 flex items-center border-b border-[#E5E7EB] px-3',
            collapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 font-semibold text-[#111827] tracking-tight overflow-hidden"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#4F46E5] text-white text-xs font-bold">
              P
            </span>
            {!collapsed && <span className="text-sm truncate">PromptToInvoice</span>}
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => dispatch(toggleSidebar())}
              aria-label="Collapse sidebar"
              className="p-1 text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 rounded-md"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {renderLinks(collapsed)}

        <div className="p-3 border-t border-[#E5E7EB]">
          {collapsed ? (
            <button
              type="button"
              onClick={() => dispatch(toggleSidebar())}
              aria-label="Expand sidebar"
              className="w-full flex items-center justify-center p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 rounded-md"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <div className="px-2.5 py-2 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
              <p className="text-[11px] font-medium text-[#111827]">MVP Workspace</p>
              <p className="text-[11px] text-[#6B7280]">Local persistence active</p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-gray-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white border-r border-[#E5E7EB] flex flex-col h-full">
            <div className="h-14 flex items-center justify-between px-4 border-b border-[#E5E7EB]">
              <Link
                to="/dashboard"
                onClick={onCloseMobile}
                className="flex items-center gap-2.5 font-semibold text-[#111827]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#4F46E5] text-white text-xs font-bold">
                  P
                </span>
                <span className="text-sm">PromptToInvoice</span>
              </Link>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-md"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderLinks(false)}
          </aside>
        </div>
      )}
    </>
  );
}
