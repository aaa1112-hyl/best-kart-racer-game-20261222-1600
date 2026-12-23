// The bay at dusk: sky, sea, hills and every roadside sprite the renderer
// plants beside the track — lantern poles, pines, market stalls, the
// grandstand, the lighthouse and the start/finish gantry. All vector art,
// drawn fresh each frame; sizes are expressed in road-half-widths so a
// sprite scales with perspective for free.
var LB = LB || {};

LB.roundedRectPath = function roundedRectPath(ctx, x, y, w, h, radius) {
  var r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

// Sky, sun, clouds, hill silhouettes and the sea. Parallax offsets come
// from the camera so corners sweep the horizon past the player.
LB.drawSkyAndSea = function drawSkyAndSea(ctx, horizonY, skyOffset, hillOffset, time) {
  var palette = LB.PALETTE;
  var gradient = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
  gradient.addColorStop(0, palette.skyTop);
  gradient.addColorStop(0.55, palette.skyMid);
  gradient.addColorStop(1, palette.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, LB.WIDTH, horizonY + 2);

  // Low festival sun with a soft halo, left of centre.
  var sunX = LB.WIDTH * 0.36 - skyOffset * 0.35;
  var sunY = horizonY - 86;
  var halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, palette.sunGlow);
  halo.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = palette.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();

  drawCloudBand(ctx, skyOffset, horizonY, time);
  drawHillSilhouette(ctx, horizonY, hillOffset, palette.hillFar, 74, 0.55);
  drawHillSilhouette(ctx, horizonY, hillOffset * 1.7 + 420, palette.hillNear, 46, 0.9);

  // The sea sits between the hills and the grass, catching the sun.
  ctx.fillStyle = palette.sea;
  ctx.fillRect(0, horizonY - 6, LB.WIDTH, 26);
  ctx.fillStyle = 'rgba(255, 190, 110, 0.5)';
  var i;
  for (i = 0; i < 26; i++) {
    var sparkleX = ((i * 173 + Math.sin(time * 1.6 + i) * 14 - skyOffset * 0.6) % (LB.WIDTH + 80) + LB.WIDTH + 80) % (LB.WIDTH + 80) - 40;
    var sparkleY = horizonY - 2 + (i % 4) * 6;
    ctx.fillRect(sparkleX, sparkleY, 16 + (i % 3) * 9, 2.4);
  }
};

function drawCloudBand(ctx, skyOffset, horizonY, time) {
  ctx.fillStyle = 'rgba(255, 214, 190, 0.75)';
  var clouds = [
    { x: 120, y: 64, w: 190 }, { x: 430, y: 42, w: 150 }, { x: 760, y: 78, w: 220 },
    { x: 1080, y: 50, w: 170 }, { x: 1360, y: 92, w: 200 }, { x: -180, y: 100, w: 160 }
  ];
  clouds.forEach(function drawCloud(cloud, index) {
    var drift = (time * (3 + index)) % (LB.WIDTH + 520);
    var x = ((cloud.x - skyOffset * 0.5 + drift) % (LB.WIDTH + 520) + LB.WIDTH + 520) % (LB.WIDTH + 520) - 260;
    var y = cloud.y + Math.sin(time * 0.4 + index * 2) * 3;
    var w = cloud.w;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, w * 0.13, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * 0.28, y + 8, w * 0.34, w * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.3, y + 7, w * 0.36, w * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  // Distant birds over the bay.
  ctx.strokeStyle = 'rgba(30, 34, 64, 0.8)';
  ctx.lineWidth = 2.4;
  var b;
  for (b = 0; b < 5; b++) {
    var birdX = ((b * 290 + time * 26 - skyOffset * 0.8) % (LB.WIDTH + 160) + LB.WIDTH + 160) % (LB.WIDTH + 160) - 80;
    var birdY = horizonY - 150 - (b % 3) * 26 + Math.sin(time * 3 + b) * 4;
    var flap = Math.sin(time * 7 + b * 1.9) * 5;
    ctx.beginPath();
    ctx.moveTo(birdX - 11, birdY + flap);
    ctx.quadraticCurveTo(birdX - 3, birdY - 4, birdX, birdY);
    ctx.quadraticCurveTo(birdX + 3, birdY - 4, birdX + 11, birdY + flap);
    ctx.stroke();
  }
}

function drawHillSilhouette(ctx, horizonY, offset, colour, height, roughness) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 2);
  var x;
  for (x = 0; x <= LB.WIDTH; x += 32) {
    var wave =
      Math.sin((x + offset) * 0.004 * roughness) * height * 0.55 +
      Math.sin((x + offset) * 0.011 * roughness + 2.1) * height * 0.3 +
      Math.sin((x + offset) * 0.023 * roughness + 4.4) * height * 0.15;
    ctx.lineTo(x, horizonY - height * 0.45 - wave);
  }
  ctx.lineTo(LB.WIDTH, horizonY + 2);
  ctx.closePath();
  ctx.fill();
}

