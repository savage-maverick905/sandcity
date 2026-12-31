export class InputManager {
  constructor(canvas) {
    this.x = 0; this.y = 0; this.lookX = 0; this.lookY = 0;
    this.held = {}; this.pressed = {}; this.keys = {};
    const stick = document.getElementById('stick'), knob = stick.firstElementChild;
    let sid = null, lid = null, lx = 0, ly = 0;
    const move = e => {
      const r = stick.getBoundingClientRect();
      let dx = (e.clientX - r.left - 60) / 45, dy = (e.clientY - r.top - 60) / 45;
      const l = Math.max(1, Math.hypot(dx, dy)); dx /= l; dy /= l;
      this.x = dx; this.y = -dy; knob.style.transform = `translate(${dx * 35}px,${dy * 35}px)`;
    };
    const end = e => { if (e.pointerId !== sid) return; sid = null; this.x = this.y = 0; knob.style.transform = ''; };
    stick.onpointerdown = e => { sid = e.pointerId; stick.setPointerCapture(sid); move(e); };
    stick.onpointermove = e => { if (e.pointerId === sid) move(e); };
    stick.onpointerup = stick.onpointercancel = end;
    canvas.onpointerdown = e => { lid = e.pointerId; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(lid); };
    canvas.onpointermove = e => { if (e.pointerId !== lid) return; this.lookX += e.clientX - lx; this.lookY += e.clientY - ly; lx = e.clientX; ly = e.clientY; };
    canvas.onpointerup = canvas.onpointercancel = () => { lid = null; };
    for (const b of document.querySelectorAll('[data-k]')) {
      const k = b.dataset.k;
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); this.held[k] = this.pressed[k] = true; };
      b.onpointerup = b.onpointercancel = () => { this.held[k] = false; };
    }
    const map = { KeyE: 'use', KeyC: 'cam', Space: 'a', ShiftLeft: 'b', KeyF: 'horn', KeyQ: 'wpn' };
    addEventListener('keydown', e => { this.keys[e.code] = true; const k = map[e.code]; if (k) { this.held[k] = true; if (!e.repeat) this.pressed[k] = true; } });
    addEventListener('keyup', e => { this.keys[e.code] = false; if (map[e.code]) this.held[map[e.code]] = false; });
    addEventListener('blur', () => { this.keys = {}; this.held = {}; });
    addEventListener('contextmenu', e => e.preventDefault());
  }
  axis() {
    const k = this.keys;
    return { x: this.x + !!k.KeyD - !!k.KeyA, y: this.y + !!k.KeyW - !!k.KeyS };
  }
}
