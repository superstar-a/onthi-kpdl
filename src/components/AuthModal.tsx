import React, { useState } from 'react';
import {
  Cloud,
  Lock,
  LogIn,
  Mail,
  User as UserIcon,
  UserPlus,
  X,
} from 'lucide-react';
import type { AuthActionResult } from '../hooks/useAuth';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignIn: (email: string, password: string) => Promise<AuthActionResult>;
  onSignUp: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<AuthActionResult>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onSignIn,
  onSignUp,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || password.length < 6) {
      setErrorMsg('Vui lòng nhập email hợp lệ và mật khẩu tối thiểu 6 ký tự.');
      return;
    }

    setSubmitting(true);
    try {
      const res =
        mode === 'login'
          ? await onSignIn(email, password)
          : await onSignUp(email, password, displayName);

      if (!res.ok) {
        setErrorMsg(res.message ?? 'Không thể xác thực, vui lòng thử lại.');
      } else if (res.needsEmailConfirmation) {
        setInfoMsg(
          res.message ??
            'Hãy kiểm tra hộp thư email để xác nhận tài khoản rồi đăng nhập.'
        );
      } else {
        setEmail('');
        setPassword('');
        setDisplayName('');
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 430,
          padding: 24,
          position: 'relative',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ position: 'absolute', top: 14, right: 14, padding: 6 }}
          onClick={onClose}
          aria-label="Đóng"
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: '#eef2ff',
              color: '#4f46e5',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Cloud size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: 17 }}>Đồng bộ tiến độ Cloud</h3>
            <div style={{ fontSize: 12.5, color: '#64748b' }}>
              Lưu trên Supabase PostgreSQL — học liền mạch mọi thiết bị
            </div>
          </div>
        </div>

        <div
          className="nav-tabs"
          style={{ width: '100%', marginTop: 14, marginBottom: 16 }}
        >
          <button
            type="button"
            className={`nav-tab ${mode === 'login' ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
          >
            <LogIn size={15} /> Đăng nhập
          </button>
          <button
            type="button"
            className={`nav-tab ${mode === 'register' ? 'active' : ''}`}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
          >
            <UserPlus size={15} /> Đăng ký
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'register' && (
            <label style={{ fontSize: 13, fontWeight: 600 }}>
              Tên hiển thị (tùy chọn)
              <div style={{ position: 'relative', marginTop: 4 }}>
                <UserIcon
                  size={15}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#94a3b8',
                  }}
                />
                <input
                  id="auth-display-name"
                  name="displayName"
                  type="text"
                  className="input"
                  style={{ width: '100%', paddingLeft: 34 }}
                  placeholder="VD: Nguyễn Văn A"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
            </label>
          )}

          <label style={{ fontSize: 13, fontWeight: 600 }}>
            Email
            <div style={{ position: 'relative', marginTop: 4 }}>
              <Mail
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                className="input"
                style={{ width: '100%', paddingLeft: 34 }}
                placeholder="ban@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>

          <label style={{ fontSize: 13, fontWeight: 600 }}>
            Mật khẩu (tối thiểu 6 ký tự)
            <div style={{ position: 'relative', marginTop: 4 }}>
              <Lock
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
              <input
                id="auth-password"
                name="password"
                type="password"
                required
                minLength={6}
                className="input"
                style={{ width: '100%', paddingLeft: 34 }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </label>

          {errorMsg && (
            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                fontSize: 13,
                padding: '9px 12px',
                borderRadius: 9,
              }}
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              style={{
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                color: '#065f46',
                fontSize: 13,
                padding: '9px 12px',
                borderRadius: 9,
              }}
            >
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ width: '100%', marginTop: 4 }}
          >
            {submitting
              ? 'Đang xử lý...'
              : mode === 'login'
              ? 'Đăng nhập & Đồng bộ'
              : 'Tạo tài khoản mới'}
          </button>
        </form>

        <p style={{ margin: '14px 0 0', fontSize: 12, color: '#64748b', textAlign: 'center' }}>
          Tiến độ bạn đã học trước khi đăng nhập sẽ tự động được gộp lên tài khoản Cloud!
        </p>
      </div>
    </div>
  );
};
