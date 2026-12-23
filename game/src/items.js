// Items: the floating pickup cubes, the position-weighted roulette that
// fills a kart's slot, and what each item does when used — ember boost,
// homing spark, kelp slick, bubble shield and the comeback comet.
var LB = LB || {};

// Comeback weighting: the further back a kart is, the stronger its draw.
// Leaders mostly get defence; last place can pull the comet.
var ITEM_WEIGHTS_BY_POSITION = [
  // ember, spark, kelp, bubble, comet  (positions 1..8)
  [22, 8, 38, 32, 0],
  [28, 16, 30, 26, 0],
  [32, 24, 22, 22, 0],
  [34, 28, 18, 18, 2],
  [34, 30, 14, 14, 8],
  [30, 30, 10, 12, 18],
  [26, 28, 8, 10, 28],
  [22, 26, 6, 8, 38]
];
var ITEM_ORDER = ['ember', 'spark', 'kelp', 'bubble', 'comet'];

LB.rollItemForPosition = function rollItemForPosition(position, random) {
  var weights = ITEM_WEIGHTS_BY_POSITION[LB.clamp(position - 1, 0, 7)];
  var total = 0;
  var i;
  for (i = 0; i < weights.length; i++) total += weights[i];
  var roll = (random || Math.random)() * total;
  for (i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return ITEM_ORDER[i];
  }
  return 'ember';
};

// Driving through a pickup cube fills an empty slot. Boxes respawn after
// six seconds; a kart already holding an item leaves the cube for others.
LB.checkItemBoxPickups = function checkItemBoxPickups(kart, race) {
  if (kart.item || kart.finished) return;
  var segment = LB.segmentAt(kart.distance);
  var i;
  for (i = 0; i < segment.itemBoxes.length; i++) {
    var box = segment.itemBoxes[i];
    if (box.takenUntil > race.time) continue;
    if (Math.abs(kart.offset - box.offset) > 0.34) continue;
    box.takenUntil = race.time + 6;
    kart.item = LB.rollItemForPosition(kart.position);
    kart.itemUseTimer = kart.isPlayer ? 0 : 1.2 + Math.random() * 2.6;
    if (kart.isPlayer) {
      LB.audio.pickupJingle();
      LB.announceForKart(kart, LB.ITEMS[kart.item].label + ' — ' + LB.ITEMS[kart.item].blurb);
    }
    race.pickupsTaken += kart.isPlayer ? 1 : 0;
    return;
  }
};

// The nearest kart ahead of a distance within spark range, or null.
// Sparks read clearly before they hit: they launch high, arc, then home
// in. The same search re-acquires a target mid-flight if the original
// finishes or shrugs the hit off, skipping the owner and one excluded
// kart (the one it just passed through).
function findSparkTargetFrom(fromDistance, ownerId, excludeId, race) {
  var best = null;
  var bestGap = LB.SEGMENT_LENGTH * 46;
  race.karts.forEach(function considerTarget(other) {
    if (other.id === ownerId || other.id === excludeId || other.finished) return;
    var gap = other.distance - fromDistance;
    if (gap > LB.SEGMENT_LENGTH * 1.5 && gap < bestGap) {
      best = other;
      bestGap = gap;
    }
  });
  return best;
}

function findSparkTarget(kart, race) {
  return findSparkTargetFrom(kart.distance, kart.id, -1, race);
}

LB.useKartItem = function useKartItem(kart, race) {
  if (!kart.item || kart.finished || kart.spinTimer > 0) return false;
  // A second bubble while one is already up would be wasted, so it stays
  // in the slot until the first pops — for the player and rivals alike.
  if (kart.item === 'bubble' && kart.shield) return false;
  var item = kart.item;
  kart.item = null;

  if (item === 'ember') {
    LB.giveBoost(kart, 1.5);
    LB.announceForKart(kart, 'Ember Boost!');
  } else if (item === 'comet') {
    // The comet itself cannot be spun while it burns, but it leaves no
    // shield behind once it fades.
    kart.cometTimer = 3.4;
    if (kart.isPlayer) LB.audio.boostWhoosh();
    LB.announceForKart(kart, 'Festival Comet!');
  } else if (item === 'bubble') {
    kart.shield = true;
    LB.announceForKart(kart, 'Bubble Shield up!');
    if (kart.isPlayer) LB.audio.shieldPop();
  } else if (item === 'kelp') {
    race.traps.push({
      distance: kart.distance - LB.SEGMENT_LENGTH * 1.6,
      offset: kart.offset,
      ownerId: kart.id,
      age: 0,
      armed: false
    });
    LB.announceForKart(kart, 'Kelp Slick dropped!');
  } else if (item === 'spark') {
    var target = findSparkTarget(kart, race);
    race.projectiles.push({
      distance: kart.distance + LB.SEGMENT_LENGTH * 1.2,
      offset: kart.offset,
      height: 1.15,
      speed: LB.MAX_SPEED * 1.55,
      target: target,
      ownerId: kart.id,
      age: 0
    });
    if (kart.isPlayer) LB.audio.sparkLaunch();
    LB.announceForKart(kart, target ? 'Homing Spark away!' : 'Spark fizzles — nobody ahead.');
  }
  if (kart.isPlayer) race.itemsUsed += 1;
  return true;
};

