// Deterministic screenshot staging (?shot=1..4): real race state, real
// renderer, seeded and frozen. Clocks are staged at real race pace
// (~14s laps) and each scene's numbers add up.
var LB = LB || {};

function placeKart(kart, distance, offset, speedFraction) {
  kart.distance = distance;
  kart.offset = offset;
  kart.speed = LB.MAX_SPEED * (speedFraction || 0.9);
  kart.steerVisual = 0;
  kart.leanVisual = 0;
}

function scatterParticles(race, kind, count, seed, spreadSegments, offsetSpread, maxHeight) {
  var rand = LB.makeSeededRandom(seed);
  var colours = ['#ffd166', '#ef476f', '#2ec4b6', '#9b5de5', '#7bc950', '#ff9d5c'];
  var spread = spreadSegments || 10;
  var i;
  for (i = 0; i < count; i++) {
    race.particles.push({
      kind: kind,
      colour: colours[i % colours.length],
      distance: race.player.distance + (rand() - 0.25) * LB.SEGMENT_LENGTH * spread,
      offset: race.player.offset + (rand() - 0.5) * (offsetSpread || 2.4),
      height: kind === 'confetti' ? 0.3 + rand() * (maxHeight || 0.95) : 0.04 + rand() * 0.3,
      life: 2.4,
      maxLife: 3,
      drift: 0,
      spin: rand() * Math.PI * 2,
      fall: 0.2
    });
  }
}

// Lap clock staging, parameterised per scene: race.time = completed
// laps + currentLapTime, bestLap one of those laps.
function finishStaging(race, lap, currentLapTime, bestLap, bannerText) {
  race.displayLap = lap;
  race.currentLapTime = currentLapTime;
  race.player.bestLap = bestLap;
  race.player.lapStartTime = race.time - currentLapTime;
  if (bannerText) race.banner = { text: bannerText, until: race.time + 99, priority: 2 };
  LB.updateStandings(race);
  race.frozen = true;
}

// Shot 1 (cover): final-lap sprint for the line, fourth place and
// boosting, three rivals ahead in a pack, kelp slick on the racing line,
// item cubes beyond the gantry. Clock: 15.2 + 13.9 + 12.8 = 41.9.
function stageCoverShot(race) {
  var seg = LB.SEGMENT_LENGTH;
  var line = LB.track.length * 3;
  race.state = 'racing';
  race.time = 41.9;
  race.menuTime = 41.9;
  placeKart(race.karts[0], line - seg * 14, 0.05, 1.18); // YOU, boosting
  race.player.boostTimer = 1.2;
  race.player.item = 'spark';
  race.player.shield = true;
  race.player.steerVisual = 0.35;
  race.player.leanVisual = 0.12;
  placeKart(race.karts[1], line - seg * 5, 0.2, 0.97); // MIRA ahead, on the road
  placeKart(race.karts[3], line - seg * 8.5, -0.52, 0.99); // SOL ahead left
  placeKart(race.karts[5], line - seg * 9, 0.55, 1.0); // MARLIN side-ahead right
  placeKart(race.karts[4], line - seg * 25, -0.7, 0.96); // VIOLET
  placeKart(race.karts[2], line - seg * 30, 0.1, 0.94); // JUNIPER
  placeKart(race.karts[6], line - seg * 36, -0.35, 0.92); // POPPY
  placeKart(race.karts[7], line - seg * 42, 0.66, 0.9); // SLATE
  race.traps.push({ distance: line - seg * 9.8, offset: -0.15, ownerId: 3, age: 2, armed: true });
  scatterParticles(race, 'boostFlame', 22, 7101, 10, 1.7);
  finishStaging(race, 3, 12.8, 13.9, '🏁 FINAL LAP!');
}

// Shot 2: start grid, countdown at 2 — pack staged back in two
// staggered columns, all seven rivals ahead, everything in frame.
function stageGridShot(race) {
  var seg = LB.SEGMENT_LENGTH;
  race.state = 'countdown';
  race.countdownStage = 2;
  race.time = 0;
  race.menuTime = 8.4;
  var playerDistance = -seg * 21;
  placeKart(race.karts[0], playerDistance, 0, 0); // YOU, bottom-centre
  // Two staggered columns, zig-zagging within each column to compensate
  // for perspective, so every kart and nameplate keeps its own patch.
  var gridRows = [
    { kart: 7, ahead: 3.6, offset: 0.4 }, // SLATE, nearest right
    { kart: 6, ahead: 5.1, offset: -0.72 }, // POPPY
    { kart: 5, ahead: 6.6, offset: 0.85 }, // MARLIN
    { kart: 4, ahead: 8.1, offset: -0.48 }, // VIOLET
    { kart: 3, ahead: 9.6, offset: 0.48 }, // SOL
    { kart: 2, ahead: 11.1, offset: -0.9 }, // JUNIPER
    { kart: 1, ahead: 12.6, offset: 0.95 } // MIRA, nearest the line
  ];
  gridRows.forEach(function placeOnGrid(row) {
    placeKart(race.karts[row.kart], playerDistance + seg * row.ahead, row.offset, 0);
  });
  race.karts.forEach(function revOnGrid(kart) {
    kart.speed = 0;
    kart.wheelSpin = kart.id * 0.7;
  });
  race.player.steerVisual = 0;
  finishStaging(race, 1, 0, null, null);
  race.banner = null;
}

