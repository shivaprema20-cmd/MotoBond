import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Menu,
  X,
  ArrowUpRight,
  Layers,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

export default function PortalLayout({
  portalName,
  portalRole = 'employee',
  navItems,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = portalRole === 'admin';
  const accentBadge = isAdmin
    ? 'bg-orange-500/15 text-orange-300 border-orange-400/30'
    : 'bg-blue-500/15 text-blue-300 border-blue-400/30';

  const RoleIcon = isAdmin ? ShieldCheck : UserCheck;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-68 md:flex-col md:fixed md:inset-y-0 bg-slate-950 text-slate-100 border-r border-slate-800/80 z-30">
        <div className="px-5 py-5 border-b border-slate-800/80">
          <Link
            to="/"
            className="flex items-center gap-2.5 group focus-ring rounded-lg"
          >
            <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm shadow-blue-600/30">
              <Layers className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-display text-sm font-bold tracking-tight text-white block leading-tight">
                Motobond Industries
              </span>
              <span className="text-[11px] text-slate-400 block">
                Inventory Operations
              </span>
            </div>
          </Link>

          <div
            className={`mt-4 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${accentBadge}`}
          >
            <RoleIcon className="h-3.5 w-3.5" />
            {portalName}
          </div>
        </div>

        <nav aria-label={`${portalName} navigation`} className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition focus-ring ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-2 text-xs">
          <Link
            to={isAdmin ? '/employee' : '/admin'}
            className="flex items-center justify-between rounded-lg bg-slate-900/90 px-3 py-2 text-slate-300 hover:bg-slate-800 hover:text-white transition focus-ring"
          >
            <span>Switch to {isAdmin ? 'Employee' : 'Admin'} Portal</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-slate-400 hover:text-white transition focus-ring"
          >
            <span>Company Website</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Layers className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="font-display text-sm font-bold leading-tight">
              Motobond Industries
            </p>
            <p className="text-[11px] text-slate-400">{portalName}</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
          className="rounded-lg p-2 text-slate-300 hover:bg-slate-900 hover:text-white focus-ring"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Collapsible Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-[57px] bottom-16 z-40 bg-slate-950/98 backdrop-blur border-b border-slate-800 p-4 overflow-y-auto">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
          <div className="mt-6 pt-4 border-t border-slate-800 space-y-2 text-sm">
            <Link
              to={isAdmin ? '/employee' : '/admin'}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-lg bg-slate-900 px-3 py-2.5 text-slate-200"
            >
              <span>Switch to {isAdmin ? 'Employee' : 'Admin'} Portal</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-lg px-3 py-2.5 text-slate-400"
            >
              <span>Company Website</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 md:pl-64 lg:pl-68 pb-20 md:pb-10 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (first 4 primary links) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-4 h-16"
      >
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-medium px-1 ${
                  isActive ? 'text-blue-600' : 'text-slate-500'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-full">{item.shortLabel || item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
