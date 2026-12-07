// Gateway cục bộ chạy trong Vite dev/preview server: giữ API key trên máy, tránh lỗi CORS và ghi log token + thời gian.
import fs from 'node:fs';
import path from 'node:path';

const KEYS_FILE = '.ai-office.keys.json';
const STATS_FILE = '.ai-office.stats.json';
const MAX_STATS_RECORDS = 500;

function readJsonFile(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function maskKey(key) {
  if (!key || typeof key !== 'string') return '';
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

function buildMaskedKeys(rawKeys) {
  const result = {};
  for (const [providerId, value] of Object.entries(rawKeys)) {
    if (typeof value === 'string' && value.trim()) {
      result[providerId] = { hasKey: true, preview: maskKey(value) };
    }
  }
  return result;
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error('Dữ liệu gửi lên quá lớn.'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Dữ liệu JSON không hợp lệ.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function estimateTokens(text) {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

function appendUsageRecord(statsPath, record) {
  const current = readJsonFile(statsPath, { version: 1, records: [] });
  const records = Array.isArray(current.records) ? current.records : [];
  const next = [...records, record].slice(-MAX_STATS_RECORDS);
  writeJsonFile(statsPath, { version: 1, records: next });
}

function extractApiError(data, status) {
  if (data && typeof data === 'object') {
    if (typeof data.error === 'string') return data.error;
    if (data.error && typeof data.error.message === 'string') return data.error.message;
    if (typeof data.message === 'string') return data.message;
  }
  return `Lỗi từ nhà cung cấp AI (HTTP ${status}).`;
}

function recordFailure(statsPath, res, statusCode, { providerId, model, durationMs, error }) {
  const failRecord = {
    id: Date.now(),
    timestamp: new Date().toISOString(),
    providerId,
    model,
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    durationMs,
    estimated: false,
    ok: false,
    error,
  };
  appendUsageRecord(statsPath, failRecord);
  return sendJson(res, statusCode, { error, record: failRecord });
}

export function aiGatewayPlugin() {
  let rootDir = process.cwd();

  function attachMiddleware(middlewares) {
    const keysPath = path.join(rootDir, KEYS_FILE);
    const statsPath = path.join(rootDir, STATS_FILE);

    middlewares.use('/api', async (req, res, next) => {
      const urlPath = (req.url || '/').split('?')[0];

      if (urlPath === '/keys' && req.method === 'GET') {
        const rawKeys = readJsonFile(keysPath, {});
        return sendJson(res, 200, { keys: buildMaskedKeys(rawKeys) });
      }

      if (urlPath === '/keys' && req.method === 'POST') {
        try {
          const body = await readRequestBody(req);
          const providerId = typeof body.providerId === 'string' ? body.providerId.trim() : '';
          const apiKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';
          if (!providerId) {
            return sendJson(res, 400, { error: 'Thiếu providerId.' });
          }
          const rawKeys = readJsonFile(keysPath, {});
          if (apiKey) {
            rawKeys[providerId] = apiKey;
          } else {
            delete rawKeys[providerId];
          }
          writeJsonFile(keysPath, rawKeys);
          return sendJson(res, 200, { keys: buildMaskedKeys(rawKeys) });
        } catch (err) {
          return sendJson(res, 400, {
            error: err instanceof Error ? err.message : 'Không lưu được key.',
          });
        }
      }

      if (urlPath === '/stats' && req.method === 'GET') {
        const stats = readJsonFile(statsPath, { version: 1, records: [] });
        return sendJson(res, 200, {
          version: 1,
          records: Array.isArray(stats.records) ? stats.records : [],
        });
      }

      if (urlPath === '/stats' && req.method === 'DELETE') {
        writeJsonFile(statsPath, { version: 1, records: [] });
        return sendJson(res, 200, { version: 1, records: [] });
      }

      if (urlPath === '/chat' && req.method === 'POST') {
        const startedAt = Date.now();
        let body = {};
        try {
          body = await readRequestBody(req);
        } catch (err) {
          return sendJson(res, 400, {
            error: err instanceof Error ? err.message : 'Yêu cầu không hợp lệ.',
          });
        }

        const providerId = typeof body.providerId === 'string' ? body.providerId : 'demo';
        const model = typeof body.model === 'string' ? body.model.trim() : 'demo';
        const baseUrl = typeof body.baseUrl === 'string' ? body.baseUrl.trim() : '';
        const systemPrompt =
          typeof body.systemPrompt === 'string' ? body.systemPrompt.trim() : '';
        const messages = Array.isArray(body.messages) ? body.messages : [];

        const latestUserMsg = [...messages].reverse().find((m) => m?.from === 'me');
        const userText = typeof latestUserMsg?.text === 'string' ? latestUserMsg.text : '';

        // Chế độ Demo trả lời giả để test giao diện + thống kê khi chưa gắn key.
        if (providerId === 'demo') {
          await new Promise((r) => setTimeout(r, 500));
          const reply = `Bạn vừa hỏi: "${userText}". Đang ở chế độ Demo — hãy vào tab "Cài đặt AI" để gắn key miễn phí (Groq, OpenRouter, Gemini, Cerebras) hoặc Ollama nhé!`;
          const promptTokens = estimateTokens(systemPrompt + userText);
          const completionTokens = estimateTokens(reply);
          const record = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            providerId: 'demo',
            model: 'demo-local',
            promptTokens,
            completionTokens,
            totalTokens: promptTokens + completionTokens,
            durationMs: Date.now() - startedAt,
            estimated: true,
            ok: true,
          };
          appendUsageRecord(statsPath, record);
          return sendJson(res, 200, { reply, record });
        }

        if (!baseUrl || !model) {
          return sendJson(res, 400, {
            error: 'Thiếu Base URL hoặc tên Model trong phần Cài đặt AI.',
          });
        }

        const rawKeys = readJsonFile(keysPath, {});
        const savedKey = typeof rawKeys[providerId] === 'string' ? rawKeys[providerId].trim() : '';
        const requiresKey = providerId !== 'ollama';

        if (requiresKey && !savedKey) {
          return sendJson(res, 400, {
            error: `Chưa có API key cho "${providerId}". Vào tab "Cài đặt AI" để dán key miễn phí của bạn.`,
          });
        }

        const normalizedBase = baseUrl.replace(/\/+$/, '');
        const endpoint = normalizedBase.endsWith('/chat/completions')
          ? normalizedBase
          : `${normalizedBase}/chat/completions`;

        const openAiMessages = [];
        if (systemPrompt) {
          openAiMessages.push({ role: 'system', content: systemPrompt });
        }
        for (const item of messages.slice(-16)) {
          if (item && (item.from === 'me' || item.from === 'ai') && typeof item.text === 'string') {
            openAiMessages.push({
              role: item.from === 'me' ? 'user' : 'assistant',
              content: item.text,
            });
          }
        }

        const headers = {
          'Content-Type': 'application/json',
        };
        if (savedKey || providerId === 'ollama') {
          headers.Authorization = `Bearer ${savedKey || 'ollama'}`;
        }
        if (providerId === 'openrouter') {
          headers['HTTP-Referer'] = 'http://localhost:5173';
          headers['X-Title'] = 'AI Office';
        }

        try {
          const apiRes = await fetch(endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              model,
              messages: openAiMessages,
            }),
            signal: AbortSignal.timeout(45000),
          });

          const rawText = await apiRes.text();
          let data = null;
          try {
            data = rawText ? JSON.parse(rawText) : null;
          } catch {
            data = null;
          }

          const durationMs = Date.now() - startedAt;

          if (!apiRes.ok) {
            return recordFailure(statsPath, res, apiRes.status, {
              providerId,
              model,
              durationMs,
              error: extractApiError(data, apiRes.status),
            });
          }

          const reply =
            typeof data?.choices?.[0]?.message?.content === 'string'
              ? data.choices[0].message.content.trim()
              : '';

          if (!reply) {
            return recordFailure(statsPath, res, 502, {
              providerId,
              model,
              durationMs,
              error: 'AI trả về nội dung trống.',
            });
          }

          const hasUsage =
            data?.usage &&
            (typeof data.usage.prompt_tokens === 'number' ||
              typeof data.usage.total_tokens === 'number');
          const promptTokens =
            typeof data?.usage?.prompt_tokens === 'number'
              ? data.usage.prompt_tokens
              : estimateTokens(openAiMessages.map((m) => m.content).join(' '));
          const completionTokens =
            typeof data?.usage?.completion_tokens === 'number'
              ? data.usage.completion_tokens
              : estimateTokens(reply);
          const totalTokens =
            typeof data?.usage?.total_tokens === 'number'
              ? data.usage.total_tokens
              : promptTokens + completionTokens;

          const record = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            providerId,
            model,
            promptTokens,
            completionTokens,
            totalTokens,
            durationMs,
            estimated: !hasUsage,
            ok: true,
          };
          appendUsageRecord(statsPath, record);
          return sendJson(res, 200, { reply, record });
        } catch (err) {
          const durationMs = Date.now() - startedAt;
          const errMsg =
            err instanceof Error
              ? `Không kết nối được tới ${providerId}: ${err.message}`
              : 'Không kết nối được tới máy chủ AI.';
          return recordFailure(statsPath, res, 502, {
            providerId,
            model,
            durationMs,
            error: errMsg,
          });
        }
      }

      return next();
    });
  }

  return {
    name: 'ai-office-gateway',
    configResolved(config) {
      rootDir = config.root;
    },
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}
