// Screens drawn over the live scene: title menu, how-to-play, pause,
// countdown lights and the results board. Buttons are real DOM elements
// (see index.html) so mouse and keyboard focus both work naturally.
var LB = LB || {};

function screenPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13, 20, 42, 0.88)';
  LB.roundedRectPath(ctx, x, y, w, h, 26);
  ctx.fill();
  ctx.strokeStyle = LB.PALETTE.hudEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function screenText(ctx, text, x, y, size, colour, align, weight) {
  ctx.fillStyle = colour || LB.PALETTE.hudInk;
  ctx.font = (weight || 800) + ' ' + size + 'px "Trebuchet MS", sans-serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.textBaseline = 'alphabetic';
}

function dimScene(ctx, alpha) {
  ctx.fillStyle = 'rgba(10, 14, 32,' + alpha + ')';
  ctx.fillRect(0, 0, LB.WIDTH, LB.HEIGHT);
}

// Title screen: the grid and gantry sit behind the lettering, lanterns
// strung across the top, feature chips along the bottom of the panel.
LB.drawMenuScreen = function drawMenuScreen(ctx, race, time) {
  dimScene(ctx, 0.28);
  drawLanternString(ctx, time, 26);
  drawLanternString(ctx, time + 2.4, 74);

  screenText(ctx, '🏮  LANTERN BAY  🏮', LB.WIDTH / 2, 148, 84, '#ffe9b8', 'center', 900);
  screenText(ctx, 'GRAND PRIX', LB.WIDTH / 2, 224, 84, '#ff9d5c', 'center', 900);
  screenText(
    ctx,
    'Kart racing at the dusk festival — 8 karts, 3 laps, one pier shortcut',
    LB.WIDTH / 2, 282, 27, '#e6ecfa'
  );

  var chips = [
    '🏁 3 laps · 8 karts',
    '✦ homing sparks',
    '🔥 drift boosts',
    '🪵 pier shortcut',
    '☄ comeback comet'
  ];
  var chipWidths = chips.map(function measureChip(chip) {
    ctx.font = '800 21px "Trebuchet MS", sans-serif';
    return ctx.measureText(chip).width + 36;
  });
  var totalWidth = chipWidths.reduce(function sum(a, b) { return a + b + 12; }, -12);
  var chipX = LB.WIDTH / 2 - totalWidth / 2;
  chips.forEach(function drawChip(chip, index) {
    ctx.fillStyle = 'rgba(16, 24, 46, 0.82)';
    LB.roundedRectPath(ctx, chipX, 318, chipWidths[index], 44, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 140, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    screenText(ctx, chip, chipX + chipWidths[index] / 2, 341, 21, '#ffe9b8');
    chipX += chipWidths[index] + 12;
  });

  screenText(
    ctx,
    'Drive W A S D / arrows · Drift Shift · Item E · Pause P · or hold the mouse on the track sides',
    LB.WIDTH / 2, 404, 24, '#c9d4f2'
  );
  screenText(
    ctx,
    'You start 5th in ember orange. The lantern pier on the left-hander is faster — if you dare.',
    LB.WIDTH / 2, 440, 22, '#c9d4f2'
  );
};

function drawLanternString(ctx, time, topY) {
  var colours = ['#ff9d5c', '#ffd166', '#ff6b8a', '#7fe7ff', '#b8f26d', '#c39bff'];
  var count = 15;
  ctx.strokeStyle = 'rgba(16, 24, 46, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  var i;
  for (i = 0; i <= 40; i++) {
    var t = i / 40;
    var x = t * LB.WIDTH;
    var y = topY + Math.sin(t * Math.PI) * 34;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (i = 0; i < count; i++) {
    var tt = (i + 0.5) / count;
    var lx = tt * LB.WIDTH;
    var ly = topY + Math.sin(tt * Math.PI) * 34 + 20 + Math.sin(time * 2 + i * 1.4) * 3;
    ctx.strokeStyle = 'rgba(16, 24, 46, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 20);
    ctx.lineTo(lx, ly - 10);
    ctx.stroke();
    var glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34);
    glow.addColorStop(0, 'rgba(255, 205, 120, 0.55)');
    glow.addColorStop(1, 'rgba(255, 205, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 34, ly - 34, 68, 68);
    ctx.fillStyle = colours[i % colours.length];
    ctx.beginPath();
    ctx.ellipse(lx, ly, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(lx - 7, ly - 20, 14, 5);
    ctx.fillRect(lx - 7, ly + 15, 14, 5);
  }
}

// How-to-play: controls on the left, the item catalogue on the right.
LB.drawHowToPlayScreen = function drawHowToPlayScreen(ctx, race, time) {
  dimScene(ctx, 0.55);
  screenPanel(ctx, 110, 56, LB.WIDTH - 220, 548);
  screenText(ctx, 'How to Play', LB.WIDTH / 2, 112, 52, '#ffe9b8', 'center', 900);
  screenText(ctx, 'Finish 3 laps of Ember Cove Circuit ahead of seven rivals.', LB.WIDTH / 2, 158, 24, '#c9d4f2');

  var controls = [
    ['W / ↑', 'accelerate'],
    ['S / ↓', 'brake'],
    ['A D / ← →', 'steer'],
    ['Shift / Space', 'hold to drift, release for mini-boost'],
    ['E / Enter', 'use the item in your slot'],
    ['P / Esc', 'pause'],
    ['R', 'restart the race'],
    ['M', 'mute']
  ];
  screenText(ctx, 'CONTROLS', 300, 212, 26, LB.PALETTE.gold, 'center', 900);
  controls.forEach(function drawControlRow(row, index) {
    var y = 252 + index * 40;
    ctx.fillStyle = 'rgba(255, 210, 140, 0.16)';
    LB.roundedRectPath(ctx, 168, y - 17, 168, 34, 9);
    ctx.fill();
    screenText(ctx, row[0], 252, y + 1, 21, '#ffe9b8', 'center', 900);
    screenText(ctx, row[1], 356, y + 1, 21, '#e6ecfa', 'left');
  });

  screenText(ctx, 'ITEMS — drive through a ? cube', 918, 212, 26, LB.PALETTE.gold, 'center', 900);
  var itemKeys = ['ember', 'spark', 'kelp', 'bubble', 'comet'];
  itemKeys.forEach(function drawItemRow(key, index) {
    var item = LB.ITEMS[key];
    var y = 262 + index * 62;
    ctx.fillStyle = item.colour;
    ctx.beginPath();
    ctx.arc(742, y, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff7e8';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    screenText(ctx, item.glyph, 742, y + 2, 27, '#ffffff', 'center', 900);
    screenText(ctx, item.label, 784, y - 11, 23, '#fff7e8', 'left', 900);
    screenText(ctx, item.blurb, 784, y + 15, 19, '#c9d4f2', 'left');
  });

  screenText(
    ctx,
    'Tips: drift through corners to charge a boost · the plank pier outside the long left-hander',
    LB.WIDTH / 2, 612 - 38, 21, '#ffe9b8'
  );
  screenText(
    ctx,
    'hides a boost pad · items get stronger the further back you are, so never give up.',
    LB.WIDTH / 2, 612 - 10, 21, '#ffe9b8'
  );
};

// Countdown: three red lights, then green and GO. The number is huge so
// the grid screenshot reads instantly. Lights sit high, clear of the
// gantry sign behind them; the hint bar sits low, clear of the grid
// karts' nameplates.
LB.drawCountdownOverlay = function drawCountdownOverlay(ctx, race) {
  var stage = race.countdownStage; // 3, 2, 1, then 0 for GO
  var lights = 3;
  var i;
  for (i = 0; i < lights; i++) {
    var lit = stage > 0 && i < 4 - stage;
    var cx = LB.WIDTH / 2 + (i - 1) * 88;
    ctx.fillStyle = 'rgba(13, 20, 42, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, 118, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stage === 0 ? '#51e07a' : lit ? '#e63946' : 'rgba(230, 57, 70, 0.25)';
    ctx.beginPath();
    ctx.arc(cx, 118, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(cx - 9, 109, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  var label = stage === 0 ? 'GO!' : String(stage);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  screenText(ctx, label, LB.WIDTH / 2, 300, stage === 0 ? 150 : 170, stage === 0 ? '#51e07a' : '#ffe9b8', 'center', 900);
  ctx.restore();
  if (stage > 0) {
    ctx.fillStyle = 'rgba(13, 20, 42, 0.78)';
    LB.roundedRectPath(ctx, LB.WIDTH / 2 - 230, 430, 460, 50, 16);
    ctx.fill();
    screenText(ctx, 'Hold W · Shift drifts · E item', LB.WIDTH / 2, 456, 24, '#e6ecfa');
  }
};

LB.drawPauseScreen = function drawPauseScreen(ctx, race) {
  dimScene(ctx, 0.58);
  screenPanel(ctx, LB.WIDTH / 2 - 330, 150, 660, 330);
  screenText(ctx, '⏸  Paused', LB.WIDTH / 2, 226, 58, '#ffe9b8', 'center', 900);
  screenText(
    ctx,
    'Lap ' + race.displayLap + ' of ' + LB.TOTAL_LAPS + ' · ' + LB.ordinal(race.player.position) +
      ' place · ' + LB.formatRaceTime(race.time),
    LB.WIDTH / 2, 292, 27, '#e6ecfa'
  );
  screenText(ctx, 'P / Esc resumes · R restarts · M mutes', LB.WIDTH / 2, 344, 23, '#c9d4f2');
};

// Results board: final standings with finish times (or gaps for karts
// still out on the course), the player's best lap and race highlights.
LB.drawResultsScreen = function drawResultsScreen(ctx, race, time) {
  dimScene(ctx, 0.42);
  drawLanternString(ctx, time, 18);
  var player = race.player;
  var won = player.position === 1;
  screenPanel(ctx, LB.WIDTH / 2 - 420, 64, 840, 560);
  screenText(ctx, won ? '🏆  YOU WIN THE GRAND PRIX!' : '🏁  Race Results', LB.WIDTH / 2, 122, 46, won ? '#ffd166' : '#ffe9b8', 'center', 900);
  screenText(
    ctx,
    race.dnf
      ? 'DNF — the race was called with you ' + LB.ordinal(player.position) + ' of ' +
        LB.KART_COUNT + ' · best lap ' + LB.formatRaceTime(player.bestLap)
      : 'You finished ' + LB.ordinal(player.position) + ' of ' + LB.KART_COUNT +
        ' · best lap ' + LB.formatRaceTime(player.bestLap),
    LB.WIDTH / 2, 168, 25, '#e6ecfa'
  );

  var medals = ['🥇', '🥈', '🥉'];
  race.standings.forEach(function drawResultRow(kart, index) {
    var y = 222 + index * 44;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(242, 100, 48, 0.38)';
      LB.roundedRectPath(ctx, LB.WIDTH / 2 - 386, y - 20, 772, 40, 12);
      ctx.fill();
    }
    screenText(ctx, medals[index] || String(index + 1), LB.WIDTH / 2 - 348, y + 1, 27, LB.PALETTE.gold, 'center', 900);
    // Mini kart swatch.
    ctx.fillStyle = kart.racer.body;
    LB.roundedRectPath(ctx, LB.WIDTH / 2 - 314, y - 13, 52, 26, 8);
    ctx.fill();
    ctx.fillStyle = kart.racer.helmet;
    ctx.beginPath();
    ctx.arc(LB.WIDTH / 2 - 288, y - 13, 11, 0, Math.PI * 2);
    ctx.fill();
    screenText(ctx, kart.racer.name, LB.WIDTH / 2 - 238, y + 1, 26, kart.isPlayer ? '#ffffff' : '#e6ecfa', 'left', 900);
    screenText(ctx, kart.racer.town, LB.WIDTH / 2 - 96, y + 1, 21, '#9fb0d8', 'left');
    var timeLabel;
    if (kart.isPlayer && race.dnf) {
      timeLabel = 'DNF';
    } else if (kart.finishTime !== null && kart.finishTime !== undefined) {
      timeLabel = LB.formatRaceTime(kart.finishTime);
    } else if (kart.distance > player.distance) {
      timeLabel = 'still out';
    } else {
      var gapSegments = Math.max(0, Math.round((player.distance - kart.distance) / LB.SEGMENT_LENGTH));
      timeLabel = '+' + gapSegments + ' lengths';
    }
    screenText(ctx, timeLabel, LB.WIDTH / 2 + 362, y + 1, 25, '#ffe9b8', 'right', 900);
  });

  // "Hits" here means spins caused: a spark that pops a shield or passes
  // through an invulnerable kart does not count.
  screenText(
    ctx,
    'Items used ' + race.itemsUsed + ' · spark hits (spins) ' + race.sparkHits +
      ' · slick hits (spins) ' + race.trapHits + ' · cubes collected ' + race.pickupsTaken,
    LB.WIDTH / 2, 580, 21, '#c9d4f2'
  );
  screenText(ctx, 'Enter / R — race again · Esc — menu', LB.WIDTH / 2, 608, 19, '#9fb0d8');
};
