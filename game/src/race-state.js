// Race state machine and bookkeeping: countdown, laps, standings, finish
// detection and the one consistent set of statistics the HUD and results
// both read. States: menu, how, countdown, racing, paused, finished.
var LB = LB || {};

LB.race = null;

LB.createRace = function createRace() {
  var karts = [];
  var i;
  for (i = 0; i < LB.KART_COUNT; i++) karts.push(LB.createKart(i));
  // Fresh item cubes for every race: takenUntil is stamped in race time,
  // which restarts at zero, so last race's stamps would otherwise keep
  // the cubes missing for most of the rematch.
  if (LB.track) {
    LB.track.segments.forEach(function resetBoxes(segment) {
      segment.itemBoxes.forEach(function resetBox(box) { box.takenUntil = 0; });
    });
  }
  LB.assignRivalTemperaments(karts);
  var race = {
    state: 'menu',
    previousState: 'menu',
    time: 0,
    menuTime: 0,
    countdownElapsed: 0,
    countdownStage: 3,
    lastBeepStage: 4,
    goUntil: -1,
    karts: karts,
    player: karts[0],
    standings: karts.slice(),
    projectiles: [],
    traps: [],
    particles: [],
    banner: null,
    shake: 0,
    skyOffset: 0,
    hillOffset: 0,
    frameId: 0,
    displayLap: 1,
    currentLapTime: 0,
    itemsUsed: 0,
    sparkHits: 0,
    trapHits: 0,
    pickupsTaken: 0,
    // Terminal-state bookkeeping: when the first kart finished, whether
    // the race was called with the player still out (DNF), and a champion
    // banner waiting for fresh standings before it is raised.
    firstFinishTime: null,
    dnf: false,
    pendingChampion: null,
    frozen: false
  };
  LB.race = race;
  LB.updateStandings(race);
  return race;
};

// Standings rule, used everywhere: finished karts first by finish time,
// then everyone else by total distance covered. Position numbers are
// written back onto each kart so items and banners agree with the HUD.
LB.updateStandings = function updateStandings(race) {
  race.standings = race.karts.slice().sort(function compareKarts(a, b) {
    if (a.finished && b.finished) {
      if (a.finishTime !== b.finishTime) return a.finishTime - b.finishTime;
      return b.distance - a.distance;
    }
    if (a.finished) return -1;
    if (b.finished) return 1;
    if (b.distance !== a.distance) return b.distance - a.distance;
    return a.id - b.id;
  });
  race.standings.forEach(function stampPosition(kart, index) {
    kart.position = index + 1;
  });
};

// One banner at a time, with priorities: lap calls and the champion
// finishing (2) outrank item announcements (1), which never replace a
// higher banner with over a second still to run.
LB.setBanner = function setBanner(race, text, seconds, priority) {
  var current = race.banner;
  if (current && race.time < current.until &&
      (current.priority || 0) > (priority || 0) &&
      current.until - race.time > 1) {
    return false;
  }
  race.banner = { text: text, until: race.time + seconds, priority: priority || 0 };
  return true;
};

LB.startCountdown = function startCountdown(race) {
  var fresh = LB.createRace();
  fresh.state = 'countdown';
  fresh.countdownElapsed = 0;
  fresh.countdownStage = 3;
  fresh.lastBeepStage = 4;
  return fresh;
};

// Lap of a kart from its total distance: the grid sits behind the line,
// so lap 1 runs from distance 0 to one track length.
LB.lapOfKart = function lapOfKart(kart) {
  var lap = Math.floor(kart.distance / LB.track.length) + 1;
  return LB.clamp(lap, 1, LB.TOTAL_LAPS);
};

