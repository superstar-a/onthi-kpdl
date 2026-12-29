import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface AuthActionResult {
  ok: boolean;
  message?: string;
  needsEmailConfirmation?: boolean;
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email hoặc mật khẩu chưa đúng. Vui lòng kiểm tra lại.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email chưa được xác nhận. Hãy kiểm tra hộp thư (kể cả Spam) để bấm link xác nhận.';
  }
  if (lower.includes('user already registered')) {
    return 'Email này đã được đăng ký rồi. Hãy chuyển sang tab Đăng nhập.';
  }
  if (lower.includes('password should be at least')) {
    return 'Mật khẩu cần tối thiểu 6 ký tự.';
  }
  if (lower.includes('rate limit')) {
    return 'Bạn thao tác hơi nhanh, vui lòng đợi 1 phút rồi thử lại.';
  }
  return message;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) {
          setUser(data.session?.user ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { ok: false, message: 'Chưa cấu hình kết nối Supabase.' };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        return { ok: false, message: translateAuthError(error.message) };
      }
      return { ok: true };
    },
    []
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string
    ): Promise<AuthActionResult> => {
      if (!supabase) {
        return { ok: false, message: 'Chưa cấu hình kết nối Supabase.' };
      }
      const redirectTo = window.location.origin + window.location.pathname;
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: displayName?.trim() ? { display_name: displayName.trim() } : undefined,
        },
      });
      if (error) {
        return { ok: false, message: translateAuthError(error.message) };
      }
      if (!data.session) {
        return {
          ok: true,
          needsEmailConfirmation: true,
          message:
            'Đăng ký thành công! Vui lòng mở email để bấm link xác nhận tài khoản rồi đăng nhập.',
        };
      }
      return { ok: true, message: 'Đăng ký và đăng nhập thành công!' };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  return {
    user,
    loading,
    isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
  };
}
