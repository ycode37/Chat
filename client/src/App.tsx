import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ChatMessage {
  id: string;
  sender: string;
  initials: string;
  role?: string;
  time: string;
  text: string;
  isOwn?: boolean;
  codeSnippet?: string;
  reaction?: { emoji: string; count: number; active?: boolean };
  delivered?: boolean;
}

interface ChannelPreview {
  id: string;
  name: string;
  kind: 'channel' | 'dm';
  status?: 'online' | 'idle';
  unread?: number;
  topic: string;
  participants: string[];
  typingUser?: string;
  messages: ChatMessage[];
}

type ShowcaseTabId = 'channels' | 'presence' | 'command';
type CursorLabel = '' | 'Try live' | 'Explore' | 'Switch' | 'Send';

// ---------------------------------------------------------------------------
// Seed Data for Live Interactive Previews
// ---------------------------------------------------------------------------

const INITIAL_CHANNELS: ChannelPreview[] = [
  {
    id: 'product-launch',
    name: 'product-launch',
    kind: 'channel',
    topic: 'Release readiness & final polish',
    participants: ['Elena Vance', 'Marcus Chen', 'Sora Takahashi', 'You'],
    typingUser: 'Elena Vance',
    messages: [
      {
        id: 'm1',
        sender: 'Marcus Chen',
        initials: 'MC',
        role: 'Design',
        time: '10:41',
        text: 'Updated the motion curves for the message entrance—feels noticeably calmer now.',
        reaction: { emoji: '✦', count: 3, active: true },
      },
      {
        id: 'm2',
        sender: 'Sora Takahashi',
        initials: 'ST',
        role: 'Systems',
        time: '10:42',
        text: 'Presence heartbeat and reconnect queue are holding steady across tab switches.',
        codeSnippet: 'relay.presence.sync({ state: "active", room: "product-launch" })',
      },
      {
        id: 'm3',
        sender: 'You',
        initials: 'YO',
        time: '10:43',
        text: 'Just tested typing indicators across two windows. Instantaneous.',
        isOwn: true,
        delivered: true,
      },
    ],
  },
  {
    id: 'core-engine',
    name: 'core-engine',
    kind: 'channel',
    topic: 'WebSocket transport & frame ordering',
    unread: 2,
    participants: ['Sora Takahashi', 'Devon Brooks', 'You'],
    messages: [
      {
        id: 'c1',
        sender: 'Devon Brooks',
        initials: 'DB',
        role: 'Infra',
        time: '09:58',
        text: 'Optimistic local echo lands before the ack frame returns, then reconciles cleanly.',
      },
      {
        id: 'c2',
        sender: 'Sora Takahashi',
        initials: 'ST',
        role: 'Systems',
        time: '10:01',
        text: 'Zero duplicate keys even when toggling offline mode mid-burst.',
        reaction: { emoji: '✓', count: 2 },
      },
    ],
  },
  {
    id: 'maya-lin',
    name: 'Maya Lin',
    kind: 'dm',
    status: 'online',
    topic: 'Direct conversation',
    participants: ['Maya Lin', 'You'],
    typingUser: 'Maya Lin',
    messages: [
      {
        id: 'd1',
        sender: 'Maya Lin',
        initials: 'ML',
        role: 'Product',
        time: '10:36',
        text: 'Are we keeping the monochrome palette for the public preview?',
      },
      {
        id: 'd2',
        sender: 'You',
        initials: 'YO',
        time: '10:38',
        text: 'Yes—warm off-white canvas, charcoal ink, and one cobalt signal accent.',
        isOwn: true,
        delivered: true,
      },
    ],
  },
  {
    id: 'elena-vance',
    name: 'Elena Vance',
    kind: 'dm',
    status: 'idle',
    topic: 'Direct conversation',
    participants: ['Elena Vance', 'You'],
    messages: [
      {
        id: 'e1',
        sender: 'Elena Vance',
        initials: 'EV',
        role: 'Frontend',
        time: '09:14',
        text: 'Left notes on keyboard navigation for threads. Ready whenever you are.',
      },
    ],
  },
];

const AUTO_REPLIES: Record<string, { sender: string; initials: string; text: string }> = {
  'product-launch': {
    sender: 'Elena Vance',
    initials: 'EV',
    text: 'Received immediately on my end. Ready to ship whenever you give the word.',
  },
  'core-engine': {
    sender: 'Devon Brooks',
    initials: 'DB',
    text: 'Ack confirmed—sequence ID stayed monotonic and frame overhead is minimal.',
  },
  'maya-lin': {
    sender: 'Maya Lin',
    initials: 'ML',
    text: 'Love how crisp that feels. Let’s walk through the final flow at 2pm.',
  },
  'elena-vance': {
    sender: 'Elena Vance',
    initials: 'EV',
    text: 'Got it—pulling up the thread right now.',
  },
};

const COMMAND_ITEMS = [
  { id: 'cmd-1', label: 'Jump to #product-launch', category: 'Channel', shortcut: 'G P' },
  { id: 'cmd-2', label: 'Message Maya Lin', category: 'Direct', shortcut: 'M L' },
  { id: 'cmd-3', label: 'Toggle quiet presence', category: 'Status', shortcut: '⇧ S' },
  { id: 'cmd-4', label: 'Search unread threads', category: 'Filter', shortcut: '⌘ U' },
  { id: 'cmd-5', label: 'Copy room invite link', category: 'Action', shortcut: '⌘ L' },
];

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function useFinePointer(): boolean {
  const [fine, setFine] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(pointer: fine)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: fine)');
    const onChange = (event: MediaQueryListEvent) => setFine(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return fine;
}

function useInView(threshold = 0.14) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, visible };
}

// ---------------------------------------------------------------------------
// Reusable Motion & UI Primitives
// ---------------------------------------------------------------------------

