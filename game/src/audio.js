// Lantern Bay sound — a tiny WebAudio synth. No audio files: the engine
// hum, countdown beeps and item jingles are all oscillators shaped here.
// The context is only created after a user gesture, as browsers require.
var LB = LB || {};

LB.audio = {
  context: null,
  master: null,
  engineOsc: null,
  engineGain: null,
  engineFilter: null,
  muted: false,
  musicTimer: 0,
  musicStep: 0
};

// A cheerful festival loop in C major pentatonic, played as soft plucks.
var MUSIC_NOTES = [
  523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0,
  523.25, 587.33, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25
];

LB.audio.ensureStarted = function ensureAudioStarted() {
  var audio = LB.audio;
  if (audio.context) {
    if (audio.context.state === 'suspended') audio.context.resume();
    return;
  }
  var AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  audio.context = new AudioCtor();
  audio.master = audio.context.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.85;
  audio.master.connect(audio.context.destination);
  startEngineHum(audio);
};

function startEngineHum(audio) {
  var ctx = audio.context;
  audio.engineOsc = ctx.createOscillator();
  audio.engineOsc.type = 'sawtooth';
  audio.engineOsc.frequency.value = 55;
  audio.engineFilter = ctx.createBiquadFilter();
  audio.engineFilter.type = 'lowpass';
  audio.engineFilter.frequency.value = 420;
  audio.engineFilter.Q.value = 2.5;
  audio.engineGain = ctx.createGain();
  audio.engineGain.gain.value = 0;
  audio.engineOsc.connect(audio.engineFilter);
  audio.engineFilter.connect(audio.engineGain);
  audio.engineGain.connect(audio.master);
  audio.engineOsc.start();
}

// Called every frame with the player's speed fraction and whether the
// engine should be audible at all (racing, not menus or pause).
LB.audio.updateEngine = function updateEngineHum(speedFraction, audible, boosting) {
  var audio = LB.audio;
  if (!audio.context || !audio.engineOsc) return;
  var now = audio.context.currentTime;
  var targetGain = audible ? 0.045 + speedFraction * 0.05 : 0;
  var targetPitch = 52 + speedFraction * 165 + (boosting ? 38 : 0);
  audio.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);
  audio.engineOsc.frequency.setTargetAtTime(targetPitch, now, 0.06);
  audio.engineFilter.frequency.setTargetAtTime(360 + speedFraction * 900, now, 0.1);
};

function playTone(frequency, seconds, type, volume, slideTo, delay) {
  var audio = LB.audio;
  if (!audio.context || audio.muted) return;
  var ctx = audio.context;
  var start = ctx.currentTime + (delay || 0);
  var osc = ctx.createOscillator();
  var gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(frequency, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + seconds);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume || 0.16, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

function playNoiseBurst(seconds, volume, filterFrequency) {
  var audio = LB.audio;
  if (!audio.context || audio.muted) return;
  var ctx = audio.context;
  var frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  var buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  var data = buffer.getChannelData(0);
  var i;
  for (i = 0; i < frames; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  }
  var source = ctx.createBufferSource();
  source.buffer = buffer;
  var filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFrequency || 900;
  var gain = ctx.createGain();
  gain.gain.value = volume || 0.14;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  source.start();
}

LB.audio.countdownBeep = function playCountdownBeep(isGo) {
  if (isGo) {
    playTone(880, 0.5, 'square', 0.14);
    playTone(1318.5, 0.5, 'sine', 0.12, null, 0.02);
  } else {
    playTone(440, 0.22, 'square', 0.12);
  }
};

LB.audio.pickupJingle = function playPickupJingle() {
  playTone(659.25, 0.14, 'triangle', 0.18);
  playTone(987.77, 0.2, 'triangle', 0.18, null, 0.09);
};

LB.audio.boostWhoosh = function playBoostWhoosh() {
  playNoiseBurst(0.55, 0.2, 1400);
  playTone(220, 0.5, 'sawtooth', 0.07, 660);
};

LB.audio.sparkLaunch = function playSparkLaunch() {
  playTone(1567.98, 0.35, 'sine', 0.15, 3135.96);
  playTone(2093, 0.3, 'triangle', 0.1, 4186, 0.05);
};

LB.audio.spinOut = function playSpinOut() {
  playTone(720, 0.65, 'square', 0.11, 140);
  playNoiseBurst(0.3, 0.1, 600);
};

LB.audio.shieldPop = function playShieldPop() {
  playTone(1046.5, 0.25, 'sine', 0.16, 523.25);
  playNoiseBurst(0.18, 0.08, 2400);
};

LB.audio.bumpThud = function playBumpThud() {
  playTone(96, 0.16, 'sine', 0.22, 55);
  playNoiseBurst(0.1, 0.08, 320);
};

LB.audio.driftCharge = function playDriftCharge(tier) {
  playTone(tier >= 2 ? 1567.98 : 1174.66, 0.16, 'triangle', 0.13);
};

LB.audio.lapFanfare = function playLapFanfare(finalLap) {
  var base = finalLap ? 659.25 : 523.25;
  playTone(base, 0.18, 'triangle', 0.17);
  playTone(base * 1.25, 0.18, 'triangle', 0.17, null, 0.13);
  playTone(base * 1.5, 0.34, 'triangle', 0.19, null, 0.26);
};

LB.audio.finishFanfare = function playFinishFanfare(won) {
  var notes = won
    ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5]
    : [523.25, 587.33, 659.25, 587.33, 523.25];
  notes.forEach(function playFinishNote(note, i) {
    playTone(note, 0.34, 'triangle', 0.18, null, i * 0.16);
  });
};

LB.audio.uiClick = function playUiClick() {
  playTone(783.99, 0.09, 'triangle', 0.12);
};

// Background pluck loop; quiet enough to sit under the engine.
LB.audio.updateMusic = function updateFestivalMusic(dt, playing) {
  var audio = LB.audio;
  if (!audio.context || audio.muted || !playing) return;
  audio.musicTimer -= dt;
  if (audio.musicTimer > 0) return;
  audio.musicTimer = 0.42;
  var note = MUSIC_NOTES[audio.musicStep % MUSIC_NOTES.length];
  audio.musicStep += 1;
  playTone(note, 0.34, 'triangle', 0.045);
  if (audio.musicStep % 4 === 1) playTone(note / 2, 0.5, 'sine', 0.05);
};

LB.audio.setMuted = function setAudioMuted(muted) {
  var audio = LB.audio;
  audio.muted = muted;
  if (audio.master) {
    audio.master.gain.setTargetAtTime(muted ? 0 : 0.85, audio.context.currentTime, 0.03);
  }
  return audio.muted;
};

LB.audio.toggleMuted = function toggleAudioMuted() {
  return LB.audio.setMuted(!LB.audio.muted);
};
