import { useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { getCurrentSession } from '../api/authApi';

interface SessionGuardProps {
  children: ReactNode;
  mode: 'authenticated' | 'guest';
}

type SessionState = 'loading' | 'authenticated' | 'unauthenticated' | 'error';

export default function SessionGuard({ children, mode }: SessionGuardProps) {
  const [sessionState, setSessionState] = useState<SessionState>('loading');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    getCurrentSession()
      .then((user) => {
        if (active) {
          setSessionState(user ? 'authenticated' : 'unauthenticated');
        }
      })
      .catch(() => {
        if (active) {
          setSessionState('error');
        }
      });

    return () => {
      active = false;
    };
  }, [retry]);

  if (sessionState === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAFAF9] text-sm text-zinc-500">
        Checking your session…
      </main>
    );
  }

  if (sessionState === 'error') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#FAFAF9] text-sm text-zinc-600">
        <p role="alert">Unable to check your session. Check your connection and try again.</p>
        <button
          type="button"
          onClick={() => {
            setSessionState('loading');
            setRetry((attempt) => attempt + 1);
          }}
          className="font-medium text-[#2F5AF6] hover:underline"
        >
          Retry
        </button>
      </main>
    );
  }

  if (mode === 'authenticated' && sessionState === 'unauthenticated') {
    return <Navigate to="/login" replace />;
  }

  if (mode === 'guest' && sessionState === 'authenticated') {
    return <Navigate to="/chat" replace />;
  }

  return children;
}
