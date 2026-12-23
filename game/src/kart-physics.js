// Kart bodies and motion: how a kart accelerates, steers, drifts, boosts,
// spins out and bumps its neighbours. The player and the seven rivals all
// share this body; only their decisions differ (input.js vs ai-drivers.js).
var LB = LB || {};

// Grid slots: two columns, staggered rows, player starting 5th so there is
// a pack to chase and items matter from the first corner.
var GRID_SLOTS = [
  { row: 2, offset: -0.36 }, // YOU — 5th on the grid
  { row: 0, offset: -0.36 }, // MIRA, pole position
  { row: 0, offset: 0.36 }, // JUNIPER
  { row: 1, offset: -0.36 }, // SOL
  { row: 1, offset: 0.36 }, // VIOLET
  { row: 2, offset: 0.36 }, // MARLIN, beside the player
  { row: 3, offset: -0.36 }, // POPPY
  { row: 3, offset: 0.36 } // SLATE
];

LB.createKart = function createKartOnGrid(index) {
  var slot = GRID_SLOTS[index];
  return {
    id: index,
    racer: LB.RACERS[index],
    isPlayer: index === 0,
    // Total race distance in world units; the grid sits just behind the
    // start line, so early distances are small negatives and lap maths
    // stays a simple division.
    distance: -slot.row * LB.SEGMENT_LENGTH * 4.4 - LB.SEGMENT_LENGTH * 8.5,
    offset: slot.offset,
    speed: 0,
    steerVisual: 0,
    leanVisual: 0,
    wheelSpin: 0,
    drift: { active: false, direction: 0, charge: 0, tier: 0, neutralTime: 0 },
    boostTimer: 0,
    cometTimer: 0,
    spinTimer: 0,
    spinAngle: 0,
    shield: false,
    invulnerableTimer: 0,
    item: null,
    itemUseTimer: 0,
    finished: false,
    finishTime: null,
    lapStartTime: 0,
    lapTimes: [],
    bestLap: null,
    position: index + 1,
    offRoad: false,
    onPier: false,
    bumpTimer: 0,
    // AI temperament, filled in by ai-drivers for rivals.
    skill: 1,
    laneTarget: slot.offset,
    laneTimer: 0,
    wobblePhase: index * 1.7
  };
};

LB.kartSpeedFraction = function kartSpeedFraction(kart) {
  return LB.clamp(kart.speed / LB.MAX_SPEED, 0, 1.6);
};

// The top speed a kart is currently allowed: boost and comet raise it,
// sand and grass cut it hard, a spin nearly stops the kart.
LB.kartTopSpeed = function kartTopSpeed(kart) {
  if (kart.spinTimer > 0) return LB.MAX_SPEED * 0.08;
  if (kart.cometTimer > 0) return LB.BOOST_SPEED * 1.12;
  if (kart.boostTimer > 0) return LB.BOOST_SPEED;
  if (kart.offRoad) return LB.OFFROAD_LIMIT;
  return LB.MAX_SPEED * (kart.isPlayer ? 1 : kart.skill);
};

LB.giveBoost = function giveKartBoost(kart, seconds) {
  kart.boostTimer = Math.max(kart.boostTimer, seconds);
  if (kart.isPlayer) LB.audio.boostWhoosh();
};

// One hit spins a kart exactly once: while spinning (or briefly after, or
// under a comet) further hits are ignored, and a bubble shield eats the
// hit instead. Returns what happened so callers can score it consistently.
LB.applyHitToKart = function applyHitToKart(kart, sourceLabel) {
  if (kart.finished) return 'ignored';
  if (kart.cometTimer > 0) return 'ignored';
  if (kart.spinTimer > 0 || kart.invulnerableTimer > 0) return 'ignored';
  if (kart.shield) {
    kart.shield = false;
    kart.invulnerableTimer = 1.0;
    if (kart.isPlayer) LB.audio.shieldPop();
    LB.announceForKart(kart, 'Bubble shield popped!');
    return 'blocked';
  }
  kart.spinTimer = LB.SPIN_SECONDS;
  kart.spinAngle = 0;
  kart.drift.active = false;
  kart.drift.charge = 0;
  kart.drift.tier = 0;
  kart.drift.neutralTime = 0;
  kart.speed *= 0.22;
  if (kart.isPlayer) LB.audio.spinOut();
  LB.announceForKart(kart, sourceLabel || 'Spun out!');
  return 'spun';
};

