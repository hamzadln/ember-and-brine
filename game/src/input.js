// The controls: two players on one keyboard, plus the mouse.
//
// Ember is the left-hand side: A and D to walk, W for the jab, S for the swing, E for the lunge and
// the left shift to hold the guard. Brine is the right-hand side: the arrow keys to walk, the
// numpad's 1, 2 and 3 for the jab, the swing and the lunge, and 0 to guard. Laptops without a
// numpad can use I, J, K and L for Brine instead. The mouse starts a match and toggles the
// training overlay that draws each fighter's reach on the deck.

/** The keys each action is bound to, with a second binding for Brine. */
export const BINDINGS = {
  ember: {
    left: ['KeyA'],
    right: ['KeyD'],
    jab: ['KeyW'],
    swing: ['KeyS'],
    lunge: ['KeyE'],
    guard: ['ShiftLeft', 'ShiftRight'],
  },
  brine: {
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    jab: ['ArrowUp', 'Numpad1', 'KeyI'],
    swing: ['ArrowDown', 'Numpad2', 'KeyJ'],
    lunge: ['Numpad3', 'KeyK'],
    guard: ['Numpad0', 'KeyL'],
  },
};

/** One player's keys: which are held, and which were pressed since the last frame. */
class PlayerKeys {
  constructor(bindings) {
    this.bindings = bindings;
    this.heldCodes = new Set();
    this.freshCodes = new Set();
  }

  /** A key went down. */
  down(code) {
    if (!this.heldCodes.has(code)) this.freshCodes.add(code);
    this.heldCodes.add(code);
  }

  /** A key came up. */
  up(code) {
    this.heldCodes.delete(code);
  }

  /** Is any of the action's keys held down? */
  isHeld(action) {
    return this.bindings[action].some((code) => this.heldCodes.has(code));
  }

  /** Was any of the action's keys pressed since the last frame? */
  isFresh(action) {
    return this.bindings[action].some((code) => this.freshCodes.has(code));
  }

  /** Forget the presses of this frame, so an edge is only seen once. */
  endFrame() {
    this.freshCodes.clear();
  }
}

/** Both players' keys and the mouse, with the bindings wired to the window. */
export class Controls {
  constructor(target = window) {
    this.players = {
      ember: new PlayerKeys(BINDINGS.ember),
      brine: new PlayerKeys(BINDINGS.brine),
    };
    this.mouse = { x: 0, y: 0, clicked: false, overlay: false, rightClicked: false };
    this.anyKeyPressed = false;

    const player = (code) => {
      if (BINDINGS.ember && Object.values(BINDINGS.ember).some((list) => list.includes(code))) return 'ember';
      if (Object.values(BINDINGS.brine).some((list) => list.includes(code))) return 'brine';
      return null;
    };

    this.onKeyDown = (event) => {
      if (event.repeat) return;
      const which = player(event.code);
      if (which) {
        event.preventDefault();
        this.players[which].down(event.code);
      }
      this.anyKeyPressed = true;
    };
    this.onKeyUp = (event) => {
      const which = player(event.code);
      if (which) {
        event.preventDefault();
        this.players[which].up(event.code);
      }
    };
    this.onBlur = () => {
      for (const keys of Object.values(this.players)) {
        keys.heldCodes.clear();
        keys.freshCodes.clear();
      }
    };

    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
  }

  /** Wire the mouse to a canvas. */
  bindCanvas(canvas) {
    const toLocal = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
      this.mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
    };
    canvas.addEventListener('mousemove', toLocal);
    canvas.addEventListener('mousedown', (event) => {
      toLocal(event);
      if (event.button === 2) {
        this.mouse.overlay = !this.mouse.overlay;
        this.mouse.rightClicked = true;
      } else {
        this.mouse.clicked = true;
      }
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** The input one fighter reads this frame. */
  read(which) {
    const keys = this.players[which];
    return {
      held: (action) => keys.isHeld(action),
      pressed: (action) => keys.isFresh(action),
    };
  }

  /** Forget this frame's key presses and mouse clicks. */
  endFrame() {
    for (const keys of Object.values(this.players)) keys.endFrame();
    this.mouse.clicked = false;
    this.mouse.rightClicked = false;
  }
}
