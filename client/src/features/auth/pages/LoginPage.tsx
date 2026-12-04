import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import LoginForm from '../components/LoginForm';
import { loginUser, type LoginPayload } from '../api/authApi';

function RelayMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect width="28" height="28" rx="8" fill="#111113" />
      <path
        d="M8.5 15.5C8.5 11.91 11.41 9 15 9H19.5V13.5C19.5 17.09 16.59 20 13 20H8.5V15.5Z"
        stroke="#FAFAF9"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14.5" r="2.1" fill="#2F5AF6" />
    </svg>
  );
}

function MessagePreview({
  initials,
  name,
  role,
  message,
  accent = false,
}: {
  initials: string;
  name: string;
  role: string;
  message: string;
  accent?: boolean;
}) {
  return (
    <div className={`flex gap-3 rounded-2xl p-3.5 ${accent ? 'bg-[#F4F4F2]' : 'bg-white'}`}>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
          accent ? 'bg-[#111113] text-white' : 'border border-[#111113]/[0.08] bg-[#FAFAF9] text-[#111113]'
        }`}
      >
        {initials}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[12px] font-semibold text-[#111113]">{name}</span>
          <span className="text-[10px] text-zinc-400">{role}</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">{message}</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: LoginPayload) => {
    setError(null);
    setLoading(true);
    try {
      const message = await loginUser(values);
      toast.success(message);
      navigate('/chat', { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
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
          <Link to="/" className="group inline-flex items-center gap-2.5" aria-label="Relay home">
            <span className="transition-transform duration-300 group-hover:scale-[1.04]">
              <RelayMark />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.03em]">Relay</span>
          </Link>
          <Link
            to="/"
            className="rounded-full px-3 py-2 text-[13px] font-medium text-zinc-500 transition hover:bg-black/[0.04] hover:text-[#111113]"
          >
            Back to home
          </Link>
        </div>
      </header>

      <div className="relative z-10 flex flex-1 items-center">
        <div className="ui-container grid max-w-6xl items-center gap-12 py-10 md:py-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <section className="mx-auto w-full max-w-[420px]">
            <div className="mb-8">
              <span className="ui-eyebrow">Welcome back</span>
              <h1 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.045em] sm:text-[40px]">
                Good to see you
                <br />
                <span className="text-zinc-400">again.</span>
              </h1>
              <p className="mt-3 max-w-sm text-[14px] leading-6 text-zinc-500">
                Sign in to pick up where your team left off.
              </p>
            </div>

            <div className="rounded-[22px] border border-[#111113]/[0.08] bg-white p-6 shadow-[0_24px_70px_-35px_rgba(17,17,19,0.2)] sm:p-8">
              <LoginForm
                onSubmit={handleSubmit}
                loading={loading}
                error={error}
                onForgotPassword={() => setError('Password recovery is not available yet.')}
                onSwitchToRegister={() => navigate('/register')}
              />
            </div>

            <p className="mt-6 text-center text-[11px] leading-5 text-zinc-400">
              By continuing, you agree to Relay’s <a href="#terms" className="underline decoration-zinc-300 underline-offset-2 hover:text-zinc-600">Terms</a> and{' '}
              <a href="#privacy" className="underline decoration-zinc-300 underline-offset-2 hover:text-zinc-600">Privacy Policy</a>.
            </p>
          </section>

          <aside className="relative hidden min-h-[510px] items-center justify-center lg:flex" aria-label="Relay product preview">
            <div className="absolute left-[8%] top-[6%] h-56 w-56 rounded-full bg-[#2F5AF6]/[0.06] blur-3xl" />
            <div className="absolute bottom-[5%] right-[4%] h-52 w-52 rounded-full bg-zinc-300/30 blur-3xl" />

            <div className="relative w-full max-w-[490px] rotate-[1deg] rounded-[26px] border border-[#111113]/[0.09] bg-white p-5 shadow-[0_36px_90px_-40px_rgba(17,17,19,0.28)]">
              <div className="flex items-center justify-between border-b border-[#111113]/[0.07] pb-4">
                <div className="flex items-center gap-2.5">
                  <RelayMark />
                  <div>
                    <p className="text-[12px] font-semibold">product-launch</p>
                    <p className="mt-0.5 text-[10px] text-zinc-400">4 people · Release readiness</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#111113]/[0.07] px-2.5 py-1 text-[10px] font-medium text-zinc-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2F5AF6]" />
                  Live
                </span>
              </div>

              <div className="space-y-2.5 py-4">
                <MessagePreview
                  initials="MC"
                  name="Marcus Chen"
                  role="Design"
                  message="Updated the motion curves. The whole conversation feels calmer now."
                />
                <MessagePreview
                  initials="ST"
                  name="Sora Takahashi"
                  role="Systems"
                  message="Presence and reconnect are holding steady across tabs."
                  accent
                />
                <MessagePreview
                  initials="YO"
                  name="You"
                  role="Just now"
                  message="Nice. Ready for the final review."
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#FAFAF9] px-3.5 py-3">
                <span className="text-[11px] text-zinc-400">Message #product-launch…</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#111113] text-white" aria-hidden="true">
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>

              <div className="absolute -bottom-6 -left-7 rounded-2xl border border-[#111113]/[0.08] bg-white px-4 py-3 shadow-[0_18px_40px_-20px_rgba(17,17,19,0.25)]">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2F5AF6]/40" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2F5AF6]" />
                  </span>
                  <span className="text-[11px] font-medium text-zinc-600">Your team is in sync</span>
                </div>
              </div>
            </div>

            <div className="absolute bottom-5 right-1 max-w-[190px] text-right">
              <p className="text-[13px] font-medium tracking-[-0.02em]">One clear place to work together.</p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">Thoughtful conversations, without the noise.</p>
            </div>
          </aside>
        </div>
      </div>

      <footer className="relative z-10 py-5 text-center text-[10px] tracking-wide text-zinc-400">
        © {new Date().getFullYear()} Relay. Built for teams in motion.
      </footer>
    </main>
  );
}
