"use client";

import { useEffect, useRef } from "react";

const CARD_SELECTOR = '[data-slot="card"], [data-snow-card], .bg-card';
const IGNORE_ANCESTOR_SELECTOR =
  '[role="dialog"], [data-slot="dialog-content"], [data-slot="sheet-content"], [data-slot="popover-content"], [data-radix-popper-content-wrapper]';

const BIN_SIZE = 5;
const EDGE_BIN_SIZE = 5;
const EDGE_BIN_COUNT = 6; // ~30px down upper-left & upper-right edges
const BRUSH_RADIUS = 28;
const MAX_SCATTER_PARTICLES = 220;

interface CardSnow {
  el: HTMLElement;
  bins: Float32Array;
  maxBins: Float32Array;
  leftEdge: Float32Array;
  leftEdgeMax: Float32Array;
  rightEdge: Float32Array;
  rightEdgeMax: Float32Array;
  radiusTL: number;
  radiusTR: number;
  clipAncestors: HTMLElement[];
}

interface Flake {
  x: number;
  y: number;
  size: number;
  vy: number;
  swayPhase: number;
  swayAmp: number;
  swayFreq: number;
  opacity: number;
  wakeVx: number;
  wakeVy: number;
}

interface ScatterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  opacity: number;
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

function getCornerSurfaceY(x: number, rect: DOMRect, radiusTL: number, radiusTR: number): number {
  if (radiusTL > 0 && x < rect.left + radiusTL) {
    const dx = rect.left + radiusTL - x;
    const inside = Math.max(0, radiusTL * radiusTL - dx * dx);
    return rect.top + radiusTL - Math.sqrt(inside);
  }
  if (radiusTR > 0 && x > rect.right - radiusTR) {
    const dx = x - (rect.right - radiusTR);
    const inside = Math.max(0, radiusTR * radiusTR - dx * dx);
    return rect.top + radiusTR - Math.sqrt(inside);
  }
  return rect.top;
}

function getClipAncestors(el: HTMLElement): HTMLElement[] {
  const ancestors: HTMLElement[] = [];
  let cur = el.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const style = window.getComputedStyle(cur);
    const ox = style.overflowX;
    const oy = style.overflowY;
    if (
      ox === "hidden" ||
      ox === "clip" ||
      ox === "auto" ||
      ox === "scroll" ||
      oy === "hidden" ||
      oy === "clip" ||
      oy === "auto" ||
      oy === "scroll"
    ) {
      ancestors.push(cur);
    }
    cur = cur.parentElement;
  }
  return ancestors;
}

function computeClipRect(ancestors: HTMLElement[], vw: number, vh: number): Rect {
  let left = 0;
  let top = 0;
  let right = vw;
  let bottom = vh;
  for (let i = 0; i < ancestors.length; i++) {
    const r = ancestors[i].getBoundingClientRect();
    if (r.left > left) left = r.left;
    if (r.top > top) top = r.top;
    if (r.right < right) right = r.right;
    if (r.bottom < bottom) bottom = r.bottom;
  }
  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

function createCardSnow(el: HTMLElement, rect: DOMRect): CardSnow {
  const style = window.getComputedStyle(el);
  const rawTL = parseFloat(style.borderTopLeftRadius) || 0;
  const rawTR = parseFloat(style.borderTopRightRadius) || 0;
  const maxR = Math.min(rect.width * 0.45, rect.height * 0.45);
  const radiusTL = Math.min(rawTL, maxR);
  const radiusTR = Math.min(rawTR, maxR);

  const count = Math.max(8, Math.ceil(rect.width / BIN_SIZE));
  const bins = new Float32Array(count);
  const maxBins = new Float32Array(count);

  const phaseA = Math.random() * Math.PI * 2;
  const phaseB = Math.random() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    // Taper gently at the very outer corners; organic drifts across the top.
    const edgeFade = Math.min(1, t * 7, (1 - t) * 7);
    const wave =
      0.55 +
      0.25 * Math.sin(t * Math.PI * 3.5 + phaseA) +
      0.2 * Math.cos(t * Math.PI * 7.2 + phaseB);
    const maxH = (4.2 + wave * 4.2) * (0.45 + 0.55 * edgeFade);
    maxBins[i] = maxH;
    // Start with a light initial dusting so edges already look wintry on load.
    bins[i] = maxH * (0.28 + Math.random() * 0.22);
  }

  const leftEdge = new Float32Array(EDGE_BIN_COUNT);
  const leftEdgeMax = new Float32Array(EDGE_BIN_COUNT);
  const rightEdge = new Float32Array(EDGE_BIN_COUNT);
  const rightEdgeMax = new Float32Array(EDGE_BIN_COUNT);

  for (let i = 0; i < EDGE_BIN_COUNT; i++) {
    const taper = 1 - i / EDGE_BIN_COUNT;
    leftEdgeMax[i] = (2.2 + Math.random() * 1.4) * taper * taper;
    rightEdgeMax[i] = (2.2 + Math.random() * 1.4) * taper * taper;
    leftEdge[i] = leftEdgeMax[i] * (0.35 + Math.random() * 0.25);
    rightEdge[i] = rightEdgeMax[i] * (0.35 + Math.random() * 0.25);
  }

  return {
    el,
    bins,
    maxBins,
    leftEdge,
    leftEdgeMax,
    rightEdge,
    rightEdgeMax,
    radiusTL,
    radiusTR,
    clipAncestors: getClipAncestors(el),
  };
}

