// Grid world simulation and canvas rendering.
(function () {
  const DIRS = ['N', 'E', 'S', 'W'];
  const DX = [0, 1, 0, -1];
  const DY = [-1, 0, 1, 0];

  class RobotError extends Error {
    constructor(key) { super(key); this.key = key; }
  }

  class World {
    constructor(level, canvas) {
      this.level = level;
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.speed = 3;
      this.reset();
    }

    reset() {
      const map = this.level.map;
      this.rows = map.length;
      this.cols = Math.max(...map.map((r) => r.length));
      this.walls = new Set();
      this.gems = new Set();
      this.boxes = new Set();
      this.pads = new Set();
      this.goal = null;
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          const c = map[y][x] || '#';
          const k = key(x, y);
          if (c === '#') this.walls.add(k);
          else if (c === 'R') this.robot = { x, y, dir: DIRS.indexOf(this.level.dir || 'E') };
          else if (c === 'G') this.goal = k;
          else if (c === '*') this.gems.add(k);
          else if (c === 'B') this.boxes.add(k);
          else if (c === 'P') this.pads.add(k);
        }
      }
      this.totalGems = this.gems.size;
      this.carrying = false;
      this.steps = 0;
      this.anim = { x: this.robot.x, y: this.robot.y, angle: this.robot.dir * 90, bump: 0, lift: 0 };
      this.flash = null;
      this.draw();
    }

    // ---- state queries ----
    isFree(x, y) {
      return x >= 0 && y >= 0 && x < this.cols && y < this.rows && !this.walls.has(key(x, y));
    }
    relFree(turn) {
      const d = (this.robot.dir + turn + 4) % 4;
      return this.isFree(this.robot.x + DX[d], this.robot.y + DY[d]);
    }
    here() { return key(this.robot.x, this.robot.y); }
    hasGoal() { return this.goal !== null; }
    atGoal() { return this.here() === this.goal; }
    itemHere() { const k = this.here(); return this.gems.has(k) || this.boxes.has(k); }
    onPad() { return this.pads.has(this.here()); }
    boxesLeft() {
      let n = this.carrying ? 1 : 0;
      for (const b of this.boxes) if (!this.pads.has(b)) n++;
      return this.pads.size ? n : 0;
    }

    // ---- actions (animated) ----
    async move() {
      const d = this.robot.dir;
      const nx = this.robot.x + DX[d], ny = this.robot.y + DY[d];
      if (!this.isFree(nx, ny)) {
        await this.tween(260, (p) => { this.anim.bump = Math.sin(p * Math.PI) * 0.25; });
        this.anim.bump = 0;
        this.flash = { x: nx, y: ny };
        this.draw();
        throw new RobotError('errWall');
      }
      const sx = this.robot.x, sy = this.robot.y;
      this.robot.x = nx; this.robot.y = ny;
      await this.tween(300, (p) => {
        const e = ease(p);
        this.anim.x = sx + (nx - sx) * e;
        this.anim.y = sy + (ny - sy) * e;
      });
    }

    async turn(delta) {
      const start = this.robot.dir * 90;
      this.robot.dir = (this.robot.dir + delta + 4) % 4;
      await this.tween(240, (p) => { this.anim.angle = start + delta * 90 * ease(p); });
      this.anim.angle = this.robot.dir * 90;
    }

    async pick() {
      const k = this.here();
      if (this.gems.has(k)) {
        this.gems.delete(k);
        this.sparkle = { x: this.robot.x, y: this.robot.y };
        await this.tween(300, (p) => { this.sparkleP = p; });
        this.sparkle = null;
        return;
      }
      if (this.boxes.has(k)) {
        if (this.carrying) throw new RobotError('errHands');
        this.boxes.delete(k);
        this.carrying = true;
        await this.tween(250, (p) => { this.anim.lift = p; });
        return;
      }
      throw new RobotError(this.carrying ? 'errHands' : 'errNothing');
    }

    async drop() {
      if (!this.carrying) throw new RobotError('errNoBox');
      const k = this.here();
      if (this.boxes.has(k)) throw new RobotError('errOccupied');
      await this.tween(250, (p) => { this.anim.lift = 1 - p; });
      this.carrying = false;
      this.boxes.add(k);
      this.draw();
    }

    tween(ms, fn) {
      const dur = ms / this.speed;
      return new Promise((resolve) => {
        const t0 = performance.now();
        const frame = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          fn(p);
          this.draw();
          if (p < 1) requestAnimationFrame(frame); else resolve();
        };
        requestAnimationFrame(frame);
      });
    }

    // ---- rendering ----
    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const cell = Math.floor(Math.min(rect.width / this.cols, Math.max(rect.height, 160) / this.rows, 72));
      this.cell = Math.max(cell, 14);
      const w = this.cell * this.cols, h = this.cell * this.rows;
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }

    draw() {
      if (!this.cell) return;
      const ctx = this.ctx, s = this.cell;
      const css = getComputedStyle(document.documentElement);
      const col = (n) => css.getPropertyValue(n).trim();
      ctx.clearRect(0, 0, this.cols * s, this.rows * s);

      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          const k = key(x, y);
          if (this.walls.has(k)) {
            ctx.fillStyle = col('--wall');
            ctx.fillRect(x * s, y * s, s, s);
            ctx.fillStyle = col('--wall-edge');
            ctx.fillRect(x * s, y * s + s * 0.82, s, s * 0.18);
          } else {
            ctx.fillStyle = (x + y) % 2 ? col('--floor') : col('--floor-alt');
            ctx.fillRect(x * s, y * s, s, s);
          }
        }
      }

      for (const k of this.pads) {
        const [x, y] = unkey(k);
        ctx.strokeStyle = col('--pad');
        ctx.lineWidth = Math.max(2, s * 0.06);
        ctx.setLineDash([s * 0.12, s * 0.08]);
        roundRect(ctx, x * s + s * 0.12, y * s + s * 0.12, s * 0.76, s * 0.76, s * 0.12);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (this.goal) {
        const [x, y] = unkey(this.goal);
        drawFlag(ctx, x * s, y * s, s, col('--flag'));
      }

      for (const k of this.gems) {
        const [x, y] = unkey(k);
        drawGem(ctx, x * s + s / 2, y * s + s / 2, s * 0.26, col('--gem'));
      }

      for (const k of this.boxes) {
        const [x, y] = unkey(k);
        drawBox(ctx, x * s + s * 0.22, y * s + s * 0.22, s * 0.56, col('--box'), this.pads.has(k));
      }

      if (this.flash) {
        ctx.fillStyle = 'rgba(230, 60, 60, 0.45)';
        ctx.fillRect(this.flash.x * s, this.flash.y * s, s, s);
      }

      if (this.sparkle) {
        const p = this.sparkleP || 0;
        ctx.strokeStyle = col('--gem');
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.sparkle.x * s + s / 2, this.sparkle.y * s + s / 2, s * (0.2 + p * 0.4), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      this.drawRobot(col);
    }

    drawRobot(col) {
      const ctx = this.ctx, s = this.cell, a = this.anim;
      const rad = (a.angle * Math.PI) / 180;
      const cx = a.x * s + s / 2 + Math.sin(rad) * a.bump * s;
      const cy = a.y * s + s / 2 - Math.cos(rad) * a.bump * s;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rad);
      const r = s * 0.36;
      // wheels
      ctx.fillStyle = col('--robot-dark');
      roundRect(ctx, -r - s * 0.04, -r * 0.75, s * 0.12, r * 1.5, s * 0.04); ctx.fill();
      roundRect(ctx, r - s * 0.08, -r * 0.75, s * 0.12, r * 1.5, s * 0.04); ctx.fill();
      // body
      ctx.fillStyle = col('--robot');
      roundRect(ctx, -r * 0.85, -r * 0.85, r * 1.7, r * 1.7, r * 0.4); ctx.fill();
      // front arrow
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.7);
      ctx.lineTo(r * 0.38, -r * 0.18);
      ctx.lineTo(-r * 0.38, -r * 0.18);
      ctx.closePath();
      ctx.fill();
      // eyes
      ctx.fillStyle = col('--robot-dark');
      ctx.beginPath(); ctx.arc(-r * 0.3, r * 0.2, r * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.3, r * 0.2, r * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // carried box floats above the robot
      if (this.carrying || a.lift > 0) {
        const b = s * 0.34, l = this.carrying ? Math.max(a.lift, 0.001) : a.lift;
        drawBox(ctx, cx - b / 2, cy - b / 2 - s * 0.18 * l, b, col('--box'), false);
      }
    }
  }

  // ---- helpers ----
  function key(x, y) { return x + ',' + y; }
  function unkey(k) { return k.split(',').map(Number); }
  function ease(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFlag(ctx, x, y, s, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(x + s * 0.38, y + s * 0.84, s * 0.18, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b6b6b';
    ctx.fillRect(x + s * 0.35, y + s * 0.18, s * 0.06, s * 0.66);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.41, y + s * 0.18);
    ctx.lineTo(x + s * 0.78, y + s * 0.32);
    ctx.lineTo(x + s * 0.41, y + s * 0.46);
    ctx.closePath();
    ctx.fill();
  }

  function drawGem(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.85, cy - r * 0.2);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * 0.85, cy - r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.3, cy - r * 0.2);
    ctx.lineTo(cx - r * 0.3, cy - r * 0.2);
    ctx.closePath();
    ctx.fill();
  }

  function drawBox(ctx, x, y, w, color, done) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, w, w, w * 0.12); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = Math.max(1, w * 0.06);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.2, y + w * 0.2); ctx.lineTo(x + w * 0.8, y + w * 0.8);
    ctx.moveTo(x + w * 0.8, y + w * 0.2); ctx.lineTo(x + w * 0.2, y + w * 0.8);
    ctx.stroke();
    if (done) {
      ctx.fillStyle = '#1f9d55';
      ctx.beginPath(); ctx.arc(x + w * 0.85, y + w * 0.15, w * 0.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  window.Sim = { World, RobotError };
})();
