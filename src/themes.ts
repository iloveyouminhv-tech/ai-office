// Mỗi theme chỉ là DỮ LIỆU (tên + id). Màu thật nằm trong index.css ([data-theme="..."]).
export type ThemeId = 'pink' | 'night' | 'mint';

export const THEMES: { id: ThemeId; label: string }[] = [
  { id: 'pink', label: 'Hồng pixel' },
  { id: 'night', label: 'Đêm' },
  { id: 'mint', label: 'Bạc hà' },
];

export const DEFAULT_THEME: ThemeId = 'pink';
