// Rival drivers: seven distinct temperaments that race the line, take the
// pier shortcut sometimes, use their items, and rubber-band so subtly that
// a good player still wins by driving well — never by the game cheating.
var LB = LB || {};

// Skill is a top-speed multiplier; nerve is how late they brake for curves;
// laneBias is where on the road each driver likes to live.
var RIVAL_TEMPERAMENTS = [
  null, // the player
  { skill: 1.005, nerve: 0.9, laneBias: -0.25, itemEagerness: 0.8 }, // MIRA
  { skill: 0.975, nerve: 0.7, laneBias: 0.35, itemEagerness: 0.6 }, // JUNIPER
  { skill: 1.0, nerve: 1.0, laneBias: 0.0, itemEagerness: 0.9 }, // SOL
  { skill: 0.965, nerve: 0.65, laneBias: -0.45, itemEagerness: 0.5 }, // VIOLET
  { skill: 0.985, nerve: 0.85, laneBias: 0.2, itemEagerness: 0.75 }, // MARLIN
  { skill: 0.955, nerve: 0.55, laneBias: 0.5, itemEagerness: 0.65 }, // POPPY
  { skill: 0.945, nerve: 0.5, laneBias: -0.15, itemEagerness: 0.45 } // SLATE
];

LB.assignRivalTemperaments = function assignRivalTemperaments(karts) {
  karts.forEach(function assignOne(kart) {
    var temperament = RIVAL_TEMPERAMENTS[kart.id];
    if (!temperament) return;
    kart.skill = temperament.skill;
    kart.nerve = temperament.nerve;
    kart.laneBias = temperament.laneBias;
    kart.itemEagerness = temperament.itemEagerness;
  });
};

// Look ahead: the sharpest curve in the next stretch decides the target
// speed, and the racing line leans toward the inside of that curve.
function scanRoadAhead(kart) {
  var sharpest = 0;
  var weightedCurve = 0;
  var i;
  for (i = 4; i < 26; i += 2) {
    var segment = LB.segmentAt(kart.distance + i * LB.SEGMENT_LENGTH);
    if (Math.abs(segment.curve) > Math.abs(sharpest)) sharpest = segment.curve;
    weightedCurve += segment.curve * (1 - i / 30);
  }
  return { sharpest: sharpest, lean: weightedCurve / 8 };
}

// Subtle rubber-banding: a rival far behind the player gains at most 4.5%
// top speed, one far ahead loses at most 4%. Close racing is untouched.
function rubberBandFactor(kart, race) {
  var gapSegments = (race.player.distance - kart.distance) / LB.SEGMENT_LENGTH;
  if (gapSegments > 55) return 1.045;
  if (gapSegments > 28) return 1.022;
  if (gapSegments < -70) return 0.96;
  if (gapSegments < -38) return 0.98;
  return 1;
}

// Avoid the kart directly ahead by choosing the emptier side, and give
// kelp slicks a respectful berth when they are spotted in time.
function chooseLaneTarget(kart, race, roadLean) {
  var target = kart.laneBias - roadLean * 0.32;
  race.karts.forEach(function avoidNeighbour(other) {
    if (other === kart) return;
    var gap = other.distance - kart.distance;
    if (gap > 0 && gap < LB.SEGMENT_LENGTH * 7 && Math.abs(other.offset - kart.offset) < 0.55) {
      target = other.offset + (kart.offset >= other.offset ? 0.72 : -0.72);
    }
  });
  race.traps.forEach(function avoidSlick(trap) {
    var gap = trap.distance - kart.distance;
    if (gap > 0 && gap < LB.SEGMENT_LENGTH * 9 && Math.abs(trap.offset - kart.offset) < 0.5) {
      target = trap.offset + (kart.offset >= trap.offset ? 0.85 : -0.85);
    }
  });
  // Occasionally a rival commits to the pier shortcut for its boost pad.
  var segment = LB.segmentAt(kart.distance + LB.SEGMENT_LENGTH * 14);
  if (segment.pierLane && kart.pierCommitment > race.time) target = 1.5;
  return LB.clamp(target, -0.88, 1.62);
}

