import { useEffect, useRef, useState } from 'react';
import './App.css';
import { Pet, STATE_LABEL, type PetState } from './Pet';
import { DEFAULT_THEME, THEMES, type ThemeId } from './themes';

type Msg = { id: number; from: 'me' | 'ai'; text: string };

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
  const [pet, setPet] = useState<PetState>('idle');
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: 0, from: 'ai', text: 'Chào bạn! Đây là bản thử, mình chưa nối AI thật. Hỏi gì đó để xem pet phản ứng nhé.' },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* bỏ qua */
    }
  }, [theme]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [msgs]);

  function send() {
    const t = text.trim();
    if (!t || pet === 'thinking') return;
    setText('');
    setMsgs((m) => [...m, { id: Date.now(), from: 'me', text: t }]);
    setPet('thinking');
    // Chỗ này sau sẽ gọi AI thật qua gateway. Hiện chỉ trả lời giả.
    setTimeout(() => {
      setMsgs((m) => [...m, { id: Date.now() + 1, from: 'ai', text: `Bạn vừa hỏi: "${t}". Phần trả lời thật sẽ nằm ở đây.` }]);
      setPet('happy');
      setTimeout(() => setPet('idle'), 1500);
    }, 1200);
  }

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
        <ul className="msgs">
          {msgs.map((m) => (
            <li key={m.id} className={`msg ${m.from}`}>
              {m.text}
            </li>
          ))}
          <div ref={endRef} />
        </ul>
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
      </main>
    </div>
  );
}
