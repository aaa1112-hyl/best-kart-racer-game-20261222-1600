// Ember Cove Circuit — the segment ring, its scenery, item-box rows,
// boost pads and the lantern-pier shortcut lane. Built once at boot from a
// short list of road pieces; everything else reads the finished ring.
var LB = LB || {};

LB.track = null;

// One road piece: ease the curve and hill in over `enter` segments, hold
// them, then ease back out. Curve sign: positive bends right.
LB.ROAD_PIECES = [
  // start straight past the grandstand and the festival arch
  { enter: 10, hold: 14, leave: 10, curve: 0, hill: 0 },
  // gentle right along the harbour wall
  { enter: 12, hold: 12, leave: 12, curve: 1.6, hill: 8 },
  // left sweep up toward the lighthouse rise
  { enter: 14, hold: 14, leave: 14, curve: -2.4, hill: 26 },
  // short straight over the crest — item boxes live here
  { enter: 8, hold: 10, leave: 8, curve: 0, hill: 6 },
  // long right, dropping toward the beach
  { enter: 16, hold: 16, leave: 16, curve: 2.8, hill: -30 },
  // the pier shortcut runs beside this left-hander
  { enter: 14, hold: 18, leave: 14, curve: -3.4, hill: -8 },
  // beach straight with boost pads on the racing line
  { enter: 10, hold: 16, leave: 10, curve: 0.4, hill: 0 },
  // tight right around the fish market stalls
  { enter: 12, hold: 12, leave: 12, curve: 4.2, hill: 12 },
  // S-bend through the pine grove
  { enter: 10, hold: 8, leave: 10, curve: -3.0, hill: 18 },
  { enter: 10, hold: 8, leave: 10, curve: 3.0, hill: -6 },
  // downhill left onto the home straight
  { enter: 14, hold: 12, leave: 14, curve: -2.0, hill: -34 },
  // home straight under the lantern strings
  { enter: 10, hold: 16, leave: 10, curve: 0, hill: 0 }
];

function lastTrackY(segments) {
  if (segments.length === 0) return 0;
  return segments[segments.length - 1].p2.world.y;
}

function appendSegment(segments, curve, y) {
  var n = segments.length;
  segments.push({
    index: n,
    curve: curve,
    sprites: [],
    itemBoxes: [],
    boostPad: 0, // 0 none, otherwise the offset of the pad centre
    pierLane: false,
    fog: 0,
    looped: false,
    clip: 0,
    p1: {
      world: { x: 0, y: lastTrackY(segments), z: n * LB.SEGMENT_LENGTH },
      camera: {},
      screen: {}
    },
    p2: {
      world: { x: 0, y: y, z: (n + 1) * LB.SEGMENT_LENGTH },
      camera: {},
      screen: {}
    }
  });
}

function appendRoadPiece(segments, piece) {
  var startY = lastTrackY(segments);
  var endY = startY + piece.hill * LB.SEGMENT_LENGTH;
  var total = piece.enter + piece.hold + piece.leave;
  var n;
  for (n = 0; n < piece.enter; n++) {
    appendSegment(
      segments,
      LB.easeIn(0, piece.curve, n / piece.enter),
      LB.easeInOut(startY, endY, n / total)
    );
  }
  for (n = 0; n < piece.hold; n++) {
    appendSegment(
      segments,
      piece.curve,
      LB.easeInOut(startY, endY, (piece.enter + n) / total)
    );
  }
  for (n = 0; n < piece.leave; n++) {
    appendSegment(
      segments,
      LB.easeInOut(piece.curve, 0, n / piece.leave),
      LB.easeInOut(startY, endY, (piece.enter + piece.hold + n) / total)
    );
  }
}

// Item boxes stand in rows of four across the road. Each box respawns a
// few seconds after a kart takes it, so the field behind still finds one.
function placeItemBoxRows(segments) {
  var rowsAt = [0.055, 0.21, 0.38, 0.55, 0.72, 0.88];
  var offsets = [-0.66, -0.22, 0.22, 0.66];
  rowsAt.forEach(function placeRow(fraction) {
    var index = Math.floor(fraction * segments.length) % segments.length;
    offsets.forEach(function placeBox(offset) {
      segments[index].itemBoxes.push({
        offset: offset,
        takenUntil: 0,
        bobPhase: (index * 7 + offset * 10) % 6.28
      });
    });
  });
}

