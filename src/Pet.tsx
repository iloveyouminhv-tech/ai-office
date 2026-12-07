// Pet vẽ từ lưới ký tự: # viền, w thân, e mắt, p má. Màu lấy từ biến CSS của theme.
export type PetState = 'idle' | 'thinking' | 'happy';

const BASE = [
  '...######...',
  '..#wwwwww#..',
  '.#wwwwwwww#.',
  '#wwwwwwwwww#',
  '#wweewweeww#',
  '#wweewweeww#',
  '#wpwwwwwwpw#',
  '#wwwwwwwwww#',
  '#wwwwwwwwww#',
  '#wwwwwwwwww#',
  '#ww#wwww#ww#',
  '.#..####..#.',
];

const EYES: Record<PetState, [string, string]> = {
  idle: ['#wweewweeww#', '#wweewweeww#'],
  thinking: ['#wweewweeww#', '#wwwwwwwwww#'],
  happy: ['#wwewwwweww#', '#wewewwewew#'],
};

const FILL: Record<string, string> = {
  '#': 'var(--pet-line)',
  w: 'var(--pet-body)',
  e: 'var(--pet-eye)',
  p: 'var(--pet-cheek)',
};

export const STATE_LABEL: Record<PetState, string> = {
  idle: 'Đang rảnh',
  thinking: 'Đang nghĩ...',
  happy: 'Xong rồi!',
};

export function Pet({ state }: { state: PetState }) {
  const rows = [...BASE];
  rows[4] = EYES[state][0];
  rows[5] = EYES[state][1];
  return (
    <svg
      className={`pet pet-${state}`}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      role="img"
      aria-label={STATE_LABEL[state]}
    >
      {rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          FILL[c] ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={FILL[c]} /> : null,
        ),
      )}
    </svg>
  );
}