// Records lap crossings and finishes only; standings, fanfare, state
// switch and champion banner are deferred to stepRace so same-frame
// finishes are judged on fresh positions.
function checkLapAndFinish(kart, race) {
  var finishDistance = LB.TOTAL_LAPS * LB.track.length;
  var lap = LB.lapOfKart(kart);
  if (lap > (kart.recordedLap || 1) && !kart.finished) {
    var lapTime = race.time - kart.lapStartTime;
    kart.lapTimes.push(lapTime);
    if (kart.bestLap === null || lapTime < kart.bestLap) kart.bestLap = lapTime;
    kart.lapStartTime = race.time;
    kart.recordedLap = lap;
    if (kart.isPlayer) {
      if (lap === LB.TOTAL_LAPS) {
        LB.setBanner(race, '🏁 FINAL LAP!', 2.4, 2);
        LB.audio.lapFanfare(true);
      } else {
        LB.setBanner(race, 'Lap ' + lap + ' — ' + LB.formatRaceTime(lapTime), 2.2, 2);
        LB.audio.lapFanfare(false);
      }
    }
  }
  if (!kart.finished && kart.distance >= finishDistance) {
    kart.finished = true;
    kart.finishTime = race.time;
    if (race.firstFinishTime === null) {
      race.firstFinishTime = race.time;
      if (!kart.isPlayer) race.pendingChampion = kart;
    }
    // The final lap counts toward best-lap honours too.
    var finalLapTime = race.time - kart.lapStartTime;
    kart.lapTimes.push(finalLapTime);
    if (kart.bestLap === null || finalLapTime < kart.bestLap) kart.bestLap = finalLapTime;
  }
}

function spawnFinishConfetti(race) {
  var colours = ['#ffd166', '#ef476f', '#2ec4b6', '#9b5de5', '#7bc950', '#ff9d5c'];
  var i;
  for (i = 0; i < 130; i++) {
    race.particles.push({
      kind: 'confetti',
      colour: colours[i % colours.length],
      distance: race.player.distance + (Math.random() - 0.3) * LB.SEGMENT_LENGTH * 9,
      offset: race.player.offset + (Math.random() - 0.5) * 2.2,
      height: 0.7 + Math.random() * 1.5,
      life: 1.6 + Math.random() * 1.8,
      maxLife: 3.4,
      drift: (Math.random() - 0.5) * 0.7,
      spin: Math.random() * Math.PI * 2,
      fall: 0.25 + Math.random() * 0.3
    });
  }
}

function updateParticles(race, dt) {
  race.particles = race.particles.filter(function stepParticle(particle) {
    particle.life -= dt;
    particle.offset += (particle.drift || 0) * dt;
    if (particle.kind === 'confetti') {
      particle.height = Math.max(0.02, particle.height - (particle.fall || 0.3) * dt);
      particle.spin += dt * 6;
      particle.distance += LB.MAX_SPEED * 0.12 * dt;
    } else {
      particle.height += dt * 0.22;
    }
    return particle.life > 0;
  });
}

// Public entry: racing time is substepped into slices of at most 1/60s,
// so a slow frame (a 20fps hitch at boost speed covers ~2.4 segments)
// can never tunnel through a one-segment item cube or a kelp slick.
LB.updateRace = function updateRace(race, dt) {
  if (race.state !== 'racing' || dt <= 1 / 60) {
    stepRace(race, dt);
    return;
  }
  var steps = Math.ceil(dt * 60);
  var slice = dt / steps;
  var i;
  for (i = 0; i < steps; i++) {
    stepRace(race, slice);
    if (race.state !== 'racing') break;
  }
};

