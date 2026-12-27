// Every adjustable thing about a wallpaper. The player reads values, the control window builds its controls from this.
const r = (key, label, min, max, step, def, unit = '') => ({ key, label, kind: 'range', min, max, step, def, unit });
const pick = (key, label, def, options) => ({ key, label, kind: 'select', def, options });
const color = (key, label, def) => ({ key, label, kind: 'color', def });
const toggle = (key, label, def) => ({ key, label, kind: 'toggle', def });

export const PICTURE = [
  r('brightness', 'Brightness', 0, 2, .01, 1), r('contrast', 'Contrast', 0, 2, .01, 1),
  r('saturation', 'Saturation', 0, 2, .01, 1), r('hue', 'Hue', -180, 180, 1, 0, '°'), r('blur', 'Blur', 0, 40, .5, 0, 'px'),
];
export const FRAMING = [
  pick('fit', 'Fit', 'cover', [['cover', 'Fill screen'], ['contain', 'Show whole picture'], ['stretch', 'Stretch'], ['center', 'Original size']]),
  r('zoom', 'Zoom', .5, 3, .01, 1, '×'), r('posX', 'Horizontal position', 0, 100, 1, 50, '%'), r('posY', 'Vertical position', 0, 100, 1, 50, '%'),
  toggle('flip', 'Mirror', false), color('bg', 'Border colour', '#000000'),
];
export const PLAYBACK = [
  r('speed', 'Speed', .1, 4, .05, 1, '×'), r('volume', 'Volume', 0, 100, 1, 50, '%'),
  pick('loop', 'At the end', 'jump', [['jump', 'Start again'], ['blend', 'Blend into the start']]),
  { ...r('blend', 'Blend length', .2, 5, .1, 1, 's'), when: s => s.loop === 'blend' },
];

const E = (id, label, group, params, extra = {}) => ({ id, label, group, params, ...extra });
export const EFFECTS = [
  E('waves', 'Water waves', 'Motion', [r('amount', 'Strength', 0, 1, .01, .35), r('scale', 'Size', .2, 4, .05, 1), r('speed', 'Speed', 0, 4, .05, 1)], { gl: 1, mask: 1 }),
  E('sway', 'Wind sway', 'Motion', [r('amount', 'Strength', 0, 1, .01, .3), r('scale', 'Size', .2, 4, .05, 1), r('speed', 'Speed', 0, 4, .05, 1)], { gl: 1, mask: 1 }),
  E('haze', 'Heat haze', 'Motion', [r('amount', 'Strength', 0, 1, .01, .35), r('scale', 'Size', .2, 4, .05, 1), r('speed', 'Speed', 0, 4, .05, 1)], { gl: 1, mask: 1 }),
  E('ripple', 'Pointer ripples', 'Motion', [r('amount', 'Strength', 0, 1, .01, .5), toggle('move', 'Ripple as the pointer moves', true)], { gl: 1, mouse: 1 }),
  E('parallax', 'Follow pointer', 'Camera', [r('amount', 'Distance', 0, 1, .01, .3), r('smooth', 'Smoothing', 0, 1, .01, .6), toggle('invert', 'Reverse direction', false)], { gl: 1, mouse: 1 }),
  E('drift', 'Slow drift', 'Camera', [r('amount', 'Distance', 0, 1, .01, .4), r('speed', 'Speed', .1, 4, .05, 1)], { gl: 1 }),
  E('shake', 'Camera shake', 'Camera', [r('amount', 'Strength', 0, 1, .01, .2), r('speed', 'Speed', .1, 4, .05, 1)], { gl: 1 }),
  E('pulse', 'Move to music', 'Camera', [r('zoom', 'Zoom on beat', 0, 1, .01, .3), r('light', 'Brighten on beat', 0, 1, .01, .3)], { gl: 1, audio: 1 }),
  E('fog', 'Drifting fog', 'Look', [r('amount', 'Thickness', 0, 1, .01, .4), r('speed', 'Speed', 0, 4, .05, 1), color('color', 'Colour', '#cfd8e3')], { gl: 1, mask: 1 }),
  E('chroma', 'Colour fringe', 'Look', [r('amount', 'Strength', 0, 1, .01, .25)], { gl: 1 }),
  E('glitch', 'Glitch', 'Look', [r('amount', 'Strength', 0, 1, .01, .35), r('rate', 'How often', 0, 1, .01, .3)], { gl: 1 }),
  E('scan', 'CRT scanlines', 'Look', [r('amount', 'Strength', 0, 1, .01, .35), r('curve', 'Screen curve', 0, 1, .01, .2)], { gl: 1 }),
  E('pixel', 'Pixelate', 'Look', [r('size', 'Pixel size', 2, 64, 1, 8, 'px')], { gl: 1 }),
  E('grain', 'Film grain', 'Look', [r('amount', 'Strength', 0, 1, .01, .25)], { gl: 1 }),
  E('vignette', 'Vignette', 'Look', [r('amount', 'Strength', 0, 1, .01, .5), r('soft', 'Softness', .1, 1, .01, .6)], { gl: 1 }),
  E('cycle', 'Colour cycle', 'Look', [r('speed', 'Speed', .05, 4, .05, .5)], { gl: 1 }),
  E('particles', 'Particles', 'Overlay', [
    pick('type', 'Type', 'snow', [['snow', 'Snow'], ['rain', 'Rain'], ['embers', 'Embers'], ['fireflies', 'Fireflies'], ['dust', 'Dust'], ['petals', 'Petals'], ['bubbles', 'Bubbles'], ['stars', 'Shooting stars']]),
    r('density', 'Amount', 0, 1, .01, .4), r('speed', 'Speed', .1, 4, .05, 1), r('size', 'Size', .3, 4, .05, 1), r('wind', 'Wind', -1, 1, .01, .15)], { overlay: 1 }),
  E('visualizer', 'Audio visualiser', 'Overlay', [
    pick('style', 'Style', 'bars', [['bars', 'Bars'], ['mirror', 'Mirrored bars'], ['wave', 'Line'], ['ring', 'Ring']]),
    color('color', 'Colour', '#ffffff'), r('height', 'Height', .05, 1, .01, .3), r('y', 'Position', 0, 100, 1, 100, '%'), r('gain', 'Sensitivity', .2, 3, .05, 1), r('opacity', 'Opacity', .1, 1, .01, .85)], { overlay: 1, audio: 1 }),
  E('clock', 'Clock', 'Overlay', [
    pick('format', 'Time', '24', [['24', '24-hour'], ['12', '12-hour'], ['24s', '24-hour with seconds'], ['12s', '12-hour with seconds']]),
    toggle('date', 'Show date', true), pick('font', 'Typeface', 'light', [['light', 'Light'], ['bold', 'Bold'], ['serif', 'Serif'], ['mono', 'Mono']]),
    r('size', 'Size', 2, 30, .5, 11), r('x', 'Horizontal position', 0, 100, 1, 50, '%'), r('y', 'Vertical position', 0, 100, 1, 24, '%'), color('color', 'Colour', '#ffffff')], { overlay: 1 }),
  E('playing', 'Now playing', 'Overlay', [r('size', 'Size', .5, 3, .05, 1), r('x', 'Horizontal position', 0, 100, 1, 4, '%'), r('y', 'Vertical position', 0, 100, 1, 88, '%')], { overlay: 1, media: 1 }),
];

