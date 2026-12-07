// Định nghĩa kiểu dữ liệu và danh sách nhà cung cấp AI miễn phí / mã nguồn mở.
export type ProviderId =
  | 'demo'
  | 'groq'
  | 'openrouter'
  | 'gemini'
  | 'cerebras'
  | 'ollama'
  | 'custom';

export type ProviderPreset = {
  id: ProviderId;
  name: string;
  baseUrl: string;
  defaultModel: string;
  requiresKey: boolean;
  freeNote: string;
  keyUrl?: string;
};

export type AiConfig = {
  version: number;
  providerId: ProviderId;
  model: string;
  baseUrl: string;
  systemPrompt: string;
};

export type ProviderKeyStatus = {
  hasKey: boolean;
  preview: string;
};

export type ProviderKeyMap = Partial<Record<ProviderId, ProviderKeyStatus>>;

export type UsageRecord = {
  id: number;
  timestamp: string;
  providerId: ProviderId;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  durationMs: number;
  estimated?: boolean;
  ok: boolean;
  error?: string;
};

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'demo',
    name: 'Demo (Không cần key)',
    baseUrl: '',
    defaultModel: 'demo-local',
    requiresKey: false,
    freeNote:
      'Chế độ giả lập trên máy để thử giao diện và bảng thống kê trước khi gắn API key thật.',
  },
  {
    id: 'groq',
    name: 'Groq (Miễn phí, siêu nhanh)',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    requiresKey: true,
    keyUrl: 'https://console.groq.com/keys',
    freeNote:
      'Chạy các model mã nguồn mở (Llama 3.3 70B...) miễn phí với tốc độ phản hồi rất nhanh, có giới hạn lượt theo phút/ngày.',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter (Model :free)',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openrouter/free',
    requiresKey: true,
    keyUrl: 'https://openrouter.ai/keys',
    freeNote:
      'Tổng hợp nhiều model mở miễn phí (dùng "openrouter/free" để tự chọn model free hoặc nhập ID đuôi ":free"). Tài khoản miễn phí giới hạn ~20 lượt/phút, ~50 lượt/ngày.',
  },
  {
    id: 'gemini',
    name: 'Google AI Studio (Gemini)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    defaultModel: 'gemini-2.5-flash',
    requiresKey: true,
    keyUrl: 'https://aistudio.google.com/apikey',
    freeNote:
      'Gói miễn phí không cần thẻ cho Gemini Flash, hiểu tiếng Việt tốt. Lưu ý: Google có thể dùng dữ liệu gói miễn phí để cải thiện sản phẩm.',
  },
  {
    id: 'cerebras',
    name: 'Cerebras (Miễn phí, tốc độ cao)',
    baseUrl: 'https://api.cerebras.ai/v1',
    defaultModel: 'qwen-3.8-27b',
    requiresKey: true,
    keyUrl: 'https://cloud.cerebras.ai/',
    freeNote:
      'Gói miễn phí tốc độ rất cao cho model mở như qwen-3.8-27b hoặc gpt-oss-120b.',
  },
  {
    id: 'ollama',
    name: 'Ollama (Chạy trên máy, 0đ)',
    baseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    requiresKey: false,
    keyUrl: 'https://ollama.com/',
    freeNote:
      'Chạy model mở ngay trên máy bạn, không cần API key và không gửi dữ liệu ra ngoài. Máy 8GB RAM nên dùng model nhẹ 1B–3B.',
  },
  {
    id: 'custom',
    name: 'Tùy chỉnh (OpenAI-compatible)',
    baseUrl: '',
    defaultModel: '',
    requiresKey: true,
    freeNote:
      'Dùng cho LM Studio, llama.cpp, hoặc bất kỳ API nào hỗ trợ chuẩn /chat/completions.',
  },
];

const CONFIG_KEY = 'ai-office.ai-config';
const CONFIG_VERSION = 1;

export const DEFAULT_AI_CONFIG: AiConfig = {
  version: CONFIG_VERSION,
  providerId: 'demo',
  model: 'demo-local',
  baseUrl: '',
  systemPrompt:
    'Bạn là trợ lý AI thân thiện trong văn phòng AI Office. Hãy trả lời ngắn gọn, rõ ràng bằng tiếng Việt.',
};

export function getPreset(providerId: ProviderId): ProviderPreset {
  return PROVIDER_PRESETS.find((p) => p.id === providerId) ?? PROVIDER_PRESETS[0];
}

export function loadAiConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_AI_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    if (parsed.version !== CONFIG_VERSION || !parsed.providerId) {
      return DEFAULT_AI_CONFIG;
    }
    const preset = getPreset(parsed.providerId);
    return {
      version: CONFIG_VERSION,
      providerId: preset.id,
      model: typeof parsed.model === 'string' ? parsed.model : preset.defaultModel,
      baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : preset.baseUrl,
      systemPrompt:
        typeof parsed.systemPrompt === 'string'
          ? parsed.systemPrompt
          : DEFAULT_AI_CONFIG.systemPrompt,
    };
  } catch {
    return DEFAULT_AI_CONFIG;
  }
}

export function saveAiConfig(config: AiConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {
    /* bỏ qua nếu trình duyệt chặn lưu trữ */
  }
}
