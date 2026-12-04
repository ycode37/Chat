import { useState, type FormEvent } from 'react';

interface OTPFormProps {
  onSubmit: (code: string) => void | Promise<void>;
  loading?: boolean;
  error?: string | null;
}

const inputCls =
  'w-full rounded-xl border border-[#111113]/[0.1] bg-white px-4 py-3 text-center text-[24px] font-semibold tracking-[0.6em] text-[#111113] shadow-[0_1px_2px_rgba(17,17,19,0.03)] placeholder:text-zinc-300 transition duration-200 focus:border-[#2F5AF6]/60 focus:outline-none focus:ring-4 focus:ring-[#2F5AF6]/10';

export default function OTPForm({ onSubmit, loading = false, error }: OTPFormProps) {
  const [code, setCode] = useState('');
  const [touched, setTouched] = useState(false);
  const codeError = /^\d{6}$/.test(code) ? '' : 'Enter the 6-digit code.';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (codeError || loading) return;
    void onSubmit(code);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
          {error}
        </div>
      )}

      <label className="block">
        <span className="text-[12.5px] font-medium text-zinc-700">Verification code</span>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          aria-label="6-digit verification code"
          aria-invalid={touched && Boolean(codeError)}
          className={inputCls}
        />
        {touched && codeError && (
          <span className="mt-1 block text-[12px] text-red-600">{codeError}</span>
        )}
      </label>

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center rounded-xl bg-[#111113] py-3 text-[14px] font-medium text-white shadow-[0_8px_20px_-10px_rgba(17,17,19,0.5)] transition duration-200 hover:bg-[#2F5AF6] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:shadow-none"
      >
        {loading ? 'Verifying…' : 'Verify code'}
      </button>
    </form>
  );
}