// Shot 3: full-lock drift on the lantern pier — planks, boost pad ahead,
// posts and lanterns — spark in flight, rival mid-spin. Clock: 14.8 + 9.8.
function stageDriftShot(race) {
  var seg = LB.SEGMENT_LENGTH;
  var base = LB.track.length + seg * 213; // on the pier, pad 7 segments on
  race.state = 'racing';
  race.time = 24.6;
  race.menuTime = 24.6;
  placeKart(race.karts[0], base, 1.5, 0.94); // YOU, drifting on the planks
  race.player.onPier = true;
  race.player.offRoad = false;
  race.player.drift.active = true;
  race.player.drift.direction = -1;
  race.player.drift.charge = 1.7;
  race.player.drift.tier = 2;
  race.player.steerVisual = -0.9;
  race.player.leanVisual = -0.5;
  race.player.item = 'ember';
  placeKart(race.karts[1], base + seg * 19, 0.5, 0.95); // MIRA leading on the road
  placeKart(race.karts[3], base + seg * 15, 0.35, 0.4); // SOL spinning
  race.karts[3].spinTimer = 0.8;
  race.karts[3].spinAngle = 1.1;
  placeKart(race.karts[5], base + seg * 17, 0.9, 1.02); // MARLIN on the road
  placeKart(race.karts[4], base - seg * 6, -0.6, 0.97); // VIOLET behind
  placeKart(race.karts[2], base - seg * 11, 0.3, 0.95);
  placeKart(race.karts[6], base - seg * 17, -0.2, 0.93);
  placeKart(race.karts[7], base - seg * 23, 0.7, 0.9);
  race.projectiles.push({
    distance: base + seg * 12.5,
    offset: 0.85,
    height: 0.8,
    speed: LB.MAX_SPEED * 1.5,
    target: race.karts[1],
    ownerId: 0,
    age: 0.4
  });
  scatterParticles(race, 'sparkOrange', 22, 3307, 10, 1.1);
  finishStaging(race, 2, 9.8, 14.8, 'Drift charged — release for boost!');
}

// Shot 4: crossing the line first — results board over the gantry scene,
// confetti in the air, final standings with times. Clock: 15.2 + 13.8 +
// 13.6 = 42.6 for the win, best lap the 13.6 finale; MIRA is home too.
function stageFinishShot(race) {
  var seg = LB.SEGMENT_LENGTH;
  var line = LB.track.length * 3;
  race.state = 'finished';
  race.time = 43.4;
  race.menuTime = 43.4;
  placeKart(race.karts[0], line + seg * 4, -0.1, 1.05); // YOU, winner
  race.player.boostTimer = 0.8;
  placeKart(race.karts[1], line + seg * 1, 0.45, 0.97); // MIRA, also finished
  placeKart(race.karts[3], line - seg * 9, -0.55, 0.96);
  placeKart(race.karts[5], line - seg * 14, 0.15, 0.95);
  placeKart(race.karts[4], line - seg * 19, -0.3, 0.93);
  placeKart(race.karts[2], line - seg * 25, 0.62, 0.92);
  placeKart(race.karts[6], line - seg * 31, -0.68, 0.9);
  placeKart(race.karts[7], line - seg * 38, 0.3, 0.88);
  race.karts[0].finished = true;
  race.karts[0].finishTime = 42.6;
  race.karts[1].finished = true;
  race.karts[1].finishTime = 43.4;
  race.karts[1].bestLap = 13.9;
  race.itemsUsed = 5;
  race.sparkHits = 2;
  race.trapHits = 1;
  race.pickupsTaken = 6;
  scatterParticles(race, 'confetti', 110, 9902, 15, 3.4, 1.5);
  finishStaging(race, 3, 13.6, 13.6, null);
  race.banner = null;
}

LB.stageScreenshot = function stageScreenshot(race, shotNumber) {
  if (shotNumber === 1) stageCoverShot(race);
  else if (shotNumber === 2) stageGridShot(race);
  else if (shotNumber === 3) stageDriftShot(race);
  else if (shotNumber === 4) stageFinishShot(race);
  return race;
};

// Read ?shot=N from the page address without any URL machinery beyond
// string matching, so file:// staging works exactly like a server.
LB.requestedShotNumber = function requestedShotNumber() {
  var search = window.location.search || '';
  var match = /[?&]shot=([1-4])\b/.exec(search);
  return match ? parseInt(match[1], 10) : 0;
};