// One simulation step. Menu states only advance the backdrop clock;
// racing advances everything; finished only settles confetti, and no
// driving input is honoured once the player has crossed the line.
function stepRace(race, dt) {
  race.frameId += 1;
  race.menuTime += dt;
  race.shake = Math.max(0, race.shake - dt * 2.4);

  if (race.state === 'countdown') {
    race.countdownElapsed += dt;
    var stage = 3 - Math.floor(race.countdownElapsed / 1.1);
    race.countdownStage = LB.clamp(stage, 1, 3);
    if (race.countdownStage !== race.lastBeepStage) {
      race.lastBeepStage = race.countdownStage;
      LB.audio.countdownBeep(false);
    }
    // Karts rev on the grid: steering wiggles, wheels stay put.
    race.player.steerVisual = LB.lerp(race.player.steerVisual, LB.input.steerAxis(), Math.min(1, dt * 10));
    if (race.countdownElapsed >= 3.3) {
      race.state = 'racing';
      race.countdownStage = 0;
      race.goUntil = race.time + 0.95;
      LB.audio.countdownBeep(true);
      // No banner here: the giant GO already says it.
    }
    LB.audio.updateEngine(LB.input.isAccelerating() ? 0.55 : 0.12, true, false);
    return;
  }

  if (race.state === 'finished') {
    updateParticles(race, dt);
    LB.audio.updateEngine(0, false, false);
    return;
  }

  if (race.state !== 'racing') {
    LB.audio.updateEngine(0, false, false);
    LB.audio.updateMusic(dt, race.state === 'menu' || race.state === 'how');
    return;
  }

  race.time += dt;
  var player = race.player;

  if (!player.finished) LB.drivePlayerKart(player, dt, race);
  race.karts.forEach(function driveRival(kart) {
    if (kart.isPlayer) return;
    if (kart.finished) {
      // Done racing: roll to a stop beyond the line, no steering, no
      // items, and (see resolveKartCollisions) nothing to bump into.
      kart.speed = Math.max(0, kart.speed - LB.MAX_SPEED * 0.55 * dt);
      kart.distance += kart.speed * dt;
      kart.wheelSpin += kart.speed * dt * 0.012;
      kart.steerVisual = LB.lerp(kart.steerVisual, 0, Math.min(1, dt * 6));
      kart.leanVisual = LB.lerp(kart.leanVisual, 0, Math.min(1, dt * 6));
      return;
    }
    LB.driveRivalKart(kart, dt, race);
  });
  LB.resolveKartCollisions(race.karts, dt, race);
  race.karts.forEach(function collectPickups(kart) {
    LB.checkItemBoxPickups(kart, race);
  });
  LB.updateProjectiles(race, dt);
  LB.updateTraps(race, dt);
  updateParticles(race, dt);
  race.karts.forEach(function checkProgress(kart) {
    checkLapAndFinish(kart, race);
  });
  LB.updateStandings(race);

  // Terminal states, judged on the fresh standings above.
  if (player.finished) {
    race.state = 'finished';
    race.banner = null;
    race.pendingChampion = null;
    LB.audio.finishFanfare(player.position === 1);
    spawnFinishConfetti(race);
  } else {
    if (race.pendingChampion) {
      LB.setBanner(race, race.pendingChampion.racer.name + ' has finished!', 2.2, 2);
      race.pendingChampion = null;
    }
    // The race always ends: every rival home, or the champion waiting
    // ~25s, calls the result with the player ranked as-is, marked DNF.
    var rivalsFinished = race.karts.filter(function countFinished(kart) {
      return !kart.isPlayer && kart.finished;
    }).length;
    var championWaited = race.firstFinishTime !== null &&
      race.time - race.firstFinishTime >= 25;
    if (rivalsFinished >= LB.KART_COUNT - 1 || championWaited) {
      race.dnf = true;
      race.state = 'finished';
      race.banner = null;
      LB.audio.finishFanfare(false);
    }
  }

  race.displayLap = LB.lapOfKart(player);
  race.currentLapTime = race.time - player.lapStartTime;

  // Parallax: the horizon sweeps against the curve the player is in.
  var segment = LB.segmentAt(player.distance);
  var speedPercent = LB.kartSpeedFraction(player);
  race.skyOffset += segment.curve * speedPercent * dt * 26;
  race.hillOffset += segment.curve * speedPercent * dt * 52;

  LB.audio.updateEngine(speedPercent, true, player.boostTimer > 0 || player.cometTimer > 0);
  LB.audio.updateMusic(dt, true);
};
