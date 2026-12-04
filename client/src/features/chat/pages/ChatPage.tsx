import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';

// Relay chat screen. Same tokens as the landing page:
// canvas #FAFAF9, ink #111113, signal #2F5AF6, zinc neutrals, hairline borders at 7-10% ink.
// Uses the landing page's existing CSS helpers: message-enter, typing-dot, presence-ring, font-mono-code.

interface Reply { id: string; sender: string; initials: string; time: string; text: string; isOwn?: boolean }
interface Msg {
  id: string; sender: string; initials: string; role?: string; time: string; text: string;
  isOwn?: boolean; status?: 'sending' | 'delivered'; code?: string;
  reaction?: { emoji: string; count: number; active: boolean }; replies: Reply[];
}
interface Room {
  id: string; name: string; kind: 'channel' | 'dm'; status?: 'online' | 'idle';
  unread: number; topic: string; members: number; typing?: string; messages: Msg[];
}

const now = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const SEED: Room[] = [
  {
    id: 'product-launch', name: 'product-launch', kind: 'channel', unread: 0, members: 4,
    topic: 'Release readiness and final polish', typing: 'Elena Vance',
    messages: [
      { id: 'a1', sender: 'Marcus Chen', initials: 'MC', role: 'Design', time: '10:41', replies: [],
        text: 'Updated the motion curves for message entrance. Feels noticeably calmer now.',
        reaction: { emoji: '✦', count: 3, active: true } },
      { id: 'a2', sender: 'Sora Takahashi', initials: 'ST', role: 'Systems', time: '10:42',
        text: 'Presence heartbeat and reconnect queue are holding steady across tab switches.',
        code: 'relay.presence.sync({ state: "active", room: "product-launch" })',
        replies: [
          { id: 'r1', sender: 'Devon Brooks', initials: 'DB', time: '10:43', text: 'Confirmed on my side, no dropped heartbeats.' },
        ] },
      { id: 'a3', sender: 'You', initials: 'YO', time: '10:43', isOwn: true, status: 'delivered', replies: [],
        text: 'Tested typing indicators across two windows. Instant.' },
    ],
  },
  {
    id: 'core-engine', name: 'core-engine', kind: 'channel', unread: 2, members: 3,
    topic: 'WebSocket transport and frame ordering',
    messages: [
      { id: 'b1', sender: 'Devon Brooks', initials: 'DB', role: 'Infra', time: '09:58', replies: [],
        text: 'Optimistic local echo lands before the ack frame returns, then reconciles cleanly.' },
      { id: 'b2', sender: 'Sora Takahashi', initials: 'ST', role: 'Systems', time: '10:01', replies: [],
        text: 'Zero duplicate keys even when toggling offline mode mid-burst.',
        reaction: { emoji: '✓', count: 2, active: false } },
    ],
  },
  {
    id: 'design-critique', name: 'design-critique', kind: 'channel', unread: 0, members: 6,
    topic: 'Weekly visual review',
    messages: [
      { id: 'g1', sender: 'Marcus Chen', initials: 'MC', role: 'Design', time: '14:12', replies: [],
        text: 'Border contrast is now 8% alpha across message groups. Much lighter on long threads.' },
    ],
  },
  {
    id: 'maya-lin', name: 'Maya Lin', kind: 'dm', status: 'online', unread: 0, members: 2,
    topic: 'Product Lead', typing: 'Maya Lin',
    messages: [
      { id: 'd1', sender: 'Maya Lin', initials: 'ML', role: 'Product', time: '10:36', replies: [],
        text: 'Are we keeping the monochrome palette for the public preview?' },
      { id: 'd2', sender: 'You', initials: 'YO', time: '10:38', isOwn: true, status: 'delivered', replies: [],
        text: 'Yes. Warm off-white canvas, charcoal ink, one cobalt accent.' },
    ],
  },
  {
    id: 'elena-vance', name: 'Elena Vance', kind: 'dm', status: 'idle', unread: 1, members: 2,
    topic: 'Frontend',
    messages: [
      { id: 'e1', sender: 'Elena Vance', initials: 'EV', role: 'Frontend', time: '09:14', replies: [],
        text: 'Left notes on keyboard navigation for threads. Ready whenever you are.' },
    ],
  },
];

