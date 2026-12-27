// The live desktop at the top of the page. gl.js and schema.js are the app's own scene files.
import { SceneGL } from './gl.js';
import { SCENES, complete } from './schema.js';

const $ = id => document.getElementById(id), stage = $('stage'), note = $('note');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, quiet = { bass: 0, mid: 0, high: 0 };
let now = null, paused = still, muted = true, seen = true;

const ICONS = {
  pause: 'M8 5v14M16 5v14', play: 'M7 4.5v15l12-7.5z', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  sound: 'M4 9.5v5h4l5 4v-13l-5 4zM17 9a4 4 0 0 1 0 6', mute: 'M4 9.5v5h4l5 4v-13l-5 4zM17 9.5l4 5M21 9.5l-4 5',
};
function setButton(id, icon, label) { $(id).innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[icon]}"/></svg>`; $(id).setAttribute('aria-label', label); $(id).title = label; }
function buttons() {
  setButton('pause', paused ? 'play' : 'pause', paused ? 'Play' : 'Pause'); setButton('full', 'full', 'Full screen');
  $('sound').hidden = !now?.sound; setButton('sound', muted ? 'mute' : 'sound', muted ? 'Turn sound on' : 'Mute');
  for (const b of $('scenes').children) b.setAttribute('aria-pressed', String(now?.scene === b.dataset.id));
}

/** Puts something on the desktop and fades it in over what was there. */
function show(next) {
  const old = [...stage.children], layer = document.createElement('div'); layer.className = 'layer new'; layer.append(next.el); stage.append(layer);
  now?.stop?.(); now = next; note.textContent = ''; if (!still) paused = false; layer.offsetWidth; layer.classList.remove('new');
  setTimeout(() => old.forEach(e => e.remove()), still ? 0 : 950); apply(); buttons();
}
function apply() { const run = !paused && seen; now?.play?.(run); now?.sound?.(!muted); }

/* ---- the kinds of wallpaper ---- */

function scene(id) {
  const g = new SceneGL(id), s = complete({}, id).scene; let last = 0, frame = 0, run = false;
  const size = () => { const k = Math.min(1, 1080 / innerHeight); return [Math.round(stage.clientWidth * k), Math.round(stage.clientHeight * k)]; };
  const draw = t => { if (!run) return; g.draw(...size(), Math.min(.1, (t - last) / 1000), s, quiet); last = t; frame = requestAnimationFrame(draw); };
  g.draw(...size(), 0, s, quiet); document.body.dataset.scene = id;
  return { el: g.canvas, scene: id, play(on) { if (on === run) return; run = on; cancelAnimationFrame(frame); if (on) { last = performance.now(); frame = requestAnimationFrame(draw); } }, stop() { run = false; cancelAnimationFrame(frame); setTimeout(() => g.destroy(), 1000); } };
}
function video(src, free) {
  const v = Object.assign(document.createElement('video'), { src, loop: true, muted: true, playsInline: true });
  v.addEventListener('error', () => { if (now?.el === v) fail('This clip could not be played here. Check the link, or try it in the app.'); });
  return { el: v, play: on => on ? v.play().catch(() => {}) : v.pause(), sound: on => { v.muted = !on; }, stop: () => setTimeout(() => { v.removeAttribute('src'); v.load(); free?.(); }, 1000) };
}
function picture(src, free) {
  const i = Object.assign(new Image(), { src, alt: '' }); i.addEventListener('error', () => { if (now?.el === i) fail('This picture could not be opened. Check the link.'); });
  return { el: i, stop: () => setTimeout(() => free?.(), 1000) };
}
function youtube(id, start) {
  const f = document.createElement('iframe'), tell = (func, args = []) => f.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com');
  const q = new URLSearchParams({ autoplay: still ? 0 : 1, mute: 1, loop: 1, playlist: id, controls: 0, playsinline: 1, rel: 0, disablekb: 1, iv_load_policy: 3, enablejsapi: 1, origin: location.origin, ...(start ? { start } : {}) });
  f.src = `https://www.youtube-nocookie.com/embed/${id}?${q}`; f.allow = 'autoplay; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = 'YouTube video'; f.tabIndex = -1;
  return { el: f, play: on => tell(on ? 'playVideo' : 'pauseVideo'), sound: on => tell(on ? 'unMute' : 'mute') };
}

/* ---- the bar ---- */

function fail(text) { show(scene('ocean')); note.textContent = text; }
function open(text) {
  if (!/^https?:\/\//i.test(text)) text = 'https://' + text; let u; try { u = new URL(text); } catch { u = null; }
  if (!u || !u.hostname.includes('.') || /\s/.test(text)) { note.textContent = 'That is not a link. Copy the whole address, starting with https://'; return; }
  const yt = text.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  if (yt) return show(youtube(yt[1], parseInt(u.searchParams.get('t') || u.searchParams.get('start')) || 0));
  if (/\.(mp4|webm|m4v|mov)$/i.test(u.pathname)) return show(video(u.href));
  if (/\.(png|jpe?g|gif|webp|avif|svg)$/i.test(u.pathname)) return show(picture(u.href));
  note.textContent = 'This page can try YouTube links and direct links to a video or picture. The app also takes Vimeo links and web pages.';
}
for (const [id, s] of Object.entries(SCENES)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.title = s.title; b.setAttribute('aria-label', s.title); b.style.backgroundImage = `url(${id}.jpg)`; b.addEventListener('click', () => { if (now?.scene !== id) show(scene(id)); }); $('scenes').append(b); }
$('bar').addEventListener('submit', e => { e.preventDefault(); const t = $('link').value.trim(); t ? open(t) : $('link').focus(); });
$('link').addEventListener('input', () => { note.textContent = ''; });
function take(f) { if (!f) return; const src = URL.createObjectURL(f), free = () => URL.revokeObjectURL(src); if (f.type.startsWith('video/')) show(video(src, free)); else if (f.type.startsWith('image/')) show(picture(src, free)); else { free(); note.textContent = 'Choose a video or a picture.'; } }
$('file').addEventListener('change', e => { take(e.target.files[0]); e.target.value = ''; });
document.querySelector('.file').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file').click(); } });
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); take(e.dataTransfer.files[0]); });
$('pause').addEventListener('click', () => { paused = !paused; apply(); buttons(); });
$('sound').addEventListener('click', () => { muted = !muted; apply(); buttons(); });
$('full').addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen?.().catch(() => {}); });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; apply(); }).observe(stage);

const ua = navigator.userAgentData?.platform || navigator.userAgent;
if (!/windows/i.test(ua)) $('fine').textContent = 'Loopwall runs on Windows 11, so open this page on your PC to get it (57 MB, free).';
try { show(scene('ocean')); } catch (e) { console.warn(e); buttons(); } // without WebGL the still picture stays
