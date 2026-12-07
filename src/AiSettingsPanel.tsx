import { useState } from 'react';
import {
  getPreset,
  PROVIDER_PRESETS,
  type AiConfig,
  type ProviderId,
  type ProviderKeyMap,
} from './aiTypes';

type Props = {
  config: AiConfig;
  keys: ProviderKeyMap;
  onChangeConfig: (next: AiConfig) => void;
  onSaveKey: (providerId: ProviderId, apiKey: string) => Promise<void>;
};

export function AiSettingsPanel({ config, keys, onChangeConfig, onSaveKey }: Props) {
  const [keyInput, setKeyInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const preset = getPreset(config.providerId);
  const keyInfo = keys[config.providerId];

  function handleProviderChange(nextId: ProviderId) {
    const nextPreset = getPreset(nextId);
    setKeyInput('');
    setNotice(null);
    onChangeConfig({
      ...config,
      providerId: nextId,
      model: nextPreset.defaultModel,
      baseUrl: nextPreset.baseUrl,
    });
  }

  async function handleSaveKeyClick() {
    if (!keyInput.trim() || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      await onSaveKey(config.providerId, keyInput.trim());
      setKeyInput('');
      setNotice('Đã lưu key cục bộ vào máy bạn (được Git bỏ qua).');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Không lưu được key.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveKeyClick() {
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      await onSaveKey(config.providerId, '');
      setNotice('Đã xóa key khỏi máy.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Không xóa được key.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel-body" aria-label="Cài đặt AI">
      <div className="field">
        <label htmlFor="ai-provider">Nhà cung cấp AI</label>
        <select
          id="ai-provider"
          value={config.providerId}
          onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
        >
          {PROVIDER_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="info-box">
        <p>{preset.freeNote}</p>
        {preset.keyUrl && (
          <p className="info-link">
            Lấy key / tải chính chủ:{' '}
            <a href={preset.keyUrl} target="_blank" rel="noreferrer">
              {preset.keyUrl}
            </a>
          </p>
        )}
      </div>

      {preset.requiresKey && (
        <div className="field">
          <div className="field-head">
            <label htmlFor="ai-key">API Key ({preset.name})</label>
            <span className="key-badge">
              {keyInfo?.hasKey ? `Đã lưu: ${keyInfo.preview}` : 'Chưa có key'}
            </span>
          </div>
          <div className="inline-row">
            <input
              id="ai-key"
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder={
                keyInfo?.hasKey
                  ? 'Dán key mới nếu muốn thay thế...'
                  : 'Dán API key miễn phí của bạn vào đây...'
              }
              autoComplete="off"
            />
            <button
              type="button"
              className="btn-accent"
              onClick={handleSaveKeyClick}
              disabled={!keyInput.trim() || saving}
              title="Lưu key vào file .ai-office.keys.json trên máy bạn"
            >
              {saving ? 'Đang lưu...' : 'Lưu key'}
            </button>
            {keyInfo?.hasKey && (
              <button
                type="button"
                className="btn-ghost"
                onClick={handleRemoveKeyClick}
                disabled={saving}
                title="Xóa key đã lưu của nhà cung cấp này"
              >
                Xóa key
              </button>
            )}
          </div>
          <p className="field-hint">
            Key chỉ lưu cục bộ trong <code>.ai-office.keys.json</code> (đã chặn bởi{' '}
            <code>.gitignore</code>), không gửi lên GitHub.
          </p>
        </div>
      )}

      {config.providerId !== 'demo' && (
        <>
          <div className="field">
            <div className="field-head">
              <label htmlFor="ai-model">Tên Model</label>
              {preset.defaultModel && config.model !== preset.defaultModel && (
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => onChangeConfig({ ...config, model: preset.defaultModel })}
                >
                  Dùng mặc định ({preset.defaultModel})
                </button>
              )}
            </div>
            <input
              id="ai-model"
              value={config.model}
              onChange={(e) => onChangeConfig({ ...config, model: e.target.value })}
              placeholder="Ví dụ: llama-3.3-70b-versatile"
            />
          </div>

          <div className="field">
            <label htmlFor="ai-baseurl">Base URL (chuẩn OpenAI /v1)</label>
            <input
              id="ai-baseurl"
              value={config.baseUrl}
              onChange={(e) => onChangeConfig({ ...config, baseUrl: e.target.value })}
              placeholder="https://api.groq.com/openai/v1"
            />
          </div>
        </>
      )}

      <div className="field">
        <label htmlFor="ai-system">Vai trò / chỉ dẫn cho AI (System prompt)</label>
        <textarea
          id="ai-system"
          rows={3}
          value={config.systemPrompt}
          onChange={(e) => onChangeConfig({ ...config, systemPrompt: e.target.value })}
          placeholder="Nhập tính cách hoặc vai trò cho nhân viên AI..."
        />
      </div>

      {notice && <p className="notice-box">{notice}</p>}
    </section>
  );
}