// Boost pads: a pair on the beach straight, one guarding the pier entry,
// and one on the home straight for a last-lap lunge.
function placeBoostPads(segments) {
  var pads = [
    { at: 0.615, offset: -0.35 },
    { at: 0.645, offset: 0.35 },
    { at: 0.505, offset: 1.45 },
    { at: 0.955, offset: 0 }
  ];
  pads.forEach(function placePad(pad) {
    var index = Math.floor(pad.at * segments.length) % segments.length;
    segments[index].boostPad = pad.offset;
    segments[(index + 1) % segments.length].boostPad = pad.offset;
  });
}

// The lantern pier: a plank lane outside the long left-hander. It is paved
// (no off-road drag) and carries a boost pad, but it is narrow and lined
// with posts — the shortcut you find by trying, at a price if you clip one.
function markPierShortcut(segments) {
  var from = Math.floor(0.485 * segments.length);
  var to = Math.floor(0.575 * segments.length);
  var i;
  for (i = from; i < to; i++) {
    segments[i].pierLane = true;
    if (i % 4 === 0) {
      segments[i].sprites.push({ kind: 'pierPost', offset: 2.05, scale: 1 });
      segments[i].sprites.push({ kind: 'pierLantern', offset: 1.02, scale: 0.9 });
    }
  }
  return { from: from, to: to };
}

// Roadside dressing, seeded so the bay is identical every visit: lantern
// poles everywhere, pines on the hill, stalls near the market bend, rocks
// and buoys by the water, banners and the grandstand on the home straight.
function dressRoadside(segments) {
  var rand = LB.makeSeededRandom(20261222);
  var total = segments.length;
  var i;
  for (i = 0; i < total; i++) {
    var seg = segments[i];
    var fraction = i / total;
    if (i % 6 === 0) {
      seg.sprites.push({ kind: 'lanternPole', offset: -1.55, scale: 1 });
      seg.sprites.push({ kind: 'lanternPole', offset: 1.55, scale: 1 });
    }
    if (i % 9 === 4) {
      seg.sprites.push({ kind: 'bannerPole', offset: i % 18 === 4 ? -1.8 : 1.8, scale: 1 });
    }
    var roll = rand();
    if (fraction > 0.16 && fraction < 0.42) {
      if (roll < 0.34) seg.sprites.push({ kind: 'pine', offset: roll < 0.17 ? -2.6 - rand() : 2.6 + rand(), scale: 1.1 + rand() * 0.7 });
    } else if (fraction >= 0.42 && fraction < 0.68) {
      if (roll < 0.22) seg.sprites.push({ kind: 'rock', offset: -2.4 - rand(), scale: 0.8 + rand() * 0.8 });
      if (roll > 0.82) seg.sprites.push({ kind: 'buoy', offset: 3.1 + rand(), scale: 0.9 });
    } else if (fraction >= 0.68 && fraction < 0.84) {
      if (roll < 0.3) seg.sprites.push({ kind: 'stall', offset: roll < 0.15 ? -2.5 : 2.5, scale: 1.15 });
      if (roll > 0.86) seg.sprites.push({ kind: 'pine', offset: 3.0 + rand(), scale: 1.3 });
    } else {
      if (roll < 0.2) seg.sprites.push({ kind: 'pine', offset: roll < 0.1 ? -3.0 - rand() : 3.0 + rand(), scale: 1.2 + rand() * 0.6 });
      if (roll > 0.9) seg.sprites.push({ kind: 'rock', offset: -2.6, scale: 0.9 });
    }
  }
  // Landmarks: grandstand and lighthouse get fixed homes.
  segments[4].sprites.push({ kind: 'grandstand', offset: -3.9, scale: 1.15 });
  segments[10].sprites.push({ kind: 'grandstand', offset: 3.9, scale: 1.15 });
  segments[Math.floor(0.3 * total)].sprites.push({ kind: 'lighthouse', offset: -4.2, scale: 2.2 });
  segments[Math.floor(0.78 * total)].sprites.push({ kind: 'festivalArch', offset: 0, scale: 1 });
}

