// Lantern Bay Grand Prix — shared constants, palette, roster and item table.
// Every other module hangs its public functions off the single LB namespace,
// so the game runs from plain classic scripts (double-click file:// safe).
var LB = LB || {};

LB.WIDTH = 1280;
LB.HEIGHT = 720;
LB.TITLE = 'Lantern Bay Grand Prix';
LB.TRACK_NAME = 'Ember Cove Circuit';
LB.TOTAL_LAPS = 3;
LB.KART_COUNT = 8;

// Track geometry: the road is a ring of equal-length segments, projected
// with a pinhole camera. One segment is SEGMENT_LENGTH world units long and
// the road half-width is ROAD_WIDTH, so a kart offset of 1.0 sits exactly on
// the painted edge line.
LB.SEGMENT_LENGTH = 200;
LB.RUMBLE_SEGMENTS = 3;
LB.ROAD_WIDTH = 2100;
LB.CAMERA_HEIGHT = 1150;
LB.CAMERA_DEPTH = 0.84; // 1 / tan(fov/2), tuned for a wide kart feel
LB.PLAYER_Z = LB.CAMERA_HEIGHT * LB.CAMERA_DEPTH;
LB.DRAW_DISTANCE = 110; // segments rendered ahead of the camera
LB.FOG_DENSITY = 4.2;

// Speeds are world units per second. Top speed crosses about 34 segments
// a second; with corners, traffic and the odd spin, a lap of Ember Cove
// takes roughly fourteen seconds and the full three-lap race about
// forty-five — brisk, but readable.
LB.MAX_SPEED = LB.SEGMENT_LENGTH * 34;
LB.BOOST_SPEED = LB.MAX_SPEED * 1.42;
LB.OFFROAD_LIMIT = LB.MAX_SPEED * 0.34;
LB.ACCEL = LB.MAX_SPEED * 0.52;
LB.BRAKE_DECEL = LB.MAX_SPEED * 1.15;
LB.COAST_DECEL = LB.MAX_SPEED * 0.22;
LB.OFFROAD_DECEL = LB.MAX_SPEED * 0.95;
LB.STEER_RATE = 2.35; // road-half-widths per second at full lock
LB.CENTRIFUGAL = 0.31; // how hard a curve throws the kart outward
LB.SPIN_SECONDS = 1.15; // one hit, one full spin, then control returns

// Dusk festival palette. Road bands alternate so speed reads at a glance;
// the two edge colours are deliberately unlike anything on the karts.
LB.PALETTE = {
  skyTop: '#2b3a7d',
  skyMid: '#7a4a8f',
  skyLow: '#f2845c',
  sunCore: '#ffd98a',
  sunGlow: 'rgba(255, 170, 80, 0.55)',
  sea: '#1d5f7a',
  seaSparkle: '#7fe7ff',
  hillFar: '#3d4a7d',
  hillNear: '#2c5f4f',
  grassLight: '#3f9e63',
  grassDark: '#358a55',
  sandLight: '#e6c78d',
  sandDark: '#e0bd80',
  roadLight: '#5b5f73',
  roadDark: '#52566b',
  lanePaint: '#f6ecd7',
  rumbleLight: '#f26430',
  rumbleDark: '#f6ecd7',
  pierPlankLight: '#7d4f27',
  pierPlankDark: '#65401f',
  hudInk: '#fff7e8',
  hudPanel: 'rgba(16, 24, 46, 0.78)',
  hudEdge: 'rgba(255, 210, 140, 0.85)',
  gold: '#ffc46b'
};

