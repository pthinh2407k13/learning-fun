import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FolderClosed,
  Gamepad2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLE_LABELS, type UserRole } from '../types/models';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

const ROLE_NAV_GROUPS: Record<UserRole, NavGroup[]> = {
  STUDENT: [
    {
      id: 'overview',
      title: 'TỔNG QUAN',
      items: [{ to: '/student', label: 'Bảng điều khiển', icon: LayoutDashboard, end: true }],
    },
    {
      id: 'learning',
      title: 'HỌC TẬP & TRÒ CHƠI',
      items: [
        { to: '/games', label: '8 Trò chơi giáo dục', icon: Gamepad2 },
        { to: '/student/assignments', label: 'Bài tập được giao', icon: ClipboardList },
        { to: '/leaderboard', label: 'Bảng xếp hạng', icon: Trophy },
      ],
    },
    {
      id: 'account',
      title: 'TÀI KHOẢN',
      items: [{ to: '/profile', label: 'Hồ sơ cá nhân', icon: UserCircle }],
    },
  ],
  TEACHER: [
    {
      id: 'overview',
      title: 'TỔNG QUAN',
      items: [{ to: '/teacher', label: 'Bảng điều khiển', icon: LayoutDashboard, end: true }],
    },
    {
      id: 'teaching',
      title: 'DẠY & HỌC LỚP 7',
      items: [
        { to: '/teacher/questions', label: 'Ngân hàng câu hỏi', icon: BookOpen },
        { to: '/teacher/ai-generator', label: 'AI Sinh câu hỏi', icon: Sparkles },
        { to: '/teacher/assignments', label: 'Giao bài tập', icon: ClipboardList },
        { to: '/games', label: 'Kho 8 trò chơi', icon: Gamepad2 },
      ],
    },
    {
      id: 'account',
      title: 'TÀI KHOẢN',
      items: [{ to: '/profile', label: 'Hồ sơ giáo viên', icon: UserCircle }],
    },
  ],
  PARENT: [
    {
      id: 'overview',
      title: 'TỔNG QUAN',
      items: [{ to: '/parent', label: 'Theo dõi học tập', icon: LayoutDashboard, end: true }],
    },
    {
      id: 'community',
      title: 'LỚP HỌC & XẾP HẠNG',
      items: [
        { to: '/leaderboard', label: 'Bảng xếp hạng lớp', icon: Trophy },
        { to: '/profile', label: 'Hồ sơ phụ huynh', icon: UserCircle },
      ],
    },
  ],
  ADMIN: [
    {
      id: 'overview',
      title: 'TỔNG QUAN',
      items: [{ to: '/admin', label: 'Quản trị hệ thống', icon: ShieldCheck, end: true }],
    },
    {
      id: 'academic',
      title: 'QUẢN LÝ HỌC VỤ',
      items: [
        { to: '/teacher/questions', label: 'Ngân hàng câu hỏi', icon: BookOpen },
        { to: '/teacher/ai-generator', label: 'AI Sinh câu hỏi', icon: Sparkles },
        { to: '/teacher/assignments', label: 'Quản lý bài tập', icon: ClipboardList },
        { to: '/games', label: 'Kho 8 trò chơi', icon: Gamepad2 },
        { to: '/leaderboard', label: 'Bảng xếp hạng', icon: Users },
      ],
    },
  ],
};

const ROUTE_TITLES: Record<string, { section: string; title: string }> = {
  '/student': { section: 'Tổng quan', title: 'Bảng điều khiển' },
  '/student/assignments': { section: 'Học tập & Trò chơi', title: 'Bài tập được giao' },
  '/games': { section: 'Học tập & Trò chơi', title: '8 Trò chơi giáo dục Lớp 7' },
  '/leaderboard': { section: 'Học tập & Trò chơi', title: 'Bảng xếp hạng học sinh' },
  '/teacher': { section: 'Tổng quan', title: 'Bảng điều khiển giảng dạy' },
  '/teacher/questions': { section: 'Dạy & Học Lớp 7', title: 'Ngân hàng câu hỏi GDPT 2018' },
  '/teacher/ai-generator': { section: 'Dạy & Học Lớp 7', title: 'Trợ lý AI biên soạn câu hỏi' },
  '/teacher/assignments': { section: 'Dạy & Học Lớp 7', title: 'Quản lý & giao bài tập' },
  '/parent': { section: 'Tổng quan', title: 'Cổng theo dõi phụ huynh' },
  '/admin': { section: 'Tổng quan', title: 'Quản trị hệ thống & phân quyền' },
  '/profile': { section: 'Tài khoản', title: 'Hồ sơ cá nhân' },
};

