// Kart and item artwork: every kart is drawn as vector shapes from behind
// — fat rear wheels, a spoiler, the driver's helmet — in its own colours,
// so the pack reads clearly at any distance. Item cubes, homing sparks and
// kelp slicks live here too, designed to read before they hit.
var LB = LB || {};

// Draw one kart with its ground contact at (cx, baseY); unit is the road
// half-width in pixels at the kart's depth.
LB.drawKart = function drawKart(ctx, kart, cx, baseY, unit, time) {
  if (unit < 2) return;
  var width = unit * 0.62;
  var height = width * 0.78;
  var bounce = kart.speed > LB.MAX_SPEED * 0.05
    ? Math.abs(Math.sin(kart.wheelSpin * 2.2)) * unit * 0.012
    : 0;
  var squash = kart.spinTimer > 0 ? Math.cos(kart.spinAngle) : 1;

  // Ground shadow first, unrotated.
  ctx.fillStyle = 'rgba(10, 14, 30, 0.38)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - unit * 0.015, width * 0.56, width * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, baseY - bounce);
  ctx.rotate(kart.leanVisual * 0.32);
  ctx.scale(Math.max(0.18, Math.abs(squash)) * (squash < 0 ? -1 : 1), 1);

  drawKartWheels(ctx, kart, width, height);
  drawKartBody(ctx, kart, width, height);
  drawKartDriver(ctx, kart, width, height, time);
  drawKartSpoiler(ctx, kart, width, height);
  if (kart.boostTimer > 0 || kart.cometTimer > 0) {
    drawExhaustFlames(ctx, kart, width, height, time);
  }
  ctx.restore();

  if (kart.shield) drawBubbleShield(ctx, cx, baseY - height * 0.42, width * 0.52, time);
  if (kart.spinTimer > 0) drawSpinStars(ctx, cx, baseY - height * 1.02, width, time);
  if (!kart.isPlayer && unit > 46) drawNamePlate(ctx, kart, cx, baseY - height * 1.18, unit);
};

