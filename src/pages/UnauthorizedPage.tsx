import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export const UnauthorizedPage: React.FC = () => {
  const { getDefaultHomePath } = useAuth();
  return (
    <div className="min-h-screen bg-[#060E1F] flex items-center justify-center p-6">
      <div className="bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-8 max-w-md w-full text-center">
        <div className="w-14 h-14 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-white">Không có quyền truy cập</h1>
        <p className="text-sm text-slate-300 mt-2 leading-relaxed">
          Tài khoản hiện tại không được phân quyền truy cập trang này. Vui lòng quay lại khu vực làm việc của bạn.
        </p>
        <Link
          to={getDefaultHomePath()}
          className="mt-6 inline-flex items-center justify-center px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold rounded-lg"
        >
          Quay về trang chính
        </Link>
      </div>
    </div>
  );
};
