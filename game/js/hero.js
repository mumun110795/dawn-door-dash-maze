// The runner: a big, readable dawn courier with a brass lantern satchel.
function drawHero(ctx, px, py, size, facing, t) {
  const bob = Math.sin(t * 9) * size * 0.05;
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.scale(facing, 1);
  // shadow
  ctx.fillStyle = "rgba(23,58,77,.28)";
  ctx.beginPath(); ctx.ellipse(0, size * 0.52, size * 0.42, size * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  // cloak
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.moveTo(-size * 0.34, size * 0.5);
  ctx.quadraticCurveTo(-size * 0.5, -size * 0.1, -size * 0.12, -size * 0.42);
  ctx.lineTo(size * 0.3, -size * 0.42);
  ctx.quadraticCurveTo(size * 0.52, size * 0.05, size * 0.36, size * 0.5);
  ctx.quadraticCurveTo(0, size * 0.34, -size * 0.34, size * 0.5);
  ctx.fill();
  ctx.strokeStyle = "#8c2f12"; ctx.lineWidth = 2; ctx.stroke();
  // satchel with beacon key
  ctx.fillStyle = "#f2b134";
  ctx.fillRect(size * 0.08, size * 0.02, size * 0.34, size * 0.3);
  ctx.strokeStyle = "#8a5a12"; ctx.strokeRect(size * 0.08, size * 0.02, size * 0.34, size * 0.3);
  // head + dawn hood
  ctx.fillStyle = "#ffd9a8";
  ctx.beginPath(); ctx.arc(0, -size * 0.52, size * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#173a4d";
  ctx.beginPath(); ctx.arc(0, -size * 0.62, size * 0.34, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-size * 0.34, -size * 0.66, size * 0.68, size * 0.1);
  // eye + scarf
  ctx.fillStyle = "#173a4d";
  ctx.beginPath(); ctx.arc(size * 0.12, -size * 0.52, size * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2a9d8f";
  ctx.fillRect(-size * 0.3, -size * 0.34, size * 0.62, size * 0.14);
  // lantern glow in hand
  const glow = ctx.createRadialGradient(size * 0.48, size * 0.1, 2, size * 0.48, size * 0.1, size * 0.75);
  glow.addColorStop(0, "rgba(255,214,110,.85)");
  glow.addColorStop(1, "rgba(255,214,110,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(size * 0.48, size * 0.1, size * 0.75, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.fillRect(size * 0.4, -size * 0.02, size * 0.16, size * 0.24);
  ctx.strokeStyle = "#8a5a12"; ctx.strokeRect(size * 0.4, -size * 0.02, size * 0.16, size * 0.24);
  ctx.restore();
}

function drawRival(ctx, px, py, size, t) {
  // Keeper Mira, the rival racer: teal coat, silver braid, red beacon flag.
  ctx.save();
  ctx.translate(px, py + Math.sin(t * 8 + 2) * size * 0.04);
  // pulsing danger ring: Mira is the named jeopardy, readable at thumbnail size
  ctx.strokeStyle = "rgba(217,4,41,.85)"; ctx.lineWidth = size * 0.07;
  ctx.beginPath(); ctx.arc(0, 0, size * (0.78 + Math.sin(t * 6) * 0.05), 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(217,4,41,.35)"; ctx.lineWidth = size * 0.05;
  ctx.beginPath(); ctx.arc(0, 0, size * 0.95, 0, Math.PI * 2); ctx.stroke();
  // speed lines trailing behind her
  ctx.strokeStyle = "rgba(20,102,107,.75)"; ctx.lineWidth = size * 0.06; ctx.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, i * size * 0.28);
    ctx.lineTo(-size * (1.05 + (i === 0 ? 0.25 : 0)), i * size * 0.28);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(23,58,77,.28)";
  ctx.beginPath(); ctx.ellipse(0, size * 0.52, size * 0.4, size * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#14666b";
  ctx.beginPath();
  ctx.moveTo(-size * 0.32, size * 0.5);
  ctx.quadraticCurveTo(-size * 0.46, -size * 0.15, 0, -size * 0.44);
  ctx.quadraticCurveTo(size * 0.46, -size * 0.15, size * 0.32, size * 0.5);
  ctx.quadraticCurveTo(0, size * 0.36, -size * 0.32, size * 0.5);
  ctx.fill();
  ctx.strokeStyle = "#0b3d40"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#f6c79b";
  ctx.beginPath(); ctx.arc(0, -size * 0.54, size * 0.29, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8e4da";
  ctx.beginPath(); ctx.arc(-size * 0.05, -size * 0.68, size * 0.3, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-size * 0.42, -size * 0.62, size * 0.14, size * 0.62);
  ctx.fillStyle = "#173a4d";
  ctx.beginPath(); ctx.arc(size * 0.1, -size * 0.54, size * 0.045, 0, Math.PI * 2); ctx.fill();
  // flag pole
  ctx.strokeStyle = "#5b3a17"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(size * 0.36, size * 0.42); ctx.lineTo(size * 0.36, -size * 0.78); ctx.stroke();
  ctx.fillStyle = "#d90429";
  ctx.beginPath();
  ctx.moveTo(size * 0.36, -size * 0.78);
  ctx.lineTo(size * 1.05, -size * 0.6);
  ctx.lineTo(size * 0.36, -size * 0.48);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