// Sparks home in; on arrival the target spins once (or its shield
// pops). A target that finishes or shrugs the hit off (spinning,
// invulnerable, comet) makes the spark burst and hunt the next kart
// ahead instead of vanishing; with nobody to chase it burns out.
LB.updateProjectiles = function updateProjectiles(race, dt) {
  race.projectiles = race.projectiles.filter(function stepProjectile(spark) {
    spark.age += dt;
    spark.distance += spark.speed * dt;
    spark.height = Math.max(0.55, spark.height - dt * 0.5);
    if (!spark.target || spark.target.finished) {
      spark.target = findSparkTargetFrom(
        spark.distance, spark.ownerId, spark.passedId === undefined ? -1 : spark.passedId, race
      );
    }
    var target = spark.target;
    if (target) {
      var laneError = target.offset - spark.offset;
      spark.offset += LB.clamp(laneError, -dt * 2.4, dt * 2.4);
      var gap = target.distance - spark.distance;
      if (gap < LB.SEGMENT_LENGTH * 0.9 && gap > -LB.SEGMENT_LENGTH * 1.4) {
        if (Math.abs(target.offset - spark.offset) < 0.5) {
          var outcome = LB.applyHitToKart(target, 'Sparked!');
          if (outcome === 'spun' && spark.ownerId === 0) race.sparkHits += 1;
          if (outcome !== 'ignored') return false;
          // Passed straight through: burst, remember who was skipped,
          // and look for the next kart up the road.
          burstSparkAt(race, target);
          spark.passedId = target.id;
          spark.target = findSparkTargetFrom(spark.distance, spark.ownerId, target.id, race);
          return spark.age < 4.5;
        }
      }
      if (gap < -LB.SEGMENT_LENGTH * 3) {
        // Overshot this one (a dodge or a spin moved it aside): retarget
        // rather than fizzling, unless the spark is nearly spent.
        spark.passedId = target.id;
        spark.target = findSparkTargetFrom(spark.distance, spark.ownerId, target.id, race);
        if (!spark.target) return false;
      }
    }
    return spark.age < 4.5;
  });
};

// The visible fizzle when a spark passes through a kart it cannot spin.
function burstSparkAt(race, kart) {
  var i;
  for (i = 0; i < 7; i++) {
    race.particles.push({
      kind: 'sparkOrange',
      distance: kart.distance + (Math.random() - 0.5) * LB.SEGMENT_LENGTH,
      offset: kart.offset + (Math.random() - 0.5) * 0.7,
      height: 0.35 + Math.random() * 0.6,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
      drift: (Math.random() - 0.5) * 1.2
    });
  }
}

// Kelp slicks wait where they fell. They arm after a beat (so the dropper
// is not their own first victim) and dissolve after half a minute.
LB.updateTraps = function updateTraps(race, dt) {
  race.traps = race.traps.filter(function stepTrap(trap) {
    trap.age += dt;
    if (trap.age > 0.8) trap.armed = true;
    if (trap.age > 30) return false;
    var consumed = false;
    race.karts.forEach(function checkTrapVictim(kart) {
      if (consumed || !trap.armed || kart.finished) return;
      if (kart.id === trap.ownerId && trap.age < 3) return;
      var gap = kart.distance - trap.distance;
      if (Math.abs(gap) < LB.SEGMENT_LENGTH * 0.55 && Math.abs(kart.offset - trap.offset) < 0.4) {
        var outcome = LB.applyHitToKart(kart, 'Kelp slick!');
        if (outcome !== 'ignored') {
          consumed = true;
          if (outcome === 'spun' && trap.ownerId === 0) race.trapHits += 1;
        }
      }
    });
    return !consumed;
  });
};

// Banner text is only for events touching the player, so the screen
// never shouts about a slick three corners behind; the one rival event
// worth a banner — the leader finishing — is raised by race-state. Item
// announcements are low priority and never cut across a lap call.
LB.announceForKart = function announceForKart(kart, text) {
  var race = LB.race;
  if (!race || !kart.isPlayer) return;
  LB.setBanner(race, text, 2.1, 1);
};
