/* 영상 만들기. 런처(8790)가 켜져 있어야 한다. playwright-core 가 설치된 폴더에서:
   node <이 파일> <출력.mp4> <소리.wav> [초당 장수=60]    크롬 위치는 CHROME 환경 변수로 준다 */
import { createRequire } from 'node:module'; import { spawnSync } from 'node:child_process'; import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const { chromium } = createRequire(process.cwd() + '/')('playwright-core');
const [out, wav, fps = '60'] = process.argv.slice(2), n = 76 * fps, dir = mkdtempSync(join(tmpdir(), 'film-')), jobs = 4;
await Promise.all(Array.from({ length: jobs }, async (_, j) => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await p.goto('http://localhost:8790/oh/003/tools/film/'); await p.evaluate(() => ready());
  for (let i = Math.floor(n * j / jobs); i < Math.floor(n * (j + 1) / jobs); i++) { await p.evaluate(t => seek(t), i / fps); writeFileSync(join(dir, String(i).padStart(5, '0') + '.jpg'), await p.screenshot({ type: 'jpeg', quality: 93 })); }
  await b.close();
}));
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', fps, '-i', join(dir, '%05d.jpg'), '-i', wav, '-af', 'loudnorm=I=-15:TP=-1.2:LRA=12', '-ar', '48000', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709', '-g', String(fps * 2), '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', out], { stdio: 'inherit' });
rmSync(dir, { recursive: true, force: true }); process.exit(r.status);