const REPLIES: Record<string, { sender: string; initials: string; text: string }> = {
  'product-launch': { sender: 'Elena Vance', initials: 'EV', text: 'Received. Ready to ship whenever you say.' },
  'core-engine': { sender: 'Devon Brooks', initials: 'DB', text: 'Ack confirmed. Sequence ID stayed monotonic.' },
  'design-critique': { sender: 'Marcus Chen', initials: 'MC', text: 'Good catch, I will update the spec.' },
  'maya-lin': { sender: 'Maya Lin', initials: 'ML', text: 'Looks crisp. Let us walk through the flow at 2pm.' },
  'elena-vance': { sender: 'Elena Vance', initials: 'EV', text: 'Got it, opening the thread now.' },
};

const ink = 'text-[#111113]';
const line = 'border-[#111113]/[0.07]';

function Dot({ state = 'online' }: { state?: 'online' | 'idle' }) {
  return state === 'idle' ? (
    <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-zinc-300 ring-2 ring-white" />
  ) : (
    <span className="relative inline-flex h-2 w-2 shrink-0 items-center justify-center">
      <span className="presence-ring absolute inset-0 rounded-full bg-[#2F5AF6]/45" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2F5AF6] ring-2 ring-white" />
    </span>
  );
}

function Typing() {
  return (
    <span className="inline-flex items-center gap-[3px]" aria-hidden="true">
      {[0, 150, 300].map((d) => (
        <span key={d} className="typing-dot h-1.5 w-1.5 rounded-full bg-[#2F5AF6]" style={{ animationDelay: `${d}ms` }} />
      ))}
    </span>
  );
}

