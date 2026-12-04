import { useState, type FormEvent } from 'react';

export interface LoginValues {
  email: string;
  password: string;
}

interface LoginFormProps {
  onSubmit: (values: LoginValues) => void | Promise<void>;
  loading?: boolean;
  error?: string | null;
  onForgotPassword?: () => void;
  onSwitchToRegister?: () => void;
}

const inputCls =
  'mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-[14.5px] text-[#111113] shadow-[0_1px_2px_rgba(17,17,19,0.03)] placeholder:text-zinc-400 transition duration-200 focus:outline-none focus:ring-4 focus:ring-[#2F5AF6]/10';
const okBorder = 'border-[#111113]/[0.1] focus:border-[#2F5AF6]/60';
const badBorder = 'border-red-400 focus:border-red-500';

export default function LoginForm({
  onSubmit,
  loading = false,
  error,
  onForgotPassword,
  onSwitchToRegister,
}: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [touched, setTouched] = useState(false);

  const emailError = !/^\S+@\S+\.\S+$/.test(email) ? 'Enter a valid email address.' : '';
  const passwordError = password.length === 0 ? 'Enter your password.' : '';
  const invalid = Boolean(emailError || passwordError);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (invalid || loading) return;
    void onSubmit({ email: email.trim(), password });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && (
        <div
          role="alert"
          className="animate-[shake_0.35s_ease] rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700"
        >
          {error}
        </div>
      )}

      <label className="block">
        <span className="text-[12.5px] font-medium text-zinc-700">Work email</span>
        <input
          type="email"
          autoComplete="email"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          aria-invalid={touched && Boolean(emailError)}
          className={`${inputCls} ${touched && emailError ? badBorder : okBorder}`}
        />
        {touched && emailError && (
          <span className="mt-1 block animate-[fadeIn_0.2s_ease] text-[12px] text-red-600">{emailError}</span>
        )}
      </label>

      <label className="block">
        <span className="flex items-center justify-between text-[12.5px] font-medium text-zinc-700">
          Password
          {onForgotPassword && (
            <button
              type="button"
              onClick={onForgotPassword}
              className="font-medium text-[#2F5AF6] transition hover:underline"
            >
              Forgot password?
            </button>
          )}
        </span>
        <div className="relative">
          <input
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            aria-invalid={touched && Boolean(passwordError)}
            className={`${inputCls} pr-16 ${touched && passwordError ? badBorder : okBorder}`}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 mt-[3px] -translate-y-1/2 rounded-md px-2 py-1 text-[12px] font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-[#111113]"
          >
            {show ? 'Hide' : 'Show'}
          </button>
        </div>
        {touched && passwordError && (
          <span className="mt-1 block animate-[fadeIn_0.2s_ease] text-[12px] text-red-600">{passwordError}</span>
        )}
      </label>

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111113] py-3 text-[14px] font-medium text-white shadow-[0_8px_20px_-10px_rgba(17,17,19,0.5)] transition duration-200 hover:bg-[#2F5AF6] hover:shadow-[0_8px_24px_-8px_rgba(47,90,246,0.5)] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:shadow-none"
      >
        {loading ? (
          <>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="animate-spin"
            >
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.25" />
              <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <span>Signing in…</span>
          </>
        ) : (
          <>
            <span>Sign in</span>
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </>
        )}
      </button>

      {onSwitchToRegister && (
        <p className="pt-1 text-center text-[13px] text-zinc-500">
          New to Relay?{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="font-medium text-[#111113] hover:underline"
          >
            Create a workspace
          </button>
        </p>
      )}
    </form>
  );
}