export const SCENES = {
  aurora: { title: 'Aurora', props: [color('c1', 'Lower light', '#3df5a5'), color('c2', 'Upper light', '#8a5cff'), color('c3', 'Sky', '#050b1c'), r('speed', 'Speed', 0, 4, .05, 1), r('react', 'React to music', 0, 1, .01, .4)] },
  ocean: { title: 'Night ocean', props: [color('c1', 'Water', '#0b3550'), color('c2', 'Moonlight', '#ffd9a0'), color('c3', 'Sky', '#101a33'), r('speed', 'Speed', 0, 4, .05, 1), r('react', 'React to music', 0, 1, .01, .3)] },
  grid: { title: 'Neon grid', props: [color('c1', 'Grid', '#ff3d9a'), color('c2', 'Sun', '#ffb84d'), color('c3', 'Sky', '#150a2e'), r('speed', 'Speed', 0, 4, .05, 1), r('react', 'React to music', 0, 1, .01, .6)] },
  silk: { title: 'Silk', props: [color('c1', 'First colour', '#e4572e'), color('c2', 'Second colour', '#17324d'), color('c3', 'Highlight', '#ffd8a8'), r('speed', 'Speed', 0, 4, .05, 1), r('react', 'React to music', 0, 1, .01, .3)] },
  warp: { title: 'Star warp', props: [color('c1', 'Near stars', '#ffffff'), color('c2', 'Far stars', '#6fa8ff'), color('c3', 'Space', '#03040a'), r('speed', 'Speed', 0, 4, .05, 1), r('react', 'React to music', 0, 1, .01, .7)] },
  rainglass: { title: 'Rain on glass', props: [color('c1', 'City lights', '#ff9d4d'), color('c2', 'Second lights', '#4dc3ff'), color('c3', 'Night', '#0a1220'), r('speed', 'Speed', 0, 4, .05, 1), r('react', 'React to music', 0, 1, .01, .2)] },
};

const defaults = list => Object.fromEntries(list.map(p => [p.key, p.def]));
export const BASE = { ...defaults(PICTURE), ...defaults(FRAMING), ...defaults(PLAYBACK), trimStart: 0, trimEnd: 0, muted: false, crop: null };

/** Fills in whatever a saved wallpaper leaves out. */
export function complete(saved = {}, scene = null) {
  const out = { ...BASE, ...saved, fx: {}, scene: {} };
  for (const e of EFFECTS) out.fx[e.id] = { on: false, ...defaults(e.params), ...(saved.fx?.[e.id] || {}) };
  if (scene && SCENES[scene]) out.scene = { ...defaults(SCENES[scene].props), ...(saved.scene || {}) };
  return out;
}