// One roadside sprite. cx/baseY is its ground point; unit is the road
// half-width in pixels at that depth, so heights read in road units.
LB.drawScenerySprite = function drawScenerySprite(ctx, kind, cx, baseY, unit, seed, time) {
  if (unit < 1.2) return;
  if (kind === 'lanternPole') drawLanternPole(ctx, cx, baseY, unit, seed, time);
  else if (kind === 'bannerPole') drawBannerPole(ctx, cx, baseY, unit, seed, time);
  else if (kind === 'pine') drawPineTree(ctx, cx, baseY, unit, seed);
  else if (kind === 'rock') drawHarbourRock(ctx, cx, baseY, unit, seed);
  else if (kind === 'buoy') drawBuoy(ctx, cx, baseY, unit, seed, time);
  else if (kind === 'stall') drawMarketStall(ctx, cx, baseY, unit, seed);
  else if (kind === 'grandstand') drawGrandstand(ctx, cx, baseY, unit, seed, time);
  else if (kind === 'lighthouse') drawLighthouse(ctx, cx, baseY, unit, time);
  else if (kind === 'pierPost') drawPierPost(ctx, cx, baseY, unit);
  else if (kind === 'pierLantern') drawPierLantern(ctx, cx, baseY, unit, seed, time);
  else if (kind === 'festivalArch') drawFestivalArch(ctx, cx, baseY, unit, time);
};

var LANTERN_COLOURS = ['#ff9d5c', '#ffd166', '#ff6b8a', '#7fe7ff', '#b8f26d'];

function drawLanternPole(ctx, cx, baseY, unit, seed, time) {
  var height = unit * 1.05;
  var sway = Math.sin(time * 1.8 + seed) * unit * 0.02;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = Math.max(1, unit * 0.045);
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - height);
  ctx.lineTo(cx + (cx < LB.WIDTH / 2 ? unit * 0.2 : -unit * 0.2), baseY - height);
  ctx.stroke();
  var lampX = cx + (cx < LB.WIDTH / 2 ? unit * 0.2 : -unit * 0.2) + sway;
  var lampY = baseY - height + unit * 0.14;
  var colour = LANTERN_COLOURS[Math.abs(seed) % LANTERN_COLOURS.length];
  var glow = ctx.createRadialGradient(lampX, lampY, 1, lampX, lampY, unit * 0.3);
  glow.addColorStop(0, 'rgba(255, 205, 120, 0.75)');
  glow.addColorStop(1, 'rgba(255, 205, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lampX - unit * 0.3, lampY - unit * 0.3, unit * 0.6, unit * 0.6);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(lampX, lampY, unit * 0.085, unit * 0.115, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 40, 10, 0.55)';
  ctx.lineWidth = Math.max(0.6, unit * 0.012);
  ctx.beginPath();
  ctx.ellipse(lampX, lampY, unit * 0.045, unit * 0.115, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(lampX - unit * 0.05, lampY - unit * 0.14, unit * 0.1, unit * 0.035);
  ctx.fillRect(lampX - unit * 0.05, lampY + unit * 0.105, unit * 0.1, unit * 0.035);
}

function drawBannerPole(ctx, cx, baseY, unit, seed, time) {
  var height = unit * 1.35;
  ctx.strokeStyle = '#5a3a1a';
  ctx.lineWidth = Math.max(1, unit * 0.04);
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - height);
  ctx.stroke();
  var colours = ['#f26430', '#2ec4b6', '#9b5de5', '#ffc300'];
  var colour = colours[Math.abs(seed) % colours.length];
  var wave = Math.sin(time * 3.2 + seed * 1.7) * unit * 0.05;
  var dir = cx < LB.WIDTH / 2 ? 1 : -1;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - height);
  ctx.quadraticCurveTo(cx + dir * unit * 0.3, baseY - height + unit * 0.06 + wave, cx + dir * unit * 0.55, baseY - height + unit * 0.14 + wave);
  ctx.quadraticCurveTo(cx + dir * unit * 0.3, baseY - height + unit * 0.2 + wave, cx, baseY - height + unit * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(cx, baseY - height - unit * 0.03, unit * 0.045, 0, Math.PI * 2);
  ctx.fill();
}

