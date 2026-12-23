// The pseudo-3D renderer: projects the segment ring from a camera behind
// the player's kart, paints road bands far-to-near with hill clipping,
// then plants scenery, item cubes, traps, sparks and rival karts into the
// projected segments, farthest first.
var LB = LB || {};

// Sprites are sized in road-half-widths; this factor converts a projected
// road half-width into the unit the art modules expect, matched so a rival
// alongside the player is the same size as the player's own kart.
var SPRITE_UNIT_FACTOR = 0.37;
LB.PLAYER_SCREEN_UNIT = 372;
LB.PLAYER_SCREEN_Y = 700;

function projectPoint(point, cameraX, cameraY, cameraZ) {
  var dz = Math.max(1, point.world.z - cameraZ);
  point.camera.x = point.world.x - cameraX;
  point.camera.y = point.world.y - cameraY;
  point.camera.z = dz;
  point.screen.scale = LB.CAMERA_DEPTH / dz;
  point.screen.x = Math.round(LB.WIDTH / 2 + (point.screen.scale * point.camera.x * LB.WIDTH) / 2);
  point.screen.y = Math.round(LB.HEIGHT / 2 - (point.screen.scale * point.camera.y * LB.HEIGHT) / 2);
  point.screen.w = Math.round((point.screen.scale * LB.ROAD_WIDTH * LB.WIDTH) / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

// Ground colour by course zone: grass on the hill, sand by the beach and
// pier, festival green again on the home straight.
function groundColoursFor(segment) {
  var fraction = segment.index / LB.track.segmentCount;
  var palette = LB.PALETTE;
  if (fraction > 0.42 && fraction < 0.7) {
    return [palette.sandLight, palette.sandDark];
  }
  return [palette.grassLight, palette.grassDark];
}

function renderRoadSegment(ctx, segment, race) {
  var p1 = segment.p1.screen;
  var p2 = segment.p2.screen;
  var palette = LB.PALETTE;
  var band = Math.floor(segment.index / LB.RUMBLE_SEGMENTS) % 2 === 0;

  var ground = groundColoursFor(segment);
  ctx.fillStyle = band ? ground[0] : ground[1];
  ctx.fillRect(0, p2.y, LB.WIDTH, p1.y - p2.y);

  // Rumble strips: the clear track edge the eye follows at speed.
  var rumble1 = p1.w * 0.16;
  var rumble2 = p2.w * 0.16;
  var rumbleColour = band ? palette.rumbleLight : palette.rumbleDark;
  polygon(ctx, p1.x - p1.w - rumble1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - rumble2, p2.y, rumbleColour);
  polygon(ctx, p1.x + p1.w + rumble1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + rumble2, p2.y, rumbleColour);

  // The pier shortcut: a dark plank lane outside the right edge, clearly
  // darker than the sand around it, with hard edge lines on both sides so
  // the drivable strip reads at speed.
  if (segment.pierLane) {
    polygon(
      ctx,
      p1.x + p1.w * 1.02, p1.y, p1.x + p1.w * 1.98, p1.y,
      p2.x + p2.w * 1.98, p2.y, p2.x + p2.w * 1.02, p2.y,
      band ? palette.pierPlankLight : palette.pierPlankDark
    );
    polygon(
      ctx,
      p1.x + p1.w * 1.02, p1.y, p1.x + p1.w * 1.09, p1.y,
      p2.x + p2.w * 1.09, p2.y, p2.x + p2.w * 1.02, p2.y,
      'rgba(46, 30, 16, 0.9)'
    );
    polygon(
      ctx,
      p1.x + p1.w * 1.91, p1.y, p1.x + p1.w * 1.98, p1.y,
      p2.x + p2.w * 1.98, p2.y, p2.x + p2.w * 1.91, p2.y,
      'rgba(46, 30, 16, 0.9)'
    );
    ctx.strokeStyle = 'rgba(40, 26, 14, 0.6)';
    ctx.lineWidth = Math.max(1, p1.w * 0.012);
    ctx.beginPath();
    ctx.moveTo(p1.x + p1.w * 1.5, p1.y);
    ctx.lineTo(p2.x + p2.w * 1.5, p2.y);
    ctx.stroke();
  }

  // Road surface.
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    band ? palette.roadLight : palette.roadDark);

  // Painted edge lines just inside the rumble.
  var edge1 = Math.max(1, p1.w * 0.022);
  var edge2 = Math.max(1, p2.w * 0.022);
  polygon(ctx, p1.x - p1.w * 0.985, p1.y, p1.x - p1.w * 0.985 + edge1, p1.y,
    p2.x - p2.w * 0.985 + edge2, p2.y, p2.x - p2.w * 0.985, p2.y, palette.lanePaint);
  polygon(ctx, p1.x + p1.w * 0.985 - edge1, p1.y, p1.x + p1.w * 0.985, p1.y,
    p2.x + p2.w * 0.985, p2.y, p2.x + p2.w * 0.985 - edge2, p2.y, palette.lanePaint);

  // Lane dashes on alternate bands.
  if (band) {
    [-0.36, 0.36].forEach(function drawLaneDash(laneOffset) {
      var dash1 = Math.max(1, p1.w * 0.028);
      var dash2 = Math.max(1, p2.w * 0.028);
      polygon(
        ctx,
        p1.x + laneOffset * p1.w - dash1, p1.y, p1.x + laneOffset * p1.w + dash1, p1.y,
        p2.x + laneOffset * p2.w + dash2, p2.y, p2.x + laneOffset * p2.w - dash2, p2.y,
        'rgba(246, 236, 215, 0.85)'
      );
    });
  }

  if (segment.index === 0) drawStartLineChequers(ctx, p1, p2);
  if (segment.boostPad !== 0) drawBoostPad(ctx, segment, p1, p2, race.time);
  if (segment.index >= LB.track.segmentCount - 7) drawGridSlotPaint(ctx, p1, p2);

  // Distance fog in the dusk colours, so the far road melts into the sky.
  if (segment.fog > 0.02) {
    ctx.fillStyle = 'rgba(242, 132, 92,' + (segment.fog * 0.55).toFixed(3) + ')';
    ctx.fillRect(0, p2.y, LB.WIDTH, p1.y - p2.y);
  }
}

function drawStartLineChequers(ctx, p1, p2) {
  var cells = 10;
  var i;
  for (i = 0; i < cells; i++) {
    var t1 = -1 + (i * 2) / cells;
    var t2 = -1 + ((i + 1) * 2) / cells;
    polygon(
      ctx,
      p1.x + t1 * p1.w, p1.y, p1.x + t2 * p1.w, p1.y,
      p2.x + t2 * p2.w, p2.y, p2.x + t1 * p2.w, p2.y,
      i % 2 === 0 ? '#f6ecd7' : '#22263a'
    );
  }
}

function drawBoostPad(ctx, segment, p1, p2, time) {
  var centre = segment.boostPad;
  var half = 0.3;
  var pulse = 0.72 + Math.sin(time * 7 + segment.index) * 0.2;
  polygon(
    ctx,
    p1.x + (centre - half) * p1.w, p1.y, p1.x + (centre + half) * p1.w, p1.y,
    p2.x + (centre + half) * p2.w, p2.y, p2.x + (centre - half) * p2.w, p2.y,
    'rgba(20, 88, 110,' + pulse.toFixed(3) + ')'
  );
  // Chevron arrows pointing up the road.
  ctx.fillStyle = 'rgba(127, 231, 255,' + pulse.toFixed(3) + ')';
  var midX1 = p1.x + centre * p1.w;
  var midX2 = p2.x + centre * p2.w;
  var chevronW = p1.w * 0.2;
  ctx.beginPath();
  ctx.moveTo(midX1 - chevronW, p1.y);
  ctx.lineTo(midX2, p2.y);
  ctx.lineTo(midX1 + chevronW, p1.y);
  ctx.lineTo(midX1 + chevronW * 0.45, p1.y);
  ctx.lineTo(midX2, p1.y - (p1.y - p2.y) * 0.45);
  ctx.lineTo(midX1 - chevronW * 0.45, p1.y);
  ctx.closePath();
  ctx.fill();
}

function drawGridSlotPaint(ctx, p1, p2) {
  ctx.strokeStyle = 'rgba(246, 236, 215, 0.75)';
  ctx.lineWidth = Math.max(1, p1.w * 0.018);
  [-0.45, 0.45].forEach(function drawSlot(offset) {
    ctx.beginPath();
    ctx.moveTo(p1.x + (offset - 0.3) * p1.w, p1.y);
    ctx.lineTo(p1.x + (offset + 0.3) * p1.w, p1.y);
    ctx.stroke();
  });
}

// Where an entity at (distance, offset) lands on screen this frame, using
// its segment's projection. Returns null when it is behind the camera or
// beyond the draw distance.
function projectEntity(race, distance, offset, height) {
  var relative = distance - race.player.distance;
  if (relative < -LB.SEGMENT_LENGTH * 1.6) return null;
  if (relative > LB.DRAW_DISTANCE * LB.SEGMENT_LENGTH) return null;
  var segment = LB.segmentAt(distance);
  if (segment.projectedFrame !== race.frameId) return null;
  var percent = ((distance % LB.SEGMENT_LENGTH) + LB.SEGMENT_LENGTH) % LB.SEGMENT_LENGTH / LB.SEGMENT_LENGTH;
  var p1 = segment.p1.screen;
  var p2 = segment.p2.screen;
  var x = LB.lerp(p1.x, p2.x, percent);
  var y = LB.lerp(p1.y, p2.y, percent);
  var w = LB.lerp(p1.w, p2.w, percent);
  return {
    x: x + offset * w,
    y: y - (height || 0) * w,
    unit: w * SPRITE_UNIT_FACTOR,
    clip: segment.clip,
    relative: relative
  };
}

function collectDrawables(race) {
  var drawables = [];
  var baseIndex = LB.segmentIndexAt(race.player.distance);
  var n;
  for (n = 0; n < LB.DRAW_DISTANCE; n++) {
    var segment = LB.track.segments[(baseIndex + n) % LB.track.segmentCount];
    segment.sprites.forEach(function addSprite(sprite) {
      drawables.push({
        kind: 'scenery',
        spriteKind: sprite.kind,
        // Absolute distance on the player's current lap, wrapping past
        // the line — the same reckoning item boxes and the gantry use.
        distance: segment.index * LB.SEGMENT_LENGTH + LB.SEGMENT_LENGTH * 0.5 +
          Math.floor(race.player.distance / LB.track.length) * LB.track.length +
          (segment.index < baseIndex ? LB.track.length : 0),
        offset: sprite.offset,
        scale: sprite.scale,
        seed: segment.index * 3 + Math.round(sprite.offset * 10)
      });
    });
    if (segment.index === 0) {
      drawables.push({
        kind: 'gantry',
        distance: segment.index * LB.SEGMENT_LENGTH +
          Math.floor(race.player.distance / LB.track.length) * LB.track.length +
          (segment.index < baseIndex ? LB.track.length : 0),
        offset: 0,
        scale: 1,
        seed: 0
      });
    }
    segment.itemBoxes.forEach(function addBox(box) {
      if (box.takenUntil > race.time) return;
      drawables.push({
        kind: 'itemBox',
        distance: segment.index * LB.SEGMENT_LENGTH + LB.SEGMENT_LENGTH * 0.5 +
          Math.floor(race.player.distance / LB.track.length) * LB.track.length +
          (segment.index < baseIndex ? LB.track.length : 0),
        offset: box.offset,
        scale: 1,
        seed: box.bobPhase
      });
    });
  }
  race.karts.forEach(function addKart(kart) {
    if (kart.isPlayer) return;
    drawables.push({ kind: 'kart', kart: kart, distance: kart.distance, offset: kart.offset, scale: 1, seed: kart.id });
  });
  race.traps.forEach(function addTrap(trap) {
    drawables.push({ kind: 'trap', distance: trap.distance, offset: trap.offset, scale: 1, seed: 0 });
  });
  race.projectiles.forEach(function addSpark(spark) {
    drawables.push({ kind: 'spark', spark: spark, distance: spark.distance, offset: spark.offset, scale: 1, seed: 0 });
  });
  race.particles.forEach(function addParticle(particle) {
    drawables.push({ kind: 'particle', particle: particle, distance: particle.distance, offset: particle.offset, scale: 1, seed: 0 });
  });
  return drawables;
}

function drawEntity(ctx, race, drawable, time) {
  var height = 0;
  if (drawable.kind === 'spark') height = drawable.spark.height * 0.16;
  if (drawable.kind === 'particle') height = drawable.particle.height * 0.5;
  var spot = projectEntity(race, drawable.distance, drawable.offset, height);
  if (!spot) return;
  var unit = spot.unit * (drawable.scale || 1);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, LB.WIDTH, Math.max(0, spot.clip));
  ctx.clip();
  if (drawable.kind === 'scenery') {
    LB.drawScenerySprite(ctx, drawable.spriteKind, spot.x, spot.y, unit, drawable.seed, time);
  } else if (drawable.kind === 'gantry') {
    LB.drawStartGantry(ctx, spot.x, spot.y, unit, time);
  } else if (drawable.kind === 'itemBox') {
    LB.drawItemBox(ctx, spot.x, spot.y, unit, time, drawable.seed);
  } else if (drawable.kind === 'kart') {
    LB.drawKart(ctx, drawable.kart, spot.x, spot.y, unit, time);
  } else if (drawable.kind === 'trap') {
    LB.drawKelpSlick(ctx, spot.x, spot.y, unit, time);
  } else if (drawable.kind === 'spark') {
    LB.drawHomingSpark(ctx, spot.x, spot.y - unit * 0.18, unit, time);
  } else if (drawable.kind === 'particle') {
    LB.drawParticle(ctx, drawable.particle, spot.x, spot.y - unit * 0.12, unit);
  }
  ctx.restore();
}