// Minimap outline: a hand-shaped closed loop echoing the circuit — home
// straight at the bottom, lighthouse rise top-left, pier left-hander on
// the right — smoothed through its control points and sampled once per
// segment so a kart dot is a direct index lookup.
var MINIMAP_CONTROL_POINTS = [
  { x: 0.30, y: 0.92 }, // start/finish, home straight
  { x: 0.62, y: 0.94 },
  { x: 0.86, y: 0.84 }, // harbour right
  { x: 0.92, y: 0.62 },
  { x: 0.78, y: 0.46 }, // beach drop
  { x: 0.88, y: 0.28 }, // pier left-hander bulge
  { x: 0.70, y: 0.12 },
  { x: 0.44, y: 0.16 }, // market bend
  { x: 0.30, y: 0.06 }, // lighthouse rise
  { x: 0.12, y: 0.18 },
  { x: 0.10, y: 0.44 }, // pine S-bend
  { x: 0.24, y: 0.62 },
  { x: 0.14, y: 0.80 } // downhill left onto the straight
];

function traceMinimapOutline(segments) {
  var control = MINIMAP_CONTROL_POINTS;
  var points = [];
  var total = segments.length;
  var i;
  for (i = 0; i < total; i++) {
    var t = (i / total) * control.length;
    var index = Math.floor(t) % control.length;
    var fraction = t - Math.floor(t);
    var p0 = control[(index + control.length - 1) % control.length];
    var p1 = control[index];
    var p2 = control[(index + 1) % control.length];
    var p3 = control[(index + 2) % control.length];
    points.push({
      x: catmullRom(p0.x, p1.x, p2.x, p3.x, fraction),
      y: catmullRom(p0.y, p1.y, p2.y, p3.y, fraction)
    });
  }
  return points;
}

function catmullRom(p0, p1, p2, p3, t) {
  var t2 = t * t;
  var t3 = t2 * t;
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

LB.buildTrack = function buildEmberCoveCircuit() {
  var segments = [];
  LB.ROAD_PIECES.forEach(function addPiece(piece) {
    appendRoadPiece(segments, piece);
  });
  // Close the ring smoothly: the last segment hands its height to segment 0.
  segments[segments.length - 1].p2.world.y = segments[0].p1.world.y;

  placeItemBoxRows(segments);
  placeBoostPads(segments);
  var pier = markPierShortcut(segments);
  dressRoadside(segments);

  LB.track = {
    segments: segments,
    segmentCount: segments.length,
    length: segments.length * LB.SEGMENT_LENGTH,
    pierFrom: pier.from,
    pierTo: pier.to,
    minimap: traceMinimapOutline(segments)
  };
  return LB.track;
};

// Segment lookup for any distance along the ring (wraps for any lap).
LB.segmentAt = function segmentAtDistance(distance) {
  var track = LB.track;
  var index = Math.floor(distance / LB.SEGMENT_LENGTH) % track.segmentCount;
  if (index < 0) index += track.segmentCount;
  return track.segments[index];
};

LB.segmentIndexAt = function segmentIndexAtDistance(distance) {
  var count = LB.track.segmentCount;
  var index = Math.floor(distance / LB.SEGMENT_LENGTH) % count;
  return index < 0 ? index + count : index;
};

// Is this kart on the pier shortcut lane right now?
LB.onPierLane = function kartOnPierLane(distance, offset) {
  var index = LB.segmentIndexAt(distance);
  return LB.track.segments[index].pierLane && offset > 1.02 && offset < 1.98;
};

// Off-road means past the painted edge and not on the pier planks.
LB.isOffRoad = function kartIsOffRoad(distance, offset) {
  if (Math.abs(offset) <= 1.02) return false;
  return !LB.onPierLane(distance, offset);
};
