// Dense four-sided HUD: every element is priced, counted or named.
const INK = "#173a4d";
const PAPER = "#fff6dd";
const GOLD = "#f2b134";
const WATER = "#1d7fa8";
const CORAL = "#e4572e";
const TEAL = "#14666b";

function panel(ctx, x, y, w, h, fill = PAPER) {
  ctx.save();
  ctx.fillStyle = "rgba(23,58,77,.18)";
  roundRect(ctx, x + 3, y + 4, w, h, 12); ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "#b98a3e"; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size = 15, color = INK, align = "left", weight = "700") {
  ctx.save();
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
  ctx.restore();
}

function bar(ctx, x, y, w, h, fraction, fill, track = "#e7d7b4") {
  ctx.save();
  ctx.fillStyle = track; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fill;
  if (fraction > 0) { roundRect(ctx, x, y, Math.max(h, w * Math.min(1, fraction)), h, h / 2); ctx.fill(); }
  ctx.strokeStyle = "rgba(23,58,77,.45)"; ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
  ctx.restore();
}

function tag(ctx, value, x, y, fill = INK, color = "#fff6dd", size = 12) {
  ctx.save();
  ctx.font = `700 ${size}px Georgia, serif`;
  const w = ctx.measureText(value).width + 16;
  ctx.fillStyle = fill;
  roundRect(ctx, x - w / 2, y - 11, w, 22, 11); ctx.fill();
  ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(value, x, y + 1);
  ctx.restore();
  return w;
}
