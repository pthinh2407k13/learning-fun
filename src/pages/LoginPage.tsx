import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, KeyRound, Lock, Mail, ShieldCheck, User, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

const HERO_IMAGE_URL = '/src/assets/images/hero_grade7_learning_1795998913857.jpg';

const DEMO_ACCOUNTS = [
  {
    roleLabel: 'Học sinh (Lớp 7A1)',
    name: 'Nguyễn Minh Anh',
    email: 'minhanh@hocvui.edu.vn',
    pass: 'Hocvui@7A1',
  },
  {
    roleLabel: 'Giáo viên',
    name: 'Cô Phạm Thu Hương',
    email: 'cohuong@hocvui.edu.vn',
    pass: 'Giaovien@2026',
  },
  {
    roleLabel: 'Phụ huynh',
    name: 'Ông Nguyễn Văn Hùng',
    email: 'phuhuynh@hocvui.edu.vn',
    pass: 'Phuhuynh@2026',
  },
  {
    roleLabel: 'Quản trị viên',
    name: 'Quản trị Hệ thống',
    email: 'admin@hocvui.edu.vn',
    pass: 'Quantri@2026',
  },
];

export const LoginPage: React.FC = () => {
  const { login, register, getDefaultHomePath } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('minhanh@hocvui.edu.vn');
  const [password, setPassword] = useState('Hocvui@7A1');
  const [fullName, setFullName] = useState('');
  const [registerRole, setRegisterRole] = useState<'STUDENT' | 'PARENT'>('STUDENT');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const profile = await login(email, password);
        showToast(`Xin chào ${profile.full_name}!`, 'success');
        navigate(getDefaultHomePath(profile.role), { replace: true });
      } else {
        const profile = await register({
          full_name: fullName,
          email,
          password,
          role: registerRole,
        });
        showToast('Đăng ký tài khoản thành công!', 'success');
        navigate(getDefaultHomePath(profile.role), { replace: true });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi xác thực.');
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemo = (demoEmail: string, demoPass: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-[#060E1F] text-slate-100 grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Left Visual Editorial Column */}
      <div className="hidden lg:flex lg:col-span-6 relative bg-[#040A17] text-white flex-col justify-between p-10 overflow-hidden border-r border-[#162544]">
        <img
          src={HERO_IMAGE_URL}
          alt="Không gian học tập thông minh cho học sinh Lớp 7"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040A17] via-[#061126]/75 to-[#040A17]/50" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-600 flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">Học Vui Mỗi Ngày - Lớp 7</span>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="text-sm font-semibold text-sky-400 mb-3">
            Chương trình GDPT 2018 · Kết nối tri thức · Chân trời sáng tạo · Cánh Diều
          </p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white">
            Chinh phục kiến thức Lớp 7 qua 8 trò chơi tương tác chuẩn sư phạm
          </h1>
          <p className="mt-4 text-base text-slate-300 leading-relaxed">
            Hệ thống chấm điểm bảo mật trên máy chủ, ngân hàng câu hỏi đa môn có trợ lý AI hỗ trợ giáo viên biên soạn và báo cáo tiến độ minh bạch cho phụ huynh.
          </p>

          <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-3 gap-6">
            <div>
              <div className="text-2xl font-bold font-mono tabular-nums text-white">8</div>
              <div className="text-xs text-slate-300 mt-1">Trò chơi giáo dục</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono tabular-nums text-white">6</div>
              <div className="text-xs text-slate-300 mt-1">Môn học Lớp 7</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono tabular-nums text-white">4</div>
              <div className="text-xs text-slate-300 mt-1">Cổng phân quyền</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          Nền tảng học tập thông minh THCS · Bảo mật đáp án phía máy chủ
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-lg bg-sky-600 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">Học Vui Mỗi Ngày - Lớp 7</span>
          </div>

          <div className="bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-6 sm:p-8 shadow-2xl">
            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#071022] border border-[#162647] rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                className={`py-2 text-sm font-semibold rounded-md transition-colors ${
                  mode === 'login'
                    ? 'bg-[#14274A] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                  setEmail('');
                  setPassword('');
                }}
                className={`py-2 text-sm font-semibold rounded-md transition-colors ${
                  mode === 'register'
                    ? 'bg-[#14274A] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Đăng ký mới
              </button>
            </div>

            <h2 className="text-xl font-bold text-white">
              {mode === 'login' ? 'Đăng nhập hệ thống' : 'Tạo tài khoản học tập'}
            </h2>
            <p className="text-sm text-slate-400 mt-1 mb-6">
              {mode === 'login'
                ? 'Nhập email và mật khẩu được cấp hoặc chọn tài khoản mẫu bên dưới.'
                : 'Học sinh và phụ huynh có thể tự đăng ký; quyền Giáo viên/Admin do nhà trường cấp.'}
            </p>

            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-lg bg-rose-950/60 border border-rose-500/40 text-sm text-rose-200 font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Họ và tên
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Hoàng Nam"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Loại tài khoản
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRegisterRole('STUDENT')}
                        className={`py-2.5 px-3 rounded-lg border text-sm font-semibold transition-colors ${
                          registerRole === 'STUDENT'
                            ? 'bg-sky-600/20 border-sky-500 text-sky-200'
                            : 'bg-[#071022] border-[#1E345E] text-slate-300'
                        }`}
                      >
                        Học sinh Lớp 7
                      </button>
                      <button
                        type="button"
                        onClick={() => setRegisterRole('PARENT')}
                        className={`py-2.5 px-3 rounded-lg border text-sm font-semibold transition-colors ${
                          registerRole === 'PARENT'
                            ? 'bg-sky-600/20 border-sky-500 text-sky-200'
                            : 'bg-[#071022] border-[#1E345E] text-slate-300'
                        }`}
                      >
                        Phụ huynh
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ten@hocvui.edu.vn"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Mật khẩu</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm rounded-lg transition-colors disabled:opacity-50"
              >
                {mode === 'login' ? (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>{submitting ? 'Đang khởi tạo...' : 'Hoàn tất đăng ký'}</span>
                  </>
                )}
              </button>
            </form>

            {/* Quick Test Accounts Selector */}
            <div className="mt-7 pt-6 border-t border-[#1A2D52]">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-3">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span>Tài khoản mẫu trải nghiệm theo 4 vai trò (bấm để điền nhanh)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => applyDemo(acc.email, acc.pass)}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      email === acc.email && mode === 'login'
                        ? 'bg-sky-600/20 border-sky-500 text-white'
                        : 'bg-[#071022] border-[#192C50] hover:border-[#294375] text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-100">{acc.roleLabel}</div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">{acc.email}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