function createFlake(vw: number, vh: number, randomY: boolean): Flake {
  const size = 1.6 + Math.random() * 3.4;
  return {
    x: Math.random() * vw,
    y: randomY ? Math.random() * vh : -8 - Math.random() * 24,
    size,
    vy: 24 + (6 - size) * 4.5 + Math.random() * 14,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: 10 + Math.random() * 22,
    swayFreq: 0.5 + Math.random() * 0.8,
    opacity: 0.3 + Math.random() * 0.45,
    wakeVx: 0,
    wakeVy: 0,
  };
}

function distSqToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 0.001) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

export function InteractiveSnowfall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isDark = document.documentElement.classList.contains("dark");

    function resizeCanvas() {
      if (!canvas || !ctx) return;
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();

    const cards = new Map<HTMLElement, CardSnow>();
    const flakeCount = vw < 768 ? 34 : 78;
    const flakes: Flake[] = Array.from({ length: flakeCount }, () => createFlake(vw, vh, true));
    const scatter: ScatterParticle[] = [];

    const pointer = {
      x: -9999,
      y: -9999,
      prevX: -9999,
      prevY: -9999,
      vx: 0,
      vy: 0,
      active: false,
      lastMoveAt: 0,
    };

    function discoverCards() {
      const found = new Set<HTMLElement>();
      const nodes = document.querySelectorAll<HTMLElement>(CARD_SELECTOR);
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (
          el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.hasAttribute("data-snow-ignore") ||
          el.closest(IGNORE_ANCESTOR_SELECTOR)
        ) {
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width < 90 || rect.height < 52) continue;
        if (rect.width > vw * 0.94 && rect.height > vh * 0.85) continue;

        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0) {
          continue;
        }

        found.add(el);
        const existing = cards.get(el);
        if (!existing) {
          cards.set(el, createCardSnow(el, rect));
        } else {
          // If card width changed significantly (e.g. responsive resize), rebuild bins proportionally.
          const needed = Math.max(8, Math.ceil(rect.width / BIN_SIZE));
          if (Math.abs(existing.bins.length - needed) > 2) {
            cards.set(el, createCardSnow(el, rect));
          } else {
            existing.clipAncestors = getClipAncestors(el);
          }
        }
      }

      for (const el of cards.keys()) {
        if (!found.has(el) || !el.isConnected) {
          cards.delete(el);
        }
      }
    }

    discoverCards();

    let scanTimer: number | null = null;
    function scheduleDiscover() {
      if (scanTimer !== null) return;
      scanTimer = window.setTimeout(() => {
        scanTimer = null;
        discoverCards();
      }, 220);
    }

    const observer = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
      scheduleDiscover();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    function onPointerMove(e: PointerEvent) {
      const now = performance.now();
      const dt = Math.max(8, now - pointer.lastMoveAt);
      if (pointer.active && now - pointer.lastMoveAt < 180) {
        pointer.prevX = pointer.x;
        pointer.prevY = pointer.y;
        pointer.vx = ((e.clientX - pointer.x) / dt) * 1000;
        pointer.vy = ((e.clientY - pointer.y) / dt) * 1000;
      } else {
        pointer.prevX = e.clientX;
        pointer.prevY = e.clientY;
        pointer.vx = 0;
        pointer.vy = 0;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.lastMoveAt = now;
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function onResize() {
      resizeCanvas();
      scheduleDiscover();
    }

    function onScroll() {
      scheduleDiscover();
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });

    function spawnScatter(x: number, y: number, amount: number) {
      const count = amount > 2.5 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        if (scatter.length >= MAX_SCATTER_PARTICLES) {
          scatter.shift();
        }
        const life = 0.42 + Math.random() * 0.4;
        scatter.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 4,
          vx: Math.max(-220, Math.min(220, pointer.vx * 0.22 + (Math.random() - 0.5) * 85)),
          vy: Math.max(-160, Math.min(120, pointer.vy * 0.16 - 25 - Math.random() * 55)),
          size: 1.3 + Math.random() * 2,
          life,
          maxLife: life,
          opacity: 0.65 + Math.random() * 0.3,
        });
      }
    }

    let rafId = 0;
    let lastTime = performance.now();

    function drawCardSnow(
      card: CardSnow,
      rect: DOMRect,
      clip: Rect,
    ) {
      if (!ctx) return;
      const { bins, leftEdge, rightEdge, radiusTL, radiusTR } = card;

      ctx.save();
      ctx.beginPath();
      ctx.rect(clip.left, clip.top - 12, clip.width, clip.height + 12);
      ctx.clip();

      const fill = isDark ? "rgba(244, 249, 255, 0.9)" : "rgba(255, 255, 255, 0.96)";
      const stroke = isDark ? "rgba(186, 224, 255, 0.28)" : "rgba(120, 168, 208, 0.42)";

      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;

      // Draw contiguous snowy runs along the top edge so cleaned gaps stay cleanly open.
      let i = 0;
      while (i < bins.length) {
        if (bins[i] <= 0.15) {
          i++;
          continue;
        }
        const start = i;
        while (i < bins.length && bins[i] > 0.15) {
          i++;
        }
        const end = i - 1;
        if (end < start) continue;

        const pts: { x: number; baseY: number; topY: number }[] = [];
        const startX = Math.max(rect.left, rect.left + start * BIN_SIZE);
        pts.push({
          x: startX,
          baseY: getCornerSurfaceY(startX, rect, radiusTL, radiusTR) + 1,
          topY: getCornerSurfaceY(startX, rect, radiusTL, radiusTR) + 1,
        });

        for (let b = start; b <= end; b++) {
          const bx = Math.min(rect.right, rect.left + (b + 0.5) * BIN_SIZE);
          const baseY = getCornerSurfaceY(bx, rect, radiusTL, radiusTR) + 1;
          pts.push({
            x: bx,
            baseY,
            topY: baseY - bins[b],
          });
        }

        const endX = Math.min(rect.right, rect.left + (end + 1) * BIN_SIZE);
        const endBaseY = getCornerSurfaceY(endX, rect, radiusTL, radiusTR) + 1;
        pts.push({
          x: endX,
          baseY: endBaseY,
          topY: endBaseY,
        });

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].baseY);
        for (let p = 1; p < pts.length - 1; p++) {
          const curr = pts[p];
          const next = pts[p + 1];
          const midX = (curr.x + next.x) * 0.5;
          const midY = (curr.topY + next.topY) * 0.5;
          ctx.quadraticCurveTo(curr.x, curr.topY, midX, midY);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.baseY);

        // Trace back along the card's top border contour.
        for (let p = pts.length - 2; p >= 0; p--) {
          ctx.lineTo(pts[p].x, pts[p].baseY);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Upper-left edge cling
      const leftStartY = rect.top + Math.max(radiusTL * 0.65, 4);
      let hasLeft = false;
      for (let k = 0; k < leftEdge.length; k++) {
        if (leftEdge[k] > 0.15) {
          hasLeft = true;
          break;
        }
      }
      if (hasLeft) {
        ctx.beginPath();
        ctx.moveTo(rect.left + 1, leftStartY);
        for (let k = 0; k < leftEdge.length; k++) {
          const py = leftStartY + (k + 0.5) * EDGE_BIN_SIZE;
          ctx.lineTo(rect.left + 1 - leftEdge[k], py);
        }
        ctx.lineTo(rect.left + 1, leftStartY + leftEdge.length * EDGE_BIN_SIZE);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Upper-right edge cling
      const rightStartY = rect.top + Math.max(radiusTR * 0.65, 4);
      let hasRight = false;
      for (let k = 0; k < rightEdge.length; k++) {
        if (rightEdge[k] > 0.15) {
          hasRight = true;
          break;
        }
      }
      if (hasRight) {
        ctx.beginPath();
        ctx.moveTo(rect.right - 1, rightStartY);
        for (let k = 0; k < rightEdge.length; k++) {
          const py = rightStartY + (k + 0.5) * EDGE_BIN_SIZE;
          ctx.lineTo(rect.right - 1 + rightEdge[k], py);
        }
        ctx.lineTo(rect.right - 1, rightStartY + rightEdge.length * EDGE_BIN_SIZE);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    function frame(now: number) {
      if (document.hidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(frame);
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!ctx) return;
      ctx.clearRect(0, 0, vw, vh);

      const pointerActive = pointer.active && now - pointer.lastMoveAt < 140;
      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
      const brushRadiusSq = BRUSH_RADIUS * BRUSH_RADIUS;

      // Gather visible cards with live rects & clip regions
      const visibleCards: { card: CardSnow; rect: DOMRect; clip: Rect }[] = [];
      for (const card of cards.values()) {
        if (!card.el.isConnected) continue;
        const rect = card.el.getBoundingClientRect();
        if (rect.width < 90 || rect.height < 52) continue;
        if (rect.bottom < -20 || rect.top > vh + 20 || rect.right < -20 || rect.left > vw + 20) continue;

        const clip = computeClipRect(card.clipAncestors, vw, vh);
        if (clip.width <= 0 || clip.height <= 0) continue;
        if (rect.bottom < clip.top || rect.top > clip.bottom || rect.right < clip.left || rect.left > clip.right) {
          continue;
        }
        visibleCards.push({ card, rect, clip });

        // Mouse cleaning along this card's snowy edges
        if (
          pointerActive &&
          pointer.x >= Math.min(rect.left, pointer.prevX) - BRUSH_RADIUS - 12 &&
          pointer.x <= Math.max(rect.right, pointer.prevX) + BRUSH_RADIUS + 12 &&
          pointer.y >= rect.top - BRUSH_RADIUS - 12 &&
          pointer.y <= rect.top + EDGE_BIN_COUNT * EDGE_BIN_SIZE + BRUSH_RADIUS + 16
        ) {
          const speedBoost = 0.5 + Math.min(0.5, pointerSpeed / 550);
          const { bins, leftEdge, rightEdge, radiusTL, radiusTR } = card;

          for (let i = 0; i < bins.length; i++) {
            if (bins[i] <= 0.05) continue;
            const bx = rect.left + (i + 0.5) * BIN_SIZE;
            const by = getCornerSurfaceY(bx, rect, radiusTL, radiusTR) - bins[i] * 0.4;
            if (bx < clip.left || bx > clip.right || by < clip.top - 10 || by > clip.bottom) continue;

            const dSq = distSqToSegment(bx, by, pointer.prevX, pointer.prevY, pointer.x, pointer.y);
            if (dSq < brushRadiusSq) {
              const falloff = 1 - Math.sqrt(dSq) / BRUSH_RADIUS;
              const removed = bins[i] * Math.min(1, falloff * speedBoost * 1.15);
              if (removed > 0.05) {
                bins[i] = Math.max(0, bins[i] - removed);
                if (Math.random() < 0.55) {
                  spawnScatter(bx, by, removed);
                }
              }
            }
          }

          const leftStartY = rect.top + Math.max(radiusTL * 0.65, 4);
          for (let k = 0; k < leftEdge.length; k++) {
            if (leftEdge[k] <= 0.05) continue;
            const py = leftStartY + (k + 0.5) * EDGE_BIN_SIZE;
            const dSq = distSqToSegment(rect.left, py, pointer.prevX, pointer.prevY, pointer.x, pointer.y);
            if (dSq < brushRadiusSq) {
              const removed = leftEdge[k] * 0.85;
              leftEdge[k] = Math.max(0, leftEdge[k] - removed);
              if (Math.random() < 0.5) spawnScatter(rect.left, py, removed);
            }
          }

          const rightStartY = rect.top + Math.max(radiusTR * 0.65, 4);
          for (let k = 0; k < rightEdge.length; k++) {
            if (rightEdge[k] <= 0.05) continue;
            const py = rightStartY + (k + 0.5) * EDGE_BIN_SIZE;
            const dSq = distSqToSegment(rect.right, py, pointer.prevX, pointer.prevY, pointer.x, pointer.y);
            if (dSq < brushRadiusSq) {
              const removed = rightEdge[k] * 0.85;
              rightEdge[k] = Math.max(0, rightEdge[k] - removed);
              if (Math.random() < 0.5) spawnScatter(rect.right, py, removed);
            }
          }
        }
      }

      // Sync prev pointer after sweep so stationary mouse doesn't keep sweeping
      pointer.prevX = pointer.x;
      pointer.prevY = pointer.y;

      // Draw settled snow on card edges
      for (let c = 0; c < visibleCards.length; c++) {
        const { card, rect, clip } = visibleCards[c];
        drawCardSnow(card, rect, clip);
      }

      // Update & draw falling snowflakes
      const flakeColor = isDark ? "244, 249, 255" : "132, 175, 209";
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const prevY = f.y;

        // Gentle mouse wake on nearby falling flakes
        if (pointerActive) {
          const dx = f.x - pointer.x;
          const dy = f.y - pointer.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < 2800 && dSq > 1) {
            const factor = (1 - Math.sqrt(dSq) / 53) * 0.14;
            f.wakeVx += pointer.vx * factor * dt * 6;
            f.wakeVy += pointer.vy * factor * dt * 4;
          }
        }

        f.wakeVx *= 0.94;
        f.wakeVy *= 0.94;
        f.swayPhase += f.swayFreq * dt;
        f.x += (Math.sin(f.swayPhase) * f.swayAmp + f.wakeVx) * dt;
        f.y += (f.vy + f.wakeVy) * dt;

        if (f.x < -12) f.x = vw + 12;
        if (f.x > vw + 12) f.x = -12;

        // Check landing on a visible card's top edge
        let landed = false;
        if (f.y > 0 && f.y < vh) {
          for (let c = 0; c < visibleCards.length; c++) {
            const { card, rect, clip } = visibleCards[c];
            if (f.x < rect.left + 2 || f.x > rect.right - 2) continue;
            if (f.x < clip.left || f.x > clip.right) continue;

            const surfaceY = getCornerSurfaceY(f.x, rect, card.radiusTL, card.radiusTR);
            if (surfaceY < clip.top || surfaceY > clip.bottom) continue;

            if (prevY <= surfaceY + 3 && f.y >= surfaceY - 1) {
              const binIdx = Math.min(
                card.bins.length - 1,
                Math.max(0, Math.floor((f.x - rect.left) / BIN_SIZE)),
              );
              const gain = f.size * 0.34;
              if (card.bins[binIdx] < card.maxBins[binIdx]) {
                card.bins[binIdx] = Math.min(card.maxBins[binIdx], card.bins[binIdx] + gain);
                if (binIdx > 0) {
                  card.bins[binIdx - 1] = Math.min(card.maxBins[binIdx - 1], card.bins[binIdx - 1] + gain * 0.35);
                }
                if (binIdx + 1 < card.bins.length) {
                  card.bins[binIdx + 1] = Math.min(card.maxBins[binIdx + 1], card.bins[binIdx + 1] + gain * 0.35);
                }
                // Lightly dust upper side edges when flakes land near corners
                if (binIdx <= 2 && card.leftEdge[0] < card.leftEdgeMax[0]) {
                  for (let k = 0; k < card.leftEdge.length; k++) {
                    card.leftEdge[k] = Math.min(card.leftEdgeMax[k], card.leftEdge[k] + gain * 0.12);
                  }
                } else if (binIdx >= card.bins.length - 3 && card.rightEdge[0] < card.rightEdgeMax[0]) {
                  for (let k = 0; k < card.rightEdge.length; k++) {
                    card.rightEdge[k] = Math.min(card.rightEdgeMax[k], card.rightEdge[k] + gain * 0.12);
                  }
                }
                landed = true;
              } else if (Math.random() < 0.35) {
                landed = true;
              }
              break;
            }
          }
        }

        if (landed || f.y > vh + 12) {
          flakes[i] = createFlake(vw, vh, false);
          continue;
        }

        ctx.fillStyle = `rgba(${flakeColor}, ${f.opacity})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & draw brushed-off scatter particles
      const scatterColor = isDark ? "244, 249, 255" : "255, 255, 255";
      for (let i = scatter.length - 1; i >= 0; i--) {
        const p = scatter[i];
        p.life -= dt;
        if (p.life <= 0) {
          scatter.splice(i, 1);
          continue;
        }
        p.vy += 260 * dt; // gravity
        p.vx *= 0.96;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const alpha = p.opacity * (p.life / p.maxLife);
        if (!isDark) {
          ctx.fillStyle = `rgba(120, 168, 208, ${alpha * 0.45})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${scatterColor}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(frame);
    }

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (scanTimer !== null) window.clearTimeout(scanTimer);
      observer.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 print:hidden"
    />
  );
}