function drawKartWheels(ctx, kart, width, height) {
  var wheelW = width * 0.24;
  var wheelH = height * 0.52;
  var positions = [-width * 0.42, width * 0.42];
  positions.forEach(function drawRearWheel(offsetX) {
    var x = offsetX - wheelW / 2;
    var y = -wheelH;
    ctx.fillStyle = '#1c1f2e';
    LB.roundedRectPath(ctx, x, y, wheelW, wheelH, wheelW * 0.32);
    ctx.fill();
    // Tread bands scrolling with wheel spin.
    ctx.fillStyle = 'rgba(246, 236, 215, 0.16)';
    var band;
    for (band = 0; band < 3; band++) {
      var bandY = y + ((kart.wheelSpin * 14 + band * wheelH * 0.34) % wheelH);
      ctx.fillRect(x + wheelW * 0.12, bandY, wheelW * 0.76, Math.max(1, wheelH * 0.07));
    }
    // Hub cap in the kart's trim colour.
    ctx.fillStyle = kart.racer.trim;
    ctx.beginPath();
    ctx.arc(offsetX, y + wheelH * 0.52, wheelW * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2d42';
    ctx.beginPath();
    ctx.arc(offsetX, y + wheelH * 0.52, wheelW * 0.09, 0, Math.PI * 2);
    ctx.fill();
  });
  // Front wheels peek out beyond the bodywork.
  ctx.fillStyle = '#23263a';
  [-width * 0.4, width * 0.4].forEach(function drawFrontWheel(offsetX) {
    LB.roundedRectPath(ctx, offsetX - width * 0.075, -height * 0.34, width * 0.15, height * 0.34, width * 0.05);
    ctx.fill();
  });
}

function drawKartBody(ctx, kart, width, height) {
  var body = kart.racer.body;
  var trim = kart.racer.trim;
  // Main shell: wide at the back, tucking toward the seat.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-width * 0.46, -height * 0.06);
  ctx.lineTo(-width * 0.4, -height * 0.44);
  ctx.quadraticCurveTo(-width * 0.36, -height * 0.58, -width * 0.2, -height * 0.6);
  ctx.lineTo(width * 0.2, -height * 0.6);
  ctx.quadraticCurveTo(width * 0.36, -height * 0.58, width * 0.4, -height * 0.44);
  ctx.lineTo(width * 0.46, -height * 0.06);
  ctx.quadraticCurveTo(0, height * 0.04, -width * 0.46, -height * 0.06);
  ctx.fill();
  // Side pods.
  ctx.fillStyle = shadeColour(body, -28);
  [-1, 1].forEach(function drawSidePod(side) {
    LB.roundedRectPath(
      ctx,
      side > 0 ? width * 0.3 : -width * 0.48,
      -height * 0.36,
      width * 0.18,
      height * 0.3,
      width * 0.06
    );
    ctx.fill();
  });
  // Trim stripe and rear number plate.
  ctx.fillStyle = trim;
  ctx.fillRect(-width * 0.46, -height * 0.2, width * 0.92, height * 0.07);
  ctx.fillStyle = '#f6ecd7';
  LB.roundedRectPath(ctx, -width * 0.17, -height * 0.5, width * 0.34, height * 0.26, width * 0.05);
  ctx.fill();
  ctx.strokeStyle = '#2b2d42';
  ctx.lineWidth = Math.max(1, width * 0.016);
  ctx.stroke();
  ctx.fillStyle = '#2b2d42';
  ctx.font = '900 ' + Math.max(6, width * 0.19) + 'px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.id + 1), 0, -height * 0.365);
  ctx.textBaseline = 'alphabetic';
  // Twin exhaust pipes.
  [-width * 0.3, width * 0.3].forEach(function drawExhaust(offsetX) {
    ctx.fillStyle = '#4a4e69';
    ctx.beginPath();
    ctx.arc(offsetX, -height * 0.1, width * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14182e';
    ctx.beginPath();
    ctx.arc(offsetX, -height * 0.1, width * 0.034, 0, Math.PI * 2);
    ctx.fill();
  });
  // Seat back behind the driver.
  ctx.fillStyle = '#2b2d42';
  LB.roundedRectPath(ctx, -width * 0.21, -height * 0.82, width * 0.42, height * 0.34, width * 0.09);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-width * 0.21, -height * 0.82, width * 0.42, height * 0.06);
}

function drawKartDriver(ctx, kart, width, height, time) {
  var racer = kart.racer;
  var lean = kart.steerVisual * width * 0.05;
  // Torso in racing suit, leaning into the steering.
  ctx.fillStyle = shadeColour(racer.body, -12);
  ctx.beginPath();
  ctx.moveTo(-width * 0.19 + lean * 0.4, -height * 0.52);
  ctx.quadraticCurveTo(-width * 0.2 + lean, -height * 0.86, -width * 0.1 + lean, -height * 0.9);
  ctx.lineTo(width * 0.1 + lean, -height * 0.9);
  ctx.quadraticCurveTo(width * 0.2 + lean, -height * 0.86, width * 0.19 + lean * 0.4, -height * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = racer.trim;
  ctx.fillRect(-width * 0.035 + lean * 0.8, -height * 0.9, width * 0.07, height * 0.38);
  // Arms reaching forward to the wheel, gloves in trim.
  ctx.strokeStyle = shadeColour(racer.body, -12);
  ctx.lineWidth = width * 0.085;
  ctx.lineCap = 'round';
  [-1, 1].forEach(function drawArm(side) {
    ctx.beginPath();
    ctx.moveTo(side * width * 0.16 + lean * 0.7, -height * 0.84);
    ctx.quadraticCurveTo(
      side * width * 0.3 + lean,
      -height * 0.78,
      side * width * 0.24 + lean + kart.steerVisual * width * 0.04,
      -height * 0.66
    );
    ctx.stroke();
    ctx.fillStyle = racer.trim;
    ctx.beginPath();
    ctx.arc(side * width * 0.24 + lean + kart.steerVisual * width * 0.04, -height * 0.66, width * 0.055, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.lineCap = 'butt';
  // Helmet: shell, stripe, visor hint at the sides, little festival plume.
  var helmetR = width * 0.185;
  var helmetX = lean;
  var helmetY = -height * 1.02;
  ctx.fillStyle = racer.helmet;
  ctx.beginPath();
  ctx.arc(helmetX, helmetY, helmetR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = racer.body;
  ctx.beginPath();
  ctx.arc(helmetX, helmetY, helmetR, Math.PI * 1.08, Math.PI * 1.92);
  ctx.lineTo(helmetX, helmetY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = racer.trim;
  ctx.fillRect(helmetX - width * 0.035, helmetY - helmetR, width * 0.07, helmetR * 1.15);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(helmetX - helmetR * 0.42, helmetY - helmetR * 0.45, helmetR * 0.3, helmetR * 0.17, -0.6, 0, Math.PI * 2);
  ctx.fill();
  // Chin strap / skin hint below the shell.
  ctx.fillStyle = racer.skin;
  ctx.fillRect(helmetX - helmetR * 0.55, helmetY + helmetR * 0.62, helmetR * 1.1, helmetR * 0.3);
  // Plume feather in the body colour, fluttering with speed.
  var flutter = Math.sin(time * 9 + kart.id * 2) * width * 0.02 * (0.4 + LB.kartSpeedFraction(kart));
  ctx.strokeStyle = racer.body;
  ctx.lineWidth = width * 0.045;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(helmetX, helmetY - helmetR * 0.95);
  ctx.quadraticCurveTo(helmetX + flutter, helmetY - helmetR * 1.5, helmetX + flutter * 2.2, helmetY - helmetR * 1.72);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawKartSpoiler(ctx, kart, width, height) {
  var wingY = -height * 0.78;
  ctx.fillStyle = '#2b2d42';
  ctx.fillRect(-width * 0.3, wingY, width * 0.07, height * 0.3);
  ctx.fillRect(width * 0.23, wingY, width * 0.07, height * 0.3);
  ctx.fillStyle = kart.racer.body;
  LB.roundedRectPath(ctx, -width * 0.52, wingY - height * 0.09, width * 1.04, height * 0.11, width * 0.04);
  ctx.fill();
  ctx.fillStyle = kart.racer.trim;
  ctx.fillRect(-width * 0.52, wingY - height * 0.09, width * 1.04, height * 0.035);
  // End plates.
  ctx.fillStyle = shadeColour(kart.racer.body, -30);
  ctx.fillRect(-width * 0.55, wingY - height * 0.16, width * 0.05, height * 0.24);
  ctx.fillRect(width * 0.5, wingY - height * 0.16, width * 0.05, height * 0.24);
}

function drawExhaustFlames(ctx, kart, width, height, time) {
  var comet = kart.cometTimer > 0;
  [-width * 0.3, width * 0.3].forEach(function drawFlame(offsetX, index) {
    var flicker = 0.75 + Math.sin(time * 42 + index * 3.1 + kart.id) * 0.25;
    var length = height * (comet ? 0.62 : 0.46) * flicker;
    var gradient = ctx.createLinearGradient(0, -height * 0.1, 0, -height * 0.1 + length);
    gradient.addColorStop(0, comet ? '#ff8fab' : '#ffd166');
    gradient.addColorStop(0.45, comet ? '#ff5d8f' : '#ff7b33');
    gradient.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(offsetX - width * 0.07, -height * 0.08);
    ctx.quadraticCurveTo(offsetX, -height * 0.08 + length, offsetX + width * 0.07, -height * 0.08);
    ctx.closePath();
    ctx.fill();
  });
}

function drawBubbleShield(ctx, cx, cy, radius, time) {
  var pulse = 1 + Math.sin(time * 4) * 0.03;
  ctx.fillStyle = 'rgba(127, 231, 255, 0.16)';
  ctx.strokeStyle = 'rgba(180, 245, 255, 0.85)';
  ctx.lineWidth = Math.max(1.4, radius * 0.035);
  ctx.beginPath();
  ctx.arc(cx, cy, radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.82 * pulse, Math.PI * 1.05, Math.PI * 1.55);
  ctx.stroke();
}

function drawSpinStars(ctx, cx, cy, width, time) {
  var i;
  for (i = 0; i < 3; i++) {
    var angle = time * 7 + (i * Math.PI * 2) / 3;
    var sx = cx + Math.cos(angle) * width * 0.38;
    var sy = cy + Math.sin(angle) * width * 0.11;
    drawStarShape(ctx, sx, sy, width * 0.13, '#ffd166');
  }
}

LB.drawStarShape = function drawStarShapePublic(ctx, cx, cy, radius, colour) {
  drawStarShape(ctx, cx, cy, radius, colour);
};

function drawStarShape(ctx, cx, cy, radius, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  var i;
  for (i = 0; i < 10; i++) {
    var angle = -Math.PI / 2 + (i * Math.PI) / 5;
    var r = i % 2 === 0 ? radius : radius * 0.45;
    var x = cx + Math.cos(angle) * r;
    var y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawNamePlate(ctx, kart, cx, cy, unit) {
  var label = kart.racer.name;
  ctx.font = '800 ' + Math.max(9, unit * 0.11) + 'px "Trebuchet MS", sans-serif';
  var textWidth = ctx.measureText(label).width;
  var pad = unit * 0.05;
  ctx.fillStyle = 'rgba(16, 24, 46, 0.72)';
  LB.roundedRectPath(ctx, cx - textWidth / 2 - pad, cy - unit * 0.1, textWidth + pad * 2, unit * 0.2, unit * 0.06);
  ctx.fill();
  ctx.fillStyle = kart.racer.body;
  ctx.beginPath();
  ctx.arc(cx - textWidth / 2 - pad * 0.1, cy, Math.max(2, unit * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7e8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx + pad * 0.35, cy + 1);
  ctx.textBaseline = 'alphabetic';
}

// The floating pickup cube: a slowly turning glass box with a glowing
// question mark, bobbing above the road so it reads as "drive through me".
LB.drawItemBox = function drawItemBox(ctx, cx, baseY, unit, time, phase) {
  if (unit < 3) return;
  var size = unit * 0.34;
  var bob = Math.sin(time * 2.6 + phase) * unit * 0.05;
  var cy = baseY - unit * 0.42 + bob;
  var spin = Math.sin(time * 2.2 + phase) * 0.35;

  ctx.fillStyle = 'rgba(10, 14, 30, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY, size * 0.55, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  var glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 1.5);
  glow.addColorStop(0, 'rgba(127, 231, 255, 0.5)');
  glow.addColorStop(1, 'rgba(127, 231, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - size * 1.5, cy - size * 1.5, size * 3, size * 3);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.transform(1, spin * 0.24, spin * 0.32, 1, 0, 0);
  // Cube faces.
  ctx.fillStyle = 'rgba(99, 215, 242, 0.88)';
  LB.roundedRectPath(ctx, -size / 2, -size / 2, size, size, size * 0.14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.moveTo(-size / 2, -size / 2);
  ctx.lineTo(0, -size * 0.72);
  ctx.lineTo(size / 2, -size / 2);
  ctx.lineTo(0, -size * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#eafffb';
  ctx.lineWidth = Math.max(1.2, size * 0.05);
  LB.roundedRectPath(ctx, -size / 2, -size / 2, size, size, size * 0.14);
  ctx.stroke();
  // Rainbow edge accents, one per side.
  var edgeColours = ['#ff6b8a', '#ffd166', '#7bc950', '#9b5de5'];
  ctx.lineWidth = Math.max(1.4, size * 0.07);
  edgeColours.forEach(function drawCubeEdge(colour, index) {
    ctx.strokeStyle = colour;
    ctx.beginPath();
    if (index === 0) { ctx.moveTo(-size / 2, -size / 2); ctx.lineTo(size / 2, -size / 2); }
    if (index === 1) { ctx.moveTo(size / 2, -size / 2); ctx.lineTo(size / 2, size / 2); }
    if (index === 2) { ctx.moveTo(size / 2, size / 2); ctx.lineTo(-size / 2, size / 2); }
    if (index === 3) { ctx.moveTo(-size / 2, size / 2); ctx.lineTo(-size / 2, -size / 2); }
    ctx.stroke();
  });
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 ' + size * 0.72 + 'px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, size * 0.04);
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
};

// Homing spark in flight: a bright core with orbiting motes and a trail.
LB.drawHomingSpark = function drawHomingSpark(ctx, cx, cy, unit, time) {
  if (unit < 2) return;
  var radius = unit * 0.11;
  var glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 225, 140, 0.95)');
  glow.addColorStop(0.4, 'rgba(255, 160, 60, 0.55)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius * 3.2, cy - radius * 3.2, radius * 6.4, radius * 6.4);
  drawStarShape(ctx, cx, cy, radius * 1.25, '#ffd166');
  ctx.fillStyle = '#fff7e8';
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.5, 0, Math.PI * 2);
  ctx.fill();
  var i;
  for (i = 0; i < 4; i++) {
    var angle = time * 9 + (i * Math.PI) / 2;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * radius * 1.7, cy + Math.sin(angle) * radius * 0.9, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
};

// Kelp slick on the road surface: a glossy green puddle with fronds.
LB.drawKelpSlick = function drawKelpSlick(ctx, cx, baseY, unit, time) {
  if (unit < 2) return;
  var w = unit * 0.44;
  ctx.fillStyle = 'rgba(18, 90, 62, 0.9)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - unit * 0.02, w, w * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(46, 196, 182, 0.75)';
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.2, baseY - unit * 0.045, w * 0.55, w * 0.17, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f9e6e';
  ctx.lineWidth = Math.max(1, unit * 0.03);
  ctx.lineCap = 'round';
  var i;
  for (i = 0; i < 5; i++) {
    var sway = Math.sin(time * 2.4 + i * 1.6) * unit * 0.03;
    var fx = cx - w * 0.7 + i * w * 0.35;
    ctx.beginPath();
    ctx.moveTo(fx, baseY - unit * 0.03);
    ctx.quadraticCurveTo(fx + sway, baseY - unit * 0.16, fx + sway * 1.8, baseY - unit * 0.24);
    ctx.stroke();
    ctx.fillStyle = '#7bc950';
    ctx.beginPath();
    ctx.ellipse(fx + sway * 1.8, baseY - unit * 0.25, unit * 0.045, unit * 0.025, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'butt';
};

// One particle: drift sparks, boost flamelets, off-road dust, confetti.
LB.drawParticle = function drawParticle(ctx, particle, cx, cy, unit) {
  var lifeFraction = LB.clamp(particle.life / particle.maxLife, 0, 1);
  var size = unit * 0.038 * (0.5 + lifeFraction * 0.7);
  if (size < 0.8) return;
  var colours = {
    sparkWhite: '#f6ecd7',
    sparkBlue: '#7fe7ff',
    sparkOrange: '#ffb703',
    boostFlame: '#63d7f2',
    cometFlame: '#ff8fab',
    dust: 'rgba(232, 201, 138, 0.8)',
    confetti: particle.colour || '#ffd166'
  };
  ctx.globalAlpha = lifeFraction;
  ctx.fillStyle = colours[particle.kind] || '#ffffff';
  if (particle.kind === 'boostFlame') {
    // A proper orange teardrop flame, bigger than the spark stars; the
    // comet's trail stays pink below.
    var flame = size * 2.1;
    ctx.fillStyle = '#ff7b33';
    ctx.beginPath();
    ctx.moveTo(cx, cy - flame * 0.9);
    ctx.quadraticCurveTo(cx + flame * 0.62, cy - flame * 0.1, cx, cy + flame * 1.05);
    ctx.quadraticCurveTo(cx - flame * 0.62, cy - flame * 0.1, cx, cy - flame * 0.9);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(cx, cy - flame * 0.45);
    ctx.quadraticCurveTo(cx + flame * 0.34, cy, cx, cy + flame * 0.62);
    ctx.quadraticCurveTo(cx - flame * 0.34, cy, cx, cy - flame * 0.45);
    ctx.fill();
  } else if (particle.kind === 'confetti') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(particle.spin || 0);
    ctx.fillRect(-size, -size * 0.45, size * 2, size * 0.9);
    ctx.restore();
  } else if (particle.kind === 'dust') {
    ctx.beginPath();
    ctx.arc(cx, cy, size * 1.7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawStarShape(ctx, cx, cy, size, colours[particle.kind]);
  }
  ctx.globalAlpha = 1;
};

// Lighten or darken a #rrggbb colour by a signed amount per channel.
function shadeColour(hex, amount) {
  var value = parseInt(hex.slice(1), 16);
  var r = LB.clamp(((value >> 16) & 255) + amount, 0, 255);
  var g = LB.clamp(((value >> 8) & 255) + amount, 0, 255);
  var b = LB.clamp((value & 255) + amount, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
LB.shadeColour = shadeColour;