export const MainLayout: React.FC = () => {
  const { userProfile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  if (!userProfile) return null;

  const navGroups = ROLE_NAV_GROUPS[userProfile.role] || ROLE_NAV_GROUPS.STUDENT;
  const homePath = navGroups[0]?.items[0]?.to || '/student';
  const routeInfo =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/play/')
      ? { section: '8 Trò chơi giáo dục', title: 'Phòng trò chơi tương tác' }
      : { section: 'Tổng quan', title: 'Học Vui Mỗi Ngày - Lớp 7' });

  const allGroupsCollapsed = navGroups.every((g) => collapsedGroups[g.id]);

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const toggleAllGroups = () => {
    const nextState: Record<string, boolean> = {};
    navGroups.forEach((g) => {
      nextState[g.id] = !allGroupsCollapsed;
    });
    setCollapsedGroups(nextState);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    if (userProfile.role === 'TEACHER' || userProfile.role === 'ADMIN') {
      navigate('/teacher/questions');
    } else {
      navigate('/games');
    }
    setSearchTerm('');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userInitial = (userProfile.full_name || 'U').trim().charAt(0).toUpperCase();

  const renderSidebarNav = (isMobile = false) => (
    <div className="flex-1 flex flex-col overflow-y-auto px-3.5 py-4 space-y-4">
      {/* Active Context Selector Box */}
      {(!sidebarCollapsed || isMobile) && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 px-1 mb-2">
            KHÔNG GIAN ĐANG THAO TÁC
          </p>
          <div className="bg-[#07162B] border border-cyan-500/30 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {userProfile.role === 'STUDENT'
                  ? `Khối 7 · Cấp độ ${userProfile.level}`
                  : userProfile.role === 'TEACHER'
                    ? 'Khối 7 · Chương trình 2018'
                    : userProfile.role === 'PARENT'
                      ? 'Phụ huynh · Khối 7'
                      : 'Quản trị · Toàn trường'}
              </p>
              {userProfile.role === 'STUDENT' && (
                <p className="text-[11px] font-mono tabular-nums text-cyan-400 mt-0.5">
                  {userProfile.xp_points} XP tích lũy
                </p>
              )}
            </div>
            <ChevronDown className="w-4 h-4 text-cyan-400 shrink-0" />
          </div>
        </div>
      )}

      {/* Module Header + Toggle All */}
      {(!sidebarCollapsed || isMobile) && (
        <div className="flex items-center justify-between px-1 pt-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400/90">
            DANH MỤC MODULE
          </span>
          <button
            type="button"
            onClick={toggleAllGroups}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#07162B] border border-cyan-500/20 text-[11px] font-medium text-slate-300 hover:text-cyan-300 hover:border-cyan-400/40 transition-colors"
          >
            <FolderClosed className="w-3 h-3 text-cyan-400" />
            <span>{allGroupsCollapsed ? 'Mở tất cả' : 'Đóng tất cả'}</span>
          </button>
        </div>
      )}

      {/* Grouped Navigation */}
      <nav className="space-y-3">
        {navGroups.map((group) => {
          const isGroupCollapsed = !sidebarCollapsed && !isMobile ? Boolean(collapsedGroups[group.id]) : isMobile ? Boolean(collapsedGroups[group.id]) : false;

          return (
            <div key={group.id} className="space-y-1.5">
              {(!sidebarCollapsed || isMobile) && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#07162C] border border-cyan-500/25 hover:border-cyan-400/45 text-left transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-white truncate">
                      {group.title}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-cyan-400 transition-transform shrink-0 ${
                      isGroupCollapsed ? '-rotate-90' : ''
                    }`}
                  />
                </button>
              )}

              {!isGroupCollapsed && (
                <div
                  className={
                    !sidebarCollapsed || isMobile
                      ? 'ml-3 pl-2.5 border-l border-cyan-500/20 space-y-1 pt-0.5'
                      : 'space-y-1.5'
                  }
                >
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        title={sidebarCollapsed && !isMobile ? item.label : undefined}
                        onClick={() => isMobile && setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center ${
                            sidebarCollapsed && !isMobile ? 'justify-center px-2.5' : 'gap-2.5 px-3'
                          } py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                            isActive
                              ? 'bg-cyan-500/12 text-cyan-300 border border-cyan-400/55 shadow-[0_0_18px_-5px_rgba(34,211,238,0.45)] font-semibold'
                              : 'text-slate-300 hover:bg-[#0B1E38] hover:text-white border border-transparent'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {(!sidebarCollapsed || isMobile) && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#040B17] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-[#050F20] text-slate-100 border-r border-cyan-500/20 transition-all duration-200 z-40 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-68'
        }`}
      >
        {/* Brand Block */}
        <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-cyan-500/20">
          <Link to={homePath} className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 shadow-lg shadow-sky-500/25 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="font-extrabold text-sm tracking-tight text-white truncate leading-tight">
                  Học Vui Lớp 7
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 truncate mt-0.5">
                  HỌC TẬP SỐ GDPT 2018
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            className="w-7 h-7 rounded-full bg-[#081A33] border border-cyan-500/30 text-cyan-400 hover:text-white hover:border-cyan-400 flex items-center justify-center shrink-0 transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderSidebarNav(false)}

        {/* Sidebar Footer */}
        <div className="p-3.5 border-t border-cyan-500/15 space-y-2.5 bg-[#040C1B]">
          {!sidebarCollapsed && (
            <div className="flex items-center justify-between px-1 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-cyan-300 font-medium">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                Đã đồng bộ
              </span>
              <span className="text-slate-400 font-mono">Lớp 7 · Pro</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-[#08172E] hover:bg-[#0D2342] border border-cyan-500/20 hover:border-cyan-400/40 rounded-xl transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#050F20] text-slate-100 border-r border-cyan-500/25 flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-cyan-500/20">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-extrabold text-sm text-white leading-tight">Học Vui Lớp 7</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                    HỌC TẬP SỐ GDPT 2018
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg"
                aria-label="Đóng menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarNav(true)}
            <div className="p-4 border-t border-cyan-500/15">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold text-slate-200 hover:text-white bg-[#08172E] border border-cyan-500/25 rounded-xl"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-68'
        }`}
      >
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#050E1E]/95 backdrop-blur-md border-b border-cyan-500/20 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 text-cyan-300 hover:text-white rounded-xl bg-[#081830] border border-cyan-500/25"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Academic Year Chip */}
            <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#07162B] border border-cyan-500/25 text-xs whitespace-nowrap">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-slate-300 font-medium">Năm học:</span>
              <span className="font-mono font-bold text-cyan-400 tabular-nums">2026 - 2027</span>
            </div>

            {/* Quick Search Input */}
            <form onSubmit={handleSearchSubmit} className="hidden xl:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm kiếm môn học, trò chơi..."
                className="w-56 pl-8 pr-3 py-1.5 rounded-xl bg-[#07162B] border border-cyan-500/20 text-xs text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-400/60 transition-colors"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Role Chip */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#061D2E] border border-cyan-500/35 text-xs font-semibold text-cyan-300 whitespace-nowrap">
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              <span>Vai trò: {ROLE_LABELS[userProfile.role]}</span>
            </div>

            {/* Bright Emerald Primary Action Button (hidden when already on target page) */}
            {userProfile.role === 'STUDENT' &&
              location.pathname !== '/games' &&
              !location.pathname.startsWith('/play/') && (
                <Link
                  to="/games"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 rounded-xl shadow-lg shadow-emerald-500/20 transition-all whitespace-nowrap shrink-0"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Chơi ngay</span>
                </Link>
              )}
            {userProfile.role === 'TEACHER' && (
              <Link
                to="/teacher/ai-generator"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 rounded-xl shadow-lg shadow-emerald-500/20 transition-all whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>Tạo câu hỏi AI</span>
              </Link>
            )}
            {userProfile.role === 'PARENT' && (
              <Link
                to="/leaderboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 rounded-xl shadow-lg shadow-emerald-500/20 transition-all whitespace-nowrap shrink-0"
              >
                <Trophy className="w-4 h-4" />
                <span>Xếp hạng</span>
              </Link>
            )}
            {userProfile.role === 'ADMIN' && (
              <Link
                to="/teacher/questions"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 rounded-xl shadow-lg shadow-emerald-500/20 transition-all whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                <span>Ngân hàng câu hỏi</span>
              </Link>
            )}

            {/* User Profile Pill */}
            <Link
              to="/profile"
              className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-[#091A33] transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-400 to-cyan-500 text-white font-extrabold text-xs flex items-center justify-center shadow-md shadow-cyan-500/25 shrink-0">
                {userInitial}
              </div>
              <div className="hidden md:block text-left leading-tight max-w-[140px]">
                <p className="text-xs font-bold text-white truncate">{userProfile.full_name}</p>
                <p className="text-[11px] text-cyan-400/90 truncate">{userProfile.email}</p>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-7xl w-full mx-auto">
          {/* Sleek Breadcrumb Strip matching reference */}
          <div className="mb-6 px-4 py-2.5 rounded-xl bg-[#071529]/90 border border-cyan-500/20 flex items-center gap-2 text-xs">
            <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0 shadow-[0_0_8px_rgba(34,211,238,0.85)]" />
            <span className="text-slate-300 font-medium">{routeInfo.section}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <h1 className="font-bold text-cyan-300 truncate">{routeInfo.title}</h1>
          </div>

          <Outlet />
        </main>
      </div>
    </div>
  );
};
