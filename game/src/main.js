// Boot and the frame loop: wires the canvas, DOM buttons and queued
// one-shot inputs to the race state machine, then renders scene, HUD and
// the active screen every animation frame.
var LB = LB || {};

LB.app = {
  canvas: null,
  ctx: null,
  race: null,
  lastTimestamp: 0,
  shotNumber: 0
};

function elementById(id) {
  return document.getElementById(id);
}

function showGroup(id, visible) {
  var element = elementById(id);
  if (element) element.classList.toggle('hidden', !visible);
}

// Button visibility follows the state machine; the item button only
// exists while racing, and focus lands on the primary action of each
// screen so the full flow works from the keyboard alone.
function refreshButtons(race, focusPrimary) {
  showGroup('menu-buttons', race.state === 'menu');
  showGroup('how-buttons', race.state === 'how');
  showGroup('pause-buttons', race.state === 'paused');
  showGroup('result-buttons', race.state === 'finished');
  showGroup('btn-item', race.state === 'racing');
  if (!focusPrimary) return;
  var primaryId = {
    menu: 'btn-start',
    how: 'btn-how-back',
    paused: 'btn-resume',
    finished: 'btn-race-again'
  }[race.state];
  if (primaryId) elementById(primaryId).focus();
  else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function setState(nextState, focusPrimary) {
  LB.app.race.state = nextState;
  refreshButtons(LB.app.race, focusPrimary !== false);
}

function beginRace() {
  LB.audio.ensureStarted();
  LB.audio.uiClick();
  LB.app.race = LB.startCountdown(LB.app.race);
  LB.input.clearQueues();
  refreshButtons(LB.app.race, true);
}

function backToMenu() {
  LB.audio.uiClick();
  LB.app.race = LB.createRace();
  LB.app.race.state = 'menu';
  LB.input.clearQueues();
  refreshButtons(LB.app.race, true);
}

function refreshMuteLabels() {
  var muted = LB.audio.muted;
  elementById('btn-mute').textContent = muted ? '🔇' : '🔊';
  elementById('btn-mute-menu').textContent = muted ? 'Sound: Off' : 'Sound: On';
}

function toggleMute() {
  LB.audio.ensureStarted();
  LB.audio.toggleMuted();
  refreshMuteLabels();
}

function wireButton(id, handler) {
  var button = elementById(id);
  button.addEventListener('click', function onButtonClick() {
    LB.audio.ensureStarted();
    handler();
    // Release focus after mouse use so Space drifts instead of
    // re-triggering the button; keyboard users get focus back from
    // refreshButtons on the next screen.
    button.blur();
  });
}

function wireAllButtons() {
  wireButton('btn-start', beginRace);
  wireButton('btn-how-start', beginRace);
  wireButton('btn-race-again', beginRace);
  wireButton('btn-restart-pause', beginRace);
  wireButton('btn-how', function openHowToPlay() {
    LB.audio.uiClick();
    setState('how');
  });
  wireButton('btn-how-back', function closeHowToPlay() {
    LB.audio.uiClick();
    setState('menu');
  });
  wireButton('btn-resume', function resumeRace() {
    LB.audio.uiClick();
    setState('racing', false);
  });
  wireButton('btn-quit-pause', backToMenu);
  wireButton('btn-result-menu', backToMenu);
  wireButton('btn-mute', toggleMute);
  wireButton('btn-mute-menu', toggleMute);
  wireButton('btn-item', function useItemFromButton() {
    if (LB.app.race.state === 'racing') {
      LB.useKartItem(LB.app.race.player, LB.app.race);
    }
  });
}

// Queued one-shot keys, interpreted per state. Driving keys are polled
// directly by kart-physics; nothing here intercepts Enter/Space when a
// button has focus (input.js already leaves those to the button).
function handleQueuedActions(race) {
  if (LB.input.consume('muteQueued')) toggleMute();

  if (race.state === 'menu') {
    if (LB.input.consume('confirmQueued')) beginRace();
    LB.input.clearQueues();
    return;
  }
  if (race.state === 'how') {
    if (LB.input.consume('pauseQueued') || LB.input.consume('confirmQueued')) setState('menu');
    LB.input.clearQueues();
    return;
  }
  if (race.state === 'countdown') {
    // R restarts even before GO; everything else waits for the lights.
    if (LB.input.consume('restartQueued')) beginRace();
    else LB.input.clearQueues();
    return;
  }
  if (race.state === 'racing') {
    if (LB.input.consume('pauseQueued')) {
      setState('paused');
      LB.audio.updateEngine(0, false, false);
    } else if (LB.input.consume('restartQueued')) {
      beginRace();
    } else if (LB.input.consume('itemQueued')) {
      LB.useKartItem(race.player, race);
    }
    LB.input.consume('confirmQueued');
    return;
  }
  if (race.state === 'paused') {
    if (LB.input.consume('pauseQueued')) setState('racing', false);
    else if (LB.input.consume('restartQueued')) beginRace();
    LB.input.clearQueues();
    return;
  }
  if (race.state === 'finished') {
    if (LB.input.consume('restartQueued') || LB.input.consume('confirmQueued')) beginRace();
    else if (LB.input.consume('pauseQueued')) backToMenu();
    LB.input.clearQueues();
  }
}

function renderFrame() {
  var race = LB.app.race;
  var ctx = LB.app.ctx;
  var time = race.state === 'racing' || race.state === 'countdown' || race.state === 'finished'
    ? Math.max(race.time, race.menuTime * 0 + race.time)
    : race.menuTime;
  // Animation clock: race time while racing, menu time otherwise; the
  // countdown uses menu time so lanterns keep swaying on the grid.
  if (race.state === 'countdown') time = race.menuTime;
  if (race.state === 'finished') time = race.menuTime;

  LB.renderRaceScene(ctx, race, time);

  if (race.state === 'racing' || race.state === 'countdown' || race.state === 'paused') {
    LB.drawHud(ctx, race);
  }
  if (race.state === 'menu') LB.drawMenuScreen(ctx, race, race.menuTime);
  else if (race.state === 'how') LB.drawHowToPlayScreen(ctx, race, race.menuTime);
  else if (race.state === 'countdown') LB.drawCountdownOverlay(ctx, race);
  else if (race.state === 'racing' && race.time < race.goUntil) LB.drawCountdownOverlay(ctx, race);
  else if (race.state === 'paused') LB.drawPauseScreen(ctx, race);
  else if (race.state === 'finished') LB.drawResultsScreen(ctx, race, race.menuTime);
}

function frameLoop(timestamp) {
  var app = LB.app;
  if (!app.lastTimestamp) app.lastTimestamp = timestamp;
  var dt = Math.min(0.05, (timestamp - app.lastTimestamp) / 1000);
  app.lastTimestamp = timestamp;

  if (!app.race.frozen) {
    handleQueuedActions(app.race);
    var stateBefore = app.race.state;
    LB.updateRace(app.race, dt);
    if (app.race.state !== stateBefore) {
      // Countdown finishing or the player crossing the line changes
      // which buttons exist.
      refreshButtons(app.race, app.race.state === 'finished');
    }
  }
  renderFrame();
  window.requestAnimationFrame(frameLoop);
}

LB.bootGame = function bootLanternBayGrandPrix() {
  LB.buildTrack();
  LB.app.canvas = elementById('game-canvas');
  LB.app.ctx = LB.app.canvas.getContext('2d');
  LB.app.race = LB.createRace();
  LB.input.attach();
  wireAllButtons();
  refreshMuteLabels();

  LB.app.shotNumber = LB.requestedShotNumber();
  if (LB.app.shotNumber > 0) {
    document.body.classList.add('shot-mode');
    LB.stageScreenshot(LB.app.race, LB.app.shotNumber);
  }
  refreshButtons(LB.app.race, LB.app.shotNumber === 0);
  window.requestAnimationFrame(frameLoop);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', LB.bootGame);
} else {
  LB.bootGame();
}