// Speed streaks at the screen edges while boosting, plus a soft vignette.
function drawSpeedEffects(ctx, race, time) {
  var player = race.player;
  var boosting = player.boostTimer > 0 || player.cometTimer > 0;
  if (race.state === 'racing' && boosting && player.speed > LB.MAX_SPEED * 0.7) {
    ctx.strokeStyle = player.cometTimer > 0 ? 'rgba(255, 143, 171, 0.55)' : 'rgba(180, 245, 255, 0.5)';
    ctx.lineWidth = 3;
    var i;
    for (i = 0; i < 14; i++) {
      var side = i % 2 === 0 ? -1 : 1;
      var y = ((i * 173 + time * 1400) % LB.HEIGHT);
      var x = side < 0 ? 18 + (i * 37) % 90 : LB.WIDTH - 18 - (i * 41) % 90;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - side * 26, y + 64);
      ctx.stroke();
    }
  }
  var vignette = ctx.createRadialGradient(
    LB.WIDTH / 2, LB.HEIGHT / 2, LB.HEIGHT * 0.42,
    LB.WIDTH / 2, LB.HEIGHT / 2, LB.HEIGHT * 0.95
  );
  vignette.addColorStop(0, 'rgba(8, 10, 26, 0)');
  vignette.addColorStop(1, 'rgba(8, 10, 26, 0.34)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, LB.WIDTH, LB.HEIGHT);
}

