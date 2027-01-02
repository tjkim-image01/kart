/* 일곱 세상과 열여섯 자리. 그림의 자리는 앞 그림에서 얼마나 옮겨 가는지로 적는다. 관람객은 그림 앞에 섰다가 그림을 지나 다음으로 간다. */
import { Vector3 } from 'three';

/* 색은 그림에서 가져왔다. top 하늘 위, hor 지평선, a·b 땅, s 반짝임, amp 언덕 높이 */
export const WORLDS = [
  { n: '푸른 밤', top: '#06071a', hor: '#1d1f66', a: '#2a2c92', b: '#7a6844', s: '#e2bd70', amp: 7 },
  { n: '진홍의 별', top: '#120209', hor: '#5e0719', a: '#8e0d28', b: '#1f6266', s: '#fff0ec', amp: 9 },
  { n: '꿈꾸는 들', top: '#050c07', hor: '#234020', a: '#3f7030', b: '#86b552', s: '#ecc678', amp: 4 },
  { n: '부채의 달', top: '#07060e', hor: '#3b2a54', a: '#1c7474', b: '#6a4c38', s: '#f6e7c4', amp: 6 },
  { n: '백쉰셋의 바다', top: '#02131e', hor: '#0b4e69', a: '#0f6a8a', b: '#b8943f', s: '#e8f6f4', amp: 3.4 },
  { n: '꽃밭', top: '#10050e', hor: '#4d2242', a: '#4a7034', b: '#a24a5e', s: '#ffe8d2', amp: 3 },
  { n: '작은 별', top: '#03141a', hor: '#15535c', a: '#bb6f76', b: '#1f9092', s: '#ffdccb', amp: 8 }
];
/* id, 세상, 옮겨 갈 x·z, 높이, 그림의 긴 변(m), side: 1이면 옆으로 비켜 지나간다 */
const PLAN = [
  ['w08', 0, 0, 0, 4.7, 8], ['w07', 1, 9, -38, 4.8, 8], ['w06', 2, -13, -38, 4.6, 8], ['w12', 2, -7, -36, 5.2, 9.4],
  ['w09', 3, 11, -38, 5.4, 7.6, 1], ['w10', 3, 13, -28, 6.6, 7.6, -1], ['w11', 3, -6, -30, 6, 7.6, -1],
  ['w05', 4, -12, -38, 5, 8], ['w03', 4, -9, -36, 6.2, 8.6], ['w04', 4, 10, -34, 4.6, 7.4],
  ['w02', 5, 12, -38, 4.7, 10], ['w01', 5, -6, -38, 4.9, 9],
  ['w13', 6, -13, -40, 5.6, 7.6], ['w14', 6, 4, -34, 7.4, 8.4], ['w15', 6, 13, -34, 6.4, 7.6], ['w16', 6, -4, -36, 8.6, 8.6]
];
let x = 0, z = 0;
export const STOPS = PLAN.map(([id, world, dx, dz, y, size, side = 0]) => { x += dx; z += dz; const w = window.WORKS.find((o) => o.id === id); return { id, world, w, side, r: w.r, W: w.r >= 1 ? size : size * w.r, H: w.r >= 1 ? size / w.r : size, c: new Vector3(x, y, z) }; });
STOPS.forEach((s, i) => { const from = i ? STOPS[i - 1].c : new Vector3(-6, 5, 40); s.n = new Vector3(from.x - s.c.x, 0, from.z - s.c.z).normalize(); });
export const END = STOPS.at(-1).c.z - 60, START = 70;
/* 세상이 바뀌는 z: 앞 세상의 마지막 그림과 새 세상의 첫 그림 사이 */
export const EDGE = WORLDS.map((_, k) => { const i = STOPS.findIndex((s) => s.world === k); return i ? (STOPS[i - 1].c.z * .72 + STOPS[i].c.z * .28) : 999; });
/* 길의 가운데 x */
export const pathX = (q) => { let a = { x: -6, z: 40 }; for (const s of STOPS) { if (q > s.c.z) { const t = Math.max(0, Math.min(1, (a.z - q) / (a.z - s.c.z))), u = t * t * (3 - 2 * t); return a.x + (s.c.x - a.x) * u; } a = s.c; } return a.x; };
export const worldAt = (q) => { let k = 0; EDGE.forEach((e, i) => { if (i && q < e) k = i; }); return k; };
