// NOVA RING — the renderer: everything the player sees, painted on one canvas.
// The HUD is drawn in the canvas itself so a screenshot always shows the whole
// game: WAVE top-left, SCORE big top-centre, core integrity top-right, and a
// game-over panel with the final score. Screens: title, play, paused, over.

import { CENTER, CORE, FIELD, FONT, PALETTE, RING, TURRET } from './config.js';
import { ENEMY } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const TAU = Math.PI * 2;

function padScore(value) {
  return String(Math.max(0, value)).padStart(6, '0');
}

function heartPath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.3, y, x - r * 0.7, y - r, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.7, y - r, x + r * 1.3, y, x, y + r * 0.9);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function drawBackground(state, time) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of state.stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 1.4 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
  }

  function drawCore(state, time) {
    const hurt = state.flash > 0;
    const pulse = 1 + 0.06 * Math.sin(time * 2.2);
    const r = CORE.radius * pulse;
    const glow = ctx.createRadialGradient(CENTER.x, CENTER.y, r * 0.4, CENTER.x, CENTER.y, r * 3.2);
    glow.addColorStop(0, hurt ? 'rgba(239,68,68,0.5)' : 'rgba(245,158,11,0.34)');
    glow.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, r * 3.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = hurt ? PALETTE.coreHurt : PALETTE.core;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.coreHot;
    ctx.beginPath();
    ctx.arc(CENTER.x - r * 0.22, CENTER.y - r * 0.22, r * 0.45, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251,191,36,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, CORE.breachRadius, 0, TAU);
    ctx.stroke();
  }

  function drawRing(state) {
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, RING.radius, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(34,211,238,0.28)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, RING.radius, 0, TAU);
    ctx.stroke();
  }

  function drawTurret(state) {
    const a = state.turretAngle;
    const x = CENTER.x + Math.cos(a) * RING.radius;
    const y = CENTER.y + Math.sin(a) * RING.radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = PALETTE.turret;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.turretDark;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.bolt;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, TAU);
    ctx.fill();
  }

  function drawEnemy(e, time) {
    const def = ENEMY[e.kind];
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = def.color;
    ctx.strokeStyle = def.color;
    if (e.kind === 'drifter') {
      ctx.rotate(time * 1.2 + e.zigPhase);
      ctx.beginPath();
      ctx.moveTo(0, -e.radius);
      ctx.lineTo(e.radius * 0.8, 0);
      ctx.lineTo(0, e.radius);
      ctx.lineTo(-e.radius * 0.8, 0);
      ctx.closePath();
      ctx.fill();
    } else if (e.kind === 'dart') {
      const a = Math.atan2(CENTER.y - e.y, CENTER.x - e.x);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(e.radius + 4, 0);
      ctx.lineTo(-e.radius, -e.radius * 0.8);
      ctx.lineTo(-e.radius * 0.4, 0);
      ctx.lineTo(-e.radius, e.radius * 0.8);
      ctx.closePath();
      ctx.fill();
    } else if (e.kind === 'brute') {
      ctx.rotate(time * 0.5);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const ang = (i / 6) * TAU;
        const px = Math.cos(ang) * e.radius;
        const py = Math.sin(ang) * e.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff1f2';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.28, 0, TAU);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff1f2';
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.35, 0, TAU);
      ctx.fill();
    }
    if (e.hp > 1) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(e.hp), 0, -e.radius - 6);
    }
    ctx.restore();
  }

  function drawBolts(state) {
    ctx.strokeStyle = PALETTE.bolt;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const b of state.bolts) {
      if (!b.active) continue;
      const m = Math.hypot(b.vx, b.vy) || 1;
      const tx = b.x - (b.vx / m) * 14;
      const ty = b.y - (b.vy / m) * 14;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  function drawPickups(state, time) {
    for (const p of state.pickups) {
      if (!p.active) continue;
      const blink = p.life < 2 ? (Math.sin(time * 14) > 0 ? 1 : 0.25) : 1;
      ctx.globalAlpha = blink;
      ctx.fillStyle = p.kind === 'repair' ? PALETTE.good : PALETTE.ringGlow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#06121f';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.kind === 'repair' ? '+' : '»', p.x, p.y + 1);
      ctx.globalAlpha = 1;
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    ctx.font = `bold 15px ${FONT}`;
    for (const p of state.popups) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.min(1, p.life / 0.4);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.panel;
    ctx.globalAlpha = 0.82;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('WAVE', 28, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(String(state.wave), 28, 54);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('SCORE', FIELD.width / 2, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(padScore(state.score), FIELD.width / 2, 56);
    if (state.combo > 1) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillText(`COMBO x${state.mult}  (${state.combo})`, FIELD.width / 2, 78);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('CORE', FIELD.width - 28, 26);
    const hx = FIELD.width - 28;
    for (let i = 0; i < 3; i += 1) {
      const cx = hx - i * 34;
      ctx.fillStyle = i < state.integrity ? PALETTE.coreHot : 'rgba(125,147,168,0.35)';
      heartPath(ctx, cx - 8, 46, 10);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(`BEST ${padScore(best)}`, FIELD.width - 28, 76);
    if (state.overcharge > 0) {
      const w = 180;
      const x0 = FIELD.width / 2 - w / 2;
      ctx.fillStyle = 'rgba(34,211,238,0.25)';
      ctx.fillRect(x0, 84, w, 5);
      ctx.fillStyle = PALETTE.ringGlow;
      ctx.fillRect(x0, 84, w * (state.overcharge / 8), 5);
      ctx.fillStyle = PALETTE.ringGlow;
      ctx.font = `600 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('OVERCHARGE', FIELD.width / 2, 100);
    }
  }

  function drawWaveBanner(state) {
    if (state.waveBanner <= 0 || state.wave <= 1) return;
    const a = Math.min(1, state.waveBanner / 0.6);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText('Defend the core — nothing gets through', FIELD.width / 2, 282);
    ctx.globalAlpha = 1;
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(4,10,18,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent || PALETTE.text;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText(title, FIELD.width / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    let y = 352;
    for (const line of lines) {
      ctx.fillText(line, FIELD.width / 2, y);
      y += 34;
    }
  }

  function draw(state, screen, best, time) {
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 22;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawBackground(state, time);
    drawRing(state);
    drawCore(state, time);
    for (const e of state.enemies) if (e.active) drawEnemy(e, time);
    drawBolts(state);
    drawPickups(state, time);
    drawTurret(state);
    drawPopups(state);
    drawHud(state, best);
    drawWaveBanner(state);
    if (screen === SCREEN_TITLE) {
      overlay('NOVA RING', [
        'The core is under attack. Ride the ring, aim with the mouse,',
        'click or hold SPACE to fire. Arrows / A D turn the turret.',
        'Kills near the core pay double. Three breaches and it is over.',
        '',
        'CLICK OR PRESS SPACE TO START',
      ]);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 15px ${FONT}`;
      ctx.fillText(`BEST ${padScore(best)}`, FIELD.width / 2, 560);
    } else if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P or click to resume.']);
    } else if (screen === SCREEN_OVER) {
      overlay('GAME OVER', [
        `FINAL SCORE  ${padScore(state.score)}`,
        `WAVE REACHED  ${state.wave}      KILLS  ${state.kills}`,
        `BEST  ${padScore(Math.max(best, state.score))}`,
        '',
        'PRESS SPACE OR CLICK TO PLAY AGAIN',
      ], PALETTE.danger);
    }
    ctx.restore();
  }

  return { draw };
}