// Full scene render for racing, countdown and the staged screenshots.
LB.renderRaceScene = function renderRaceScene(ctx, race, time) {
  var player = race.player;
  var track = LB.track;
  var position = player.distance;
  var baseSegment = LB.segmentAt(position);
  var basePercent = (((position % LB.SEGMENT_LENGTH) + LB.SEGMENT_LENGTH) % LB.SEGMENT_LENGTH) / LB.SEGMENT_LENGTH;
  var playerSegment = LB.segmentAt(position + LB.PLAYER_Z);
  var playerPercent = (((position + LB.PLAYER_Z) % LB.SEGMENT_LENGTH) + LB.SEGMENT_LENGTH) % LB.SEGMENT_LENGTH / LB.SEGMENT_LENGTH;
  var playerY = LB.lerp(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
  var lapBase = Math.floor(position / track.length) * track.length;

  ctx.save();
  if (race.shake > 0.01) {
    ctx.translate((Math.random() - 0.5) * race.shake * 14, (Math.random() - 0.5) * race.shake * 10);
  }

  LB.drawSkyAndSea(ctx, LB.HEIGHT / 2, race.skyOffset, race.hillOffset, time);
  // Ground below the horizon before road bands paint over it.
  ctx.fillStyle = LB.PALETTE.grassDark;
  ctx.fillRect(0, LB.HEIGHT / 2, LB.WIDTH, LB.HEIGHT / 2);

  var maxY = LB.HEIGHT;
  var x = 0;
  var dx = -(baseSegment.curve * basePercent);
  var n;
  for (n = 0; n < LB.DRAW_DISTANCE; n++) {
    var segment = track.segments[(baseSegment.index + n) % track.segmentCount];
    segment.looped = segment.index < baseSegment.index;
    segment.fog = 1 - Math.exp(-Math.pow(n / LB.DRAW_DISTANCE, 2) * LB.FOG_DENSITY);
    segment.clip = maxY;
    segment.projectedFrame = race.frameId;

    var zBase = lapBase + (segment.looped ? track.length : 0);
    segment.p1.world.z = segment.index * LB.SEGMENT_LENGTH;
    segment.p2.world.z = (segment.index + 1) * LB.SEGMENT_LENGTH;
    var p1 = { world: { x: segment.p1.world.x, y: segment.p1.world.y, z: segment.p1.world.z + zBase }, camera: {}, screen: {} };
    var p2 = { world: { x: segment.p2.world.x, y: segment.p2.world.y, z: segment.p2.world.z + zBase }, camera: {}, screen: {} };
    var cameraX = player.offset * LB.ROAD_WIDTH - x;
    var cameraY = LB.CAMERA_HEIGHT + playerY;
    var cameraZ = position - LB.PLAYER_Z;
    projectPoint(p1, cameraX, cameraY, cameraZ);
    projectPoint(p2, cameraX - dx, cameraY, cameraZ);
    segment.p1.screen = p1.screen;
    segment.p2.screen = p2.screen;
    segment.p1.camera = p1.camera;
    segment.p2.camera = p2.camera;

    x += dx;
    dx += segment.curve;

    if (p1.camera.z <= LB.CAMERA_DEPTH) continue;
    if (p2.screen.y >= p1.screen.y) continue;
    if (p2.screen.y >= maxY) continue;
    renderRoadSegment(ctx, segment, race);
    maxY = p1.screen.y;
  }

  // Entities farthest-first so nearer karts overlap farther ones.
  var drawables = collectDrawables(race);
  drawables.sort(function byDistanceDesc(a, b) { return b.distance - a.distance; });
  drawables.forEach(function drawOne(drawable) {
    drawEntity(ctx, race, drawable, time);
  });

  // The player's own kart, anchored low-centre with steering lean.
  var playerX = LB.WIDTH / 2 + player.steerVisual * 26;
  LB.drawKart(ctx, player, playerX, LB.PLAYER_SCREEN_Y, LB.PLAYER_SCREEN_UNIT, time);

  drawSpeedEffects(ctx, race, time);
  ctx.restore();
};