function drawPineTree(ctx, cx, baseY, unit, seed) {
  var height = unit * 1.5;
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(cx - unit * 0.045, baseY - height * 0.22, unit * 0.09, height * 0.22);
  var greens = ['#1f6b4a', '#27855c', '#2f9e6e'];
  var layer;
  for (layer = 0; layer < 3; layer++) {
    var layerY = baseY - height * (0.18 + layer * 0.26);
    var layerW = unit * (0.62 - layer * 0.15);
    ctx.fillStyle = greens[layer];
    ctx.beginPath();
    ctx.moveTo(cx - layerW, layerY);
    ctx.lineTo(cx, layerY - height * 0.42);
    ctx.lineTo(cx + layerW, layerY);
    ctx.quadraticCurveTo(cx, layerY + height * 0.07, cx - layerW, layerY);
    ctx.fill();
  }
  // A few festival lanterns strung in the branches.
  var i;
  for (i = 0; i < 4; i++) {
    var lx = cx + Math.sin(seed * 3 + i * 2.4) * unit * 0.34;
    var ly = baseY - height * (0.32 + i * 0.15);
    ctx.fillStyle = LANTERN_COLOURS[(Math.abs(seed) + i) % LANTERN_COLOURS.length];
    ctx.beginPath();
    ctx.arc(lx, ly, Math.max(1, unit * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHarbourRock(ctx, cx, baseY, unit, seed) {
  ctx.fillStyle = '#6b7280';
  ctx.beginPath();
  ctx.moveTo(cx - unit * 0.5, baseY);
  ctx.lineTo(cx - unit * 0.34, baseY - unit * 0.34);
  ctx.lineTo(cx - unit * 0.05, baseY - unit * 0.48);
  ctx.lineTo(cx + unit * 0.3, baseY - unit * 0.3);
  ctx.lineTo(cx + unit * 0.52, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8d99ae';
  ctx.beginPath();
  ctx.moveTo(cx - unit * 0.34, baseY - unit * 0.34);
  ctx.lineTo(cx - unit * 0.05, baseY - unit * 0.48);
  ctx.lineTo(cx + unit * 0.08, baseY - unit * 0.2);
  ctx.lineTo(cx - unit * 0.16, baseY - unit * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(cx + unit * 0.18, baseY - unit * 0.36, unit * 0.07, unit * 0.045, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBuoy(ctx, cx, baseY, unit, seed, time) {
  var bob = Math.sin(time * 2 + seed) * unit * 0.03;
  ctx.fillStyle = '#f26430';
  ctx.beginPath();
  ctx.moveTo(cx - unit * 0.2, baseY + bob);
  ctx.lineTo(cx, baseY - unit * 0.42 + bob);
  ctx.lineTo(cx + unit * 0.2, baseY + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f6ecd7';
  ctx.fillRect(cx - unit * 0.13, baseY - unit * 0.2 + bob, unit * 0.26, unit * 0.09);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(cx, baseY - unit * 0.47 + bob, unit * 0.055, 0, Math.PI * 2);
  ctx.fill();
}

function drawMarketStall(ctx, cx, baseY, unit, seed) {
  var w = unit * 1.15;
  var h = unit * 0.72;
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(cx - w / 2, baseY - h * 0.55, w, h * 0.55);
  ctx.fillStyle = '#96622f';
  ctx.fillRect(cx - w / 2, baseY - h * 0.55, w, h * 0.1);
  // Striped awning.
  var stripes = ['#f26430', '#f6ecd7'];
  var i;
  for (i = 0; i < 6; i++) {
    ctx.fillStyle = stripes[(i + Math.abs(seed)) % 2];
    var sx = cx - w * 0.58 + (w * 1.16 * i) / 6;
    ctx.beginPath();
    ctx.moveTo(sx, baseY - h);
    ctx.lineTo(sx + (w * 1.16) / 6, baseY - h);
    ctx.lineTo(sx + (w * 1.16) / 6 - unit * 0.04, baseY - h * 0.68);
    ctx.lineTo(sx - unit * 0.04, baseY - h * 0.68);
    ctx.closePath();
    ctx.fill();
  }
  // Crates of festival fruit on the counter.
  var fruit = ['#ffb703', '#ef476f', '#7bc950', '#ff8fab'];
  for (i = 0; i < 8; i++) {
    ctx.fillStyle = fruit[(i + Math.abs(seed)) % fruit.length];
    ctx.beginPath();
    ctx.arc(cx - w * 0.36 + i * w * 0.1, baseY - h * 0.6 - (i % 2) * unit * 0.05, unit * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrandstand(ctx, cx, baseY, unit, seed, time) {
  var w = unit * 2.5;
  var h = unit * 1.15;
  ctx.fillStyle = '#3d4a7d';
  ctx.fillRect(cx - w / 2, baseY - h, w, h);
  // Roof.
  ctx.fillStyle = '#f26430';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.56, baseY - h);
  ctx.lineTo(cx, baseY - h * 1.34);
  ctx.lineTo(cx + w * 0.56, baseY - h);
  ctx.closePath();
  ctx.fill();
  // Crowd rows: bobbing dots in festival colours.
  var crowd = ['#ffd166', '#ef476f', '#2ec4b6', '#f6ecd7', '#9b5de5', '#7bc950'];
  var row;
  var col;
  for (row = 0; row < 4; row++) {
    for (col = 0; col < 16; col++) {
      var bob = Math.sin(time * 5 + col * 1.3 + row * 2.1 + seed) * unit * 0.018;
      ctx.fillStyle = crowd[(col + row * 3 + Math.abs(seed)) % crowd.length];
      ctx.beginPath();
      ctx.arc(
        cx - w * 0.44 + col * w * 0.058,
        baseY - h * 0.82 + row * h * 0.19 + bob,
        Math.max(1, unit * 0.045),
        0, Math.PI * 2
      );
      ctx.fill();
    }
  }
  ctx.fillStyle = '#f6ecd7';
  ctx.font = '800 ' + Math.max(6, unit * 0.16) + 'px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LANTERN BAY', cx, baseY - h * 0.06);
}

function drawLighthouse(ctx, cx, baseY, unit, time) {
  var h = unit * 2.3;
  var w = unit * 0.52;
  var bands = ['#f6ecd7', '#e63946', '#f6ecd7', '#e63946', '#f6ecd7'];
  var i;
  for (i = 0; i < bands.length; i++) {
    var bandBottom = baseY - (h * i) / bands.length;
    var bandTop = baseY - (h * (i + 1)) / bands.length;
    var shrinkBottom = 1 - i * 0.07;
    var shrinkTop = 1 - (i + 1) * 0.07;
    ctx.fillStyle = bands[i];
    ctx.beginPath();
    ctx.moveTo(cx - (w / 2) * shrinkBottom, bandBottom);
    ctx.lineTo(cx - (w / 2) * shrinkTop, bandTop);
    ctx.lineTo(cx + (w / 2) * shrinkTop, bandTop);
    ctx.lineTo(cx + (w / 2) * shrinkBottom, bandBottom);
    ctx.closePath();
    ctx.fill();
  }
  // Lamp room and rotating beam.
  var lampY = baseY - h - unit * 0.14;
  ctx.fillStyle = '#2b2d42';
  ctx.fillRect(cx - w * 0.34, baseY - h - unit * 0.3, w * 0.68, unit * 0.3);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.46, baseY - h - unit * 0.3);
  ctx.lineTo(cx, baseY - h - unit * 0.62);
  ctx.lineTo(cx + w * 0.46, baseY - h - unit * 0.3);
  ctx.closePath();
  ctx.fill();
  var beamAngle = Math.sin(time * 0.7) * 0.5;
  var beam = ctx.createLinearGradient(cx, lampY, cx + Math.cos(beamAngle) * unit * 3.4, lampY + Math.sin(beamAngle) * unit * 1.2);
  beam.addColorStop(0, 'rgba(255, 230, 150, 0.5)');
  beam.addColorStop(1, 'rgba(255, 230, 150, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx, lampY);
  ctx.lineTo(cx + Math.cos(beamAngle - 0.09) * unit * 3.4, lampY + Math.sin(beamAngle - 0.09) * unit * 3.4 * 0.4);
  ctx.lineTo(cx + Math.cos(beamAngle + 0.09) * unit * 3.4, lampY + Math.sin(beamAngle + 0.09) * unit * 3.4 * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(cx, lampY, unit * 0.11, 0, Math.PI * 2);
  ctx.fill();
}

function drawPierPost(ctx, cx, baseY, unit) {
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(cx - unit * 0.05, baseY - unit * 0.62, unit * 0.1, unit * 0.62);
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath();
  ctx.arc(cx, baseY - unit * 0.64, unit * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246, 236, 215, 0.8)';
  ctx.lineWidth = Math.max(1, unit * 0.025);
  ctx.beginPath();
  ctx.moveTo(cx - unit * 0.05, baseY - unit * 0.5);
  ctx.lineTo(cx + unit * 0.05, baseY - unit * 0.5);
  ctx.stroke();
}

function drawPierLantern(ctx, cx, baseY, unit, seed, time) {
  var height = unit * 0.78;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = Math.max(1, unit * 0.035);
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - height);
  ctx.stroke();
  var colour = LANTERN_COLOURS[Math.abs(seed + 2) % LANTERN_COLOURS.length];
  var sway = Math.sin(time * 2.2 + seed) * unit * 0.025;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(cx + sway, baseY - height + unit * 0.1, unit * 0.075, unit * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 150, 0.32)';
  ctx.beginPath();
  ctx.arc(cx + sway, baseY - height + unit * 0.1, unit * 0.1, 0, Math.PI * 2);
  ctx.fill();
}

// A festival arch spanning the road, strung with lanterns and a banner.
function drawFestivalArch(ctx, cx, baseY, unit, time) {
  drawArchStructure(ctx, cx, baseY, unit, 'EMBER COVE', '#2ec4b6', time, false);
}

// The start/finish gantry: taller, chequered, and labelled so the finish
// you can cross first reads from half the home straight away.
LB.drawStartGantry = function drawStartGantry(ctx, cx, baseY, unit, time) {
  drawArchStructure(ctx, cx, baseY, unit, 'LANTERN BAY GRAND PRIX', '#f26430', time, true);
};

function drawArchStructure(ctx, cx, baseY, unit, label, accent, time, chequered) {
  var halfSpan = unit * 1.32;
  var topY = baseY - unit * 1.62;
  // Posts.
  ctx.fillStyle = '#3d4a7d';
  ctx.fillRect(cx - halfSpan - unit * 0.07, topY, unit * 0.14, baseY - topY);
  ctx.fillRect(cx + halfSpan - unit * 0.07, topY, unit * 0.14, baseY - topY);
  ctx.fillStyle = accent;
  ctx.fillRect(cx - halfSpan - unit * 0.07, topY + unit * 0.34, unit * 0.14, unit * 0.12);
  ctx.fillRect(cx + halfSpan - unit * 0.07, topY + unit * 0.34, unit * 0.14, unit * 0.12);
  // Banner beam.
  ctx.fillStyle = '#1d2a52';
  LB.roundedRectPath(ctx, cx - halfSpan - unit * 0.12, topY - unit * 0.3, halfSpan * 2 + unit * 0.24, unit * 0.42, unit * 0.06);
  ctx.fill();
  ctx.strokeStyle = '#ffc46b';
  ctx.lineWidth = Math.max(1, unit * 0.025);
  ctx.stroke();
  if (chequered) {
    var cells = 14;
    var cellW = (halfSpan * 2) / cells;
    var i;
    for (i = 0; i < cells; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f6ecd7' : '#22263a';
      ctx.fillRect(cx - halfSpan + i * cellW, topY + unit * 0.12, cellW, unit * 0.11);
    }
  }
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '900 ' + Math.max(7, unit * 0.21) + 'px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, topY - unit * 0.09);
  ctx.textBaseline = 'alphabetic';
  // Lantern string sagging under the beam.
  var lanterns = 9;
  var j;
  for (j = 0; j < lanterns; j++) {
    var t = j / (lanterns - 1);
    var lx = cx - halfSpan + t * halfSpan * 2;
    var ly = topY + unit * 0.3 + Math.sin(t * Math.PI) * unit * 0.16 + Math.sin(time * 2 + j) * unit * 0.012;
    ctx.strokeStyle = 'rgba(20, 24, 46, 0.7)';
    ctx.lineWidth = Math.max(0.7, unit * 0.012);
    ctx.beginPath();
    ctx.moveTo(lx, topY + unit * 0.24 + Math.sin(t * Math.PI) * unit * 0.16);
    ctx.lineTo(lx, ly - unit * 0.05);
    ctx.stroke();
    ctx.fillStyle = LANTERN_COLOURS[j % LANTERN_COLOURS.length];
    ctx.beginPath();
    ctx.ellipse(lx, ly, unit * 0.05, unit * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
