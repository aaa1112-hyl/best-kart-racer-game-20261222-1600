// Heads-up display: position, lap, clock, speed, the item slot, drift
// charge, live standings and the minimap — everything a racer needs to
// read at a glance, in big type with dark panels behind it.
var LB = LB || {};

function hudPanel(ctx, x, y, w, h, radius) {
  ctx.fillStyle = LB.PALETTE.hudPanel;
  LB.roundedRectPath(ctx, x, y, w, h, radius || 16);
  ctx.fill();
  ctx.strokeStyle = LB.PALETTE.hudEdge;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function hudText(ctx, text, x, y, size, colour, align, weight) {
  ctx.fillStyle = colour || LB.PALETTE.hudInk;
  ctx.font = (weight || 800) + ' ' + size + 'px "Trebuchet MS", sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.textBaseline = 'alphabetic';
}

// Top-left: the two numbers that decide the race, huge.
function drawPositionAndLap(ctx, race) {
  var player = race.player;
  hudPanel(ctx, 22, 20, 252, 118);
  hudText(ctx, LB.ordinal(player.position), 44, 66, 62, LB.PALETTE.gold, 'left', 900);
  hudText(ctx, 'of ' + LB.KART_COUNT, 44, 112, 24, '#c9d4f2');
  ctx.strokeStyle = 'rgba(255, 210, 140, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(158, 36);
  ctx.lineTo(158, 122);
  ctx.stroke();
  hudText(ctx, 'LAP', 176, 48, 22, '#c9d4f2');
  hudText(ctx, race.displayLap + ' / ' + LB.TOTAL_LAPS, 176, 92, 44, LB.PALETTE.hudInk, 'left', 900);
  if (race.displayLap === LB.TOTAL_LAPS && race.state === 'racing') {
    hudText(ctx, 'FINAL LAP', 176, 124, 17, '#ff8fab', 'left', 900);
  }
}

// Top-centre: race clock, current lap and best lap — one counting rule,
// all derived from the same lap-crossing timestamps.
function drawRaceClock(ctx, race) {
  hudPanel(ctx, LB.WIDTH / 2 - 168, 20, 336, 84);
  hudText(ctx, 'TIME  ' + LB.formatRaceTime(race.time), LB.WIDTH / 2, 48, 34, LB.PALETTE.hudInk, 'center', 900);
  var lapText = 'LAP ' + LB.formatRaceTime(race.currentLapTime);
  var bestText = 'BEST ' + LB.formatRaceTime(race.player.bestLap);
  hudText(ctx, lapText + '    ' + bestText, LB.WIDTH / 2, 84, 21, '#c9d4f2', 'center');
}

// Bottom-right: speedometer with a boost-tinted needle arc.
function drawSpeedometer(ctx, race) {
  var player = race.player;
  var kmh = Math.round(LB.kartSpeedFraction(player) * 118);
  var cx = LB.WIDTH - 128;
  var cy = LB.HEIGHT - 104;
  hudPanel(ctx, LB.WIDTH - 252, LB.HEIGHT - 168, 230, 146);
  var fraction = LB.clamp(kmh / 170, 0, 1);
  ctx.strokeStyle = 'rgba(201, 212, 242, 0.35)';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(cx, cy + 18, 62, Math.PI * 0.85, Math.PI * 2.15);
  ctx.stroke();
  ctx.strokeStyle = player.cometTimer > 0 ? '#ff8fab' : player.boostTimer > 0 ? '#7fe7ff' : LB.PALETTE.gold;
  ctx.beginPath();
  ctx.arc(cx, cy + 18, 62, Math.PI * 0.85, Math.PI * (0.85 + 1.3 * fraction));
  ctx.stroke();
  hudText(ctx, String(kmh), cx, cy + 6, 52, LB.PALETTE.hudInk, 'center', 900);
  hudText(ctx, 'km/h', cx, cy + 44, 20, '#c9d4f2', 'center');
  if (player.boostTimer > 0 || player.cometTimer > 0) {
    hudText(ctx, player.cometTimer > 0 ? 'COMET!' : 'BOOST!', cx, LB.HEIGHT - 182, 26, '#7fe7ff', 'center', 900);
  }
}

// Bottom-left: the held item in a big slot, with its name and the key.
function drawItemSlot(ctx, race) {
  var player = race.player;
  var x = 22;
  var y = LB.HEIGHT - 168;
  hudPanel(ctx, x, y, 268, 146);
  hudText(ctx, 'ITEM', x + 20, y + 28, 20, '#c9d4f2');
  hudText(ctx, 'E', x + 242, y + 28, 20, LB.PALETTE.gold, 'right', 900);
  if (player.item) {
    var item = LB.ITEMS[player.item];
    var pulse = 1 + Math.sin(race.time * 5) * 0.05;
    ctx.save();
    ctx.translate(x + 62, y + 88);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = item.colour;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff7e8';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    hudText(ctx, item.glyph, 0, 3, 44, '#ffffff', 'center', 900);
    ctx.restore();
    hudText(ctx, item.label, x + 118, y + 76, 20, LB.PALETTE.hudInk, 'left', 900);
    hudText(ctx, 'press E', x + 118, y + 106, 19, '#c9d4f2');
  } else {
    ctx.strokeStyle = 'rgba(201, 212, 242, 0.5)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.arc(x + 62, y + 88, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    hudText(ctx, '?', x + 62, y + 90, 42, 'rgba(201, 212, 242, 0.8)', 'center', 900);
    hudText(ctx, 'drive through', x + 118, y + 76, 21, '#c9d4f2');
    hudText(ctx, 'a ? cube', x + 118, y + 104, 21, '#c9d4f2');
  }
  if (player.shield) {
    hudPanel(ctx, x, y - 52, 168, 40, 12);
    hudText(ctx, '🫧 shield up', x + 18, y - 31, 20, '#7fe7ff', 'left', 900);
  }
}

// Drift charge bar under the kart: fills white, then blue, then orange.
function drawDriftCharge(ctx, race) {
  var player = race.player;
  if (!player.drift.active) return;
  var w = 300;
  var x = LB.WIDTH / 2 - w / 2;
  var y = LB.HEIGHT - 54;
  hudPanel(ctx, x - 14, y - 32, w + 28, 62, 14);
  hudText(ctx, 'DRIFT', x, y - 8, 18, '#c9d4f2');
  var fraction = LB.clamp(player.drift.charge / 1.55, 0, 1);
  ctx.fillStyle = 'rgba(201, 212, 242, 0.3)';
  LB.roundedRectPath(ctx, x + 74, y - 17, w - 74, 18, 9);
  ctx.fill();
  ctx.fillStyle = player.drift.tier >= 2 ? '#ffb703' : player.drift.tier >= 1 ? '#7fe7ff' : '#f6ecd7';
  if (fraction > 0.02) {
    LB.roundedRectPath(ctx, x + 74, y - 17, (w - 74) * fraction, 18, 9);
    ctx.fill();
  }
  if (player.drift.tier >= 1) {
    hudText(ctx, 'release for boost!', LB.WIDTH / 2, y + 14, 18, LB.PALETTE.gold, 'center', 900);
  }
}

// Right side: live standings with colour dots, player row highlighted.
function drawStandingsTicker(ctx, race) {
  var x = LB.WIDTH - 252;
  var y = 122;
  hudPanel(ctx, x, y, 230, 8 * 31 + 44);
  hudText(ctx, 'STANDINGS', x + 18, y + 26, 20, '#c9d4f2');
  race.standings.forEach(function drawStandingRow(kart, index) {
    var rowY = y + 58 + index * 31;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(242, 100, 48, 0.4)';
      LB.roundedRectPath(ctx, x + 8, rowY - 14, 214, 28, 8);
      ctx.fill();
    }
    hudText(ctx, String(index + 1), x + 20, rowY, 21, LB.PALETTE.gold, 'left', 900);
    ctx.fillStyle = kart.racer.body;
    ctx.beginPath();
    ctx.arc(x + 52, rowY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,247,232,0.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    hudText(ctx, kart.racer.name, x + 72, rowY, 21, kart.isPlayer ? '#ffffff' : '#e6ecfa', 'left', kart.isPlayer ? 900 : 700);
    if (kart.finished) {
      hudText(ctx, '🏁', x + 212, rowY, 19, '#ffffff', 'right');
    } else if (kart.item) {
      hudText(ctx, LB.ITEMS[kart.item].glyph, x + 212, rowY, 18, '#ffffff', 'right');
    }
  });
}

// Bottom-centre-left minimap: the circuit outline with a dot per kart.
function drawMinimap(ctx, race) {
  var size = 196;
  var x = 22;
  var y = 156;
  hudPanel(ctx, x, y, size, size + 34);
  hudText(ctx, LB.TRACK_NAME.toUpperCase(), x + size / 2, y + 20, 16, '#c9d4f2', 'center', 900);
  var mapX = x + 14;
  var mapY = y + 34;
  var mapSize = size - 28;
  var outline = LB.track.minimap;
  ctx.strokeStyle = 'rgba(246, 236, 215, 0.9)';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  outline.forEach(function tracePoint(point, index) {
    var px = mapX + point.x * mapSize;
    var py = mapY + point.y * mapSize;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#5b5f73';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  // Start line tick.
  var start = outline[0];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mapX + start.x * mapSize - 2, mapY + start.y * mapSize - 7, 4, 14);
  // Kart dots, player last and ringed so it is never lost.
  var ordered = race.karts.slice().sort(function playerLast(a, b) {
    return (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0);
  });
  ordered.forEach(function drawKartDot(kart) {
    var index = LB.segmentIndexAt(kart.distance);
    var point = outline[index];
    var px = mapX + point.x * mapSize;
    var py = mapY + point.y * mapSize;
    ctx.fillStyle = kart.racer.body;
    ctx.beginPath();
    ctx.arc(px, py, kart.isPlayer ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(16,24,46,0.8)';
    ctx.lineWidth = kart.isPlayer ? 3 : 1.6;
    ctx.stroke();
  });
}

// Centre banner for lap calls, item events and shortcut discoveries.
// It sits below the gantry sign's usual screen height so the two never
// fight, and it stays quiet while the giant GO is on screen.
function drawBanner(ctx, race) {
  if (!race.banner || race.time > race.banner.until) return;
  if (race.time < race.goUntil) return;
  var remaining = race.banner.until - race.time;
  var alpha = LB.clamp(remaining / 0.4, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '900 34px "Trebuchet MS", sans-serif';
  var textWidth = ctx.measureText(race.banner.text).width;
  hudPanel(ctx, LB.WIDTH / 2 - textWidth / 2 - 30, 184, textWidth + 60, 56, 16);
  hudText(ctx, race.banner.text, LB.WIDTH / 2, 213, 33, LB.PALETTE.gold, 'center', 900);
  ctx.restore();
}

// Wrong-surface hint: tells the player why they slowed, once per surface.
function drawSurfaceHint(ctx, race) {
  var player = race.player;
  var text = null;
  if (player.onPier) text = '🪵 Lantern Pier shortcut — boost pad ahead!';
  else if (player.offRoad && player.speed > LB.MAX_SPEED * 0.2) text = 'Off the road — sand and grass are slow!';
  if (!text) return;
  ctx.font = '800 24px "Trebuchet MS", sans-serif';
  var textWidth = ctx.measureText(text).width;
  // Step up while the drift-charge panel is showing so the two never touch.
  var panelY = player.drift.active ? LB.HEIGHT - 182 : LB.HEIGHT - 128;
  hudPanel(ctx, LB.WIDTH / 2 - textWidth / 2 - 24, panelY, textWidth + 48, 46, 14);
  hudText(ctx, text, LB.WIDTH / 2, panelY + 24, 24, '#ffe9b8', 'center');
}

LB.drawHud = function drawHud(ctx, race) {
  drawPositionAndLap(ctx, race);
  // No race clock on the grid: it would only read 0:00.0 behind the
  // countdown lights.
  if (race.state !== 'countdown') drawRaceClock(ctx, race);
  drawStandingsTicker(ctx, race);
  drawMinimap(ctx, race);
  drawItemSlot(ctx, race);
  drawSpeedometer(ctx, race);
  drawDriftCharge(ctx, race);
  drawBanner(ctx, race);
  drawSurfaceHint(ctx, race);
};