// Shared per-frame body update: timers, spin decay, distance integration,
// surface flags and boost pads. Steering decisions happen before this.
LB.integrateKart = function integrateKart(kart, dt, race) {
  if (kart.boostTimer > 0) kart.boostTimer -= dt;
  if (kart.cometTimer > 0) kart.cometTimer -= dt;
  if (kart.invulnerableTimer > 0) kart.invulnerableTimer -= dt;
  if (kart.bumpTimer > 0) kart.bumpTimer -= dt;
  if (kart.itemUseTimer > 0) kart.itemUseTimer -= dt;

  kart.onPier = LB.onPierLane(kart.distance, kart.offset);
  kart.offRoad = LB.isOffRoad(kart.distance, kart.offset);

  if (kart.spinTimer > 0) {
    kart.spinTimer -= dt;
    kart.spinAngle += dt * Math.PI * 2 * 1.15;
    kart.speed = Math.max(0, kart.speed - LB.MAX_SPEED * 1.4 * dt);
    if (kart.spinTimer <= 0) {
      kart.spinTimer = 0;
      kart.spinAngle = 0;
      kart.invulnerableTimer = Math.max(kart.invulnerableTimer, 0.7);
    }
  }

  // Boost pads painted on the road: crossing one at its offset fires a
  // short boost. Checked against the segment under the kart each frame.
  var segment = LB.segmentAt(kart.distance);
  if (segment.boostPad !== 0 && kart.spinTimer <= 0) {
    if (Math.abs(kart.offset - segment.boostPad) < 0.42) {
      if (kart.boostTimer < 0.55) LB.giveBoost(kart, 0.85);
    }
  }

  // Pier posts are solid: riding the very edge of the planks scrapes speed.
  if (segment.pierLane && kart.offset > 1.98) {
    kart.offset = 1.98;
    kart.speed *= 1 - 1.8 * dt;
    if (kart.isPlayer && kart.bumpTimer <= 0) {
      kart.bumpTimer = 0.35;
      LB.audio.bumpThud();
      race.shake = Math.max(race.shake, 0.35);
    }
  }
  kart.offset = LB.clamp(kart.offset, -2.7, 2.7);

  kart.distance += kart.speed * dt;
  kart.wheelSpin += kart.speed * dt * 0.012;
};

// Player driving: throttle, brake, steering, curve throw, and the drift
// state machine. Holding drift while steering at speed charges a mini
// boost in two tiers (blue sparks, then orange); releasing drift spends
// it. Drifting also tightens the line through a corner.
LB.drivePlayerKart = function drivePlayerKart(kart, dt, race) {
  var input = LB.input;
  var segment = LB.segmentAt(kart.distance);
  var speedPercent = LB.kartSpeedFraction(kart);
  var steer = input.steerAxis();
  var topSpeed = LB.kartTopSpeed(kart);
  var boosting = kart.boostTimer > 0 || kart.cometTimer > 0;

  // --- throttle -----------------------------------------------------------
  if (kart.spinTimer > 0) {
    // integrateKart bleeds the speed; no throttle while spinning.
  } else if (input.isAccelerating() || boosting) {
    var accel = boosting ? LB.ACCEL * 1.7 : LB.ACCEL;
    kart.speed += accel * dt * (1 - 0.55 * LB.clamp(kart.speed / topSpeed, 0, 1));
  } else if (input.brake) {
    kart.speed -= LB.BRAKE_DECEL * dt;
  } else {
    kart.speed -= LB.COAST_DECEL * dt;
  }
  if (kart.offRoad && !boosting && kart.speed > LB.OFFROAD_LIMIT) {
    kart.speed -= LB.OFFROAD_DECEL * dt;
  }
  kart.speed = LB.clamp(kart.speed, 0, Math.max(topSpeed, kart.speed - LB.MAX_SPEED * dt));

  // --- drift state --------------------------------------------------------
  // Charge only builds while genuinely cornering on the road/pier:
  // steering into the drift (full rate) or counter-steering (slow).
  // Releasing steering >0.25s or sliding off-road settles the tier.
  var wantsDrift = input.drift && steer !== 0 && speedPercent > 0.42 && !kart.offRoad;
  if (!kart.drift.active && wantsDrift && kart.spinTimer <= 0) {
    kart.drift.active = true;
    kart.drift.direction = steer;
    kart.drift.charge = 0;
    kart.drift.tier = 0;
    kart.drift.neutralTime = 0;
  }
  if (kart.drift.active) {
    if (steer === 0) kart.drift.neutralTime += dt;
    else kart.drift.neutralTime = 0;
    var stillDrifting = input.drift && speedPercent > 0.3 && kart.spinTimer <= 0 &&
      !kart.offRoad && kart.drift.neutralTime <= 0.25;
    if (!stillDrifting) {
      // Release (or run out of corner): spend the charge as a mini boost,
      // tiered by how long the drift was honestly held.
      if (kart.drift.tier >= 2) LB.giveBoost(kart, 1.35);
      else if (kart.drift.tier >= 1) LB.giveBoost(kart, 0.8);
      kart.drift.active = false;
      kart.drift.charge = 0;
      kart.drift.tier = 0;
      kart.drift.neutralTime = 0;
    } else if (steer !== 0) {
      var counterSteering = steer === -kart.drift.direction;
      kart.drift.charge += dt * (counterSteering ? 0.45 : 1);
      var newTier = kart.drift.charge > 1.55 ? 2 : kart.drift.charge > 0.7 ? 1 : 0;
      if (newTier > kart.drift.tier) {
        kart.drift.tier = newTier;
        LB.audio.driftCharge(newTier);
      }
      kart.speed -= LB.MAX_SPEED * 0.02 * dt; // drifting scrubs a little
    }
  }

  // --- steering -----------------------------------------------------------
  var steerPower = LB.STEER_RATE * (0.35 + 0.65 * Math.min(1, speedPercent));
  if (kart.drift.active) {
    // The kart travels toward its drift direction; steering trims the arc.
    kart.offset += kart.drift.direction * steerPower * 0.82 * dt;
    kart.offset += steer * steerPower * 0.38 * dt;
  } else {
    kart.offset += steer * steerPower * dt;
  }
  // Curve throw: the road bends away under the kart.
  var throwFactor = kart.drift.active ? 0.5 : 1;
  kart.offset -= segment.curve * speedPercent * dt * LB.CENTRIFUGAL * throwFactor;

  kart.steerVisual = LB.lerp(kart.steerVisual, steer, Math.min(1, dt * 10));
  var targetLean = kart.drift.active
    ? kart.drift.direction * 0.5
    : steer * 0.22 * Math.min(1, speedPercent);
  kart.leanVisual = LB.lerp(kart.leanVisual, targetLean, Math.min(1, dt * 8));

  LB.integrateKart(kart, dt, race);
  LB.emitKartParticles(kart, dt, race);
};

