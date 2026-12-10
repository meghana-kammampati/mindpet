import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Smile,
  BookLock,
  MessageCircleHeart,
  Sparkles,
  CheckSquare,
  Heart,
  BarChart3,
  UserCircle,
  LogOut,
  Menu,
  X,
  Coins,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/mood", label: "Mood Check-in", icon: Smile },
  { to: "/journal", label: "Journal", icon: BookLock },
  { to: "/companion", label: "AI Companion", icon: MessageCircleHeart },
  { to: "/activities", label: "Activities", icon: Sparkles },
  { to: "/habits", label: "Habits & Sleep", icon: CheckSquare },
  { to: "/pet", label: "MyPet", icon: Heart },
  { to: "/insights", label: "Insights", icon: BarChart3 },
  { to: "/profile", label: "Profile", icon: UserCircle },
];

export function AppShell() {
  const { user, pet, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-purple-100 bg-white/90 px-4 py-3 backdrop-blur-md">
        <NavLink to="/dashboard" className="flex items-center gap-2 font-bold text-lg text-[#1E1B4B]">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#A855F7] to-[#38BDF8] text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
          MindPet
        </NavLink>
        <div className="flex items-center gap-2">
          {pet && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
              <Coins className="h-3.5 w-3.5" />
              {pet.coins}
            </span>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
            className="rounded-xl p-2 text-slate-700 hover:bg-purple-50"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-72 flex-col bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-bold text-lg text-[#1E1B4B]">MindPet</span>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            {user && (
              <div className="mb-4 rounded-2xl bg-gradient-to-br from-[#F3E8FF] to-[#E0F2FE] p-3.5 border border-purple-100">
                <p className="text-xs font-medium text-slate-500">Signed in as</p>
                <p className="truncate text-sm font-bold text-[#1E1B4B]">{user.name}</p>
                {pet && (
                  <div className="mt-1.5 flex items-center justify-between text-xs font-semibold text-purple-800">
                    <span>
                      {pet.name} · Lv {pet.level}
                    </span>
                    <span>{pet.coins} coins</span>
                  </div>
                )}
              </div>
            )}
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? "bg-gradient-to-r from-[#A855F7] to-[#9333EA] text-white shadow-sm"
                        : "text-slate-600 hover:bg-[#F3E8FF]/70 hover:text-[#1E1B4B]"
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
            <button
              onClick={handleLogout}
              className="mt-4 flex items-center gap-2 rounded-xl border border-purple-100 px-3.5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-purple-100 bg-white/85 backdrop-blur-md p-5">
        <NavLink to="/dashboard" className="mb-6 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#A855F7] to-[#38BDF8] text-white shadow-md">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <span className="block font-extrabold text-lg leading-none text-[#1E1B4B]">
              MindPet
            </span>
            <span className="text-[11px] font-medium text-purple-600">
              Student Wellness AI
            </span>
          </div>
        </NavLink>

        {/* User & Pet Pill */}
        {user && (
          <div className="mb-5 rounded-2xl bg-gradient-to-br from-[#F3E8FF] to-[#E0F2FE] p-3.5 border border-purple-100">
            <p className="text-xs font-medium text-slate-500">Signed in as</p>
            <p className="truncate text-sm font-bold text-[#1E1B4B]">{user.name}</p>
            {pet && (
              <div className="mt-2 flex items-center justify-between text-xs font-semibold text-purple-800">
                <span>
                  {pet.name} · Lv {pet.level}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-amber-700">
                  <Coins className="h-3 w-3" />
                  {pet.coins}
                </span>
              </div>
            )}
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-gradient-to-r from-[#A855F7] to-[#9333EA] text-white shadow-sm"
                    : "text-slate-600 hover:bg-[#F3E8FF]/70 hover:text-[#1E1B4B]"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="mt-4 flex items-center gap-2 rounded-xl border border-purple-100 px-3.5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
}
