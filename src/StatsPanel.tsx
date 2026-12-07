import { getPreset, type UsageRecord } from './aiTypes';

type Props = {
  records: UsageRecord[];
  onClearStats: () => Promise<void>;
};

type ModelBucket = {
  key: string;
  providerName: string;
  model: string;
  calls: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  totalDurationMs: number;
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function StatsPanel({ records, onClearStats }: Props) {
  const totalCalls = records.length;
  const okCalls = records.filter((r) => r.ok).length;
  const errorCalls = totalCalls - okCalls;

  const totalPrompt = records.reduce((sum, r) => sum + r.promptTokens, 0);
  const totalCompletion = records.reduce((sum, r) => sum + r.completionTokens, 0);
  const totalTokens = records.reduce((sum, r) => sum + r.totalTokens, 0);
  const totalDurationMs = records.reduce((sum, r) => sum + r.durationMs, 0);
  const avgDurationMs = totalCalls > 0 ? Math.round(totalDurationMs / totalCalls) : 0;

  const bucketMap = new Map<string, ModelBucket>();
  for (const rec of records) {
    const bucketKey = `${rec.providerId}::${rec.model}`;
    const existing = bucketMap.get(bucketKey);
    if (existing) {
      existing.calls += 1;
      existing.promptTokens += rec.promptTokens;
      existing.completionTokens += rec.completionTokens;
      existing.totalTokens += rec.totalTokens;
      existing.totalDurationMs += rec.durationMs;
    } else {
      bucketMap.set(bucketKey, {
        key: bucketKey,
        providerName: getPreset(rec.providerId).name.split(' (')[0],
        model: rec.model,
        calls: 1,
        promptTokens: rec.promptTokens,
        completionTokens: rec.completionTokens,
        totalTokens: rec.totalTokens,
        totalDurationMs: rec.durationMs,
      });
    }
  }

  const buckets = [...bucketMap.values()].sort((a, b) => b.totalTokens - a.totalTokens);
  const recentRecords = [...records].reverse().slice(0, 20);

  return (
    <section className="panel-body" aria-label="Bảng thống kê sử dụng AI">
      <div className="stats-head">
        <span className="chat-count">
          Tổng quan sử dụng ({totalCalls} lượt gọi · 0đ với gói Free / Local)
        </span>
        <button
          type="button"
          className="clear-btn"
          onClick={onClearStats}
          disabled={totalCalls === 0}
          title="Xóa toàn bộ nhật ký thống kê token và thời gian"
        >
          Xóa thống kê
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Lượt gọi AI</span>
          <strong className="stat-value">{totalCalls}</strong>
          <span className="stat-sub">
            {okCalls} thành công · {errorCalls} lỗi
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Tổng Token</span>
          <strong className="stat-value">{totalTokens.toLocaleString('vi-VN')}</strong>
          <span className="stat-sub">
            Vào: {totalPrompt.toLocaleString('vi-VN')} · Ra:{' '}
            {totalCompletion.toLocaleString('vi-VN')}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Thời gian chờ AI</span>
          <strong className="stat-value">{formatDuration(avgDurationMs)}</strong>
          <span className="stat-sub">Tổng: {formatDuration(totalDurationMs)}</span>
        </div>
      </div>

      {totalCalls === 0 ? (
        <div className="info-box">
          <p>Chưa có lượt gọi AI nào. Hãy gửi một tin nhắn ở tab Chat để bắt đầu ghi thống kê!</p>
        </div>
      ) : (
        <>
          <h2 className="section-title">Theo nhà cung cấp &amp; model</h2>
          <div className="table-wrap">
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Nguồn / Model</th>
                  <th>Lượt</th>
                  <th>Vào</th>
                  <th>Ra</th>
                  <th>Tổng</th>
                  <th>TB thời gian</th>
                </tr>
              </thead>
              <tbody>
                {buckets.map((b) => (
                  <tr key={b.key}>
                    <td>
                      <strong>{b.providerName}</strong>
                      <div className="cell-sub">{b.model}</div>
                    </td>
                    <td>{b.calls}</td>
                    <td>{b.promptTokens.toLocaleString('vi-VN')}</td>
                    <td>{b.completionTokens.toLocaleString('vi-VN')}</td>
                    <td>
                      <strong>{b.totalTokens.toLocaleString('vi-VN')}</strong>
                    </td>
                    <td>{formatDuration(Math.round(b.totalDurationMs / b.calls))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="section-title">Lịch sử gần nhất</h2>
          <ul className="log-list">
            {recentRecords.map((r) => (
              <li key={r.id} className={`log-item ${r.ok ? '' : 'is-error'}`}>
                <div className="log-main">
                  <span className="log-time">{formatTime(r.timestamp)}</span>
                  <strong>{r.providerId}</strong>
                  <span className="log-model">{r.model}</span>
                </div>
                <div className="log-meta">
                  {r.ok ? (
                    <span>
                      {r.totalTokens.toLocaleString('vi-VN')} tok
                      {r.estimated ? ' (ước tính)' : ''} · {formatDuration(r.durationMs)}
                    </span>
                  ) : (
                    <span className="error-text">
                      Lỗi ({formatDuration(r.durationMs)}): {r.error}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
