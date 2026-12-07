import { useEffect, useRef, useState } from 'react';
import './App.css';
import { AiSettingsPanel } from './AiSettingsPanel';
import {
  getPreset,
  loadAiConfig,
  saveAiConfig,
  type AiConfig,
  type ProviderId,
  type ProviderKeyMap,
  type UsageRecord,
} from './aiTypes';
import {
  clearMessages,
  INITIAL_MESSAGES,
  loadMessages,
  saveMessages,
  type ChatMessage,
} from './chatStorage';
import { Pet, STATE_LABEL, type PetState } from './Pet';
import { StatsPanel } from './StatsPanel';
import { DEFAULT_THEME, THEMES, type ThemeId } from './themes';

type TabId = 'chat' | 'stats' | 'settings';

function loadTheme(): ThemeId {
  try {
    const t = localStorage.getItem('theme') as ThemeId | null;
    if (t && THEMES.some((x) => x.id === t)) return t;
  } catch {
    /* bỏ qua nếu trình duyệt chặn lưu trữ */
  }
  return DEFAULT_THEME;
}

export default function App() {
  const [theme, setTheme] = useState<ThemeId>(loadTheme);
  const [tab, setTab] = useState<TabId>('chat');
  const [pet, setPet] = useState<PetState>('idle');
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState<ChatMessage[]>(loadMessages);
  const [aiConfig, setAiConfig] = useState<AiConfig>(loadAiConfig);
  const [keys, setKeys] = useState<ProviderKeyMap>({});
  const [stats, setStats] = useState<UsageRecord[]>([]);
  const [chatError, setChatError] = useState<string | null>(null);

  const endRef = useRef<HTMLLIElement>(null);
  const idleTimerRef = useRef<number | null>(null);

  function clearIdleTimer() {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* bỏ qua */
    }
  }, [theme]);

  useEffect(() => {
    saveMessages(msgs);
    if (tab === 'chat') {
      endRef.current?.scrollIntoView({ block: 'end' });
    }
  }, [msgs, tab]);

  useEffect(() => {
    saveAiConfig(aiConfig);
  }, [aiConfig]);

  useEffect(() => {
    let cancelled = false;
    async function loadGatewayState() {
      try {
        const [keysRes, statsRes] = await Promise.all([
          fetch('/api/keys'),
          fetch('/api/stats'),
        ]);
        if (cancelled) return;
        if (keysRes.ok) {
          const data = (await keysRes.json()) as { keys?: ProviderKeyMap };
          if (data.keys) setKeys(data.keys);
        }
        if (statsRes.ok) {
          const data = (await statsRes.json()) as { records?: UsageRecord[] };
          if (Array.isArray(data.records)) setStats(data.records);
        }
      } catch {
        /* giữ mặc định nếu gateway chưa phản hồi */
      }
    }
    void loadGatewayState();
    return () => {
      cancelled = true;
      clearIdleTimer();
    };
  }, []);

  async function handleSaveKey(providerId: ProviderId, apiKey: string) {
    const res = await fetch('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ providerId, apiKey }),
    });
    const data = (await res.json()) as { keys?: ProviderKeyMap; error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Không lưu được key.');
    }
    if (data.keys) setKeys(data.keys);
  }

  async function handleClearStats() {
    const res = await fetch('/api/stats', { method: 'DELETE' });
    if (res.ok) {
      setStats([]);
    }
  }

  async function send() {
    const t = text.trim();
    if (!t || pet === 'thinking') return;
    clearIdleTimer();
    setChatError(null);
    setText('');

    const userMsg: ChatMessage = { id: Date.now(), from: 'me', text: t };
    const nextMsgs = [...msgs, userMsg];
    setMsgs(nextMsgs);
    setPet('thinking');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: aiConfig.providerId,
          model: aiConfig.model,
          baseUrl: aiConfig.baseUrl,
          systemPrompt: aiConfig.systemPrompt,
          messages: nextMsgs,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        record?: UsageRecord;
        error?: string;
      };
      if (data.record) {
        setStats((prev) => [...prev, data.record!]);
      }
      if (!res.ok || !data.reply) {
        setChatError(data.error || 'Không nhận được phản hồi từ AI.');
        setPet('idle');
        return;
      }
      setMsgs((prev) => [...prev, { id: Date.now() + 1, from: 'ai', text: data.reply! }]);
      setPet('happy');
      idleTimerRef.current = window.setTimeout(() => {
        idleTimerRef.current = null;
        setPet('idle');
      }, 1500);
    } catch {
      setChatError('Không kết nối được tới gateway cục bộ (/api/chat).');
      setPet('idle');
    }
  }

  function handleClear() {
    clearIdleTimer();
    setChatError(null);
    setPet('idle');
    setMsgs(clearMessages());
  }

  const isDefaultOnly =
    msgs.length === INITIAL_MESSAGES.length && msgs[0]?.id === INITIAL_MESSAGES[0]?.id;
  const activePreset = getPreset(aiConfig.providerId);
  const activeLabel =
    aiConfig.providerId === 'demo'
      ? 'Demo'
      : `${activePreset.name.split(' (')[0]} · ${aiConfig.model || 'chưa chọn model'}`;

  return (
    <div className="office">
      <header className="top">
        <h1>AI Office</h1>
        <label className="theme-pick">
          Giao diện
          <select value={theme} onChange={(e) => setTheme(e.target.value as ThemeId)}>
            {THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
      </header>

      <section className="stage" aria-live="polite">
        <Pet state={pet} />
        <p className="pet-status">{STATE_LABEL[pet]}</p>
      </section>

      <main className="chat">
        <nav className="tabs" aria-label="Chức năng chính">
          <div className="tab-group">
            <button
              type="button"
              className={`tab-btn ${tab === 'chat' ? 'active' : ''}`}
              onClick={() => setTab('chat')}
            >
              Chat
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'stats' ? 'active' : ''}`}
              onClick={() => setTab('stats')}
            >
              Thống kê ({stats.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'settings' ? 'active' : ''}`}
              onClick={() => setTab('settings')}
            >
              Cài đặt AI
            </button>
          </div>
          <span className="active-ai-pill" title="Nhà cung cấp và model đang chọn">
            {activeLabel}
          </span>
        </nav>

        {tab === 'chat' && (
          <>
            <div className="chat-bar">
              <span className="chat-count">Cuộc trò chuyện ({msgs.length} tin nhắn)</span>
              <button
                type="button"
                className="clear-btn"
                onClick={handleClear}
                disabled={isDefaultOnly}
                title="Xóa toàn bộ lịch sử trò chuyện và bắt đầu lại"
              >
                Xóa lịch sử
              </button>
            </div>
            <ul className="msgs">
              {msgs.map((m) => (
                <li key={m.id} className={`msg ${m.from}`}>
                  {m.text}
                </li>
              ))}
              <li ref={endRef} className="msgs-end" aria-hidden="true" />
            </ul>
            {chatError && (
              <div className="error-banner" role="alert">
                <span>{chatError}</span>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setTab('settings')}
                >
                  Mở Cài đặt AI
                </button>
              </div>
            )}
            <div className="composer">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && send()}
                placeholder="Hỏi nhân viên AI của bạn..."
                aria-label="Tin nhắn"
              />
              <button onClick={send} disabled={!text.trim() || pet === 'thinking'}>
                Gửi
              </button>
            </div>
          </>
        )}

        {tab === 'stats' && <StatsPanel records={stats} onClearStats={handleClearStats} />}

        {tab === 'settings' && (
          <AiSettingsPanel
            config={aiConfig}
            keys={keys}
            onChangeConfig={setAiConfig}
            onSaveKey={handleSaveKey}
          />
        )}
      </main>
    </div>
  );
}