LB.decideRivalSteering = function decideRivalSteering(kart, dt, race) {
  var road = scanRoadAhead(kart);
  var speedPercent = LB.kartSpeedFraction(kart);
  var boosting = kart.boostTimer > 0 || kart.cometTimer > 0;

  // Decide on the pier once per approach, weighted by nerve.
  var approach = LB.segmentAt(kart.distance + LB.SEGMENT_LENGTH * 20);
  if (approach.pierLane && kart.pierDecisionAt !== approach.index) {
    kart.pierDecisionAt = approach.index;
    if (Math.random() < 0.24 + kart.nerve * 0.3) {
      kart.pierCommitment = race.time + 9;
    }
  }

  kart.laneTimer -= dt;
  if (kart.laneTimer <= 0) {
    kart.laneTimer = 0.35 + Math.random() * 0.3;
    kart.laneTarget = chooseLaneTarget(kart, race, road.lean);
  }

  // Target speed: full pace on straights, easing for sharp curves unless
  // boosting, spinning or already off the road.
  var curveLimit = 1 - Math.max(0, Math.abs(road.sharpest) - 1.6) * 0.045 * (1.25 - kart.nerve);
  var topSpeed = LB.MAX_SPEED * kart.skill * rubberBandFactor(kart, race);
  if (boosting) topSpeed = LB.BOOST_SPEED;
  if (kart.offRoad && !boosting) topSpeed = Math.min(topSpeed, LB.OFFROAD_LIMIT * 1.15);
  var targetSpeed = topSpeed * LB.clamp(curveLimit, 0.68, 1);
  if (kart.spinTimer > 0) targetSpeed = 0;

  if (kart.speed < targetSpeed) {
    kart.speed += LB.ACCEL * (boosting ? 1.6 : 0.94) * dt;
  } else {
    kart.speed -= LB.BRAKE_DECEL * 0.55 * dt;
  }
  kart.speed = LB.clamp(kart.speed, 0, Math.max(topSpeed, kart.speed - LB.MAX_SPEED * dt));

  // Steer toward the lane target with a little human wobble, then let the
  // curve throw the kart just as it throws the player.
  var wobble = Math.sin(race.time * 0.9 + kart.wobblePhase) * 0.05;
  var laneError = kart.laneTarget + wobble - kart.offset;
  var steerRate = LB.STEER_RATE * (0.3 + 0.7 * Math.min(1, speedPercent));
  kart.offset += LB.clamp(laneError * 2.2, -1, 1) * steerRate * 0.72 * dt;
  var segment = LB.segmentAt(kart.distance);
  kart.offset -= segment.curve * speedPercent * dt * LB.CENTRIFUGAL * 0.82;
  kart.steerVisual = LB.lerp(kart.steerVisual, LB.clamp(laneError * 2, -1, 1), Math.min(1, dt * 6));
  kart.leanVisual = LB.lerp(kart.leanVisual, kart.steerVisual * 0.2, Math.min(1, dt * 6));

  maybeUseRivalItem(kart, race);
};

// Rivals spend items with intent: boosts on straights, sparks when a
// target is in range, slicks when someone is tailgating, shields at once.
function maybeUseRivalItem(kart, race) {
  if (!kart.item || kart.itemUseTimer > 0 || kart.spinTimer > 0) return;
  var item = kart.item;
  var shouldUse = false;
  if (item === 'bubble') {
    shouldUse = !kart.shield; // hold a second bubble until the first pops
  } else if (item === 'comet') {
    shouldUse = true;
  } else if (item === 'ember') {
    var road = scanRoadAhead(kart);
    shouldUse = Math.abs(road.sharpest) < 2.2 || Math.random() < 0.02;
  } else if (item === 'spark') {
    shouldUse = race.karts.some(function targetInRange(other) {
      var gap = other.distance - kart.distance;
      return other !== kart && gap > LB.SEGMENT_LENGTH * 4 && gap < LB.SEGMENT_LENGTH * 40;
    });
  } else if (item === 'kelp') {
    shouldUse = race.karts.some(function tailgater(other) {
      var gap = kart.distance - other.distance;
      return other !== kart && gap > 0 && gap < LB.SEGMENT_LENGTH * 16;
    }) || Math.random() < 0.008;
  }
  if (shouldUse && Math.random() < 0.25 + kart.itemEagerness * 0.75) {
    LB.useKartItem(kart, race);
  } else if (shouldUse) {
    kart.itemUseTimer = 0.4;
  }
}