function Reveal({
  children,
  delay = 0,
  y = 22,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const { ref, visible } = useInView(0.12);
  const reduced = usePrefersReducedMotion();

  const style: CSSProperties = reduced
    ? { opacity: 1, transform: 'none' }
    : {
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : `translate3d(0, ${y}px, 0)`,
        filter: visible ? 'blur(0px)' : 'blur(4px)',
        transition: `opacity 720ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 720ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, filter 720ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
      };

  return (
    <div ref={ref} style={style} className={className}>
      {children}
    </div>
  );
}

function MagneticButton({
  children,
  onClick,
  className = '',
  strength = 0.28,
  cursorLabel = '',
  type = 'button',
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  strength?: number;
  cursorLabel?: CursorLabel;
  type?: 'button' | 'submit';
  ariaLabel?: string;
}) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);
  const reduced = usePrefersReducedMotion();
  const finePointer = useFinePointer();

  const handleMove = (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (reduced || !finePointer || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: relX * strength, y: relY * strength });
  };

  const handleLeave = () => {
    setHovered(false);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <button
      ref={btnRef}
      type={type}
      aria-label={ariaLabel}
      data-cursor={cursorLabel || undefined}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: reduced
          ? undefined
          : `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px, 0)`,
        transition: hovered
          ? 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease, border-color 200ms ease, box-shadow 250ms ease'
          : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), background-color 200ms ease, border-color 200ms ease, box-shadow 250ms ease',
      }}
      className={className}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          transform: reduced
            ? undefined
            : `translate3d(${(offset.x * 0.35).toFixed(2)}px, ${(offset.y * 0.35).toFixed(2)}px, 0)`,
          transition: hovered ? 'transform 160ms ease-out' : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}
      </span>
    </button>
  );
}

function SpotlightCell({
  children,
  className = '',
  cursorLabel = '',
}: {
  children: ReactNode;
  className?: string;
  cursorLabel?: CursorLabel;
}) {
  const cellRef = useRef<HTMLDivElement | null>(null);
  const reduced = usePrefersReducedMotion();

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (reduced || !cellRef.current) return;
    const rect = cellRef.current.getBoundingClientRect();
    cellRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cellRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cellRef}
      onMouseMove={handleMove}
      data-cursor={cursorLabel || undefined}
      className={`spotlight-cell relative overflow-hidden ${className}`}
    >
      {children}
    </div>
  );
}

function PresenceDot({
  state = 'online',
  size = 'sm',
}: {
  state?: 'online' | 'idle';
  size?: 'sm' | 'md';
}) {
  const dim = size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5';
  if (state === 'idle') {
    return (
      <span className={`relative inline-flex ${dim} rounded-full bg-zinc-300 ring-2 ring-white`} />
    );
  }
  return (
    <span className={`relative inline-flex ${dim} items-center justify-center`}>
      <span className="presence-ring absolute inset-0 rounded-full bg-[#2F5AF6]/45" />
      <span className={`relative inline-flex ${dim} rounded-full bg-[#2F5AF6] ring-2 ring-white`} />
    </span>
  );
}

function TypingDots({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-[3px] ${className}`} aria-hidden="true">
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#2F5AF6]" style={{ animationDelay: '0ms' }} />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#2F5AF6]" style={{ animationDelay: '150ms' }} />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[#2F5AF6]" style={{ animationDelay: '300ms' }} />
    </span>
  );
}

function RelayLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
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

// ---------------------------------------------------------------------------
// Custom Precision Cursor Follower (Desktop Fine Pointer Only)
// ---------------------------------------------------------------------------

function CustomCursor() {
  const reduced = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [label, setLabel] = useState<string>('');
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduced || !finePointer) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let rafId = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      setVisible(true);
      const el = (e.target as HTMLElement | null)?.closest('[data-cursor], button, a, input');
      if (el) {
        const custom = el.getAttribute('data-cursor') || '';
        setLabel(custom);
        setActive(true);
      } else {
        setLabel('');
        setActive(false);
      }
    };

    const onLeave = () => setVisible(false);

    rafId = requestAnimationFrame(tick);
    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reduced, finePointer]);

  if (reduced || !finePointer) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-50 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <div
        className={`flex items-center justify-center rounded-full border transition-all duration-200 ease-out ${
          label
            ? 'h-7 border-[#2F5AF6]/35 bg-[#111113] px-2.5 text-[10px] font-medium tracking-wide text-[#FAFAF9] shadow-sm'
            : active
              ? 'h-9 w-9 border-[#2F5AF6]/45 bg-[#2F5AF6]/[0.06]'
              : 'h-5 w-5 border-[#111113]/20 bg-transparent'
        }`}
      >
        {label || null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Application Component (Landing Page)
// ---------------------------------------------------------------------------

export function App() {
  const reduced = usePrefersReducedMotion();

  // Page entrance state
  const [mounted, setMounted] = useState(false);

  // Scroll tracking for navbar compression, progress hairline, and hero parallax
  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Navbar hover pill indicator
  const navContainerRef = useRef<HTMLDivElement | null>(null);
  const [navPill, setNavPill] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive Hero Chat Preview State
  const [channels, setChannels] = useState<ChannelPreview[]>(INITIAL_CHANNELS);
  const [activeChannelId, setActiveChannelId] = useState<string>('product-launch');
  const [draft, setDraft] = useState('');
  const [remoteTyping, setRemoteTyping] = useState<string | null>('Elena Vance');
  const composerRef = useRef<HTMLInputElement | null>(null);

  // Showcase Tabs State
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTabId>('channels');
  const [commandQuery, setCommandQuery] = useState('');
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);
  const [dmAcked, setDmAcked] = useState(false);

  // Preview Auth Modal State (lightweight frontend-only preview prompt)
  const [authModal, setAuthModal] = useState<'login' | 'signup' | null>(null);
  const [modalEmail, setModalEmail] = useState('');
  const [modalSubmitted, setModalSubmitted] = useState(false);

  // Document title
  useEffect(() => {
    document.title = 'Relay — Real-time messaging, refined';
  }, []);

  // Trigger initial smooth entrance
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Scroll listener (throttled via requestAnimationFrame)
  useEffect(() => {
    let ticking = false;
    const update = () => {
      const y = window.scrollY || 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollY(y);
      setScrollProgress(Math.min(1, Math.max(0, y / max)));
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Keyboard shortcut '/' to focus the interactive hero chat input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        composerRef.current?.focus();
        composerRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      }
      if (e.key === 'Escape') {
        setAuthModal(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reduced]);

  // Ambient live conversation simulation inside hero preview
  useEffect(() => {
    if (reduced) return;
    const t1 = window.setTimeout(() => {
      setChannels((prev) =>
        prev.map((ch) => {
          if (ch.id !== 'product-launch') return ch;
          if (ch.messages.some((m) => m.id === 'm-auto-1')) return ch;
          return {
            ...ch,
            messages: [
              ...ch.messages,
              {
                id: 'm-auto-1',
                sender: 'Elena Vance',
                initials: 'EV',
                role: 'Frontend',
                time: '10:44',
                text: 'Landing preview is live—try sending a message below to see optimistic delivery.',
              },
            ],
          };
        })
      );
      setRemoteTyping(null);
    }, 3200);

    return () => window.clearTimeout(t1);
  }, [reduced]);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? channels[0],
    [channels, activeChannelId]
  );

  const handleSelectChannel = useCallback((id: string) => {
    setActiveChannelId(id);
    setChannels((prev) => prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
    const target = INITIAL_CHANNELS.find((c) => c.id === id);
    setRemoteTyping(target?.typingUser ?? null);
  }, []);

  const handleSendMessage = useCallback(
    (textToSend?: string) => {
      const value = (textToSend ?? draft).trim();
      if (!value) return;

      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const newMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        sender: 'You',
        initials: 'YO',
        time: timeStr,
        text: value,
        isOwn: true,
        delivered: true,
      };

      const targetChannelId = activeChannelId;
      setChannels((prev) =>
        prev.map((ch) => (ch.id === targetChannelId ? { ...ch, messages: [...ch.messages, newMsg] } : ch))
      );
      if (!textToSend) setDraft('');

      const replySpec = AUTO_REPLIES[targetChannelId];
      if (replySpec) {
        setRemoteTyping(replySpec.sender);
        window.setTimeout(() => {
          const replyTime = new Date();
          const replyTimeStr = `${String(replyTime.getHours()).padStart(2, '0')}:${String(replyTime.getMinutes()).padStart(2, '0')}`;
          setChannels((prev) =>
            prev.map((ch) =>
              ch.id === targetChannelId
                ? {
                    ...ch,
                    messages: [
                      ...ch.messages,
                      {
                        id: `rep-${Date.now()}`,
                        sender: replySpec.sender,
                        initials: replySpec.initials,
                        time: replyTimeStr,
                        text: replySpec.text,
                      },
                    ],
                  }
                : ch
            )
          );
          setRemoteTyping(null);
        }, 1250);
      }
    },
    [activeChannelId, draft]
  );

  const toggleReaction = useCallback((channelId: string, messageId: string) => {
    setChannels((prev) =>
      prev.map((ch) => {
        if (ch.id !== channelId) return ch;
        return {
          ...ch,
          messages: ch.messages.map((m) => {
            if (m.id !== messageId || !m.reaction) return m;
            const nextActive = !m.reaction.active;
            return {
              ...m,
              reaction: {
                ...m.reaction,
                active: nextActive,
                count: m.reaction.count + (nextActive ? 1 : -1),
              },
            };
          }),
        };
      })
    );
  }, []);

  // Nav pill hover calculation
  const handleNavEnter = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    const container = navContainerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const lRect = e.currentTarget.getBoundingClientRect();
    setNavPill({
      left: lRect.left - cRect.left,
      width: lRect.width,
      opacity: 1,
    });
  };

  const handleNavLeave = () => {
    setNavPill((prev) => ({ ...prev, opacity: 0 }));
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const filteredCommands = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return COMMAND_ITEMS;
    return COMMAND_ITEMS.filter(
      (item) => item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [commandQuery]);

  // Subtle parallax offset for hero preview
  const heroParallaxY = reduced ? 0 : Math.min(36, scrollY * 0.06);
  const heroBadgeParallaxY = reduced ? 0 : Math.min(24, scrollY * -0.04);

  const openModal = (mode: 'login' | 'signup') => {
    setModalSubmitted(false);
    setModalEmail('');
    setAuthModal(mode);
  };

  const handleModalSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!modalEmail.trim()) return;
    setModalSubmitted(true);
  };

  return (
    <div className="relay-root min-h-screen bg-[#FAFAF9] text-[#111113] antialiased selection:bg-[#2F5AF6]/15 selection:text-[#111113]">
      {/* Embedded Design Tokens, Fonts & Keyframes */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

        .relay-root {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, sans-serif;
          background-color: #FAFAF9;
          color: #111113;
        }

        .font-mono-code {
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }

        /* Subtle editorial dot grid */
        .bg-architectural-grid {
          background-image: radial-gradient(rgba(17, 17, 19, 0.08) 1px, transparent 1px);
          background-size: 24px 24px;
        }

        /* Pointer-following radial spotlight inside feature & showcase cells */
        .spotlight-cell::before {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0;
          transition: opacity 320ms ease;
          background: radial-gradient(
            360px circle at var(--mx, 50%) var(--my, 50%),
            rgba(47, 90, 246, 0.065),
            transparent 70%
          );
        }
        .spotlight-cell:hover::before {
          opacity: 1;
        }

        /* Animated live presence ring */
        @keyframes presencePulse {
          0% {
            transform: scale(0.95);
            opacity: 0.75;
          }
          70% {
            transform: scale(2.15);
            opacity: 0;
          }
          100% {
            transform: scale(2.15);
            opacity: 0;
          }
        }
        .presence-ring {
          animation: presencePulse 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }

        /* Typing indicator dots */
        @keyframes typingWave {
          0%, 60%, 100% {
            transform: translateY(0);
            opacity: 0.35;
          }
          30% {
            transform: translateY(-3.5px);
            opacity: 1;
          }
        }
        .typing-dot {
          animation: typingWave 1.15s ease-in-out infinite;
        }

        /* Incoming message entrance */
        @keyframes messageEnter {
          from {
            opacity: 0;
            transform: translate3d(0, 8px, 0) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        .message-enter {
          animation: messageEnter 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        /* Gentle ambient signal trace */
        @keyframes signalSweep {
          0% {
            transform: translateX(-100%);
            opacity: 0;
          }
          40% {
            opacity: 0.85;
          }
          100% {
            transform: translateX(220%);
            opacity: 0;
          }
        }
        .signal-sweep {
          animation: signalSweep 3.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }

        /* Button sheen sweep on hover */
        .btn-sheen {
          position: relative;
          overflow: hidden;
        }
        .btn-sheen::after {
          content: '';
          position: absolute;
          inset: 0;
          transform: translateX(-120%) skewX(-18deg);
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.16),
            transparent
          );
          transition: transform 650ms cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .btn-sheen:hover::after {
          transform: translateX(120%) skewX(-18deg);
        }

        /* Icon micro-interactions */
        .group-icon:hover .icon-nudge-right {
          transform: translateX(3px);
        }
        .group-icon:hover .icon-lift {
          transform: translateY(-2px);
        }
        .group-icon:hover .icon-draw {
          stroke-dashoffset: 0;
        }

        /* Modal entrance */
        @keyframes modalPop {
          from {
            opacity: 0;
            transform: translate3d(0, 10px, 0) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        .modal-pop {
          animation: modalPop 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        /* Reduced motion accessibility */
        @media (prefers-reduced-motion: reduce) {
          .presence-ring,
          .typing-dot,
          .message-enter,
          .signal-sweep,
          .modal-pop {
            animation: none !important;
          }
          .btn-sheen::after {
            display: none !important;
          }
          * {
            scroll-behavior: auto !important;
          }
        }
      `}</style>

      <CustomCursor />

      {/* =================================================================== */}
      {/* 1. MINIMAL STICKY NAVBAR                                            */}
      {/* =================================================================== */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrollY > 18
            ? 'border-b border-[#111113]/[0.08] bg-[#FAFAF9]/85 backdrop-blur-md'
            : 'border-b border-transparent bg-[#FAFAF9]/60 backdrop-blur-sm'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          {/* Brand */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
            }}
            className="group inline-flex items-center gap-2.5 focus:outline-none"
          >
            <span className="transition-transform duration-300 group-hover:scale-[1.04]">
              <RelayLogo size={26} />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#111113]">
              Relay
            </span>
            <span className="hidden rounded-full border border-[#111113]/[0.08] bg-white px-2 py-0.5 text-[10px] font-medium tracking-wide text-zinc-500 sm:inline-block">
              v2.4
            </span>
          </a>

          {/* Desktop Navigation with sliding hover pill */}
          <nav
            ref={navContainerRef}
            onMouseLeave={handleNavLeave}
            aria-label="Primary"
            className="relative hidden items-center gap-1 md:flex"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -z-10 h-8 -translate-y-1/2 rounded-full bg-[#111113]/[0.05] transition-all duration-200 ease-out"
              style={{
                left: navPill.left,
                width: navPill.width,
                opacity: navPill.opacity,
              }}
            />
            {[
              { label: 'Features', id: 'features' },
              { label: 'Product', id: 'showcase' },
              { label: 'Security', id: 'security' },
              { label: 'Preview', id: 'hero-preview' },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onMouseEnter={handleNavEnter}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(item.id);
                }}
                className="rounded-full px-3.5 py-1.5 text-[13.5px] font-medium text-zinc-600 transition-colors duration-150 hover:text-[#111113]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => openModal('login')}
              className="hidden rounded-full px-3.5 py-1.5 text-[13.5px] font-medium text-zinc-600 transition-colors duration-150 hover:bg-[#111113]/[0.04] hover:text-[#111113] sm:inline-flex"
            >
              Login
            </button>

            <MagneticButton
              onClick={() => openModal('signup')}
              strength={0.22}
              className="btn-sheen group-icon inline-flex items-center rounded-full bg-[#111113] px-4 py-1.5 text-[13.5px] font-medium text-[#FAFAF9] shadow-[0_1px_2px_rgba(17,17,19,0.12)] hover:bg-[#232327] active:scale-[0.98]"
            >
              <span>Get Started</span>
              <svg
                width="13"
                height="13"
                viewBox="0 0 16 16"
                fill="none"
                className="icon-nudge-right transition-transform duration-200"
                aria-hidden="true"
              >
                <path
                  d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </MagneticButton>

            {/* Mobile menu toggle */}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#111113]/[0.08] bg-white text-[#111113] md:hidden"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                {mobileMenuOpen ? (
                  <path
                    d="M4 4L12 12M12 4L4 12"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M2.5 5.25H13.5M2.5 10.75H13.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#111113]/[0.07] bg-[#FAFAF9] px-5 py-4 md:hidden">
            <div className="flex flex-col gap-1">
              {[
                { label: 'Features', id: 'features' },
                { label: 'Product', id: 'showcase' },
                { label: 'Security', id: 'security' },
                { label: 'Live Preview', id: 'hero-preview' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-zinc-700 hover:bg-[#111113]/[0.04]"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openModal('login');
                }}
                className="mt-1 rounded-lg border border-[#111113]/[0.08] bg-white px-3 py-2 text-left text-sm font-medium text-[#111113]"
              >
                Login
              </button>
            </div>
          </div>
        )}

        {/* Hairline Scroll Progress Bar */}
        <div className="h-[1px] w-full bg-transparent">
          <div
            className="h-full origin-left bg-[#2F5AF6]/75 transition-transform duration-75"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </header>

      <main id="top">
        {/* ================================================================= */}
        {/* 2. HERO SECTION + LIVE ANIMATED CHAT PREVIEW                      */}
        {/* ================================================================= */}
        <section className="relative overflow-hidden border-b border-[#111113]/[0.07] pb-24 pt-16 sm:pb-32 sm:pt-24">
          {/* Subtle architectural dot backdrop */}
          <div
            aria-hidden="true"
            className="bg-architectural-grid pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-55 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
          />

          <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
            <div className="mx-auto max-w-3xl text-center">
              {/* Eyebrow badge */}
             

              {/* Display Headline */}
              <h1
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted || reduced ? 'translate3d(0,0,0)' : 'translate3d(0,18px,0)',
                  transition:
                    'opacity 760ms cubic-bezier(0.22,1,0.36,1) 90ms, transform 760ms cubic-bezier(0.22,1,0.36,1) 90ms',
                }}
                className="text-[2.6rem] font-semibold leading-[1.06] tracking-[-0.04em] text-[#111113] sm:text-[3.75rem] lg:text-[4.35rem]"
              >
                Conversations that move at{' '}
                <span className="relative inline-block">
                  <span className="relative z-10 text-[#111113]">the speed of thought.</span>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-0 right-0 -z-0 h-3 rounded-sm bg-[#2F5AF6]/12 sm:bottom-2 sm:h-3.5"
                  />
                </span>
              </h1>

              {/* Supporting Text */}
              <p
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted || reduced ? 'translate3d(0,0,0)' : 'translate3d(0,18px,0)',
                  transition:
                    'opacity 760ms cubic-bezier(0.22,1,0.36,1) 180ms, transform 760ms cubic-bezier(0.22,1,0.36,1) 180ms',
                }}
                className="mx-auto mt-6 max-w-xl text-[16px] leading-[1.65] text-zinc-600 sm:text-[18px]"
              >
                Instant message delivery, live presence indicators, and keyboard-first threads in
                one quiet, monochromatic workspace. Zero clutter—just signal.
              </p>

              {/* CTA Group */}
              <div
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted || reduced ? 'translate3d(0,0,0)' : 'translate3d(0,16px,0)',
                  transition:
                    'opacity 760ms cubic-bezier(0.22,1,0.36,1) 260ms, transform 760ms cubic-bezier(0.22,1,0.36,1) 260ms',
                }}
                className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
              >
                <MagneticButton
                  onClick={() => openModal('signup')}
                  cursorLabel="Explore"
                  className="btn-sheen group-icon inline-flex items-center rounded-full bg-[#111113] px-6 py-3 text-[14px] font-medium text-[#FAFAF9] shadow-[0_6px_20px_-6px_rgba(17,17,19,0.4)] hover:bg-[#232327] active:scale-[0.98]"
                >
                  <span>Start a workspace</span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="icon-nudge-right transition-transform duration-200"
                    aria-hidden="true"
                  >
                    <path
                      d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </MagneticButton>

                <MagneticButton
                  onClick={() => {
                    composerRef.current?.focus();
                    scrollToSection('hero-preview');
                  }}
                  strength={0.18}
                  cursorLabel="Try live"
                  className="group-icon inline-flex items-center rounded-full border border-[#111113]/[0.12] bg-white px-5 py-3 text-[14px] font-medium text-[#111113] shadow-[0_1px_2px_rgba(17,17,19,0.04)] hover:border-[#111113]/[0.24] hover:bg-zinc-50 active:scale-[0.98]"
                >
                  <span>Try live preview</span>
                  <kbd className="ml-1.5 rounded border border-[#111113]/[0.1] bg-[#FAFAF9] px-1.5 py-0.5 font-mono-code text-[11px] text-zinc-500">
                    /
                  </kbd>
                </MagneticButton>
              </div>
            </div>

            {/* Interactive Animated Chat Interface Preview */}
            <div
              id="hero-preview"
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted || reduced
                  ? `translate3d(0, ${heroParallaxY.toFixed(1)}px, 0)`
                  : 'translate3d(0, 28px, 0)',
                transition: mounted
                  ? 'opacity 850ms cubic-bezier(0.22,1,0.36,1) 320ms'
                  : 'opacity 850ms cubic-bezier(0.22,1,0.36,1) 320ms, transform 850ms cubic-bezier(0.22,1,0.36,1) 320ms',
              }}
              className="relative mx-auto mt-14 max-w-5xl sm:mt-16"
            >
              {/* Floating Parallax Telemetry Pill */}
              <div
                style={{
                  transform: `translate3d(0, ${heroBadgeParallaxY.toFixed(1)}px, 0)`,
                }}
                className="pointer-events-none absolute -top-4 right-5 z-20 hidden items-center gap-2 rounded-full border border-[#111113]/[0.09] bg-white/95 px-3 py-1.5 shadow-[0_8px_24px_-8px_rgba(17,17,19,0.12)] backdrop-blur sm:flex"
              >
                <PresenceDot size="sm" state="online" />
                <span className="text-[11.5px] font-medium text-zinc-700">
                  Live socket preview · Interactive
                </span>
              </div>

              {/* Workspace Window Frame */}
              <div className="overflow-hidden rounded-2xl border border-[#111113]/[0.11] bg-white shadow-[0_24px_70px_-24px_rgba(17,17,19,0.16),0_2px_8px_rgba(17,17,19,0.04)]">
                {/* Window Top Chrome */}
                <div className="flex items-center justify-between border-b border-[#111113]/[0.07] bg-[#F6F6F4] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
                    <span className="ml-2 hidden text-[12px] font-medium text-zinc-500 sm:inline">
                      relay.workspace / {activeChannel.kind === 'channel' ? `#${activeChannel.name}` : activeChannel.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-1.5">
                      {['EV', 'MC', 'ST'].map((init) => (
                        <span
                          key={init}
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[#111113] text-[9px] font-medium text-white"
                        >
                          {init}
                        </span>
                      ))}
                    </div>
                    <span className="text-[11.5px] text-zinc-500">4 online</span>
                  </div>
                </div>

                {/* Window Body */}
                <div className="grid min-h-[430px] grid-cols-1 md:grid-cols-[236px_1fr]">
                  {/* Left Sidebar: Channels & Presence */}
                  <aside className="border-b border-[#111113]/[0.07] bg-[#FAFAF9]/75 p-3.5 md:border-b-0 md:border-r">
                    <div className="mb-3 flex items-center justify-between px-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
                        Channels
                      </span>
                      <span className="font-mono-code text-[10px] text-zinc-400">⌘K</span>
                    </div>

                    <div className="space-y-0.5">
                      {channels
                        .filter((c) => c.kind === 'channel')
                        .map((ch) => {
                          const isSelected = ch.id === activeChannel.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              data-cursor="Switch"
                              onClick={() => handleSelectChannel(ch.id)}
                              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-all duration-150 ${
                                isSelected
                                  ? 'bg-white font-medium text-[#111113] shadow-[0_1px_2px_rgba(17,17,19,0.06)] ring-1 ring-[#111113]/[0.07]'
                                  : 'text-zinc-600 hover:bg-[#111113]/[0.04] hover:text-[#111113]'
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span className={isSelected ? 'text-[#2F5AF6]' : 'text-zinc-400'}>#</span>
                                <span className="truncate">{ch.name}</span>
                              </span>
                              {ch.unread ? (
                                <span className="rounded-full bg-[#2F5AF6] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                                  {ch.unread}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                    </div>

                    <div className="mb-2 mt-5 px-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
                        Direct
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      {channels
                        .filter((c) => c.kind === 'dm')
                        .map((dm) => {
                          const isSelected = dm.id === activeChannel.id;
                          return (
                            <button
                              key={dm.id}
                              type="button"
                              data-cursor="Switch"
                              onClick={() => handleSelectChannel(dm.id)}
                              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-all duration-150 ${
                                isSelected
                                  ? 'bg-white font-medium text-[#111113] shadow-[0_1px_2px_rgba(17,17,19,0.06)] ring-1 ring-[#111113]/[0.07]'
                                  : 'text-zinc-600 hover:bg-[#111113]/[0.04] hover:text-[#111113]'
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <PresenceDot state={dm.status ?? 'online'} size="sm" />
                                <span className="truncate">{dm.name}</span>
                              </span>
                              {dm.status === 'online' && (
                                <span className="text-[10.5px] text-zinc-400">active</span>
                              )}
                            </button>
                          );
                        })}
                    </div>

                    {/* Active Stream Indicator */}
                    <div className="mt-6 hidden rounded-xl border border-[#111113]/[0.07] bg-white p-3 md:block">
                      <div className="flex items-center justify-between text-[11px] font-medium text-zinc-700">
                        <span>Event stream</span>
                        <span className="text-[#2F5AF6]">Synced</span>
                      </div>
                      <div className="relative mt-2 h-1 overflow-hidden rounded-full bg-zinc-100">
                        <div className="signal-sweep absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#2F5AF6]/70 to-transparent" />
                      </div>
                    </div>
                  </aside>

                  {/* Right Main Conversation Stream */}
                  <div className="flex flex-col justify-between bg-white">
                    {/* Room Header */}
                    <div className="flex items-center justify-between border-b border-[#111113]/[0.06] px-5 py-3.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[14.5px] font-semibold tracking-[-0.015em] text-[#111113]">
                            {activeChannel.kind === 'channel' ? `# ${activeChannel.name}` : activeChannel.name}
                          </span>
                          {activeChannel.kind === 'dm' && (
                            <PresenceDot state={activeChannel.status ?? 'online'} size="sm" />
                          )}
                        </div>
                        <p className="text-[12px] text-zinc-500">{activeChannel.topic}</p>
                      </div>
                      <span className="hidden rounded-full border border-[#111113]/[0.07] bg-[#FAFAF9] px-2.5 py-1 text-[11px] font-medium text-zinc-500 sm:inline-block">
                        Click any channel or type below
                      </span>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 space-y-4 px-5 py-5">
                      {activeChannel.messages.map((msg) => (
                        <div key={msg.id} className="message-enter group flex items-start gap-3">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tracking-tight ${
                              msg.isOwn
                                ? 'bg-[#2F5AF6] text-white'
                                : 'border border-[#111113]/[0.09] bg-[#F4F4F2] text-[#111113]'
                            }`}
                          >
                            {msg.initials}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2">
                              <span className="text-[13.5px] font-semibold text-[#111113]">
                                {msg.sender}
                              </span>
                              {msg.role && (
                                <span className="rounded bg-[#111113]/[0.045] px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                                  {msg.role}
                                </span>
                              )}
                              <span className="font-mono-code text-[11px] text-zinc-400">
                                {msg.time}
                              </span>
                              {msg.delivered && (
                                <span className="text-[11px] text-[#2F5AF6]" title="Delivered">
                                  ✓✓
                                </span>
                              )}
                            </div>

                            <p className="mt-1 text-[13.5px] leading-[1.55] text-zinc-700">
                              {msg.text}
                            </p>

                            {msg.codeSnippet && (
                              <div className="mt-2 overflow-x-auto rounded-lg border border-[#111113]/[0.08] bg-[#FAFAF9] px-3 py-2 font-mono-code text-[11.5px] text-zinc-700">
                                {msg.codeSnippet}
                              </div>
                            )}

                            {msg.reaction && (
                              <button
                                type="button"
                                onClick={() => toggleReaction(activeChannel.id, msg.id)}
                                className={`mt-2 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-all duration-150 ${
                                  msg.reaction.active
                                    ? 'border-[#2F5AF6]/30 bg-[#2F5AF6]/[0.07] text-[#2F5AF6]'
                                    : 'border-[#111113]/[0.08] bg-[#FAFAF9] text-zinc-600 hover:border-[#111113]/20'
                                }`}
                              >
                                <span>{msg.reaction.emoji}</span>
                                <span>{msg.reaction.count}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}

                      {/* Live Typing Indicator */}
                      {remoteTyping && (
                        <div className="message-enter flex items-center gap-2.5 pt-1 text-[12px] text-zinc-500">
                          <TypingDots />
                          <span>
                            <strong className="font-medium text-zinc-700">{remoteTyping}</strong> is
                            typing…
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Interactive Message Composer */}
                    <div className="border-t border-[#111113]/[0.07] bg-[#FAFAF9]/60 p-3.5">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSendMessage();
                        }}
                        className="flex items-center gap-2 rounded-xl border border-[#111113]/[0.1] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(17,17,19,0.03)] transition-colors focus-within:border-[#2F5AF6]/50"
                      >
                        <input
                          ref={composerRef}
                          type="text"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          placeholder={`Message ${
                            activeChannel.kind === 'channel' ? `#${activeChannel.name}` : activeChannel.name
                          } (try typing here)...`}
                          className="w-full bg-transparent text-[13.5px] text-[#111113] placeholder:text-zinc-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendMessage('Looks crisp—let’s ship the release notes.')}
                          className="hidden shrink-0 rounded-lg border border-[#111113]/[0.08] bg-[#FAFAF9] px-2.5 py-1 text-[11.5px] font-medium text-zinc-600 transition hover:border-[#111113]/20 hover:text-[#111113] sm:inline-flex"
                        >
                          Quick test
                        </button>
                        <button
                          type="submit"
                          data-cursor="Send"
                          aria-label="Send preview message"
                          className="group-icon inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#111113] text-white transition hover:bg-[#2F5AF6] active:scale-95"
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 16 16"
                            fill="none"
                            className="icon-lift transition-transform duration-200"
                            aria-hidden="true"
                          >
                            <path
                              d="M8 12.5V3.5M8 3.5L4 7.5M8 3.5L12 7.5"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 3. FEATURES SECTION (ARCHITECTURAL HAIRLINE GRID)                 */}
        {/* ================================================================= */}
        <section id="features" className="border-b border-[#111113]/[0.07] py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <Reveal className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#2F5AF6]">
                Core Capabilities
              </p>
              <h2 className="mt-3 text-[2rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#111113] sm:text-[2.65rem]">
                Engineered for immediacy, designed for calm.
              </h2>
              <p className="mt-4 text-[16px] leading-[1.65] text-zinc-600">
                Every primitive in Relay removes friction between thinking of a message and having
                the conversation move forward.
              </p>
            </Reveal>

            {/* Hairline Architectural Grid */}
            <div className="mt-14 overflow-hidden rounded-2xl border border-[#111113]/[0.09] bg-[#111113]/[0.08]">
              <div className="grid grid-cols-1 gap-px md:grid-cols-6">
                {/* Feature 1: Real-time Messaging (Wide) */}
                <Reveal delay={40} className="md:col-span-3">
                  <SpotlightCell className="group-icon flex h-full flex-col justify-between bg-[#FAFAF9] p-7 sm:p-9">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#111113]/[0.09] bg-white text-[#111113] shadow-[0_1px_2px_rgba(17,17,19,0.03)]">
                          <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                            <path
                              d="M3 9.5L7.5 14L15 4.5"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                        <span className="font-mono-code text-[11px] text-zinc-400">01 / STREAM</span>
                      </div>
                      <h3 className="mt-6 text-[19px] font-semibold tracking-[-0.02em] text-[#111113]">
                        Real-time messaging
                      </h3>
                      <p className="mt-2.5 text-[14.5px] leading-[1.6] text-zinc-600">
                        Persistent bidirectional channels stream updates directly into the thread as
                        they happen—no manual refreshes or stale message lists.
                      </p>
                    </div>

                    {/* Micro Visual: Optimistic stream */}
                    <div className="mt-7 rounded-xl border border-[#111113]/[0.07] bg-white p-3.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-zinc-700">Optimistic local render</span>
                        <span className="rounded-full bg-[#2F5AF6]/10 px-2 py-0.5 font-mono-code text-[10.5px] font-medium text-[#2F5AF6]">
                          Confirmed
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100">
                          <div className="signal-sweep h-full w-1/2 rounded-full bg-[#2F5AF6]" />
                        </div>
                        <span className="font-mono-code text-[10.5px] text-zinc-400">ACK</span>
                      </div>
                    </div>
                  </SpotlightCell>
                </Reveal>

                {/* Feature 2: Instant Delivery (Wide) */}
                <Reveal delay={100} className="md:col-span-3">
                  <SpotlightCell className="group-icon flex h-full flex-col justify-between bg-[#FAFAF9] p-7 sm:p-9">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#111113]/[0.09] bg-white text-[#111113] shadow-[0_1px_2px_rgba(17,17,19,0.03)]">
                          <svg
                            width="17"
                            height="17"
                            viewBox="0 0 18 18"
                            fill="none"
                            className="icon-nudge-right transition-transform duration-200"
                            aria-hidden="true"
                          >
                            <path
                              d="M3 9H14.5M14.5 9L10 4.5M14.5 9L10 13.5"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                        <span className="font-mono-code text-[11px] text-zinc-400">02 / DELIVERY</span>
                      </div>
                      <h3 className="mt-6 text-[19px] font-semibold tracking-[-0.02em] text-[#111113]">
                        Instant delivery
                      </h3>
                      <p className="mt-2.5 text-[14.5px] leading-[1.6] text-zinc-600">
                        Compact message payloads and resilient reconnect logic preserve message order
                        and clear delivery confirmations, even on flaky mobile networks.
                      </p>
                    </div>

                    {/* Micro Visual: Delivery state pills */}
                    <div className="mt-7 flex flex-wrap items-center gap-2 rounded-xl border border-[#111113]/[0.07] bg-white p-3.5">
                      {['Queued', 'Dispatched', 'Delivered'].map((stage, idx) => (
                        <div key={stage} className="flex items-center gap-2">
                          <span
                            className={`rounded-md px-2.5 py-1 text-[11.5px] font-medium ${
                              idx === 2
                                ? 'bg-[#111113] text-white'
                                : 'bg-[#FAFAF9] text-zinc-600 ring-1 ring-[#111113]/[0.07]'
                            }`}
                          >
                            {stage}
                          </span>
                          {idx < 2 && <span className="text-zinc-300">→</span>}
                        </div>
                      ))}
                    </div>
                  </SpotlightCell>
                </Reveal>

                {/* Feature 3: Online Presence */}
                <Reveal delay={140} className="md:col-span-2">
                  <SpotlightCell className="flex h-full flex-col justify-between bg-[#FAFAF9] p-7">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#111113]/[0.09] bg-white">
                          <PresenceDot size="md" state="online" />
                        </span>
                        <span className="font-mono-code text-[11px] text-zinc-400">03 / PRESENCE</span>
                      </div>
                      <h3 className="mt-6 text-[18px] font-semibold tracking-[-0.02em] text-[#111113]">
                        Online presence
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-[1.6] text-zinc-600">
                        See who is active in a room right now with quiet, glanceable presence rings
                        that never interrupt your flow.
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between rounded-xl border border-[#111113]/[0.07] bg-white px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <PresenceDot size="sm" state="online" />
                        <span className="text-[12px] font-medium text-zinc-700">Maya · Active</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <PresenceDot size="sm" state="idle" />
                        <span className="text-[12px] text-zinc-400">Away</span>
                      </div>
                    </div>
                  </SpotlightCell>
                </Reveal>

                {/* Feature 4: Typing Indicators */}
                <Reveal delay={190} className="md:col-span-2">
                  <SpotlightCell className="flex h-full flex-col justify-between bg-[#FAFAF9] p-7">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#111113]/[0.09] bg-white">
                          <TypingDots />
                        </span>
                        <span className="font-mono-code text-[11px] text-zinc-400">04 / SIGNALS</span>
                      </div>
                      <h3 className="mt-6 text-[18px] font-semibold tracking-[-0.02em] text-[#111113]">
                        Typing indicators
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-[1.6] text-zinc-600">
                        Debounced, ephemeral typing signals reveal when a teammate is composing a
                        reply so you never talk over each other.
                      </p>
                    </div>

                    <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-[#111113]/[0.07] bg-white px-3.5 py-2.5">
                      <TypingDots />
                      <span className="text-[12px] text-zinc-600">Sora is writing…</span>
                    </div>
                  </SpotlightCell>
                </Reveal>

                {/* Feature 5: Seamless Conversations */}
                <Reveal delay={240} className="md:col-span-2">
                  <SpotlightCell className="group-icon flex h-full flex-col justify-between bg-[#FAFAF9] p-7">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#111113]/[0.09] bg-white text-[#111113]">
                          <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                            <path
                              d="M4.5 5.5H13.5M4.5 9H10.5M4.5 12.5H8.5"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                            />
                          </svg>
                        </span>
                        <span className="font-mono-code text-[11px] text-zinc-400">05 / THREADS</span>
                      </div>
                      <h3 className="mt-6 text-[18px] font-semibold tracking-[-0.02em] text-[#111113]">
                        Seamless conversations
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-[1.6] text-zinc-600">
                        Structured side threads, keyboard shortcuts, and subtle unread markers keep
                        deep discussions organized without noise.
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between rounded-xl border border-[#111113]/[0.07] bg-white px-3.5 py-2.5">
                      <span className="text-[12px] font-medium text-zinc-700">Quick switcher</span>
                      <div className="flex items-center gap-1 font-mono-code text-[11px] text-zinc-500">
                        <kbd className="rounded border border-[#111113]/10 bg-[#FAFAF9] px-1.5 py-0.5 transition-transform duration-150 group-hover:-translate-y-0.5">
                          ⌘
                        </kbd>
                        <kbd className="rounded border border-[#111113]/10 bg-[#FAFAF9] px-1.5 py-0.5 transition-transform delay-75 duration-150 group-hover:-translate-y-0.5">
                          K
                        </kbd>
                      </div>
                    </div>
                  </SpotlightCell>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 4. PRODUCT SHOWCASE WITH REALISTIC CHAT UI MOCKUPS                */}
        {/* ================================================================= */}
        <section id="showcase" className="border-b border-[#111113]/[0.07] bg-white py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <Reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#2F5AF6]">
                  Product Showcase
                </p>
                <h2 className="mt-3 text-[2rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#111113] sm:text-[2.65rem]">
                  Every view tailored for clarity.
                </h2>
              </div>

              {/* Interactive Tab Switcher */}
              <div
                role="tablist"
                aria-label="Product interface views"
                className="inline-flex w-fit rounded-full border border-[#111113]/[0.09] bg-[#FAFAF9] p-1"
              >
                {(
                  [
                    { id: 'channels', label: 'Channels & Threads' },
                    { id: 'presence', label: 'Direct & Presence' },
                    { id: 'command', label: 'Command Palette' },
                  ] as const
                ).map((tab) => {
                  const active = showcaseTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setShowcaseTab(tab.id)}
                      className={`rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                        active
                          ? 'bg-[#111113] text-white shadow-[0_1px_3px_rgba(17,17,19,0.2)]'
                          : 'text-zinc-600 hover:text-[#111113]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </Reveal>

            {/* Showcase Stage */}
            <Reveal delay={100} className="mt-12">
              <div className="overflow-hidden rounded-2xl border border-[#111113]/[0.1] bg-[#FAFAF9] p-4 shadow-[0_20px_55px_-28px_rgba(17,17,19,0.14)] sm:p-8">
                {/* VIEW 1: CHANNELS & THREADS */}
                {showcaseTab === 'channels' && (
                  <div className="message-enter grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.9fr]">
                    {/* Main Feed Mockup */}
                    <div className="rounded-xl border border-[#111113]/[0.08] bg-white p-5 sm:p-6">
                      <div className="flex items-center justify-between border-b border-[#111113]/[0.06] pb-4">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-code text-[14px] text-[#2F5AF6]">#</span>
                          <span className="text-[15px] font-semibold text-[#111113]">
                            design-critique
                          </span>
                          <span className="rounded-full bg-[#FAFAF9] px-2.5 py-0.5 text-[11px] font-medium text-zinc-500 ring-1 ring-[#111113]/[0.07]">
                            6 members
                          </span>
                        </div>
                        <span className="text-[12px] text-zinc-400">Today</span>
                      </div>

                      <div className="mt-5 space-y-5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111113] text-[11px] font-semibold text-white">
                            MC
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[13.5px] font-semibold text-[#111113]">
                                Marcus Chen
                              </span>
                              <span className="font-mono-code text-[11px] text-zinc-400">14:12</span>
                            </div>
                            <p className="mt-1 text-[13.5px] leading-[1.6] text-zinc-700">
                              Tightened vertical spacing across message groups and reduced border
                              contrast to 8% alpha. Feels much lighter on long threads.
                            </p>
                            {/* Embedded attachment card */}
                            <div className="mt-3 flex items-center justify-between rounded-lg border border-[#111113]/[0.08] bg-[#FAFAF9] px-3.5 py-2.5">
                              <div className="flex items-center gap-2.5">
                                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white text-[11px] font-semibold text-[#2F5AF6] ring-1 ring-[#111113]/[0.08]">
                                  UI
                                </span>
                                <div>
                                  <div className="text-[12.5px] font-medium text-[#111113]">
                                    message-density-v3.fig
                                  </div>
                                  <div className="text-[11px] text-zinc-500">
                                    Updated 4 mins ago
                                  </div>
                                </div>
                              </div>
                              <span className="rounded-md border border-[#111113]/[0.08] bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700">
                                Spec
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#111113]/[0.09] bg-[#F4F4F2] text-[11px] font-semibold text-[#111113]">
                            EV
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[13.5px] font-semibold text-[#111113]">
                                Elena Vance
                              </span>
                              <span className="font-mono-code text-[11px] text-zinc-400">14:14</span>
                            </div>
                            <p className="mt-1 text-[13.5px] leading-[1.6] text-zinc-700">
                              Tested on Safari and Chrome—scroll anchoring stays locked while new
                              replies arrive.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Side Thread Drawer Mockup */}
                    <div className="flex flex-col justify-between rounded-xl border border-[#111113]/[0.08] bg-white p-5 sm:p-6">
                      <div>
                        <div className="flex items-center justify-between border-b border-[#111113]/[0.06] pb-3.5">
                          <span className="text-[13.5px] font-semibold text-[#111113]">
                            Thread · 3 replies
                          </span>
                          <span className="rounded-full bg-[#2F5AF6]/10 px-2 py-0.5 text-[11px] font-medium text-[#2F5AF6]">
                            Live
                          </span>
                        </div>

                        <div className="mt-4 space-y-4 border-l-2 border-[#111113]/[0.08] pl-3.5">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[12.5px] font-semibold text-[#111113]">
                                Sora Takahashi
                              </span>
                              <span className="font-mono-code text-[10.5px] text-zinc-400">14:15</span>
                            </div>
                            <p className="mt-1 text-[13px] leading-[1.55] text-zinc-600">
                              Agreed on the 8% border opacity. Keeps focus squarely on the prose.
                            </p>
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[12.5px] font-semibold text-[#111113]">
                                Maya Lin
                              </span>
                              <span className="font-mono-code text-[10.5px] text-zinc-400">14:16</span>
                            </div>
                            <p className="mt-1 text-[13px] leading-[1.55] text-zinc-600">
                              Let’s promote this token set to default across channels.
                            </p>
                          </div>

                          <div className="flex items-center gap-2 text-[12px] text-zinc-500">
                            <TypingDots />
                            <span>Marcus is replying…</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 rounded-lg border border-[#111113]/[0.08] bg-[#FAFAF9] px-3 py-2 text-[12.5px] text-zinc-400">
                        Reply in thread…
                      </div>
                    </div>
                  </div>
                )}

                {/* VIEW 2: DIRECT & PRESENCE */}
                {showcaseTab === 'presence' && (
                  <div className="message-enter grid grid-cols-1 gap-5 lg:grid-cols-[0.85fr_1.4fr]">
                    {/* Active Roster Mockup */}
                    <div className="rounded-xl border border-[#111113]/[0.08] bg-white p-5">
                      <div className="flex items-center justify-between pb-3">
                        <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
                          Workspace Roster
                        </span>
                        <span className="text-[12px] font-medium text-[#2F5AF6]">3 active</span>
                      </div>

                      <div className="mt-2 space-y-2">
                        {[
                          { name: 'Maya Lin', role: 'Product Lead', status: 'online' as const, note: 'Viewing #product-launch' },
                          { name: 'Elena Vance', role: 'Frontend', status: 'online' as const, note: 'Composing reply…' },
                          { name: 'Sora Takahashi', role: 'Systems', status: 'online' as const, note: 'Active now' },
                          { name: 'Devon Brooks', role: 'Infrastructure', status: 'idle' as const, note: 'Away · 18m' },
                        ].map((person) => (
                          <div
                            key={person.name}
                            className="flex items-center justify-between rounded-lg border border-[#111113]/[0.06] bg-[#FAFAF9]/80 px-3 py-2.5"
                          >
                            <div className="flex items-center gap-2.5">
                              <PresenceDot state={person.status} size="sm" />
                              <div>
                                <div className="text-[13px] font-medium text-[#111113]">
                                  {person.name}
                                </div>
                                <div className="text-[11px] text-zinc-500">{person.note}</div>
                              </div>
                            </div>
                            <span className="text-[11px] text-zinc-400">{person.role}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 1:1 Conversation Mockup */}
                    <div className="flex flex-col justify-between rounded-xl border border-[#111113]/[0.08] bg-white p-5 sm:p-6">
                      <div>
                        <div className="flex items-center justify-between border-b border-[#111113]/[0.06] pb-4">
                          <div className="flex items-center gap-2.5">
                            <PresenceDot state="online" size="md" />
                            <div>
                              <div className="text-[14.5px] font-semibold text-[#111113]">
                                Maya Lin
                              </div>
                              <div className="text-[11.5px] text-zinc-500">
                                Online · Direct conversation
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDmAcked((v) => !v)}
                            className={`rounded-full border px-3 py-1 text-[11.5px] font-medium transition ${
                              dmAcked
                                ? 'border-[#2F5AF6]/30 bg-[#2F5AF6]/10 text-[#2F5AF6]'
                                : 'border-[#111113]/[0.1] bg-[#FAFAF9] text-zinc-700 hover:border-[#111113]/25'
                            }`}
                          >
                            {dmAcked ? '✓ Read receipt pinned' : 'Acknowledge'}
                          </button>
                        </div>

                        <div className="mt-5 space-y-4">
                          <div className="max-w-md rounded-2xl rounded-tl-sm border border-[#111113]/[0.07] bg-[#FAFAF9] px-4 py-3">
                            <p className="text-[13.5px] leading-[1.55] text-zinc-700">
                              Can we sync for 5 minutes before the release review? Just want to
                              double-check the onboarding copy.
                            </p>
                            <span className="mt-1.5 block font-mono-code text-[10.5px] text-zinc-400">
                              11:02
                            </span>
                          </div>

                          <div className="ml-auto max-w-md rounded-2xl rounded-tr-sm bg-[#111113] px-4 py-3 text-white">
                            <p className="text-[13.5px] leading-[1.55] text-zinc-100">
                              Ready right now. Jump into #product-launch whenever you’re set.
                            </p>
                            <span className="mt-1.5 block text-right font-mono-code text-[10.5px] text-zinc-400">
                              11:02 · {dmAcked ? 'Seen' : 'Delivered'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 flex items-center gap-2.5 text-[12px] text-zinc-500">
                        <TypingDots />
                        <span>Maya is typing…</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* VIEW 3: COMMAND PALETTE */}
                {showcaseTab === 'command' && (
                  <div className="message-enter mx-auto max-w-2xl rounded-xl border border-[#111113]/[0.1] bg-white shadow-[0_24px_60px_-24px_rgba(17,17,19,0.2)]">
                    <div className="flex items-center gap-3 border-b border-[#111113]/[0.08] px-4 py-3.5">
                      <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="text-zinc-400">
                        <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M12.2 12.2L15.5 15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                      <input
                        type="text"
                        value={commandQuery}
                        onChange={(e) => {
                          setCommandQuery(e.target.value);
                          setSelectedCommandIndex(0);
                        }}
                        placeholder="Filter channels, teammates, or actions…"
                        className="w-full bg-transparent text-[14px] text-[#111113] placeholder:text-zinc-400 focus:outline-none"
                      />
                      <kbd className="rounded border border-[#111113]/[0.1] bg-[#FAFAF9] px-2 py-0.5 font-mono-code text-[11px] text-zinc-500">
                        ESC
                      </kbd>
                    </div>

                    <div className="divide-y divide-[#111113]/[0.05] p-2">
                      {filteredCommands.length === 0 ? (
                        <div className="px-4 py-8 text-center text-[13px] text-zinc-500">
                          No matching commands for “{commandQuery}”
                        </div>
                      ) : (
                        filteredCommands.map((cmd, idx) => {
                          const isCurrent = idx === selectedCommandIndex;
                          return (
                            <button
                              key={cmd.id}
                              type="button"
                              onMouseEnter={() => setSelectedCommandIndex(idx)}
                              onClick={() => setSelectedCommandIndex(idx)}
                              className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left transition-colors ${
                                isCurrent ? 'bg-[#2F5AF6]/[0.08]' : 'hover:bg-[#FAFAF9]'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    isCurrent ? 'bg-[#2F5AF6]' : 'bg-zinc-300'
                                  }`}
                                />
                                <span className="text-[13.5px] font-medium text-[#111113]">
                                  {cmd.label}
                                </span>
                                <span className="rounded bg-[#111113]/[0.045] px-1.5 py-0.5 text-[10.5px] font-medium text-zinc-500">
                                  {cmd.category}
                                </span>
                              </div>
                              <kbd className="font-mono-code text-[11px] text-zinc-400">
                                {cmd.shortcut}
                              </kbd>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 5. MINIMAL SECURITY & PRIVACY SECTION (NO UNSUPPORTED CLAIMS)     */}
        {/* ================================================================= */}
        <section id="security" className="border-b border-[#111113]/[0.07] py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.9fr_1.3fr] lg:gap-16">
              <Reveal>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#2F5AF6]">
                  Security & Privacy
                </p>
                <h2 className="mt-3 text-[2rem] font-semibold leading-[1.14] tracking-[-0.03em] text-[#111113] sm:text-[2.45rem]">
                  Quiet by design. Private by architecture.
                </h2>
                <p className="mt-4 text-[15.5px] leading-[1.65] text-zinc-600">
                  We keep data boundaries explicit and predictable—no ad trackers, no attention
                  profiling, and clean separation between workspaces.
                </p>

                <div className="mt-8 inline-flex items-center gap-2.5 rounded-full border border-[#111113]/[0.08] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-zinc-700">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="text-[#2F5AF6]">
                    <path
                      d="M4.5 7V5.25C4.5 3.455 5.955 2 7.75 2H8.25C10.045 2 11.5 3.455 11.5 5.25V7M3.5 7H12.5C13.0523 7 13.5 7.44772 13.5 8V13C13.5 13.5523 13.0523 14 12.5 14H3.5C2.94772 14 2.5 13.5523 2.5 13V8C2.5 7.44772 2.94772 7 3.5 7Z"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>Zero third-party behavioral tracking</span>
                </div>
              </Reveal>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  {
                    title: 'Encrypted in transit',
                    desc: 'All web requests and real-time socket connections run over TLS to protect messages across public and private networks.',
                  },
                  {
                    title: 'Scoped room access',
                    desc: 'Channel memberships and direct conversations are verified on join so users only receive events for rooms they belong to.',
                  },
                  {
                    title: 'Ephemeral presence signals',
                    desc: 'Typing indicators and online heartbeats stay transient in memory instead of accumulating unnecessary activity logs.',
                  },
                  {
                    title: 'Minimal data footprint',
                    desc: 'Relay stores only what your team needs to communicate—without selling metadata or training external models on your chats.',
                  },
                ].map((item, idx) => (
                  <Reveal key={item.title} delay={idx * 70}>
                    <SpotlightCell className="h-full rounded-xl border border-[#111113]/[0.08] bg-white p-6 transition-colors duration-200 hover:border-[#111113]/[0.16]">
                      <div className="flex items-center gap-2.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#2F5AF6]" />
                        <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#111113]">
                          {item.title}
                        </h3>
                      </div>
                      <p className="mt-2.5 text-[14px] leading-[1.6] text-zinc-600">
                        {item.desc}
                      </p>
                    </SpotlightCell>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 6. STRONG FINAL CTA SECTION                                       */}
        {/* ================================================================= */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <Reveal>
              <SpotlightCell className="rounded-3xl border border-[#111113]/[0.1] bg-white px-6 py-16 text-center shadow-[0_24px_60px_-30px_rgba(17,17,19,0.12)] sm:px-14 sm:py-24">
                <div className="mx-auto max-w-2xl">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#111113]/[0.08] bg-[#FAFAF9] px-3 py-1 text-[12px] font-medium text-zinc-600">
                    <PresenceDot size="sm" state="online" />
                    Ready in seconds
                  </span>

                  <h2 className="mt-6 text-[2.1rem] font-semibold leading-[1.08] tracking-[-0.035em] text-[#111113] sm:text-[3.1rem]">
                    Bring clarity back to team chat.
                  </h2>

                  <p className="mx-auto mt-4 max-w-lg text-[16px] leading-[1.65] text-zinc-600">
                    Start a quiet workspace for your team—fast messaging, live presence, and a
                    calm interface you’ll actually enjoy keeping open.
                  </p>

                  <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
                    <MagneticButton
                      onClick={() => openModal('signup')}
                      cursorLabel="Explore"
                      className="btn-sheen group-icon inline-flex items-center rounded-full bg-[#111113] px-7 py-3.5 text-[14.5px] font-medium text-white shadow-[0_8px_24px_-8px_rgba(17,17,19,0.45)] hover:bg-[#232327] active:scale-[0.98]"
                    >
                      <span>Get Started</span>
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                        className="icon-nudge-right transition-transform duration-200"
                        aria-hidden="true"
                      >
                        <path
                          d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </MagneticButton>

                    <MagneticButton
                      onClick={() => openModal('login')}
                      strength={0.18}
                      className="inline-flex items-center rounded-full border border-[#111113]/[0.12] bg-[#FAFAF9] px-6 py-3.5 text-[14.5px] font-medium text-[#111113] hover:border-[#111113]/25 hover:bg-white active:scale-[0.98]"
                    >
                      Login to workspace
                    </MagneticButton>
                  </div>
                </div>
              </SpotlightCell>
            </Reveal>
          </div>
        </section>
      </main>

      {/* =================================================================== */}
      {/* 7. ELEGANT FOOTER                                                   */}
      {/* =================================================================== */}
      <footer className="border-t border-[#111113]/[0.08] bg-[#FAFAF9]">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
          <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
            <div className="col-span-2">
              <div className="flex items-center gap-2.5">
                <RelayLogo size={24} />
                <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#111113]">
                  Relay
                </span>
              </div>
              <p className="mt-3 max-w-xs text-[13.5px] leading-[1.6] text-zinc-500">
                Minimalist real-time messaging for teams who value speed, craft, and focus.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#111113]/[0.07] bg-white px-3 py-1 text-[11.5px] text-zinc-600">
                <PresenceDot size="sm" state="online" />
                <span>Realtime preview online</span>
              </div>
            </div>

            {[
              {
                heading: 'Product',
                links: [
                  { label: 'Features', target: 'features' },
                  { label: 'Showcase', target: 'showcase' },
                  { label: 'Live Preview', target: 'hero-preview' },
                ],
              },
              {
                heading: 'Architecture',
                links: [
                  { label: 'Security', target: 'security' },
                  { label: 'Presence', target: 'features' },
                  { label: 'Threads', target: 'showcase' },
                ],
              },
              {
                heading: 'Access',
                links: [
                  { label: 'Login', modal: 'login' as const },
                  { label: 'Get Started', modal: 'signup' as const },
                ],
              },
            ].map((col) => (
              <div key={col.heading}>
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
                  {col.heading}
                </h4>
                <ul className="mt-3.5 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {'target' in link ? (
                        <a
                          href={`#${link.target}`}
                          onClick={(e) => {
                            e.preventDefault();
                            scrollToSection(link.target);
                          }}
                          className="text-[13.5px] text-zinc-600 transition-colors hover:text-[#111113]"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openModal(link.modal)}
                          className="text-[13.5px] text-zinc-600 transition-colors hover:text-[#111113]"
                        >
                          {link.label}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#111113]/[0.07] pt-7 text-[12.5px] text-zinc-500 sm:flex-row sm:items-center">
            <span>© {new Date().getFullYear()} Relay. Crafted for real-time clarity.</span>
            <span className="font-mono-code text-[11.5px] text-zinc-400">
              Press / anywhere to test live chat
            </span>
          </div>
        </div>
      </footer>

      {/* =================================================================== */}
      {/* LIGHTWEIGHT FRONTEND PREVIEW MODAL (NO AUTH/BACKEND CALLS)          */}
      {/* =================================================================== */}
      {authModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111113]/35 p-4 backdrop-blur-[2px]"
          onClick={() => setAuthModal(null)}
        >
          <div
            className="modal-pop w-full max-w-md rounded-2xl border border-[#111113]/[0.1] bg-white p-6 shadow-[0_28px_70px_-20px_rgba(17,17,19,0.28)] sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <RelayLogo size={24} />
                <span className="text-[13px] font-medium text-zinc-500">
                  {authModal === 'login' ? 'Sign in' : 'Create workspace'}
                </span>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setAuthModal(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-[#111113]"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M4 4L12 12M12 4L4 12"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {modalSubmitted ? (
              <div className="mt-5">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#2F5AF6]/10 px-3 py-1 text-[12px] font-medium text-[#2F5AF6]">
                  <PresenceDot size="sm" state="online" />
                  Landing preview confirmation
                </div>
                <h3 id="preview-modal-title" className="mt-3 text-[19px] font-semibold tracking-[-0.02em] text-[#111113]">
                  You’re on the list
                </h3>
                <p className="mt-2 text-[14px] leading-[1.6] text-zinc-600">
                  This is a frontend preview for <span className="font-medium text-[#111113]">{modalEmail}</span>.
                  No backend session was created—feel free to keep exploring the interactive chat
                  above.
                </p>
                <button
                  type="button"
                  onClick={() => setAuthModal(null)}
                  className="mt-6 w-full rounded-full bg-[#111113] py-2.5 text-[13.5px] font-medium text-white transition hover:bg-[#232327]"
                >
                  Back to landing page
                </button>
              </div>
            ) : (
              <form onSubmit={handleModalSubmit} className="mt-5">
                <h3 id="preview-modal-title" className="text-[20px] font-semibold tracking-[-0.02em] text-[#111113]">
                  {authModal === 'login' ? 'Welcome back to Relay' : 'Start your Relay workspace'}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-zinc-600">
                  {authModal === 'login'
                    ? 'Enter your work email to preview the sign-in flow.'
                    : 'Enter your work email to reserve a workspace.'}
                </p>

                <label className="mt-5 block">
                  <span className="text-[12px] font-medium text-zinc-700">Work email</span>
                  <input
                    type="email"
                    required
                    autoFocus
                    value={modalEmail}
                    onChange={(e) => setModalEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="mt-1.5 w-full rounded-xl border border-[#111113]/[0.12] bg-[#FAFAF9] px-3.5 py-2.5 text-[14px] text-[#111113] placeholder:text-zinc-400 focus:border-[#2F5AF6] focus:bg-white focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  className="btn-sheen mt-5 w-full rounded-full bg-[#111113] py-2.5 text-[13.5px] font-medium text-white transition hover:bg-[#232327]"
                >
                  {authModal === 'login' ? 'Continue' : 'Create workspace'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
