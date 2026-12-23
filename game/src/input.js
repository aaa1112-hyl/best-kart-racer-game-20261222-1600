// Keyboard and mouse input. Held keys are polled; one-shot actions are
// queued flags consumed exactly once. Enter/Space are never stolen from
// a focused button. Holding the mouse/finger on the track's left or
// right third steers and accelerates; the centre accelerates straight.
var LB = LB || {};

LB.input = {
  left: false,
  right: false,
  accelerate: false,
  brake: false,
  drift: false,
  mouseSteer: 0,
  mouseAccelerate: false,
  itemQueued: false,
  pauseQueued: false,
  restartQueued: false,
  muteQueued: false,
  confirmQueued: false
};

var KEY_BINDINGS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'accelerate',
  KeyW: 'accelerate',
  ArrowDown: 'brake',
  KeyS: 'brake',
  ShiftLeft: 'drift',
  ShiftRight: 'drift',
  Space: 'drift'
};

function isButtonFocused(event) {
  var target = event.target;
  return target && (target.tagName === 'BUTTON' || target.tagName === 'INPUT');
}

LB.input.attach = function attachInputListeners() {
  window.addEventListener('keydown', function onKeyDown(event) {
    LB.audio.ensureStarted();
    var code = event.code;

    // A focused button owns Enter and Space (native click activation).
    if ((code === 'Enter' || code === 'Space') && isButtonFocused(event)) {
      return;
    }

    var held = KEY_BINDINGS[code];
    if (held) {
      LB.input[held] = true;
      if (code.indexOf('Arrow') === 0 || code === 'Space') event.preventDefault();
      return;
    }
    if (event.repeat) return;

    if (code === 'KeyE' || code === 'Enter') {
      LB.input.itemQueued = true;
      LB.input.confirmQueued = true;
    } else if (code === 'KeyP' || code === 'Escape') {
      LB.input.pauseQueued = true;
    } else if (code === 'KeyR') {
      LB.input.restartQueued = true;
    } else if (code === 'KeyM') {
      LB.input.muteQueued = true;
    }
  });

  window.addEventListener('keyup', function onKeyUp(event) {
    var held = KEY_BINDINGS[event.code];
    if (held) LB.input[held] = false;
  });

  // Losing focus must not leave a key stuck down mid-corner.
  window.addEventListener('blur', function onWindowBlur() {
    LB.input.left = false;
    LB.input.right = false;
    LB.input.accelerate = false;
    LB.input.brake = false;
    LB.input.drift = false;
    LB.input.mouseSteer = 0;
    LB.input.mouseAccelerate = false;
  });

  // Mouse / touch driving on the canvas itself. Buttons sit above the
  // canvas and keep their own clicks; this only sees presses on the track.
  var canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  var pointerDown = false;
  function applyPointer(event) {
    var rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    var fraction = (event.clientX - rect.left) / rect.width;
    LB.input.mouseSteer = fraction < 1 / 3 ? -1 : fraction > 2 / 3 ? 1 : 0;
    LB.input.mouseAccelerate = true;
  }
  function releasePointer() {
    pointerDown = false;
    LB.input.mouseSteer = 0;
    LB.input.mouseAccelerate = false;
  }
  canvas.addEventListener('pointerdown', function onPointerDown(event) {
    if (event.button !== undefined && event.button !== 0) return;
    LB.audio.ensureStarted();
    pointerDown = true;
    applyPointer(event);
  });
  canvas.addEventListener('pointermove', function onPointerMove(event) {
    if (pointerDown) applyPointer(event);
  });
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('pointerleave', releasePointer);
};

// Steering axis: -1 full left, +1 full right, keyboard and mouse merged.
LB.input.steerAxis = function readSteerAxis() {
  var axis = 0;
  if (LB.input.left) axis -= 1;
  if (LB.input.right) axis += 1;
  axis += LB.input.mouseSteer;
  return LB.clamp(axis, -1, 1);
};

LB.input.isAccelerating = function isAccelerating() {
  return LB.input.accelerate || LB.input.mouseAccelerate;
};

// Consume a one-shot flag: returns true once, then clears it.
LB.input.consume = function consumeInputFlag(flagName) {
  if (!LB.input[flagName]) return false;
  LB.input[flagName] = false;
  return true;
};

LB.input.clearQueues = function clearInputQueues() {
  LB.input.itemQueued = false;
  LB.input.pauseQueued = false;
  LB.input.restartQueued = false;
  LB.input.muteQueued = false;
  LB.input.confirmQueued = false;
};
