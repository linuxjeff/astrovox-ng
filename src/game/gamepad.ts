export interface GamepadInputState {
  connected: boolean;
  name: string | null;
  // Left analog stick (-1..1): X = strafe right/left, Y = forward/backward
  moveX: number;
  moveForward: number;
  // Right analog stick (-1..1): X = turn right/left, Y = pitch up(+)/down(-)
  lookX: number;
  lookY: number;
  // Vertical thruster axis (-1..1): RB/A = +1 (up), LB/B = -1 (down)
  vertical: number;
  // Analog triggers (0..1)
  leftTrigger: number; // LT: Boost in ship / Interact-Place on foot
  rightTrigger: number; // RT: Fire cannons in ship / Mine-Fire on foot
  // Held buttons
  jumpHeld: boolean; // A
  crouchHeld: boolean; // B
  fireHeld: boolean; // RT > 0.35
  boostHeld: boolean; // LT > 0.25
  // Rising-edge single-press triggers
  justFire: boolean; // RT rising edge
  justSecondary: boolean; // LT rising edge
  justInteract: boolean; // X (Button 2)
  justPilot: boolean; // Y (Button 3)
  justOrbit: boolean; // D-Pad Up (Button 12)
  justHotbarPrev: boolean; // D-Pad Left (Button 14)
  justHotbarNext: boolean; // D-Pad Right (Button 15)
  justPause: boolean; // Start / Options (Button 9)
}

const STICK_DEADZONE = 0.14;
const TRIGGER_DEADZONE = 0.12;

function applyStickCurve(raw: number, deadzone = STICK_DEADZONE): number {
  const abs = Math.abs(raw);
  if (abs <= deadzone) return 0;
  const normalized = Math.min(1, (abs - deadzone) / (1 - deadzone));
  // Smooth non-linear curve for fine center precision + responsive full deflection
  const curved = Math.pow(normalized, 1.45);
  return raw < 0 ? -curved : curved;
}

function readTrigger(gp: Gamepad, buttonIdx: number, fallbackAxisIdx?: number): number {
  const btn = gp.buttons[buttonIdx];
  let val = 0;
  if (btn) {
    val = typeof btn.value === 'number' ? btn.value : btn.pressed ? 1 : 0;
  }
  if (val <= 0.01 && fallbackAxisIdx !== undefined && gp.axes.length > fallbackAxisIdx) {
    const ax = gp.axes[fallbackAxisIdx];
    if (Number.isFinite(ax) && ax > -0.95) {
      val = Math.max(0, Math.min(1, (ax + 1) * 0.5));
    }
  }
  return val > TRIGGER_DEADZONE ? (val - TRIGGER_DEADZONE) / (1 - TRIGGER_DEADZONE) : 0;
}

function simplifyGamepadName(rawId: string): string {
  const lower = rawId.toLowerCase();
  if (lower.includes('dualsense') || lower.includes('dualshock') || lower.includes('playstation') || lower.includes('sony')) {
    return 'PlayStation';
  }
  if (lower.includes('xbox') || lower.includes('xinput') || lower.includes('microsoft')) {
    return 'Xbox';
  }
  if (lower.includes('pro controller') || lower.includes('nintendo') || lower.includes('joy-con')) {
    return 'Nintendo';
  }
  if (lower.includes('8bitdo')) return '8BitDo';
  return 'Controle';
}

/**
 * Zero-GC HTML5 Gamepad poller for standard dual-analog controllers.
 * Maps Left Stick to X/Z translation (and 3D nose thrust), Right Stick to Yaw/Pitch 3D aim,
 * Bumpers/Face buttons to vertical Y thrusters & actions, and Triggers to Fire/Boost.
 */
export class GamepadPoller {
  public readonly state: GamepadInputState = {
    connected: false,
    name: null,
    moveX: 0,
    moveForward: 0,
    lookX: 0,
    lookY: 0,
    vertical: 0,
    leftTrigger: 0,
    rightTrigger: 0,
    jumpHeld: false,
    crouchHeld: false,
    fireHeld: false,
    boostHeld: false,
    justFire: false,
    justSecondary: false,
    justInteract: false,
    justPilot: false,
    justOrbit: false,
    justHotbarPrev: false,
    justHotbarNext: false,
    justPause: false,
  };

