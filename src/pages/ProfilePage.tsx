import React, { useState } from 'react';
import { Save, Shield } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { ROLE_LABELS } from '../types/models';

export const ProfilePage: React.FC = () => {
  const { userProfile, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(userProfile?.full_name || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [saving, setSaving] = useState(false);

  if (!userProfile) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ full_name: fullName, phone }),
      });
      await refreshProfile();
      showToast('Đã cập nhật thông tin hồ sơ thành công!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi cập nhật hồ sơ.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-white">Hồ sơ tài khoản</h2>
        <p className="text-sm text-slate-400 mt-1">
          Vai trò và điểm kinh nghiệm được bảo vệ bởi chính sách phân quyền máy chủ.
        </p>

        <div className="mt-6 p-4 rounded-xl bg-[#071022] border border-[#192C50] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-sky-400" />
            <div>
              <p className="text-xs text-slate-400">Vai trò hiện tại</p>
              <p className="text-sm font-bold text-white">{ROLE_LABELS[userProfile.role]}</p>
            </div>
          </div>
          <div className="text-right font-mono tabular-nums">
            <p className="text-xs text-slate-400">Email đăng nhập</p>
            <p className="text-sm font-semibold text-slate-200">{userProfile.email}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Họ và tên</label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Số điện thoại</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09xx xxx xxx"
              className="w-full px-4 py-2.5 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
