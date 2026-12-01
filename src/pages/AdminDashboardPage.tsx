import React, { useEffect, useState } from 'react';
import { BookOpen, Gamepad2, Link2, Plus, School, ShieldCheck, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../hooks/useToast';
import { ConfirmModal } from '../components/common/ConfirmModal';
import {
  ROLE_LABELS,
  type Classroom,
  type Profile,
  type School as SchoolModel,
  type UserRole,
} from '../types/models';

interface AdminDashboardData {
  stats: {
    total_users: number;
    role_counts: Record<UserRole, number>;
    total_schools: number;
    total_classes: number;
    total_questions: number;
    total_assignments: number;
    total_sessions: number;
  };
  schools: SchoolModel[];
  classes: Classroom[];
  users: Profile[];
  parent_links: Array<{
    id: string;
    parent_id: string;
    student_id: string;
    relationship: string;
    parent_name: string;
    student_name: string;
  }>;
}

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const [newClassName, setNewClassName] = useState('');
  const [newClassTeacherId, setNewClassTeacherId] = useState('');
  const [deleteClassTarget, setDeleteClassTarget] = useState<Classroom | null>(null);

  const [linkParentId, setLinkParentId] = useState('');
  const [linkStudentId, setLinkStudentId] = useState('');
  const [linkRel, setLinkRel] = useState('Phụ huynh');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminDashboardData>('/api/dashboard/admin');
      setData(res);
      const firstTeacher = res.users.find((u) => u.role === 'TEACHER');
      const firstParent = res.users.find((u) => u.role === 'PARENT');
      const firstStudent = res.users.find((u) => u.role === 'STUDENT');
      if (firstTeacher && !newClassTeacherId) setNewClassTeacherId(firstTeacher.id);
      if (firstParent && !linkParentId) setLinkParentId(firstParent.id);
      if (firstStudent && !linkStudentId) setLinkStudentId(firstStudent.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRoleChange = async (userId: string, role: UserRole) => {
    try {
      await apiRequest(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      showToast('Đã cập nhật phân quyền tài khoản.', 'success');
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật vai trò.', 'error');
    }
  };

  const handleAddClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    try {
      await apiRequest('/api/admin/classes', {
        method: 'POST',
        body: JSON.stringify({
          name: newClassName.trim(),
          teacher_id: newClassTeacherId,
          school_id: data?.schools[0]?.id,
        }),
      });
      setNewClassName('');
      showToast('Đã tạo lớp học Lớp 7 mới.', 'success');
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tạo lớp học.', 'error');
    }
  };

  const handleDeleteClass = async () => {
    if (!deleteClassTarget) return;
    try {
      await apiRequest(`/api/admin/classes/${deleteClassTarget.id}`, { method: 'DELETE' });
      setDeleteClassTarget(null);
      showToast('Đã xóa lớp học.', 'success');
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xóa lớp học.', 'error');
    }
  };

  const handleLinkParent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/parent-links', {
        method: 'POST',
        body: JSON.stringify({
          parent_id: linkParentId,
          student_id: linkStudentId,
          relationship: linkRel,
        }),
      });
      showToast('Đã liên kết phụ huynh và học sinh thành công.', 'success');
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tạo liên kết.', 'error');
    }
  };

  if (loading || !data) {
    return (
      <div className="bg-[#071529] border border-cyan-500/20 rounded-2xl p-10 text-center text-sm text-slate-400">
        Đang tải bảng quản trị hệ thống...
      </div>
    );
  }

  const teachers = data.users.filter((u) => u.role === 'TEACHER' || u.role === 'ADMIN');
  const parents = data.users.filter((u) => u.role === 'PARENT');
  const students = data.users.filter((u) => u.role === 'STUDENT');

  return (
    <div className="space-y-6">
      {/* 4-Column Compact Single-Row KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-cyan-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Tổng tài khoản
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.stats.total_users}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              {data.stats.role_counts.STUDENT} HS · {data.stats.role_counts.TEACHER} GV · {data.stats.role_counts.PARENT} PH
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-400/35 text-cyan-400 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-emerald-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Lớp học
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.stats.total_classes} lớp
            </div>
            <div className="text-[11px] text-emerald-400 font-medium mt-1 truncate">
              {data.stats.total_schools} trường THCS
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-400/35 text-emerald-400 flex items-center justify-center shrink-0">
            <School className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-purple-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Kho câu hỏi
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.stats.total_questions}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              {data.stats.total_assignments} bài đã giao
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-400/35 text-purple-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-amber-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Phiên chơi
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.stats.total_sessions}
            </div>
            <div className="text-[11px] text-amber-400 font-medium mt-1 truncate">
              Chấm điểm máy chủ
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-400/35 text-amber-400 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-4 h-4" />
          </div>
        </div>
      </section>

      {/* User Role Management Table */}
      <section className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-cyan-500/15">
          <ShieldCheck className="w-5 h-5 text-cyan-400" />
          <div>
            <h2 className="text-base font-bold text-white">Quản lý tài khoản & Phân quyền (RBAC)</h2>
            <p className="text-xs text-slate-400">
              Chỉ Quản trị viên có quyền phê duyệt hoặc thay đổi vai trò tài khoản trong hệ thống.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto mt-3">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-cyan-500/15 text-[11px] font-bold uppercase tracking-wider text-cyan-400/90">
                <th className="py-3 pr-4">Họ tên</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4 text-right">Điểm XP</th>
                <th className="py-3 pl-4 text-right">Phân quyền vai trò</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-500/10">
              {data.users.map((u) => (
                <tr key={u.id} className="hover:bg-cyan-500/5 transition-colors">
                  <td className="py-3 pr-4 font-medium text-slate-100">{u.full_name}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-400">{u.email}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                    {u.xp_points}
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                      className="px-3 py-1.5 bg-[#051022] border border-cyan-500/30 rounded-xl text-xs font-semibold text-cyan-200"
                    >
                      {(Object.keys(ROLE_LABELS) as UserRole[]).map((roleKey) => (
                        <option key={roleKey} value={roleKey}>
                          {ROLE_LABELS[roleKey]}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Class Management & Parent-Student Links */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Classes */}
        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white">Quản lý Lớp học Khối 7</h3>
          <form onSubmit={handleAddClass} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              required
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="Tên lớp (VD: Lớp 7A3)"
              className="flex-1 px-3.5 py-2 bg-[#051022] border border-cyan-500/25 rounded-xl text-sm text-slate-100 placeholder:text-slate-500"
            />
            <select
              value={newClassTeacherId}
              onChange={(e) => setNewClassTeacherId(e.target.value)}
              className="px-3 py-2 bg-[#051022] border border-cyan-500/25 rounded-xl text-sm text-slate-100"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-sm font-bold rounded-xl whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm lớp</span>
            </button>
          </form>

          <div className="divide-y divide-cyan-500/10">
            {data.classes.map((cls) => (
              <div key={cls.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white">{cls.name}</p>
                  <p className="text-xs text-slate-400">
                    GV: {cls.teacher_name} · {cls.student_count} học sinh
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteClassTarget(cls)}
                  className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 rounded-xl transition-colors"
                  aria-label="Xóa lớp học"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Parent-Student Links */}
        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">Liên kết Phụ huynh – Học sinh</h3>
          </div>

          <form onSubmit={handleLinkParent} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={linkParentId}
                onChange={(e) => setLinkParentId(e.target.value)}
                className="px-3 py-2 bg-[#051022] border border-cyan-500/25 rounded-xl text-sm text-slate-100"
              >
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    PH: {p.full_name}
                  </option>
                ))}
              </select>
              <select
                value={linkStudentId}
                onChange={(e) => setLinkStudentId(e.target.value)}
                className="px-3 py-2 bg-[#051022] border border-cyan-500/25 rounded-xl text-sm text-slate-100"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    HS: {s.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2.5">
              <input
                type="text"
                value={linkRel}
                onChange={(e) => setLinkRel(e.target.value)}
                placeholder="Quan hệ (Bố, Mẹ...)"
                className="flex-1 px-3 py-2 bg-[#051022] border border-cyan-500/25 rounded-xl text-sm text-slate-100 placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={parents.length === 0 || students.length === 0}
                className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-sm font-bold rounded-xl disabled:opacity-40 whitespace-nowrap"
              >
                Gắn liên kết
              </button>
            </div>
          </form>

          <div className="divide-y divide-cyan-500/10">
            {data.parent_links.map((l) => (
              <div key={l.id} className="py-3 flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold text-slate-100">{l.parent_name}</span>
                  <span className="text-slate-500 mx-2">→</span>
                  <span className="font-semibold text-cyan-400">{l.student_name}</span>
                </div>
                <span className="text-xs text-slate-400">{l.relationship}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ConfirmModal
        open={Boolean(deleteClassTarget)}
        title="Xác nhận xóa lớp học"
        description={`Bạn có chắc chắn muốn xóa ${deleteClassTarget?.name}?`}
        confirmLabel="Xóa lớp"
        onConfirm={handleDeleteClass}
        onCancel={() => setDeleteClassTarget(null)}
      />
    </div>
  );
};