function Avatar({ initials, own }: { initials: string; own?: boolean }) {
  return (
    <div
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
        own ? 'bg-[#2F5AF6] text-white' : 'border border-[#111113]/[0.09] bg-[#F4F4F2] text-[#111113]'
      }`}
    >
      {initials}
    </div>
  );
}

function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
      <rect width="28" height="28" rx="8" fill="#111113" />
      <path d="M8.5 15.5C8.5 11.91 11.41 9 15 9H19.5V13.5C19.5 17.09 16.59 20 13 20H8.5V15.5Z" stroke="#FAFAF9" strokeWidth="1.75" strokeLinejoin="round" />
      <circle cx="14" cy="14.5" r="2.1" fill="#2F5AF6" />
    </svg>
  );
}

export default function ChatScreen() {
  const [rooms, setRooms] = useState<Room[]>(SEED);
  const [activeId, setActiveId] = useState('product-launch');
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState<string | null>('Elena Vance');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [threadDraft, setThreadDraft] = useState('');
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const composer = useRef<HTMLTextAreaElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const room = useMemo(() => rooms.find((r) => r.id === activeId) ?? rooms[0], [rooms, activeId]);
  const thread = room.messages.find((m) => m.id === threadId) ?? null;
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms.filter((r) => r.name.toLowerCase().includes(q));
  }, [rooms, query]);

  useEffect(() => { document.title = `Relay · ${room.kind === 'channel' ? '#' : ''}${room.name}`; }, [room]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [room.messages.length, typing, activeId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuery(''); setCursor(0); setPalette((v) => !v);
      } else if (e.key === 'Escape') {
        setPalette(false); setSidebarOpen(false); setThreadId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openRoom = useCallback((id: string) => {
    setActiveId(id); setThreadId(null); setSidebarOpen(false); setPalette(false);
    setRooms((p) => p.map((r) => (r.id === id ? { ...r, unread: 0 } : r)));
    setTyping(SEED.find((r) => r.id === id)?.typing ?? null);
    composer.current?.focus();
  }, []);

  const patchMsg = (roomId: string, msgId: string, fn: (m: Msg) => Msg) =>
    setRooms((p) => p.map((r) => (r.id === roomId ? { ...r, messages: r.messages.map((m) => (m.id === msgId ? fn(m) : m)) } : r)));

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    const roomId = activeId;
    const id = `u-${Date.now()}`;
    setDraft('');
    setRooms((p) => p.map((r) => r.id === roomId
      ? { ...r, messages: [...r.messages, { id, sender: 'You', initials: 'YO', time: now(), text, isOwn: true, status: 'sending', replies: [] }] }
      : r));
    window.setTimeout(() => patchMsg(roomId, id, (m) => ({ ...m, status: 'delivered' })), 600);
    const spec = REPLIES[roomId];
    if (spec) {
      window.setTimeout(() => setTyping(spec.sender), 700);
      window.setTimeout(() => {
        setRooms((p) => p.map((r) => r.id === roomId
          ? { ...r, messages: [...r.messages, { id: `r-${Date.now()}`, sender: spec.sender, initials: spec.initials, time: now(), text: spec.text, replies: [] }] }
          : r));
        setTyping(null);
      }, 2000);
    }
  };

  const sendReply = (e: FormEvent) => {
    e.preventDefault();
    const text = threadDraft.trim();
    if (!text || !thread) return;
    patchMsg(room.id, thread.id, (m) => ({
      ...m, replies: [...m.replies, { id: `tr-${Date.now()}`, sender: 'You', initials: 'YO', time: now(), text, isOwn: true }],
    }));
    setThreadDraft('');
  };

  const react = (m: Msg) =>
    patchMsg(room.id, m.id, (x) => {
      const r = x.reaction ?? { emoji: '✦', count: 0, active: false };
      const active = !r.active;
      const count = r.count + (active ? 1 : -1);
      return { ...x, reaction: count > 0 ? { ...r, active, count } : undefined };
    });

  const onComposerKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const title = room.kind === 'channel' ? `# ${room.name}` : room.name;
  const channels = rooms.filter((r) => r.kind === 'channel');
  const dms = rooms.filter((r) => r.kind === 'dm');

  const RoomButton = ({ r }: { r: Room }) => {
    const sel = r.id === room.id;
    return (
      <button
        type="button"
        onClick={() => openRoom(r.id)}
        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors ${
          sel ? 'bg-white font-medium text-[#111113] shadow-[0_1px_2px_rgba(17,17,19,0.06)] ring-1 ring-[#111113]/[0.07]'
              : 'text-zinc-600 hover:bg-[#111113]/[0.04] hover:text-[#111113]'}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {r.kind === 'channel' ? <span className={sel ? 'text-[#2F5AF6]' : 'text-zinc-400'}>#</span> : <Dot state={r.status} />}
          <span className="truncate">{r.name}</span>
        </span>
        {r.unread > 0 && (
          <span className="rounded-full bg-[#2F5AF6] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{r.unread}</span>
        )}
      </button>
    );
  };

  return (
    <div className={`relay-root flex h-screen w-full overflow-hidden bg-[#FAFAF9] antialiased ${ink}`}>
      {/* Sidebar */}
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-[#111113]/35 md:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r ${line} bg-[#FAFAF9] transition-transform duration-200 md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className={`flex h-14 items-center gap-2.5 border-b ${line} px-4`}>
          <Logo />
          <span className="text-[15px] font-semibold tracking-[-0.02em]">Relay</span>
          <span className="ml-auto text-[12px] text-zinc-500">Northwind</span>
        </div>

        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => { setQuery(''); setCursor(0); setPalette(true); }}
            className="flex w-full items-center justify-between rounded-lg border border-[#111113]/[0.09] bg-white px-3 py-2 text-[13px] text-zinc-500 transition hover:border-[#111113]/20"
          >
            <span>Jump to…</span>
            <kbd className="font-mono-code text-[10.5px] text-zinc-400">⌘K</kbd>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Conversations">
          <p className="mb-2 px-2.5 text-[12px] font-semibold text-zinc-400">Channels</p>
          <div className="space-y-0.5">{channels.map((r) => <RoomButton key={r.id} r={r} />)}</div>
          <p className="mb-2 mt-6 px-2.5 text-[12px] font-semibold text-zinc-400">Direct messages</p>
          <div className="space-y-0.5">{dms.map((r) => <RoomButton key={r.id} r={r} />)}</div>
        </nav>

        <div className={`flex items-center gap-2.5 border-t ${line} p-3`}>
          <Avatar initials="YO" own />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium">You</div>
            <div className="flex items-center gap-1.5 text-[11.5px] text-zinc-500"><Dot /> Active</div>
          </div>
        </div>
      </aside>

      {/* Conversation */}
      <section className="flex min-w-0 flex-1 flex-col bg-white">
        <header className={`flex h-14 shrink-0 items-center justify-between border-b ${line} px-4 sm:px-5`}>
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open conversations"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#111113]/[0.08] bg-white md:hidden"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M2.5 5.25H13.5M2.5 10.75H13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[14.5px] font-semibold tracking-[-0.015em]">{title}</h1>
                {room.kind === 'dm' && <Dot state={room.status} />}
              </div>
              <p className="truncate text-[12px] text-zinc-500">{room.topic}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden -space-x-1.5 sm:flex">
              {['EV', 'MC', 'ST'].map((i) => (
                <span key={i} className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#111113] text-[9px] font-medium text-white">{i}</span>
              ))}
            </div>
            <span className="text-[12px] text-zinc-500">{room.members} members</span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:px-6">
            <div className="flex items-center gap-3 text-[12px] text-zinc-400">
              <span className={`h-px flex-1 bg-[#111113]/[0.07]`} /> Today <span className="h-px flex-1 bg-[#111113]/[0.07]" />
            </div>

            {room.messages.map((m) => (
              <div key={m.id} className="message-enter group flex items-start gap-3">
                <Avatar initials={m.initials} own={m.isOwn} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[13.5px] font-semibold">{m.sender}</span>
                    {m.role && <span className="rounded bg-[#111113]/[0.045] px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">{m.role}</span>}
                    <span className="font-mono-code text-[11px] text-zinc-400">{m.time}</span>
                    {m.status && (
                      <span className={`text-[11px] ${m.status === 'delivered' ? 'text-[#2F5AF6]' : 'text-zinc-400'}`}>
                        {m.status === 'delivered' ? 'Delivered' : 'Sending…'}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 max-w-[68ch] text-[14px] leading-[1.6] text-zinc-700">{m.text}</p>
                  {m.code && (
                    <div className="mt-2 overflow-x-auto rounded-lg border border-[#111113]/[0.08] bg-[#FAFAF9] px-3 py-2 font-mono-code text-[11.5px] text-zinc-700">{m.code}</div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {m.reaction && (
                      <button
                        type="button"
                        onClick={() => react(m)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium transition ${
                          m.reaction.active ? 'border-[#2F5AF6]/30 bg-[#2F5AF6]/[0.07] text-[#2F5AF6]'
                                            : 'border-[#111113]/[0.08] bg-[#FAFAF9] text-zinc-600 hover:border-[#111113]/20'}`}
                      >
                        <span>{m.reaction.emoji}</span><span>{m.reaction.count}</span>
                      </button>
                    )}
                    {m.replies.length > 0 && (
                      <button type="button" onClick={() => setThreadId(m.id)} className="text-[12px] font-medium text-[#2F5AF6] hover:underline">
                        {m.replies.length} {m.replies.length === 1 ? 'reply' : 'replies'}
                      </button>
                    )}
                    <span className="flex gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                      {!m.reaction && (
                        <button type="button" onClick={() => react(m)} className="rounded-md border border-[#111113]/[0.08] bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600 hover:border-[#111113]/20">
                          React
                        </button>
                      )}
                      {m.replies.length === 0 && (
                        <button type="button" onClick={() => setThreadId(m.id)} className="rounded-md border border-[#111113]/[0.08] bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600 hover:border-[#111113]/20">
                          Reply in thread
                        </button>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {typing && (
              <div className="message-enter flex items-center gap-2.5 pl-11 text-[12px] text-zinc-500">
                <Typing />
                <span><strong className="font-medium text-zinc-700">{typing}</strong> is typing…</span>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <div className={`shrink-0 border-t ${line} bg-[#FAFAF9]/60 p-3 sm:p-4`}>
          <form
            onSubmit={(e) => { e.preventDefault(); send(); }}
            className="mx-auto flex max-w-3xl items-end gap-2 rounded-xl border border-[#111113]/[0.1] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(17,17,19,0.03)] transition-colors focus-within:border-[#2F5AF6]/50"
          >
            <textarea
              ref={composer}
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onComposerKey}
              placeholder={`Message ${room.kind === 'channel' ? '#' : ''}${room.name}`}
              aria-label="Message"
              className="max-h-32 min-h-[28px] w-full resize-none bg-transparent py-1 text-[14px] text-[#111113] placeholder:text-zinc-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!draft.trim()}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#111113] text-white transition hover:bg-[#2F5AF6] active:scale-95 disabled:bg-zinc-200 disabled:text-zinc-400"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 12.5V3.5M8 3.5L4 7.5M8 3.5L12 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
          <p className="mx-auto mt-2 hidden max-w-3xl text-[11.5px] text-zinc-400 sm:block">Enter to send, Shift+Enter for a new line</p>
        </div>
      </section>

      {/* Thread drawer */}
      {thread && (
        <aside className={`fixed inset-y-0 right-0 z-40 flex w-full max-w-[360px] flex-col border-l ${line} bg-white shadow-[-20px_0_50px_-30px_rgba(17,17,19,0.2)] lg:static lg:shadow-none`}>
          <div className={`flex h-14 shrink-0 items-center justify-between border-b ${line} px-4`}>
            <span className="text-[13.5px] font-semibold">Thread in {title}</span>
            <button type="button" aria-label="Close thread" onClick={() => setThreadId(null)} className="inline-flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-[#111113]">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="flex items-start gap-3">
              <Avatar initials={thread.initials} own={thread.isOwn} />
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-[13px] font-semibold">{thread.sender}</span>
                  <span className="font-mono-code text-[11px] text-zinc-400">{thread.time}</span>
                </div>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-zinc-700">{thread.text}</p>
              </div>
            </div>
            <div className="space-y-4 border-l-2 border-[#111113]/[0.08] pl-3.5">
              {thread.replies.length === 0 && <p className="text-[13px] text-zinc-500">No replies yet. Start the thread below.</p>}
              {thread.replies.map((r) => (
                <div key={r.id} className="message-enter">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12.5px] font-semibold">{r.sender}</span>
                    <span className="font-mono-code text-[10.5px] text-zinc-400">{r.time}</span>
                  </div>
                  <p className="mt-1 text-[13px] leading-[1.55] text-zinc-600">{r.text}</p>
                </div>
              ))}
            </div>
          </div>
          <form onSubmit={sendReply} className={`shrink-0 border-t ${line} p-3`}>
            <input
              value={threadDraft}
              onChange={(e) => setThreadDraft(e.target.value)}
              placeholder="Reply in thread"
              aria-label="Reply in thread"
              className="w-full rounded-lg border border-[#111113]/[0.1] bg-[#FAFAF9] px-3 py-2 text-[13.5px] placeholder:text-zinc-400 focus:border-[#2F5AF6]/50 focus:bg-white focus:outline-none"
            />
          </form>
        </aside>
      )}

      {/* Quick switcher */}
      {palette && (
        <div role="dialog" aria-modal="true" aria-label="Jump to conversation" className="fixed inset-0 z-50 flex items-start justify-center bg-[#111113]/35 p-4 pt-[14vh] backdrop-blur-[2px]" onClick={() => setPalette(false)}>
          <div className="modal-pop w-full max-w-lg rounded-xl border border-[#111113]/[0.1] bg-white shadow-[0_24px_60px_-24px_rgba(17,17,19,0.25)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-[#111113]/[0.08] px-4 py-3.5">
              <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="text-zinc-400">
                <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M12.2 12.2L15.5 15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                autoFocus
                value={query}
                onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
                  if (e.key === 'Enter' && results[cursor]) openRoom(results[cursor].id);
                }}
                placeholder="Search channels and people"
                className="w-full bg-transparent text-[14px] placeholder:text-zinc-400 focus:outline-none"
              />
              <kbd className="font-mono-code rounded border border-[#111113]/[0.1] px-1.5 py-0.5 text-[10.5px] text-zinc-500">Esc</kbd>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="px-4 py-8 text-center text-[13px] text-zinc-500">Nothing matches “{query}”</p>
              ) : results.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => openRoom(r.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left transition-colors ${i === cursor ? 'bg-[#2F5AF6]/[0.08]' : ''}`}
                >
                  <span className="flex items-center gap-3 text-[13.5px] font-medium">
                    {r.kind === 'channel' ? <span className="text-[#2F5AF6]">#</span> : <Dot state={r.status} />}
                    {r.name}
                  </span>
                  <span className="text-[11.5px] text-zinc-500">{r.kind === 'channel' ? 'Channel' : 'Direct message'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}