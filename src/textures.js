import * as THREE from 'three';

function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1, maxAniso = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodTexture(maxAniso = 4) {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#5c4132';
    ctx.fillRect(0, 0, s, s);
    const planks = 8;
    const h = s / planks;
    for (let i = 0; i < planks; i++) {
      const shade = i % 2 === 0 ? '#674938' : '#563c2e';
      ctx.fillStyle = shade;
      ctx.fillRect(0, i * h + 2, s, h - 4);
      ctx.fillStyle = 'rgba(255,220,190,0.06)';
      for (let g = 0; g < 14; g++) {
        const y = i * h + 6 + (g * (h - 10)) / 14;
        ctx.fillRect(0, y, s, 1.2);
      }
      ctx.fillStyle = '#2d1c14';
      ctx.fillRect(0, i * h, s, 2);
      const joint = ((i * 173) % (s - 60)) + 30;
      ctx.fillRect(joint, i * h, 2, h);
    }
  }, 7, 7, maxAniso);
}

export function createRugTexture(maxAniso = 4) {
  return makeCanvasTexture(512, (ctx, s) => {
    const cx = s / 2;
    ctx.fillStyle = '#3c2e5e';
    ctx.fillRect(0, 0, s, s);
    const rings = [
      { r: 245, color: '#8f6bc7' },
      { r: 222, color: '#47366f' },
      { r: 196, color: '#d7aaff' },
      { r: 184, color: '#392a5c' },
      { r: 120, color: '#584287' },
      { r: 72, color: '#e6c3ff' },
      { r: 58, color: '#46336e' }
    ];
    for (const ring of rings) {
      ctx.beginPath();
      ctx.arc(cx, cx, ring.r, 0, Math.PI * 2);
      ctx.fillStyle = ring.color;
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 85, cx + Math.sin(ang) * 85);
      ctx.lineTo(cx + Math.cos(ang) * 165, cx + Math.sin(ang) * 165);
      ctx.stroke();
    }
  }, 1, 1, maxAniso);
}

export function createStonePlazaTexture(maxAniso = 4) {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#2c2944';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 8;
    const w = s / cols;
    const h = s / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (w * 0.5);
      for (let c = -1; c <= cols; c++) {
        const tone = ((r * 7 + c * 13) % 3);
        ctx.fillStyle = tone === 0 ? '#3e3a5c' : tone === 1 ? '#363252' : '#454066';
        ctx.fillRect(c * w + offset + 3, r * h + 3, w - 6, h - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(c * w + offset + 4, r * h + 4, w - 8, 3);
      }
    }
  }, 18, 18, maxAniso);
}

export function createMeadowTexture(maxAniso = 4) {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#255246';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const x = (i * 97) % s;
      const y = (i * 53) % s;
      ctx.fillStyle = i % 3 === 0 ? '#2f6856' : i % 3 === 1 ? '#1e443a' : '#3d7c65';
      ctx.fillRect(x, y, 6, 12);
    }
  }, 24, 24, maxAniso);
}

export function createMarbleTexture(maxAniso = 4) {
  return makeCanvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#201e38';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(195,180,255,0.16)';
    ctx.lineWidth = 2;
    const step = s / 4;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(s, i * step);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,220,160,0.12)';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.32, 0, Math.PI * 2);
    ctx.stroke();
  }, 10, 10, maxAniso);
}

export function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(6,4,16,0.62)');
  grad.addColorStop(0.55, 'rgba(6,4,16,0.28)');
  grad.addColorStop(1, 'rgba(6,4,16,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
