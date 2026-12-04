import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import OTPForm from '../components/OTPform';
import { resendRegistrationOtp, verifyRegistrationOtp } from '../api/authApi';

interface RegistrationContact {
  email?: string;
}

export default function OTPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const contact = (location.state as RegistrationContact | null) ?? {};
  const email = contact.email;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  if (!email) {
    return <Navigate to="/register" replace />;
  }

  const handleSubmit = async (code: string) => {
    setError(null);
    setLoading(true);
    try {
      const message = await verifyRegistrationOtp({ email, code });
      toast.success(message);
      navigate('/chat', { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to verify your code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setResending(true);
    try {
      const message = await resendRegistrationOtp({ email });
      toast.success(message);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to resend the code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[#FAFAF9] text-[#111113]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: 'radial-gradient(rgba(17, 17, 19, 0.075) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          maskImage: 'linear-gradient(to bottom, black, transparent 70%)',
        }}
      />

      <header className="relative z-10">
        <div className="ui-container flex h-[76px] max-w-6xl items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5" aria-label="Relay home">
            <span className="flex h-[30px] w-[30px] items-center justify-center rounded-lg bg-[#111113] text-[13px] font-semibold text-white">
              R
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.03em]">Relay</span>
          </Link>
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="rounded-full px-3 py-2 text-[13px] font-medium text-zinc-500 transition hover:bg-black/[0.04] hover:text-[#111113]"
          >
            Back to sign up
          </button>
        </div>
      </header>

      <div className="relative z-10 flex flex-1 items-center justify-center px-5 py-12">
        <section className="w-full max-w-[420px]">
          <div className="mb-8 text-center">
            <span className="ui-eyebrow">One more step</span>
            <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.045em] sm:text-[40px]">
              Verify your account
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-[14px] leading-6 text-zinc-500">
              Enter the 6-digit code sent to{' '}
              <span className="font-medium text-zinc-700">{email}</span>.
            </p>
          </div>

          <div className="rounded-[22px] border border-[#111113]/[0.08] bg-white p-6 shadow-[0_24px_70px_-35px_rgba(17,17,19,0.2)] sm:p-8">
            <OTPForm onSubmit={handleSubmit} loading={loading} error={error} />
            <p className="mt-5 text-center text-[13px] text-zinc-500">
              Didn’t receive a code?{' '}
              <button
                type="button"
                onClick={handleResend}
                disabled={resending || loading}
                className="font-medium text-[#2F5AF6] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resending ? 'Sending…' : 'Resend code'}
              </button>
            </p>
          </div>

          <p className="mt-6 text-center text-[13px] text-zinc-500">
            Need help?{' '}
            <Link to="/login" className="font-medium text-[#111113] hover:underline">
              Sign in instead
            </Link>
          </p>
        </section>
      </div>

      <footer className="relative z-10 py-5 text-center text-[10px] tracking-wide text-zinc-400">
        © {new Date().getFullYear()} Relay. Built for teams in motion.
      </footer>
    </main>
  );
}