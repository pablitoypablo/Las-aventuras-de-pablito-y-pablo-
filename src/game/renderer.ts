import { getPabloSkinDef, getPablitoSkinDef, getSwordDef } from './catalog';
import {
  BoxEntity,
  CollectibleEntity,
  HeroEntity,
  MonsterEntity,
  RescuedBrother,
  WorldState,
} from './entities';
import { LevelDef } from './types';

export const VIEWPORT_W = 960;
export const VIEWPORT_H = 540;

const bgImageCache = new Map<string, HTMLImageElement>();

function getBackgroundImage(url: string): HTMLImageElement | null {
  let img = bgImageCache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    bgImageCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadLevelBackgrounds(urls: string[]) {
  urls.forEach((url) => getBackgroundImage(url));
}

export function renderWorld(ctx: CanvasRenderingContext2D, state: WorldState, nowSec: number) {
  const { level } = state;

  ctx.save();
  let shakeX = 0;
  let shakeY = 0;
  if (state.shakeTimer > 0) {
    const mag = state.shakeIntensity * (state.shakeTimer / 0.25);
    shakeX = (Math.random() - 0.5) * mag * 2;
    shakeY = (Math.random() - 0.5) * mag * 2;
  }

  drawBackdrop(ctx, level, state.cameraX);
  drawAmbientMotes(ctx, state, nowSec);

  ctx.save();
  ctx.translate(-Math.round(state.cameraX + shakeX), Math.round(shakeY));

  drawPlatforms(ctx, level, state.cameraX, nowSec);
  drawHazards(ctx, level, state.cameraX, nowSec);
  drawPortal(ctx, state, nowSec);

  for (const box of state.boxes) {
    if (!box.broken && box.x > state.cameraX - 80 && box.x < state.cameraX + VIEWPORT_W + 80) {
      drawBox(ctx, box, nowSec);
    }
  }

  for (const item of state.collectibles) {
    if (!item.collected && item.x > state.cameraX - 60 && item.x < state.cameraX + VIEWPORT_W + 60) {
      drawCollectible(ctx, item, nowSec);
    }
  }

  for (const rb of state.rescuedBrothers) {
    drawRescuedBrother(ctx, rb, nowSec);
  }

  for (const m of state.monsters) {
    if (!m.alive) continue;
    if (m.x + m.w < state.cameraX - 150 || m.x - m.w > state.cameraX + VIEWPORT_W + 150) continue;
    drawMonster(ctx, m, nowSec);
  }

  const companion = state.activeHeroId === 'pablo' ? state.pablito : state.pablo;
  const active = state.activeHeroId === 'pablo' ? state.pablo : state.pablito;

  drawHero(ctx, companion, false, state.invulnTimer > 0, nowSec, state);
  drawHero(ctx, active, true, state.invulnTimer > 0, nowSec, state);

  if (state.slashVisual.active) {
    drawSwordSlash(ctx, state.slashVisual);
  }
  if (state.kickVisual.active) {
    drawKickArc(ctx, state.kickVisual);
  }

  if (state.duoFlashTimer > 0) {
    const progress = 1 - state.duoFlashTimer / 0.45;
    const radius = 35 + progress * 175;
    ctx.save();
    ctx.strokeStyle = `rgba(253, 224, 71, ${Math.max(0, 1 - progress)})`;
    ctx.lineWidth = 10 * (1 - progress) + 2;
    ctx.beginPath();
    ctx.arc(active.x, active.y - active.h * 0.5, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of state.projectiles) {
    ctx.save();
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 10;
    if (p.kind === 'shockwave') {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.4, p.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'laser_bolt') {
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      roundRect(ctx, -12, -3.5, 24, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, -8, -1.5, 16, 3, 1.5);
      ctx.fill();
    } else if (p.kind === 'duo_star') {
      ctx.translate(p.x, p.y);
      ctx.rotate(nowSec * 12);
      drawStarShape(ctx, 0, 0, 5, p.radius + 3, p.radius * 0.5);
      ctx.fill();
    } else if (p.kind === 'acorn') {
      ctx.translate(p.x, p.y);
      ctx.rotate(nowSec * 10);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.6;
      drawStarShape(ctx, 0, 0, 5, p.radius - 0.5, (p.radius - 0.5) * 0.45);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(p.x - p.radius * 0.25, p.y - p.radius * 0.25, p.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const pt of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha * (pt.life / pt.maxLife));
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const ft of state.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(15, 12, 10, 0.9)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  const vig = ctx.createLinearGradient(0, 0, 0, VIEWPORT_H);
  vig.addColorStop(0, 'rgba(8, 10, 12, 0.28)');
  vig.addColorStop(0.18, 'rgba(8, 10, 12, 0)');
  vig.addColorStop(0.84, 'rgba(8, 10, 12, 0)');
  vig.addColorStop(1, 'rgba(8, 10, 12, 0.35)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);

  ctx.restore();
}

function drawBackdrop(ctx: CanvasRenderingContext2D, level: LevelDef, cameraX: number) {
  const img = getBackgroundImage(level.backgroundUrl);
  if (img) {
    const scale = VIEWPORT_H / img.naturalHeight;
    const drawW = img.naturalWidth * scale;
    const parallaxOffset = (cameraX * 0.28) % (drawW * 2);

    for (let i = -1; i <= 2; i++) {
      const tileX = i * drawW - parallaxOffset;
      if (tileX + drawW < -20 || tileX > VIEWPORT_W + 20) continue;
      ctx.save();
      if (Math.abs(i) % 2 === 1) {
        ctx.translate(tileX + drawW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, drawW + 1, VIEWPORT_H);
      } else {
        ctx.drawImage(img, tileX, 0, drawW + 1, VIEWPORT_H);
      }
      ctx.restore();
    }
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEWPORT_H);
    grad.addColorStop(0, '#14221a');
    grad.addColorStop(1, '#273a2b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);
  }

  ctx.fillStyle = level.palette.skyTint;
  ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);

  const fog = ctx.createLinearGradient(0, VIEWPORT_H * 0.42, 0, VIEWPORT_H);
  fog.addColorStop(0, 'rgba(0,0,0,0)');
  fog.addColorStop(1, level.palette.fogTint);
  ctx.fillStyle = fog;
  ctx.fillRect(0, 0, VIEWPORT_W, VIEWPORT_H);
}

function drawAmbientMotes(ctx: CanvasRenderingContext2D, state: WorldState, nowSec: number) {
  ctx.save();
  for (const mote of state.ambientMotes) {
    const sx = (((mote.x - state.cameraX * 0.55) % VIEWPORT_W) + VIEWPORT_W) % VIEWPORT_W;
    const pulse = 0.5 + 0.5 * Math.sin(nowSec * 2.4 + mote.phase);
    ctx.globalAlpha = mote.alpha * (0.4 + 0.6 * pulse);
    ctx.fillStyle = state.level.palette.particle;
    ctx.beginPath();
    ctx.arc(sx, mote.y, mote.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlatforms(ctx: CanvasRenderingContext2D, level: LevelDef, cameraX: number, nowSec: number) {
  const { palette } = level;
  for (const plat of level.platforms) {
    if (plat.x + plat.w < cameraX - 40 || plat.x > cameraX + VIEWPORT_W + 40) continue;

    if (plat.kind === 'ground') {
      ctx.fillStyle = palette.groundBody;
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      for (let rx = plat.x + 24; rx < plat.x + plat.w - 20; rx += 68) {
        ctx.fillRect(rx, plat.y + 26, 36, 8);
        ctx.fillRect(rx + 18, plat.y + 52, 28, 7);
      }

      ctx.fillStyle = palette.groundEdge;
      ctx.fillRect(plat.x, plat.y, plat.w, 16);
      ctx.fillStyle = palette.groundTop;
      ctx.fillRect(plat.x, plat.y, plat.w, 8);

      for (let gx = plat.x + 12; gx < plat.x + plat.w - 12; gx += 26) {
        const sway = Math.sin(nowSec * 2.2 + gx * 0.05) * 2;
        ctx.fillStyle = palette.groundTop;
        ctx.beginPath();
        ctx.moveTo(gx - 4, plat.y);
        ctx.lineTo(gx + sway, plat.y - 7);
        ctx.lineTo(gx + 5, plat.y);
        ctx.fill();
      }
    } else {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 8);
      ctx.fillStyle = palette.ledgeBody;
      ctx.fill();
      ctx.restore();

      roundRect(ctx, plat.x, plat.y, plat.w, 9, 6);
      ctx.fillStyle = plat.kind === 'bridge' ? '#a16207' : palette.ledgeTop;
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(plat.x + 10, plat.y + 2, plat.w - 20, 2);
    }
  }
}

function drawHazards(ctx: CanvasRenderingContext2D, level: LevelDef, cameraX: number, nowSec: number) {
  for (const h of level.hazards) {
    if (h.x + h.w < cameraX - 30 || h.x > cameraX + VIEWPORT_W + 30) continue;
    ctx.save();
    if (h.kind === 'lava') {
      const pulse = 0.8 + 0.2 * Math.sin(nowSec * 5);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(h.x, h.y + 2, h.w, h.h);
      ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
      for (let lx = h.x + 10; lx < h.x + h.w - 8; lx += 18) {
        const bubbleY = h.y + 2 - Math.abs(Math.sin(nowSec * 3.5 + lx)) * 6;
        ctx.beginPath();
        ctx.arc(lx, bubbleY, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (h.kind === 'laser') {
      const pulse = 0.65 + 0.35 * Math.sin(nowSec * 14);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(h.x, h.y + 4, h.w, h.h - 4);
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 14;
      ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
      ctx.fillRect(h.x, h.y, h.w, 6);
      ctx.fillStyle = '#fecdd3';
      ctx.fillRect(h.x + 4, h.y + 1.5, h.w - 8, 2);
    } else {
      const spikeColor = h.kind === 'crystals' ? '#e879f9' : '#991b1b';
      const tipColor = h.kind === 'crystals' ? '#f5d0fe' : '#ef4444';
      const step = 14;
      for (let sx = h.x; sx < h.x + h.w - 6; sx += step) {
        ctx.fillStyle = spikeColor;
        ctx.beginPath();
        ctx.moveTo(sx, h.y + h.h);
        ctx.lineTo(sx + step * 0.5, h.y - 3);
        ctx.lineTo(sx + step, h.y + h.h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = tipColor;
        ctx.beginPath();
        ctx.moveTo(sx + step * 0.35, h.y + 4);
        ctx.lineTo(sx + step * 0.5, h.y - 3);
        ctx.lineTo(sx + step * 0.65, h.y + 4);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawBox(ctx: CanvasRenderingContext2D, box: BoxEntity, nowSec: number) {
  ctx.save();
  const x = box.x - box.w / 2;
  const y = box.y - box.h;
  const flash = box.hitFlash > 0;

  if (box.kind === 'brother_cage') {
    // Caged plush brother inside bars!
    ctx.fillStyle = '#1f2937';
    roundRect(ctx, x, y, box.w, box.h, 6);
    ctx.fill();

    // Little plush brother inside waving
    const wave = Math.sin(nowSec * 6) * 2;
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.arc(box.x, y + 18 + wave * 0.4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141416';
    ctx.beginPath();
    ctx.arc(box.x, y + 18 + wave * 0.4, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(box.x, y + 17.5 + wave * 0.4, 4, 0, Math.PI * 2);
    ctx.stroke();

    // Iron bars
    ctx.strokeStyle = flash ? '#ffffff' : '#94a3b8';
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, box.w, box.h, 6);
    ctx.stroke();
    for (let bx = x + 10; bx < x + box.w - 4; bx += 11) {
      ctx.beginPath();
      ctx.moveTo(bx, y);
      ctx.lineTo(bx, y + box.h);
      ctx.stroke();
    }

    ctx.fillStyle = '#fde047';
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¡SALVAR!', box.x, y - 6 + wave);
  } else if (box.kind === 'rainbow') {
    const hue = (nowSec * 140) % 360;
    ctx.shadowColor = `hsl(${hue}, 90%, 60%)`;
    ctx.shadowBlur = 12;
    ctx.fillStyle = flash ? '#ffffff' : `hsl(${hue}, 82%, 56%)`;
    roundRect(ctx, x, y, box.w, box.h, 7);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    roundRect(ctx, x + 3, y + 3, box.w - 6, box.h - 6, 4);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    drawStarShape(ctx, box.x, y + box.h / 2, 5, 9, 4.5);
    ctx.fill();
  } else if (box.kind === 'gold') {
    ctx.fillStyle = flash ? '#ffffff' : '#d97706';
    roundRect(ctx, x, y, box.w, box.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 4, y + box.h * 0.45, box.w - 8, 5);
  } else if (box.kind === 'mystery') {
    ctx.fillStyle = flash ? '#ffffff' : '#7c3aed';
    roundRect(ctx, x, y, box.w, box.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#ddd6fe';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', box.x, y + box.h * 0.72);
  } else {
    // Wood crate
    ctx.fillStyle = flash ? '#ffffff' : '#92400e';
    roundRect(ctx, x, y, box.w, box.h, 4);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3);
    ctx.lineTo(x + box.w - 3, y + box.h - 3);
    ctx.moveTo(x + box.w - 3, y + 3);
    ctx.lineTo(x + 3, y + box.h - 3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRescuedBrother(ctx: CanvasRenderingContext2D, rb: RescuedBrother, nowSec: number) {
  const hop = Math.abs(Math.sin(nowSec * 5 + rb.animOffset)) * 3;
  ctx.save();
  ctx.translate(rb.x, rb.y - hop);
  ctx.scale(rb.facing, 1);

  ctx.fillStyle = '#18181b';
  ctx.fillRect(-6, -7, 5, 7);
  ctx.fillRect(1, -7, 5, 7);

  ctx.fillStyle = rb.color;
  roundRect(ctx, -8, -22, 16, 16, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -30, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#141416';
  ctx.beginPath();
  ctx.arc(1.5, -30, 8.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(2.5, -31.5, 4.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPortal(ctx: CanvasRenderingContext2D, state: WorldState, nowSec: number) {
  const px = state.level.portalX;
  const py = state.level.groundY;
  if (px < state.cameraX - 120 || px > state.cameraX + VIEWPORT_W + 120) return;

  ctx.save();
  ctx.fillStyle = '#3f3f46';
  roundRect(ctx, px - 36, py - 98, 72, 98, 36);
  ctx.fill();
  ctx.strokeStyle = state.portalOpen ? '#fbbf24' : '#52525b';
  ctx.lineWidth = 4;
  ctx.stroke();

  if (state.portalOpen) {
    const grad = ctx.createRadialGradient(px, py - 52, 4, px, py - 52, 34);
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(0.5, '#38bdf8');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(px, py - 50, 24, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    const bob = Math.sin(nowSec * 4) * 5;
    ctx.fillStyle = '#fde047';
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('META', px, py - 110 + bob);
  } else {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(px, py - 50, 22, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DERROTA AL JEFE', px, py - 108);
  }
  ctx.restore();
}

function drawCollectible(ctx: CanvasRenderingContext2D, item: CollectibleEntity, nowSec: number) {
  const bob = item.grounded ? Math.sin(nowSec * 3.6 + item.bobOffset) * 4 : 0;
  const cx = item.x;
  const cy = item.y + bob;

  ctx.save();
  if (item.kind === 'rainbow_100' || item.kind === 'rainbow_10000') {
    const isMega = item.kind === 'rainbow_10000';
    const hue = (nowSec * 220 + item.bobOffset * 40) % 360;
    const rad = isMega ? 16 : 12;
    ctx.shadowColor = `hsl(${hue}, 95%, 65%)`;
    ctx.shadowBlur = isMega ? 18 : 12;
    ctx.fillStyle = `hsl(${hue}, 88%, 58%)`;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${isMega ? 10 : 9}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(isMega ? '10K' : '100', cx, cy + 3.5);
  } else if (item.kind === 'coin') {
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(cx - 1.5, cy - 4, 3, 8);
  } else if (item.kind === 'gem') {
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 13);
    ctx.lineTo(cx + 11, cy);
    ctx.lineTo(cx, cy + 13);
    ctx.lineTo(cx - 11, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 5, cy - 1);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx - 5, cy - 1);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 9);
    ctx.bezierCurveTo(cx - 13, cy - 1, cx - 10, cy - 12, cx, cy - 5);
    ctx.bezierCurveTo(cx + 10, cy - 12, cx + 13, cy - 1, cx, cy + 9);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 4, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHero(
  ctx: CanvasRenderingContext2D,
  hero: HeroEntity,
  isActive: boolean,
  teamInvuln: boolean,
  nowSec: number,
  state: WorldState
) {
  ctx.save();
  if (teamInvuln && Math.floor(nowSec * 16) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  } else if (!isActive) {
    ctx.globalAlpha = 0.92;
  }

  if (hero.onGround) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(hero.x, hero.y, hero.w * 0.48, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isActive) {
    ctx.strokeStyle = hero.id === 'pablo' ? 'rgba(239, 68, 68, 0.85)' : 'rgba(251, 113, 133, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(hero.x, hero.y - 1, hero.w * 0.58, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(hero.x, hero.y);
  ctx.scale(hero.facing * hero.squashX, hero.squashY);

  const isRunning = Math.abs(hero.vx) > 25 && hero.onGround;
  const legSwing = isRunning ? Math.sin(hero.walkCycle * 14) * 6 : 0;
  const kickLegExtend = hero.kickTimer > 0 ? 15 : 0;
  const bob = isRunning ? Math.abs(Math.cos(hero.walkCycle * 14)) * 2.5 : Math.sin(nowSec * 3) * 1.2;
  const rainbowHue = (nowSec * 180) % 360;

  if (hero.id === 'pablo') {
    const skin = getPabloSkinDef(state.equippedPabloSkinId);
    const sword = getSwordDef(state.equippedSwordId);
    const suit = hero.hurtFlash > 0 ? '#ffffff' : skin.rainbow ? `hsl(${rainbowHue}, 82%, 52%)` : skin.suitColor;
    const shade = hero.hurtFlash > 0 ? '#ffffff' : skin.rainbow ? `hsl(${(rainbowHue + 45) % 360}, 82%, 38%)` : skin.shadeColor;

    // Legs & boots (front leg kicks out during Patada!)
    ctx.fillStyle = shade;
    roundRect(ctx, -10 + legSwing, -18, 8, 12, 3);
    ctx.fill();
    roundRect(ctx, 2 - legSwing + kickLegExtend, -18 - (hero.kickTimer > 0 ? 5 : 0), 8, 12, 3);
    ctx.fill();

    ctx.fillStyle = '#18181b';
    roundRect(ctx, -10 + legSwing, -9, 8, 9, 3);
    ctx.fill();
    roundRect(ctx, 2 - legSwing + kickLegExtend, -9 - (hero.kickTimer > 0 ? 5 : 0), 9, 9, 3);
    ctx.fill();

    // Torso
    ctx.fillStyle = suit;
    roundRect(ctx, -12, -36 - bob, 24, 21, 7);
    ctx.fill();

    // Belt
    ctx.fillStyle = skin.trimColor;
    ctx.fillRect(-12, -24 - bob, 24, 4);

    // Back arm
    ctx.fillStyle = shade;
    roundRect(ctx, -15, -34 - bob, 7, 11, 3);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(-12, -22 - bob, 4, 0, Math.PI * 2);
    ctx.fill();

    // Hood & Mask
    ctx.fillStyle = suit;
    ctx.beginPath();
    ctx.arc(0, -49 - bob, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(2, -49 - bob, 13.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.maskColor;
    ctx.beginPath();
    ctx.arc(2.5, -49 - bob, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = skin.emblemColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(3.5, -51 - bob, 6.2, 0, Math.PI * 2);
    ctx.stroke();

    // Equipped Sword
    ctx.save();
    const swingAngle = hero.attackTimer > 0 ? 1.15 : -0.3;
    ctx.translate(9, -30 - bob);
    ctx.rotate(swingAngle);
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();

    const bladeCol = sword.rainbow ? `hsl(${(rainbowHue + 60) % 360}, 92%, 58%)` : sword.bladeColor;
    ctx.fillStyle = bladeCol;
    ctx.fillRect(-1, -4, 4, 8);
    ctx.fillRect(-3, -2, 8, 3);
    ctx.beginPath();
    ctx.moveTo(2, -3.2);
    ctx.lineTo(sword.length, -2.2);
    ctx.lineTo(sword.length + 5, 0);
    ctx.lineTo(sword.length, 2.2);
    ctx.lineTo(2, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sword.edgeColor;
    ctx.fillRect(4, -1, sword.length - 5, 1.5);
    ctx.restore();
  } else {
    const skin = getPablitoSkinDef(state.equippedPablitoSkinId);
    const suit = hero.hurtFlash > 0 ? '#ffffff' : skin.rainbow ? `hsl(${(rainbowHue + 90) % 360}, 85%, 56%)` : skin.suitColor;

    // Feet (kick extends forward too!)
    ctx.fillStyle = '#18181b';
    roundRect(ctx, -9 + legSwing, -9, 7.5, 9, 3.5);
    ctx.fill();
    roundRect(ctx, 1.5 - legSwing + kickLegExtend, -9 - (hero.kickTimer > 0 ? 5 : 0), 8, 9, 3.5);
    ctx.fill();

    // Plush Body
    ctx.fillStyle = suit;
    roundRect(ctx, -11, -27 - bob, 22, 20, 8);
    ctx.fill();

    // Belt
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-11, -18 - bob, 22, 3.2);
    ctx.fillRect(0, -18 - bob, 2.2, 5.5);

    // Big Chibi Hood
    ctx.fillStyle = suit;
    ctx.beginPath();
    ctx.arc(0, -41 - bob, 16.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = skin.trimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -41 - bob, 15.2, Math.PI * 0.9, Math.PI * 1.8);
    ctx.stroke();

    // Mask
    ctx.fillStyle = skin.maskColor;
    ctx.beginPath();
    ctx.arc(2.5, -41 - bob, 12.2, 0, Math.PI * 2);
    ctx.fill();

    // White Circle (O)
    ctx.strokeStyle = skin.emblemColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(3.5, -44 - bob, 6.4, 0, Math.PI * 2);
    ctx.stroke();

    // Star Cookie
    const cookieX = hero.attackTimer > 0 ? 14 : 10;
    const cookieY = -23 - bob;
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(5, -23 - bob, 3.8, 0, Math.PI * 2);
    ctx.arc(14, -23 - bob, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.rainbow ? '#a5f3fc' : '#fde68a';
    ctx.beginPath();
    ctx.arc(cookieX, cookieY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = skin.rainbow ? '#0284c7' : '#b45309';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    drawStarShape(ctx, cookieX, cookieY, 5, 4.8, 2.2);
    ctx.stroke();
  }

  if (!isActive) {
    ctx.scale(hero.facing, 1);
    ctx.fillStyle = 'rgba(247, 242, 231, 0.85)';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hero.id === 'pablo' ? 'Pablo' : 'Pablito', 0, hero.id === 'pablo' ? -71 : -64);
  }

  ctx.restore();
}

function drawSwordSlash(ctx: CanvasRenderingContext2D, slash: WorldState['slashVisual']) {
  const t = 1 - slash.timer / slash.duration;
  ctx.save();
  ctx.translate(slash.x, slash.y);
  ctx.scale(slash.facing, 1);
  ctx.globalAlpha = Math.max(0, 1 - t);
  ctx.strokeStyle = slash.color || '#fde047';
  ctx.lineWidth = 8 * (1 - t) + 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(8, 0, 42, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(10, 0, 36, -Math.PI * 0.35, Math.PI * 0.35);
  ctx.stroke();
  ctx.restore();
}

function drawKickArc(ctx: CanvasRenderingContext2D, kick: WorldState['kickVisual']) {
  const t = 1 - kick.timer / kick.duration;
  ctx.save();
  ctx.translate(kick.x, kick.y);
  ctx.scale(kick.facing, 1);
  ctx.globalAlpha = Math.max(0, 1 - t);
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 6 * (1 - t) + 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.quadraticCurveTo(36, 0, 42, -10);
  ctx.stroke();
  ctx.restore();
}

function drawMonster(ctx: CanvasRenderingContext2D, m: MonsterEntity, nowSec: number) {
  ctx.save();

  if (m.state === 'windup') {
    const pulse = 0.55 + 0.45 * Math.sin(nowSec * 24);
    ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y - m.h * 0.5, m.w * 0.7, m.h * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(m.x, m.y, m.w * 0.48, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(m.x, m.y);
  ctx.scale(m.facing * m.squashX, m.squashY);

  const flash = m.hitFlash > 0;
  const walkBob = Math.abs(Math.sin(m.animTime * 8)) * 3;

  switch (m.kind) {
    case 'hongo': {
      ctx.fillStyle = flash ? '#ffffff' : '#f5ebd6';
      roundRect(ctx, -11, -20, 22, 20, 7);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#dc2626';
      ctx.beginPath();
      ctx.ellipse(0, -24, 21, 14, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(-8, -28, 3.5, 0, Math.PI * 2);
      ctx.arc(7, -30, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(2, -16, 3, 4);
      ctx.fillRect(-6, -16, 3, 4);
      break;
    }

    case 'duende': {
      ctx.fillStyle = flash ? '#ffffff' : '#4d7c0f';
      roundRect(ctx, -11, -30 - walkBob, 22, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#365314';
      ctx.fillRect(-8, -10, 5, 10);
      ctx.fillRect(3, -10, 5, 10);
      ctx.fillStyle = flash ? '#ffffff' : '#65a30d';
      ctx.beginPath();
      ctx.arc(0, -34 - walkBob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(2, -36 - walkBob, 4, 3);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, -18 - walkBob);
      ctx.lineTo(22, -22 - walkBob);
      ctx.stroke();
      break;
    }

    case 'golem': {
      // GIANT Oak Guardian Boss
      ctx.scale(1.38, 1.38);
      ctx.fillStyle = flash ? '#ffffff' : '#422006';
      roundRect(ctx, -30, -82 - walkBob, 60, 68, 14);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#4d7c0f';
      ctx.beginPath();
      ctx.ellipse(0, -80 - walkBob, 34, 14, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(6, -64 - walkBob, 10, 6);
      ctx.fillRect(-14, -64 - walkBob, 8, 6);
      ctx.fillStyle = '#573617';
      roundRect(ctx, 20, -42 - walkBob, 18, 28, 7);
      ctx.fill();
      roundRect(ctx, -36, -42 - walkBob, 16, 26, 7);
      ctx.fill();
      break;
    }

    case 'cactus': {
      ctx.fillStyle = flash ? '#ffffff' : '#15803d';
      roundRect(ctx, -11, -40 - walkBob, 22, 40, 10);
      ctx.fill();
      roundRect(ctx, -20, -28 - walkBob, 9, 14, 4);
      ctx.fill();
      roundRect(ctx, 11, -30 - walkBob, 9, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -43 - walkBob, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(2, -32 - walkBob, 3, 4);
      ctx.fillRect(-5, -32 - walkBob, 3, 4);
      break;
    }

    case 'calavera_bandido': {
      ctx.fillStyle = flash ? '#ffffff' : '#1c1917';
      roundRect(ctx, -12, -34 - walkBob, 24, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-12, -26 - walkBob, 24, 4);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-9, -12, 6, 12);
      ctx.fillRect(3, -12, 6, 12);
      ctx.fillStyle = flash ? '#ffffff' : '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, -42 - walkBob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(2, -44 - walkBob, 4, 4);
      // Sombrero
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.ellipse(0, -49 - walkBob, 18, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-8, -57 - walkBob, 16, 8);
      break;
    }

    case 'charro_gigante': {
      // GIANT Charro Calavera Boss
      ctx.scale(1.45, 1.45);
      ctx.fillStyle = flash ? '#ffffff' : '#18181b';
      roundRect(ctx, -22, -68 - walkBob, 44, 54, 10);
      ctx.fill();
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-22, -44 - walkBob, 44, 5);
      ctx.fillRect(-8, -68 - walkBob, 16, 16);
      ctx.fillStyle = flash ? '#ffffff' : '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, -78 - walkBob, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(4, -81 - walkBob, 5, 5);
      ctx.fillRect(-9, -81 - walkBob, 5, 5);
      // Giant Sombrero
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.ellipse(0, -89 - walkBob, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eab308';
      roundRect(ctx, -14, -104 - walkBob, 28, 15, 6);
      ctx.fill();
      break;
    }

    case 'cangrejo': {
      ctx.fillStyle = flash ? '#ffffff' : '#ea580c';
      ctx.beginPath();
      ctx.ellipse(0, -14, 20, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c2410c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, -14);
      ctx.lineTo(-26, -24);
      ctx.moveTo(18, -14);
      ctx.lineTo(26, -24);
      ctx.stroke();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(5, -24, 3, 5);
      ctx.fillRect(-8, -24, 3, 5);
      break;
    }

    case 'tiki_volador': {
      const hover = Math.sin(nowSec * 6 + m.animTime) * 4;
      ctx.fillStyle = flash ? '#ffffff' : '#78350f';
      roundRect(ctx, -14, -40 + hover, 28, 36, 7);
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(-8, -32 + hover, 6, 6);
      ctx.fillRect(2, -32 + hover, 6, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-8, -18 + hover, 16, 6);
      break;
    }

    case 'rey_cangrejo': {
      // GIANT King Crab Boss
      ctx.scale(1.6, 1.6);
      ctx.fillStyle = flash ? '#ffffff' : '#dc2626';
      ctx.beginPath();
      ctx.ellipse(0, -28, 30, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-12, -46);
      ctx.lineTo(-8, -58);
      ctx.lineTo(0, -48);
      ctx.lineTo(8, -58);
      ctx.lineTo(12, -46);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(28, -32, 11, 0, Math.PI * 2);
      ctx.arc(-28, -32, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(6, -34, 4, 6);
      ctx.fillRect(-10, -34, 4, 6);
      break;
    }

    case 'murcielago': {
      const flap = Math.sin(nowSec * 16) * 14;
      ctx.fillStyle = flash ? '#ffffff' : '#6d28d9';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(-22, -38 - flap, -28, -16 + flap * 0.5);
      ctx.lineTo(-8, -16);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(22, -38 - flap, 28, -16 + flap * 0.5);
      ctx.lineTo(8, -16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#4c1d95';
      ctx.beginPath();
      ctx.arc(0, -22, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(2, -24, 3.5, 3);
      ctx.fillRect(-5, -24, 3.5, 3);
      break;
    }

    case 'escarabajo': {
      ctx.fillStyle = flash ? '#ffffff' : '#0f766e';
      ctx.beginPath();
      ctx.ellipse(0, -14, 22, 14, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-10, -25);
      ctx.lineTo(-4, -36);
      ctx.lineTo(2, -26);
      ctx.lineTo(8, -34);
      ctx.lineTo(13, -23);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(13, -15, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'aracnida': {
      ctx.scale(1.48, 1.48);
      ctx.strokeStyle = flash ? '#ffffff' : '#7e22ce';
      ctx.lineWidth = 4.5;
      for (let i = -1; i <= 1; i += 2) {
        for (let leg = 0; leg < 3; leg++) {
          const swing = Math.sin(nowSec * 10 + leg * 1.4) * 5;
          ctx.beginPath();
          ctx.moveTo(i * 12, -24);
          ctx.lineTo(i * (28 + leg * 7), -38 + swing);
          ctx.lineTo(i * (34 + leg * 6), 0);
          ctx.stroke();
        }
      }
      ctx.fillStyle = flash ? '#ffffff' : '#581c87';
      ctx.beginPath();
      ctx.ellipse(0, -30, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.moveTo(-12, -45);
      ctx.lineTo(0, -64);
      ctx.lineTo(12, -45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(8, -32, 3.5, 0, Math.PI * 2);
      ctx.arc(-8, -32, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'dron': {
      const hover = Math.sin(nowSec * 8 + m.animTime) * 4;
      ctx.fillStyle = flash ? '#ffffff' : '#334155';
      ctx.beginPath();
      ctx.arc(0, -20 + hover, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(3, -24 + hover, 9, 6);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-18, -32 + hover);
      ctx.lineTo(18, -32 + hover);
      ctx.stroke();
      break;
    }

    case 'ciber_bot': {
      ctx.fillStyle = flash ? '#ffffff' : '#1e293b';
      roundRect(ctx, -14, -48 - walkBob, 28, 38, 6);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-10, -12, 7, 12);
      ctx.fillRect(3, -12, 7, 12);
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(1, -42 - walkBob, 11, 5);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-14, -26 - walkBob, 28, 4);
      break;
    }

    case 'titan_kronos': {
      // GIANT FUTURISTIC MECH BOSS: MEGA-TITÁN KRONOS
      ctx.scale(1.55, 1.55);
      // Heavy robotic legs
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, -24, -28, 16, 28, 4);
      ctx.fill();
      roundRect(ctx, 8, -28, 16, 28, 4);
      ctx.fill();

      // Massive armored torso
      ctx.fillStyle = flash ? '#ffffff' : '#0f172a';
      roundRect(ctx, -32, -84 - walkBob, 64, 58, 10);
      ctx.fill();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Glowing reactor chest core
      ctx.fillStyle = '#22d3ee';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, -56 - walkBob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Visor head
      ctx.fillStyle = '#334155';
      roundRect(ctx, -18, -104 - walkBob, 36, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-12, -96 - walkBob, 26, 5);

      // Rocket cannon arm
      ctx.fillStyle = '#475569';
      roundRect(ctx, 24, -74 - walkBob, 18, 28, 5);
      ctx.fill();
      break;
    }

    case 'igneo': {
      const hover = Math.sin(nowSec * 6 + m.animTime) * 4;
      ctx.fillStyle = flash ? '#ffffff' : '#ea580c';
      ctx.beginPath();
      ctx.arc(0, -24 + hover, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-10, -34 + hover);
      ctx.lineTo(-4, -48 + hover);
      ctx.lineTo(2, -37 + hover);
      ctx.lineTo(8, -46 + hover);
      ctx.lineTo(11, -32 + hover);
      ctx.fill();
      break;
    }

    case 'caballero': {
      ctx.fillStyle = flash ? '#ffffff' : '#27272a';
      roundRect(ctx, -14, -48 - walkBob, 28, 38, 6);
      ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-10, -12, 7, 12);
      ctx.fillRect(3, -12, 7, 12);
      ctx.fillStyle = flash ? '#ffffff' : '#3f3f46';
      roundRect(ctx, -11, -60 - walkBob, 22, 16, 5);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(2, -54 - walkBob, 8, 3.5);
      ctx.fillStyle = '#71717a';
      ctx.fillRect(12, -46 - walkBob, 5, 32);
      break;
    }

    case 'malakor': {
      ctx.scale(1.38, 1.38);
      ctx.fillStyle = flash ? '#ffffff' : '#31102f';
      ctx.beginPath();
      ctx.moveTo(-22, -88 - walkBob);
      ctx.lineTo(-42 - Math.sin(nowSec * 5) * 6, -4);
      ctx.lineTo(24, -8);
      ctx.lineTo(18, -88 - walkBob);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = flash ? '#ffffff' : '#1f1624';
      roundRect(ctx, -26, -86 - walkBob, 52, 66, 12);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-18, -94 - walkBob);
      ctx.lineTo(-14, -114 - walkBob);
      ctx.lineTo(-4, -100 - walkBob);
      ctx.lineTo(4, -118 - walkBob);
      ctx.lineTo(14, -100 - walkBob);
      ctx.lineTo(18, -94 - walkBob);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fb7185';
      ctx.fillRect(5, -80 - walkBob, 10, 5);
      ctx.fillRect(-13, -80 - walkBob, 10, 5);
      break;
    }
  }

  ctx.restore();

  // Prominent Boss Nameplate above giant bosses!
  if (m.isBoss) {
    ctx.save();
    ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(m.name, m.x, m.y - m.h - 20);
    ctx.fillStyle = m.kind === 'titan_kronos' ? '#67e8f9' : '#fde047';
    ctx.fillText(m.name, m.x, m.y - m.h - 20);
    ctx.restore();
  } else if (m.hp < m.maxHp) {
    const barW = 34;
    const barH = 4;
    const bx = m.x - barW / 2;
    const by = m.y - m.h - 14;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(bx, by, barW * (m.hp / m.maxHp), barH);
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}