  private prevFire = false;
  private prevSecondary = false;
  private prevInteract = false;
  private prevPilot = false;
  private prevOrbit = false;
  private prevHotbarPrev = false;
  private prevHotbarNext = false;
  private prevPause = false;

  public poll(): GamepadInputState {
    const s = this.state;
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || typeof nav.getGamepads !== 'function') {
      this.resetDisconnected();
      return s;
    }

    let pads: (Gamepad | null)[] | null = null;
    try {
      pads = Array.from(nav.getGamepads() ?? []);
    } catch {
      this.resetDisconnected();
      return s;
    }

    let active: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) {
        active = p;
        break;
      }
    }

    if (!active) {
      this.resetDisconnected();
      return s;
    }

    s.connected = true;
    s.name = simplifyGamepadName(active.id || '');

    const ax = active.axes;
    const rawLX = ax.length > 0 && Number.isFinite(ax[0]) ? ax[0] : 0;
    const rawLY = ax.length > 1 && Number.isFinite(ax[1]) ? ax[1] : 0;
    const rawRX = ax.length > 2 && Number.isFinite(ax[2]) ? ax[2] : 0;
    const rawRY = ax.length > 3 && Number.isFinite(ax[3]) ? ax[3] : 0;

    // Left stick: +X right, -Y pushed forward
    s.moveX = applyStickCurve(rawLX);
    s.moveForward = applyStickCurve(-rawLY);

    // Right stick: +X turn right, -Y pushed up (positive pitch = climb up)
    s.lookX = applyStickCurve(rawRX);
    s.lookY = applyStickCurve(-rawRY);

    const btn = (idx: number): boolean => Boolean(active!.buttons[idx]?.pressed);
    const btnA = btn(0);
    const btnB = btn(1);
    const btnX = btn(2);
    const btnY = btn(3);
    const btnLB = btn(4);
    const btnRB = btn(5);
    const btnStart = btn(9);
    const dpadUp = btn(12);
    const dpadLeft = btn(14);
    const dpadRight = btn(15);

    const lt = readTrigger(active, 6);
    const rt = readTrigger(active, 7);

    s.leftTrigger = lt;
    s.rightTrigger = rt;
    s.jumpHeld = btnA;
    s.crouchHeld = btnB;

    const upInput = btnRB || btnA ? 1 : 0;
    const downInput = btnLB || btnB ? 1 : 0;
    s.vertical = upInput - downInput;

    const fireNow = rt > 0.35;
    const secondaryNow = lt > 0.35;
    s.fireHeld = fireNow;
    s.boostHeld = lt > 0.22;

    s.justFire = fireNow && !this.prevFire;
    s.justSecondary = secondaryNow && !this.prevSecondary;
    s.justInteract = btnX && !this.prevInteract;
    s.justPilot = btnY && !this.prevPilot;
    s.justOrbit = dpadUp && !this.prevOrbit;
    s.justHotbarPrev = dpadLeft && !this.prevHotbarPrev;
    s.justHotbarNext = dpadRight && !this.prevHotbarNext;
    s.justPause = btnStart && !this.prevPause;

    this.prevFire = fireNow;
    this.prevSecondary = secondaryNow;
    this.prevInteract = btnX;
    this.prevPilot = btnY;
    this.prevOrbit = dpadUp;
    this.prevHotbarPrev = dpadLeft;
    this.prevHotbarNext = dpadRight;
    this.prevPause = btnStart;

    return s;
  }

  private resetDisconnected() {
    const s = this.state;
    s.connected = false;
    s.name = null;
    s.moveX = 0;
    s.moveForward = 0;
    s.lookX = 0;
    s.lookY = 0;
    s.vertical = 0;
    s.leftTrigger = 0;
    s.rightTrigger = 0;
    s.jumpHeld = false;
    s.crouchHeld = false;
    s.fireHeld = false;
    s.boostHeld = false;
    s.justFire = false;
    s.justSecondary = false;
    s.justInteract = false;
    s.justPilot = false;
    s.justOrbit = false;
    s.justHotbarPrev = false;
    s.justHotbarNext = false;
    s.justPause = false;
    this.prevFire = false;
    this.prevSecondary = false;
    this.prevInteract = false;
    this.prevPilot = false;
    this.prevOrbit = false;
    this.prevHotbarPrev = false;
    this.prevHotbarNext = false;
    this.prevPause = false;
  }
}
