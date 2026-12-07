// Lưu và đọc lịch sử chat trong localStorage dưới dạng JSON có phiên bản.
export type ChatMessage = {
  id: number;
  from: 'me' | 'ai';
  text: string;
};

type StoredChat = {
  version: number;
  messages: ChatMessage[];
};

const STORAGE_KEY = 'ai-office.chat';
const CHAT_VERSION = 1;

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 0,
    from: 'ai',
    text: 'Chào bạn! Đây là bản thử, mình chưa nối AI thật. Hỏi gì đó để xem pet phản ứng nhé.',
  },
];

function isValidMessage(item: unknown): item is ChatMessage {
  if (typeof item !== 'object' || item === null) return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'number' &&
    (candidate.from === 'me' || candidate.from === 'ai') &&
    typeof candidate.text === 'string'
  );
}

/** Đọc lịch sử chat đã lưu; trả về tin nhắn chào mặc định nếu chưa có hoặc dữ liệu hỏng. */
export function loadMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_MESSAGES;
    const parsed = JSON.parse(raw) as Partial<StoredChat>;
    if (parsed.version !== CHAT_VERSION || !Array.isArray(parsed.messages)) {
      return INITIAL_MESSAGES;
    }
    const valid = parsed.messages.filter(isValidMessage);
    return valid.length > 0 ? valid : INITIAL_MESSAGES;
  } catch {
    /* bỏ qua nếu trình duyệt chặn lưu trữ hoặc JSON lỗi */
    return INITIAL_MESSAGES;
  }
}

/** Lưu toàn bộ danh sách tin nhắn vào localStorage. */
export function saveMessages(messages: ChatMessage[]): void {
  try {
    const payload: StoredChat = { version: CHAT_VERSION, messages };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* bỏ qua nếu trình duyệt chặn hoặc đầy bộ nhớ */
  }
}

/** Xóa lịch sử đã lưu và trả về tin nhắn chào mặc định. */
export function clearMessages(): ChatMessage[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* bỏ qua nếu trình duyệt chặn lưu trữ */
  }
  return INITIAL_MESSAGES;
}