// The eight racers. The player is YOU in ember orange; rivals each own a
// colour family so a kart is identifiable from half a screen away, and a
// home town on the bay for the results board.
LB.RACERS = [
  { name: 'YOU', town: 'Lantern Bay', body: '#f26430', trim: '#ffd98a', helmet: '#fff3d6', skin: '#f2b98a' },
  { name: 'MIRA', town: 'Tidepool Town', body: '#2ec4b6', trim: '#eafffb', helmet: '#0f766e', skin: '#c68642' },
  { name: 'JUNIPER', town: 'Pinefall', body: '#7bc950', trim: '#f4ffd6', helmet: '#2f6b2f', skin: '#f2b98a' },
  { name: 'SOL', town: 'Ember Cove', body: '#ffc300', trim: '#7c2d12', helmet: '#f26430', skin: '#8d5524' },
  { name: 'VIOLET', town: 'Dusk Market', body: '#9b5de5', trim: '#f1e4ff', helmet: '#5a189a', skin: '#f2c9a4' },
  { name: 'MARLIN', town: 'Gullwing Port', body: '#4361ee', trim: '#dbe7ff', helmet: '#eaf2ff', skin: '#c68642' },
  { name: 'POPPY', town: 'Festival Row', body: '#ef476f', trim: '#ffe3ec', helmet: '#ffd166', skin: '#f2b98a' },
  { name: 'SLATE', town: 'Breakwater', body: '#8d99ae', trim: '#edf2f4', helmet: '#2b2d42', skin: '#8d5524' }
];

// Item table. `glyph` is drawn in the HUD slot and on the floating pickup
// cubes; `blurb` is the one-line explanation shown when the item is won.
LB.ITEMS = {
  ember: {
    label: 'Ember Boost',
    glyph: '🔥',
    blurb: 'A burst of festival fire. Hold on!',
    colour: '#f26430'
  },
  spark: {
    label: 'Homing Spark',
    glyph: '✦',
    blurb: 'Chases the kart ahead and spins it once.',
    colour: '#ffd166'
  },
  kelp: {
    label: 'Kelp Slick',
    glyph: '🌿',
    blurb: 'Dropped behind you. Slippery for rivals.',
    colour: '#2ec4b6'
  },
  bubble: {
    label: 'Bubble Shield',
    glyph: '🫧',
    blurb: 'Blocks one hit, spark or slick.',
    colour: '#7fe7ff'
  },
  comet: {
    label: 'Festival Comet',
    glyph: '☄',
    blurb: 'Comeback comet: huge boost, cannot be spun.',
    colour: '#ff8fab'
  }
};

// Small shared maths helpers, named for what they do.
LB.clamp = function clampValue(value, low, high) {
  if (value < low) return low;
  if (value > high) return high;
  return value;
};

LB.lerp = function lerpValue(from, to, amount) {
  return from + (to - from) * amount;
};

LB.easeIn = function easeInCurve(a, b, percent) {
  return a + (b - a) * Math.pow(percent, 2);
};

LB.easeInOut = function easeInOutCurve(a, b, percent) {
  return a + (b - a) * ((-Math.cos(percent * Math.PI) / 2) + 0.5);
};

LB.overlap = function rangesOverlap(x1, w1, x2, w2, percent) {
  var half1 = (w1 * (percent || 1)) / 2;
  var half2 = (w2 * (percent || 1)) / 2;
  return !(x1 + half1 < x2 - half2 || x1 - half1 > x2 + half2);
};

// Deterministic random source for scenery placement and screenshot staging,
// so a given seed always builds the identical bay.
LB.makeSeededRandom = function makeSeededRandom(seed) {
  var state = (seed >>> 0) || 1;
  return function nextSeededRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

// Race clock formatting: m:ss.t, the one format used by HUD and results.
LB.formatRaceTime = function formatRaceTime(seconds) {
  if (!isFinite(seconds) || seconds === null || seconds === undefined) return '--:--.-';
  var totalTenths = Math.max(0, Math.round(seconds * 10));
  var minutes = Math.floor(totalTenths / 600);
  var secs = Math.floor((totalTenths % 600) / 10);
  var tenths = totalTenths % 10;
  var secText = secs < 10 ? '0' + secs : String(secs);
  return minutes + ':' + secText + '.' + tenths;
};

// Ordinal for positions: 1st, 2nd, 3rd, 4th ...
LB.ordinal = function ordinalLabel(number) {
  var suffix = 'th';
  if (number % 100 < 11 || number % 100 > 13) {
    if (number % 10 === 1) suffix = 'st';
    else if (number % 10 === 2) suffix = 'nd';
    else if (number % 10 === 3) suffix = 'rd';
  }
  return number + suffix;
};