// Rival driving lives in ai-drivers.js but ends here for the shared body.
LB.driveRivalKart = function driveRivalKart(kart, dt, race) {
  LB.decideRivalSteering(kart, dt, race);
  LB.integrateKart(kart, dt, race);
  LB.emitKartParticles(kart, dt, race);
};

// Dust off-road, sparks while drifting, flames while boosting. Particles
// are plain data in race.particles; the renderer projects them like karts.
LB.emitKartParticles = function emitKartParticles(kart, dt, race) {
  if (kart.speed < LB.MAX_SPEED * 0.12) return;
  var nearPlayer = Math.abs(kart.distance - race.player.distance) < LB.SEGMENT_LENGTH * 30;
  if (!nearPlayer && !kart.isPlayer) return;
  var rate = 0;
  var kind = null;
  if (kart.drift.active && kart.drift.tier >= 0) {
    kind = kart.drift.tier >= 2 ? 'sparkOrange' : kart.drift.tier >= 1 ? 'sparkBlue' : 'sparkWhite';
    rate = 46;
  } else if (kart.boostTimer > 0 || kart.cometTimer > 0) {
    kind = kart.cometTimer > 0 ? 'cometFlame' : 'boostFlame';
    rate = 52;
  } else if (kart.offRoad) {
    kind = 'dust';
    rate = 30;
  }
  if (!kind) return;
  kart.particleDebt = (kart.particleDebt || 0) + rate * dt;
  while (kart.particleDebt >= 1) {
    kart.particleDebt -= 1;
    race.particles.push({
      kind: kind,
      distance: kart.distance - LB.SEGMENT_LENGTH * 0.35,
      offset: kart.offset + (Math.random() - 0.5) * 0.34,
      height: 0.06 + Math.random() * 0.16,
      life: 0.45 + Math.random() * 0.3,
      maxLife: 0.75,
      drift: (Math.random() - 0.5) * 0.8
    });
  }
  if (race.particles.length > 420) {
    race.particles.splice(0, race.particles.length - 420);
  }
};

// Gentle kart-to-kart contact: overlapping karts push apart sideways and
// the kart behind loses a little speed, so the pack jostles without the
// race turning into a demolition derby.
LB.resolveKartCollisions = function resolveKartCollisions(karts, dt, race) {
  var i;
  var j;
  for (i = 0; i < karts.length; i++) {
    for (j = i + 1; j < karts.length; j++) {
      var a = karts[i];
      var b = karts[j];
      // Finished karts are rolling to a stop beyond the line; they are
      // out of the race and nobody bounces off them any more.
      if (a.finished || b.finished) continue;
      var gap = a.distance - b.distance;
      if (Math.abs(gap) > LB.SEGMENT_LENGTH * 1.5) continue;
      var lateral = a.offset - b.offset;
      if (Math.abs(lateral) > 0.44) continue;
      var push = (0.44 - Math.abs(lateral)) * 0.5;
      var direction = lateral >= 0 ? 1 : -1;
      a.offset += direction * push * Math.min(1, dt * 14);
      b.offset -= direction * push * Math.min(1, dt * 14);
      var behind = gap < 0 ? a : b;
      var ahead = gap < 0 ? b : a;
      if (behind.speed > ahead.speed) {
        behind.speed = ahead.speed + (behind.speed - ahead.speed) * 0.55;
      }
      if ((a.isPlayer || b.isPlayer) && race.player.bumpTimer <= 0) {
        race.player.bumpTimer = 0.4;
        race.shake = Math.max(race.shake, 0.45);
        LB.audio.bumpThud();
      }
    }
  }
};
