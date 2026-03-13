// // propDrawers.js
// // ─────────────────────────────────────────────────────────────────────────────
// // BAND GEOMETRY TRUTH:
// //
// //   Band anchored on eye midpoint. Width derived from inter-eye distance so
// //   it always scales with the actual visible head width in frame.
// //
// //   lx = cx - eyeSpan * 1.10   ← ends just outside the eyes, not the face box
// //   rx = cx + eyeSpan * 1.10
// //
// //   This is the KEY FIX: using eyeSpan (distance between eye centers) rather
// //   than face.w ensures the band never extends past the head, because
// //   eyeSpan is naturally proportional to head width as seen by the camera.
// //
// //   endY  = eyeY - face.h * 0.22   (temple / just above brow)
// //   ctrlY = eyeY - face.h * 0.62   (control pt — peak lands at hairline)
// //   peak  ≈ eyeY - face.h * 0.52   (hairline / crown)
// // ─────────────────────────────────────────────────────────────────────────────

// function avgPts(pts) {
//   return {
//     x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
//     y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
//   };
// }

// // Cubic bezier point — must match control coefficients in drawHeadband
// function cbz(b, t) {
//   const lc1x = b.lx + (b.cx - b.lx) * 0.38;
//   const lc2x = b.rx - (b.rx - b.cx) * 0.38;
//   const m = 1 - t;
//   return {
//     x: m*m*m*b.lx + 3*m*m*t*lc1x   + 3*m*t*t*lc2x   + t*t*t*b.rx,
//     y: m*m*m*b.ay  + 3*m*m*t*b.ctrlY + 3*m*t*t*b.ctrlY + t*t*t*b.ay,
//   };
// }

// // ── Band geometry ─────────────────────────────────────────────────────────────
// function B(face, lm) {
//   let cx, eyeY, eyeSpan;

//   if (lm) {
//     const le  = lm.getLeftEye();
//     const re  = lm.getRightEye();
//     const leC = avgPts(le);
//     const reC = avgPts(re);
//     eyeY     = (leC.y + reC.y) / 2;
//     cx       = (leC.x + reC.x) / 2;
//     // Eye span = distance between the two eye centers
//     eyeSpan  = Math.abs(reC.x - leC.x);
//   } else {
//     cx       = face.x + face.w * 0.50;
//     eyeY     = face.y + face.h * 0.38;
//     eyeSpan  = face.w * 0.36; // fallback approximation
//   }

//   // Band ends sit 1.10× half-eye-span from centre each side
//   // This keeps them snug inside the head — no overflow past the ears
//   const halfW = eyeSpan * 1.10;
//   const lx    = cx - halfW;
//   const rx    = cx + halfW;

//   // Ends drop to temple level; control point lifts to push peak to hairline
//   const endY  = eyeY - face.h * 0.22;  // temple
//   const ctrlY = eyeY - face.h * 0.62;  // → peak ≈ eyeY - 0.52h

//   return { lx, rx, ay: endY, cx, ctrlY };
// }

// // ── Headband with shadow + highlight ─────────────────────────────────────────
// function drawHeadband(ctx, face, lm, color, lw) {
//   const b = B(face, lm);

//   function arc(yOff, strokeCol, width) {
//     ctx.strokeStyle = strokeCol;
//     ctx.lineWidth   = width;
//     ctx.lineCap     = "round";
//     ctx.beginPath();
//     ctx.moveTo(b.lx, b.ay + yOff);
//     ctx.bezierCurveTo(
//       b.lx + (b.cx - b.lx) * 0.38, b.ctrlY + yOff,
//       b.rx - (b.rx - b.cx) * 0.38, b.ctrlY + yOff,
//       b.rx, b.ay + yOff
//     );
//     ctx.stroke();
//   }

//   arc(lw * 0.6,  "rgba(0,0,0,0.25)",       lw * 1.35);  // shadow
//   arc(0,          color,                    lw);          // main band
//   arc(-lw * 0.3, "rgba(255,255,255,0.32)", lw * 0.30);   // highlight

//   return b;
// }

// // ── MINNIE BOW ────────────────────────────────────────────────────────────────
// function drawMinnieBow(ctx, face, lm) {
//   const b    = B(face, lm);
//   const earR = face.w * 0.120;
//   ctx.save();

//   const le = cbz(b, 0.14);
//   const re = cbz(b, 0.86);
//   ctx.fillStyle = "#1a1412";
//   ctx.beginPath(); ctx.arc(le.x, le.y - earR * 0.35, earR, 0, Math.PI * 2); ctx.fill();
//   ctx.beginPath(); ctx.arc(re.x, re.y - earR * 0.35, earR, 0, Math.PI * 2); ctx.fill();

//   drawHeadband(ctx, face, lm, "#1a1412", face.w * 0.024);

//   const top = cbz(b, 0.5);
//   const bx = top.x, by = top.y, bw = face.w * 0.20, bh = face.h * 0.09;
//   function lobe(f) {
//     ctx.fillStyle = "#e8152a"; ctx.beginPath(); ctx.moveTo(bx, by);
//     ctx.bezierCurveTo(bx + f*bw, by - bh*1.0, bx + f*bw*1.1, by + bh*0.6, bx, by); ctx.fill();
//     ctx.strokeStyle = "#880010"; ctx.lineWidth = face.w * 0.009;
//     ctx.beginPath(); ctx.moveTo(bx, by);
//     ctx.bezierCurveTo(bx + f*bw, by - bh*1.0, bx + f*bw*1.1, by + bh*0.6, bx, by); ctx.stroke();
//     [{ dx: f*bw*0.52, dy: -bh*0.48 }, { dx: f*bw*0.28, dy: -bh*0.12 },
//      { dx: f*bw*0.70, dy: -bh*0.14 }, { dx: f*bw*0.46, dy:  bh*0.18 }]
//     .forEach(({ dx, dy }) => {
//       ctx.fillStyle = "rgba(255,255,255,0.88)";
//       ctx.beginPath(); ctx.arc(bx + dx, by + dy, face.w * 0.015, 0, Math.PI * 2); ctx.fill();
//     });
//   }
//   lobe(-1); lobe(1);
//   ctx.fillStyle = "#aa0014"; ctx.beginPath();
//   ctx.ellipse(bx, by, face.w * 0.036, face.h * 0.028, 0, 0, Math.PI * 2); ctx.fill();
//   ctx.restore();
// }

// // ── PASTEL BOW ────────────────────────────────────────────────────────────────
// function drawPastelBow(ctx, face, lm) {
//   ctx.save();
//   const b   = drawHeadband(ctx, face, lm, "#e098b8", face.w * 0.026);
//   const top = cbz(b, 0.5);
//   const bx = top.x, by = top.y, bw = face.w * 0.20, bh = face.h * 0.09;
//   function lobe(f) {
//     ctx.fillStyle = "#f8c2d8"; ctx.beginPath(); ctx.moveTo(bx, by);
//     ctx.bezierCurveTo(bx + f*bw*0.20, by - bh*0.98, bx + f*bw*0.98, by - bh*0.48, bx + f*bw, by + bh*0.11);
//     ctx.bezierCurveTo(bx + f*bw*0.68, by + bh*0.72, bx + f*bw*0.11, by + bh*0.24, bx, by); ctx.fill();
//     ctx.strokeStyle = "#cc70a0"; ctx.lineWidth = face.w * 0.009;
//     ctx.beginPath(); ctx.moveTo(bx, by);
//     ctx.bezierCurveTo(bx + f*bw*0.20, by - bh*0.98, bx + f*bw*0.98, by - bh*0.48, bx + f*bw, by + bh*0.11);
//     ctx.bezierCurveTo(bx + f*bw*0.68, by + bh*0.72, bx + f*bw*0.11, by + bh*0.24, bx, by); ctx.stroke();
//   }
//   lobe(-1); lobe(1);
//   ctx.fillStyle = "#e07aaa"; ctx.beginPath();
//   ctx.ellipse(bx, by, face.w * 0.038, face.h * 0.030, 0, 0, Math.PI * 2); ctx.fill();
//   ctx.strokeStyle = "#be5890"; ctx.lineWidth = face.w * 0.008; ctx.stroke();
//   ctx.restore();
// }

// // ── POLKA DOT BOW ─────────────────────────────────────────────────────────────
// function drawPolkaDotBow(ctx, face, lm) {
//   ctx.save();
//   const b   = drawHeadband(ctx, face, lm, "#cc2858", face.w * 0.024);
//   const top = cbz(b, 0.5);
//   const bx = top.x, by = top.y, bw = face.w * 0.20, bh = face.h * 0.09;
//   function lobe(f) {
//     ctx.fillStyle = "#e02858"; ctx.beginPath(); ctx.moveTo(bx, by);
//     ctx.bezierCurveTo(bx + f*bw*0.13, by - bh*0.88, bx + f*bw*0.88, by - bh*0.32, bx + f*bw*0.84, by + bh*0.13);
//     ctx.bezierCurveTo(bx + f*bw*0.58, by + bh*0.65, bx + f*bw*0.05, by + bh*0.17, bx, by); ctx.fill();
//     ctx.strokeStyle = "#980030"; ctx.lineWidth = face.w * 0.008;
//     ctx.beginPath(); ctx.moveTo(bx, by);
//     ctx.bezierCurveTo(bx + f*bw*0.13, by - bh*0.88, bx + f*bw*0.88, by - bh*0.32, bx + f*bw*0.84, by + bh*0.13);
//     ctx.bezierCurveTo(bx + f*bw*0.58, by + bh*0.65, bx + f*bw*0.05, by + bh*0.17, bx, by); ctx.stroke();
//   }
//   lobe(-1); lobe(1);
//   [{ dx: -bw*0.50, dy: -bh*0.16 }, { dx: -bw*0.20, dy: bh*0.06 },
//    { dx:  bw*0.50, dy: -bh*0.16 }, { dx:  bw*0.20, dy: bh*0.06 }]
//   .forEach(({ dx, dy }) => {
//     ctx.fillStyle = "#fff"; ctx.beginPath();
//     ctx.arc(bx + dx, by + dy, face.w * 0.015, 0, Math.PI * 2); ctx.fill();
//   });
//   ctx.fillStyle = "#b80038"; ctx.beginPath();
//   ctx.ellipse(bx, by, face.w * 0.036, face.h * 0.028, 0, 0, Math.PI * 2); ctx.fill();
//   ctx.restore();
// }

// // ── BEAR EARS — fluffy pom-pom style ─────────────────────────────────────────
// function drawBearEars(ctx, face, lm) {
//   const b    = B(face, lm);
//   const earR = face.w * 0.130;
//   ctx.save();

//   const lPt = cbz(b, 0.12);
//   const rPt = cbz(b, 0.88);

//   [lPt, rPt].forEach(({ x, y }) => {
//     const ex = x, ey = y - earR * 0.50;

//     ctx.fillStyle = "rgba(80,50,20,0.22)";
//     ctx.beginPath(); ctx.arc(ex + earR * 0.08, ey + earR * 0.10, earR, 0, Math.PI * 2); ctx.fill();

//     ctx.fillStyle = "#c5a070";
//     ctx.beginPath(); ctx.arc(ex, ey, earR, 0, Math.PI * 2); ctx.fill();

//     [{ r: 0.88, col: "#d4b080" }, { r: 0.75, col: "#dfc090" },
//      { r: 0.62, col: "#e8cfa0" }, { r: 0.50, col: "#f0dab0" }]
//     .forEach(({ r, col }) => {
//       ctx.fillStyle = col;
//       ctx.beginPath(); ctx.arc(ex, ey, earR * r, 0, Math.PI * 2); ctx.fill();
//     });

//     for (let i = 0; i < 5; i++) {
//       ctx.strokeStyle = `rgba(175,130,75,${0.18 + i * 0.03})`;
//       ctx.lineWidth   = earR * 0.10;
//       ctx.beginPath(); ctx.arc(ex, ey, earR * (0.85 - i * 0.15), 0, Math.PI * 2); ctx.stroke();
//     }

//     for (let a = 0; a < Math.PI * 2; a += Math.PI / 7) {
//       ctx.fillStyle = "rgba(210,165,100,0.55)";
//       ctx.beginPath();
//       ctx.arc(ex + Math.cos(a) * earR * 0.80, ey + Math.sin(a) * earR * 0.80, earR * 0.15, 0, Math.PI * 2);
//       ctx.fill();
//     }

//     ctx.fillStyle = "#f8e8c8";
//     ctx.beginPath(); ctx.arc(ex, ey, earR * 0.30, 0, Math.PI * 2); ctx.fill();

//     ctx.fillStyle = "rgba(255,248,228,0.55)";
//     ctx.beginPath();
//     ctx.ellipse(ex - earR * 0.20, ey - earR * 0.24, earR * 0.26, earR * 0.17, -0.55, 0, Math.PI * 2);
//     ctx.fill();
//   });

//   drawHeadband(ctx, face, lm, "#9a7040", face.w * 0.017);
//   ctx.restore();
// }

// // ── FLUFFY BUNNY EARS ─────────────────────────────────────────────────────────
// function drawBunnyEars(ctx, face, lm) {
//   const b    = B(face, lm);
//   const earW = face.w * 0.085;
//   const earH = face.h * 0.48;
//   ctx.save();

//   const lBase = cbz(b, 0.22);
//   const rBase = cbz(b, 0.78);

//   [{ pt: lBase, tilt: -0.06 }, { pt: rBase, tilt: 0.06 }].forEach(({ pt, tilt }) => {
//     ctx.save();
//     ctx.translate(pt.x, pt.y);
//     ctx.rotate(tilt);
//     const col = "#ede6df";
//     [{ dy: 0, rr: earW }, { dy: -earH*0.10, rr: earW*0.92 }, { dy: -earH*0.20, rr: earW*0.83 },
//      { dy: -earH*0.30, rr: earW*0.73 }, { dy: -earH*0.39, rr: earW*0.62 }, { dy: -earH*0.47, rr: earW*0.50 },
//      { dy: -earH*0.55, rr: earW*0.38 }, { dy: -earH*0.62, rr: earW*0.27 }, { dy: -earH*0.68, rr: earW*0.17 }]
//     .forEach(({ dy, rr }) => {
//       for (const dx of [-rr*0.45, 0, rr*0.45]) {
//         ctx.fillStyle = col;
//         ctx.beginPath(); ctx.arc(dx, dy, rr * (dx === 0 ? 1.0 : 0.64), 0, Math.PI * 2); ctx.fill();
//       }
//     });
//     [{ dy: earH*0.07, rr: earW*0.35 }, { dy: -earH*0.03, rr: earW*0.29 },
//      { dy: -earH*0.13, rr: earW*0.22 }, { dy: -earH*0.23, rr: earW*0.15 },
//      { dy: -earH*0.32, rr: earW*0.09 }, { dy: -earH*0.39, rr: earW*0.05 }]
//     .forEach(({ dy, rr }) => {
//       ctx.fillStyle = "#f0a8bf";
//       ctx.beginPath(); ctx.arc(0, dy, rr, 0, Math.PI * 2); ctx.fill();
//     });
//     ctx.fillStyle = "rgba(255,255,255,0.48)";
//     ctx.beginPath();
//     ctx.ellipse(-earW*0.15, -earH*0.15, earW*0.12, earH*0.06, -0.18, 0, Math.PI * 2);
//     ctx.fill();
//     ctx.restore();
//   });

//   drawHeadband(ctx, face, lm, "#cec0b8", face.w * 0.020);
//   ctx.restore();
// }

// // ── FLUFFY CAT EARS ───────────────────────────────────────────────────────────
// function drawFluffyCatEars(ctx, face, lm) {
//   const b    = B(face, lm);
//   const earR = face.w * 0.115;
//   ctx.save();

//   const lBase = cbz(b, 0.16);
//   const rBase = cbz(b, 0.84);

//   [{ pt: lBase, tilt: -0.12 }, { pt: rBase, tilt: 0.12 }].forEach(({ pt, tilt }) => {
//     ctx.save();
//     ctx.translate(pt.x, pt.y - earR * 0.45);
//     ctx.rotate(tilt);

//     ctx.fillStyle = "#c4a070";
//     ctx.beginPath(); ctx.moveTo(0, -earR * 1.45);
//     ctx.bezierCurveTo(-earR*0.52, -earR*0.65, -earR*0.82, earR*0.28, 0, earR*0.40);
//     ctx.bezierCurveTo( earR*0.82,  earR*0.28,  earR*0.52, -earR*0.65, 0, -earR*1.45);
//     ctx.fill();

//     [{ dx: -earR*0.15, dy: -earR*0.20, r: earR*0.09 },
//      { dx:  earR*0.12, dy: -earR*0.42, r: earR*0.07 },
//      { dx:  0,         dy:  earR*0.02, r: earR*0.08 }]
//     .forEach(({ dx, dy, r }) => {
//       ctx.fillStyle = "#7a4e14";
//       ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
//     });

//     [-earR*0.38, -earR*0.13, 0, earR*0.13, earR*0.38].forEach((dx, i) => {
//       ctx.fillStyle = "#d8b880";
//       ctx.beginPath(); ctx.arc(dx, earR * 0.14, i === 2 ? earR * 0.26 : earR * 0.18, 0, Math.PI * 2); ctx.fill();
//     });

//     ctx.fillStyle = "#f0a8bf";
//     ctx.beginPath(); ctx.moveTo(0, -earR * 0.98);
//     ctx.bezierCurveTo(-earR*0.24, -earR*0.40, -earR*0.32, earR*0.05, 0, earR*0.13);
//     ctx.bezierCurveTo( earR*0.32,  earR*0.05,  earR*0.24, -earR*0.40, 0, -earR*0.98);
//     ctx.fill();
//     ctx.restore();
//   });

//   drawHeadband(ctx, face, lm, "#b08840", face.w * 0.016);
//   ctx.restore();
// }

// // ── GLASSES — eye-landmark anchored ──────────────────────────────────────────
// function eyeMetrics(face, lm) {
//   if (lm) {
//     const le = lm.getLeftEye(), re = lm.getRightEye();
//     const leC = avgPts(le), reC = avgPts(re);
//     const ew = (Math.abs(le[3].x - le[0].x) + Math.abs(re[3].x - re[0].x)) / 2;
//     return { lx: leC.x, rx: reC.x, ey: (leC.y + reC.y) / 2, rw: ew * 1.10, rh: ew * 0.76 };
//   }
//   const ew = face.w * 0.13;
//   return { lx: face.x+face.w*0.34, rx: face.x+face.w*0.66, ey: face.y+face.h*0.40, rw: ew*1.10, rh: ew*0.76 };
// }

// function drawRedGlasses(ctx, face, lm) {
//   const { lx, rx, ey, rw, rh } = eyeMetrics(face, lm); ctx.save();
//   const col = "#cc1020", lw = face.w * 0.020;
//   ctx.fillStyle = "rgba(180,40,40,0.07)";
//   ctx.beginPath(); ctx.ellipse(lx, ey, rw, rh, 0, 0, Math.PI*2); ctx.fill();
//   ctx.beginPath(); ctx.ellipse(rx, ey, rw, rh, 0, 0, Math.PI*2); ctx.fill();
//   ctx.strokeStyle = col; ctx.lineWidth = lw;
//   ctx.beginPath(); ctx.ellipse(lx, ey, rw, rh, 0, 0, Math.PI*2); ctx.stroke();
//   ctx.beginPath(); ctx.ellipse(rx, ey, rw, rh, 0, 0, Math.PI*2); ctx.stroke();
//   ctx.lineWidth = lw * 0.68;
//   ctx.beginPath(); ctx.moveTo(lx+rw, ey-rh*0.04); ctx.bezierCurveTo(lx+rw+face.w*0.022, ey-rh*0.40, rx-rw-face.w*0.022, ey-rh*0.40, rx-rw, ey-rh*0.04); ctx.stroke();
//   ctx.beginPath(); ctx.moveTo(lx-rw, ey-rh*0.06); ctx.lineTo(face.x-face.w*0.05, ey-rh*0.24); ctx.stroke();
//   ctx.beginPath(); ctx.moveTo(rx+rw, ey-rh*0.06); ctx.lineTo(face.x+face.w*1.05, ey-rh*0.24); ctx.stroke();
//   ctx.fillStyle = "rgba(255,255,255,0.36)";
//   ctx.beginPath(); ctx.ellipse(lx-rw*0.24, ey-rh*0.26, rw*0.18, rh*0.12, -0.36, 0, Math.PI*2); ctx.fill();
//   ctx.beginPath(); ctx.ellipse(rx-rw*0.24, ey-rh*0.26, rw*0.18, rh*0.12, -0.36, 0, Math.PI*2); ctx.fill();
//   ctx.restore();
// }

// function drawBlackGlasses(ctx, face, lm) {
//   const { lx, rx, ey, rw, rh } = eyeMetrics(face, lm); ctx.save();
//   const col = "#18120e", lw = face.w * 0.020;
//   ctx.fillStyle = "rgba(10,10,20,0.09)";
//   ctx.beginPath(); ctx.ellipse(lx, ey, rw, rh*0.84, 0, 0, Math.PI*2); ctx.fill();
//   ctx.beginPath(); ctx.ellipse(rx, ey, rw, rh*0.84, 0, 0, Math.PI*2); ctx.fill();
//   ctx.strokeStyle = col; ctx.lineWidth = lw;
//   ctx.beginPath(); ctx.ellipse(lx, ey, rw, rh*0.84, 0, 0, Math.PI*2); ctx.stroke();
//   ctx.beginPath(); ctx.ellipse(rx, ey, rw, rh*0.84, 0, 0, Math.PI*2); ctx.stroke();
//   ctx.lineWidth = lw * 0.66;
//   ctx.beginPath(); ctx.moveTo(lx+rw, ey-rh*0.07); ctx.bezierCurveTo(lx+rw+face.w*0.020, ey-rh*0.38, rx-rw-face.w*0.020, ey-rh*0.38, rx-rw, ey-rh*0.07); ctx.stroke();
//   ctx.beginPath(); ctx.moveTo(lx-rw, ey-rh*0.05); ctx.lineTo(face.x-face.w*0.04, ey-rh*0.20); ctx.stroke();
//   ctx.beginPath(); ctx.moveTo(rx+rw, ey-rh*0.05); ctx.lineTo(face.x+face.w*1.04, ey-rh*0.20); ctx.stroke();
//   ctx.fillStyle = "rgba(255,255,255,0.30)";
//   ctx.beginPath(); ctx.ellipse(lx-rw*0.22, ey-rh*0.24, rw*0.17, rh*0.10, -0.36, 0, Math.PI*2); ctx.fill();
//   ctx.beginPath(); ctx.ellipse(rx-rw*0.22, ey-rh*0.24, rw*0.17, rh*0.10, -0.36, 0, Math.PI*2); ctx.fill();
//   ctx.restore();
// }

// function drawGoldCatEye(ctx, face, lm) {
//   const { lx, rx, ey, rw, rh } = eyeMetrics(face, lm); ctx.save();
//   const col = "#c8a020", lw = face.w * 0.016, flick = rh * 0.50;
//   function catPath(cx2) {
//     ctx.beginPath();
//     ctx.moveTo(cx2-rw, ey+rh*0.24);
//     ctx.bezierCurveTo(cx2-rw*1.05, ey-rh*0.40, cx2-rw*0.14, ey-rh*0.92, cx2+rw*0.50, ey-rh-flick);
//     ctx.bezierCurveTo(cx2+rw*0.90, ey-rh*1.05, cx2+rw, ey-rh*0.05, cx2+rw*0.88, ey+rh*0.28);
//     ctx.bezierCurveTo(cx2+rw*0.34, ey+rh*0.62, cx2-rw*0.34, ey+rh*0.62, cx2-rw, ey+rh*0.24);
//     ctx.closePath();
//   }
//   ctx.fillStyle = "rgba(200,180,60,0.09)"; catPath(lx); ctx.fill(); catPath(rx); ctx.fill();
//   ctx.strokeStyle = col; ctx.lineWidth = lw; catPath(lx); ctx.stroke(); catPath(rx); ctx.stroke();
//   ctx.lineWidth = lw * 0.70;
//   ctx.beginPath(); ctx.moveTo(lx+rw*0.86, ey+rh*0.05); ctx.bezierCurveTo(lx+rw+face.w*0.010, ey-rh*0.28, rx-rw-face.w*0.010, ey-rh*0.28, rx-rw*0.86, ey+rh*0.05); ctx.stroke();
//   ctx.beginPath(); ctx.moveTo(lx-rw, ey+rh*0.24); ctx.lineTo(face.x-face.w*0.05, ey+rh*0.14); ctx.stroke();
//   ctx.beginPath(); ctx.moveTo(rx+rw*0.88, ey+rh*0.28); ctx.lineTo(face.x+face.w*1.05, ey+rh*0.14); ctx.stroke();
//   ctx.fillStyle = "rgba(255,245,160,0.40)";
//   ctx.beginPath(); ctx.ellipse(lx-rw*0.18, ey-rh*0.22, rw*0.15, rh*0.10, -0.30, 0, Math.PI*2); ctx.fill();
//   ctx.beginPath(); ctx.ellipse(rx-rw*0.18, ey-rh*0.22, rw*0.15, rh*0.10, -0.30, 0, Math.PI*2); ctx.fill();
//   ctx.restore();
// }

// function drawPastelGlasses(ctx, face, lm) {
//   const { lx, rx, ey, rw, rh } = eyeMetrics(face, lm); ctx.save();
//   const lw = face.w * 0.018;
//   ctx.fillStyle = "rgba(120,190,240,0.26)";
//   ctx.beginPath(); ctx.ellipse(lx, ey, rw, rh, 0, 0, Math.PI*2); ctx.fill();
//   ctx.beginPath(); ctx.ellipse(rx, ey, rw, rh, 0, 0, Math.PI*2); ctx.fill();
//   ctx.strokeStyle = "#5888c0"; ctx.lineWidth = lw;
//   ctx.beginPath(); ctx.ellipse(lx, ey, rw, rh, 0, 0, Math.PI*2); ctx.stroke();
//   ctx.beginPath(); ctx.ellipse(rx, ey, rw, rh, 0, 0, Math.PI*2); ctx.stroke();
//   ctx.lineWidth = lw * 0.68;
//   ctx.beginPath(); ctx.moveTo(lx+rw, ey-rh*0.04); ctx.bezierCurveTo(lx+rw+face.w*0.020, ey-rh*0.36, rx-rw-face.w*0.020, ey-rh*0.36, rx-rw, ey-rh*0.04); ctx.stroke();
//   ctx.beginPath(); ctx.moveTo(lx-rw, ey-rh*0.04); ctx.lineTo(face.x-face.w*0.05, ey-rh*0.20); ctx.stroke();
//   ctx.beginPath(); ctx.moveTo(rx+rw, ey-rh*0.04); ctx.lineTo(face.x+face.w*1.05, ey-rh*0.20); ctx.stroke();
//   ctx.fillStyle = "rgba(255,255,255,0.46)";
//   ctx.beginPath(); ctx.ellipse(lx-rw*0.24, ey-rh*0.25, rw*0.19, rh*0.11, -0.36, 0, Math.PI*2); ctx.fill();
//   ctx.beginPath(); ctx.ellipse(rx-rw*0.24, ey-rh*0.25, rw*0.19, rh*0.11, -0.36, 0, Math.PI*2); ctx.fill();
//   ctx.restore();
// }

// // ── Registry ──────────────────────────────────────────────────────────────────
// export const PROP_DRAWERS = {
//   minnie:        (ctx, face, lm) => drawMinnieBow(ctx, face, lm),
//   pastelbow:     (ctx, face, lm) => drawPastelBow(ctx, face, lm),
//   polkadot:      (ctx, face, lm) => drawPolkaDotBow(ctx, face, lm),
//   bearears:      (ctx, face, lm) => drawBearEars(ctx, face, lm),
//   bunnyears:     (ctx, face, lm) => drawBunnyEars(ctx, face, lm),
//   fluffycat:     (ctx, face, lm) => drawFluffyCatEars(ctx, face, lm),
//   redglasses:    (ctx, face, lm) => drawRedGlasses(ctx, face, lm),
//   blackglasses:  (ctx, face, lm) => drawBlackGlasses(ctx, face, lm),
//   goldcateye:    (ctx, face, lm) => drawGoldCatEye(ctx, face, lm),
//   pastelglasses: (ctx, face, lm) => drawPastelGlasses(ctx, face, lm),
// };

// export const PROPS = [
//   { id: "none",          label: "None"         },
//   { id: "minnie",        label: "Minnie"       },
//   { id: "pastelbow",     label: "Pastel Bow"   },
//   { id: "polkadot",      label: "Polka Bow"    },
//   { id: "bearears",      label: "Bear Ears"    },
//   { id: "bunnyears",     label: "Bunny"        },
//   { id: "fluffycat",     label: "Cat Ears"     },
//   { id: "redglasses",    label: "Red Glasses"  },
//   { id: "blackglasses",  label: "Black Oval"   },
//   { id: "goldcateye",    label: "Gold Cat-eye" },
//   { id: "pastelglasses", label: "Pastel Blue"  },
// ];
// propDrawers.js
// ─────────────────────────────────────────────────────────────────────────────
// BAND GEOMETRY TRUTH:
//
//   Band anchored on eye midpoint. Width derived from inter-eye distance so
//   it always scales with the actual visible head width in frame.
//
//   lx = cx - eyeSpan * 1.10   ← ends just outside the eyes, not the face box
//   rx = cx + eyeSpan * 1.10
//
//   endY  = eyeY - face.h * 0.22   (temple / just above brow)
//   ctrlY = eyeY - face.h * 0.62   (control pt — peak lands at hairline)
//   peak  ≈ eyeY - face.h * 0.52   (hairline / crown)
// ─────────────────────────────────────────────────────────────────────────────

// propDrawers.js

function avgPts(pts) {
  return {
    x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
    y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
  };
}

function cbz(b, t) {
  const lc1x = b.lx + (b.cx - b.lx) * 0.38;
  const lc2x = b.rx - (b.rx - b.cx) * 0.38;
  const m = 1 - t;
  return {
    x: m*m*m*b.lx + 3*m*m*t*lc1x   + 3*m*t*t*lc2x   + t*t*t*b.rx,
    y: m*m*m*b.ay  + 3*m*m*t*b.ctrlY + 3*m*t*t*b.ctrlY + t*t*t*b.ay,
  };
}

function B(face, lm) {
  let cx, eyeY, eyeSpan;
  if (lm) {
    const le  = lm.getLeftEye();
    const re  = lm.getRightEye();
    const leC = avgPts(le);
    const reC = avgPts(re);
    eyeY     = (leC.y + reC.y) / 2;
    cx       = (leC.x + reC.x) / 2;
    eyeSpan  = Math.abs(reC.x - leC.x);
  } else {
    cx       = face.x + face.w * 0.50;
    eyeY     = face.y + face.h * 0.38;
    eyeSpan  = face.w * 0.36;
  }
  const halfW = eyeSpan * 1.10;
  const lx    = cx - halfW;
  const rx    = cx + halfW;
  const endY  = eyeY - face.h * 0.22;
  const ctrlY = eyeY - face.h * 0.62;
  return { lx, rx, ay: endY, cx, ctrlY };
}

function drawHeadband(ctx, face, lm, color, lw) {
  const b = B(face, lm);
  function arc(yOff, strokeCol, width) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth   = width;
    ctx.lineCap     = "round";
    ctx.beginPath();
    ctx.moveTo(b.lx, b.ay + yOff);
    ctx.bezierCurveTo(
      b.lx + (b.cx - b.lx) * 0.38, b.ctrlY + yOff,
      b.rx - (b.rx - b.cx) * 0.38, b.ctrlY + yOff,
      b.rx, b.ay + yOff
    );
    ctx.stroke();
  }
  arc(lw * 0.6,  "rgba(0,0,0,0.25)",       lw * 1.35);
  arc(0,          color,                    lw);
  arc(-lw * 0.3, "rgba(255,255,255,0.32)", lw * 0.30);
  return b;
}

function drawMinnieBow(ctx, face, lm) {
  const b    = B(face, lm);
  const earR = face.w * 0.120;
  ctx.save();
  const le = cbz(b, 0.14);
  const re = cbz(b, 0.86);
  ctx.fillStyle = "#1a1412";
  ctx.beginPath(); ctx.arc(le.x, le.y - earR * 0.35, earR, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(re.x, re.y - earR * 0.35, earR, 0, Math.PI * 2); ctx.fill();
  drawHeadband(ctx, face, lm, "#1a1412", face.w * 0.024);
  const top = cbz(b, 0.5);
  const bx = top.x, by = top.y, bw = face.w * 0.20, bh = face.h * 0.09;
  function lobe(f) {
    ctx.fillStyle = "#e8152a"; ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx + f*bw, by - bh*1.0, bx + f*bw*1.1, by + bh*0.6, bx, by); ctx.fill();
    ctx.strokeStyle = "#880010"; ctx.lineWidth = face.w * 0.009;
    ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx + f*bw, by - bh*1.0, bx + f*bw*1.1, by + bh*0.6, bx, by); ctx.stroke();
    [{ dx: f*bw*0.52, dy: -bh*0.48 }, { dx: f*bw*0.28, dy: -bh*0.12 },
     { dx: f*bw*0.70, dy: -bh*0.14 }, { dx: f*bw*0.46, dy:  bh*0.18 }]
    .forEach(({ dx, dy }) => {
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.beginPath(); ctx.arc(bx + dx, by + dy, face.w * 0.015, 0, Math.PI * 2); ctx.fill();
    });
  }
  lobe(-1); lobe(1);
  ctx.fillStyle = "#aa0014"; ctx.beginPath();
  ctx.ellipse(bx, by, face.w * 0.036, face.h * 0.028, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPastelBow(ctx, face, lm) {
  ctx.save();
  const b   = drawHeadband(ctx, face, lm, "#e098b8", face.w * 0.026);
  const top = cbz(b, 0.5);
  const bx = top.x, by = top.y, bw = face.w * 0.20, bh = face.h * 0.09;
  function lobe(f) {
    ctx.fillStyle = "#f8c2d8"; ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx + f*bw*0.20, by - bh*0.98, bx + f*bw*0.98, by - bh*0.48, bx + f*bw, by + bh*0.11);
    ctx.bezierCurveTo(bx + f*bw*0.68, by + bh*0.72, bx + f*bw*0.11, by + bh*0.24, bx, by); ctx.fill();
    ctx.strokeStyle = "#cc70a0"; ctx.lineWidth = face.w * 0.009;
    ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx + f*bw*0.20, by - bh*0.98, bx + f*bw*0.98, by - bh*0.48, bx + f*bw, by + bh*0.11);
    ctx.bezierCurveTo(bx + f*bw*0.68, by + bh*0.72, bx + f*bw*0.11, by + bh*0.24, bx, by); ctx.stroke();
  }
  lobe(-1); lobe(1);
  ctx.fillStyle = "#e07aaa"; ctx.beginPath();
  ctx.ellipse(bx, by, face.w * 0.038, face.h * 0.030, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#be5890"; ctx.lineWidth = face.w * 0.008; ctx.stroke();
  ctx.restore();
}

function drawPolkaDotBow(ctx, face, lm) {
  ctx.save();
  const b   = drawHeadband(ctx, face, lm, "#cc2858", face.w * 0.024);
  const top = cbz(b, 0.5);
  const bx = top.x, by = top.y, bw = face.w * 0.20, bh = face.h * 0.09;
  function lobe(f) {
    ctx.fillStyle = "#e02858"; ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx + f*bw*0.13, by - bh*0.88, bx + f*bw*0.88, by - bh*0.32, bx + f*bw*0.84, by + bh*0.13);
    ctx.bezierCurveTo(bx + f*bw*0.58, by + bh*0.65, bx + f*bw*0.05, by + bh*0.17, bx, by); ctx.fill();
    ctx.strokeStyle = "#980030"; ctx.lineWidth = face.w * 0.008;
    ctx.beginPath(); ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx + f*bw*0.13, by - bh*0.88, bx + f*bw*0.88, by - bh*0.32, bx + f*bw*0.84, by + bh*0.13);
    ctx.bezierCurveTo(bx + f*bw*0.58, by + bh*0.65, bx + f*bw*0.05, by + bh*0.17, bx, by); ctx.stroke();
  }
  lobe(-1); lobe(1);
  [{ dx: -bw*0.50, dy: -bh*0.16 }, { dx: -bw*0.20, dy: bh*0.06 },
   { dx:  bw*0.50, dy: -bh*0.16 }, { dx:  bw*0.20, dy: bh*0.06 }]
  .forEach(({ dx, dy }) => {
    ctx.fillStyle = "#fff"; ctx.beginPath();
    ctx.arc(bx + dx, by + dy, face.w * 0.015, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = "#b80038"; ctx.beginPath();
  ctx.ellipse(bx, by, face.w * 0.036, face.h * 0.028, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBearEars(ctx, face, lm) {
  const b    = B(face, lm);
  const earR = face.w * 0.130;
  ctx.save();
  const lPt = cbz(b, 0.12);
  const rPt = cbz(b, 0.88);
  [lPt, rPt].forEach(({ x, y }) => {
    const ex = x, ey = y - earR * 0.50;
    ctx.fillStyle = "rgba(80,50,20,0.22)";
    ctx.beginPath(); ctx.arc(ex + earR * 0.08, ey + earR * 0.10, earR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c5a070";
    ctx.beginPath(); ctx.arc(ex, ey, earR, 0, Math.PI * 2); ctx.fill();
    [{ r: 0.88, col: "#d4b080" }, { r: 0.75, col: "#dfc090" },
     { r: 0.62, col: "#e8cfa0" }, { r: 0.50, col: "#f0dab0" }]
    .forEach(({ r, col }) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(ex, ey, earR * r, 0, Math.PI * 2); ctx.fill();
    });
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = `rgba(175,130,75,${0.18 + i * 0.03})`;
      ctx.lineWidth   = earR * 0.10;
      ctx.beginPath(); ctx.arc(ex, ey, earR * (0.85 - i * 0.15), 0, Math.PI * 2); ctx.stroke();
    }
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 7) {
      ctx.fillStyle = "rgba(210,165,100,0.55)";
      ctx.beginPath();
      ctx.arc(ex + Math.cos(a) * earR * 0.80, ey + Math.sin(a) * earR * 0.80, earR * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f8e8c8";
    ctx.beginPath(); ctx.arc(ex, ey, earR * 0.30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,248,228,0.55)";
    ctx.beginPath();
    ctx.ellipse(ex - earR * 0.20, ey - earR * 0.24, earR * 0.26, earR * 0.17, -0.55, 0, Math.PI * 2);
    ctx.fill();
  });
  drawHeadband(ctx, face, lm, "#9a7040", face.w * 0.017);
  ctx.restore();
}

function drawBunnyEars(ctx, face, lm) {
  const b    = B(face, lm);
  const earW = face.w * 0.085;
  const earH = face.h * 0.48;
  ctx.save();
  const lBase = cbz(b, 0.22);
  const rBase = cbz(b, 0.78);
  [{ pt: lBase, tilt: -0.06 }, { pt: rBase, tilt: 0.06 }].forEach(({ pt, tilt }) => {
    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(tilt);
    const col = "#ede6df";
    [{ dy: 0, rr: earW }, { dy: -earH*0.10, rr: earW*0.92 }, { dy: -earH*0.20, rr: earW*0.83 },
     { dy: -earH*0.30, rr: earW*0.73 }, { dy: -earH*0.39, rr: earW*0.62 }, { dy: -earH*0.47, rr: earW*0.50 },
     { dy: -earH*0.55, rr: earW*0.38 }, { dy: -earH*0.62, rr: earW*0.27 }, { dy: -earH*0.68, rr: earW*0.17 }]
    .forEach(({ dy, rr }) => {
      for (const dx of [-rr*0.45, 0, rr*0.45]) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(dx, dy, rr * (dx === 0 ? 1.0 : 0.64), 0, Math.PI * 2); ctx.fill();
      }
    });
    [{ dy: earH*0.07, rr: earW*0.35 }, { dy: -earH*0.03, rr: earW*0.29 },
     { dy: -earH*0.13, rr: earW*0.22 }, { dy: -earH*0.23, rr: earW*0.15 },
     { dy: -earH*0.32, rr: earW*0.09 }, { dy: -earH*0.39, rr: earW*0.05 }]
    .forEach(({ dy, rr }) => {
      ctx.fillStyle = "#f0a8bf";
      ctx.beginPath(); ctx.arc(0, dy, rr, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = "rgba(255,255,255,0.48)";
    ctx.beginPath();
    ctx.ellipse(-earW*0.15, -earH*0.15, earW*0.12, earH*0.06, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  drawHeadband(ctx, face, lm, "#cec0b8", face.w * 0.020);
  ctx.restore();
}

function drawFluffyCatEars(ctx, face, lm) {
  const b    = B(face, lm);
  const earR = face.w * 0.115;
  ctx.save();
  const lBase = cbz(b, 0.16);
  const rBase = cbz(b, 0.84);
  [{ pt: lBase, tilt: -0.12 }, { pt: rBase, tilt: 0.12 }].forEach(({ pt, tilt }) => {
    ctx.save();
    ctx.translate(pt.x, pt.y - earR * 0.45);
    ctx.rotate(tilt);
    ctx.fillStyle = "#c4a070";
    ctx.beginPath(); ctx.moveTo(0, -earR * 1.45);
    ctx.bezierCurveTo(-earR*0.52, -earR*0.65, -earR*0.82, earR*0.28, 0, earR*0.40);
    ctx.bezierCurveTo( earR*0.82,  earR*0.28,  earR*0.52, -earR*0.65, 0, -earR*1.45);
    ctx.fill();
    [{ dx: -earR*0.15, dy: -earR*0.20, r: earR*0.09 },
     { dx:  earR*0.12, dy: -earR*0.42, r: earR*0.07 },
     { dx:  0,         dy:  earR*0.02, r: earR*0.08 }]
    .forEach(({ dx, dy, r }) => {
      ctx.fillStyle = "#7a4e14";
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    });
    [-earR*0.38, -earR*0.13, 0, earR*0.13, earR*0.38].forEach((dx, i) => {
      ctx.fillStyle = "#d8b880";
      ctx.beginPath(); ctx.arc(dx, earR * 0.14, i === 2 ? earR * 0.26 : earR * 0.18, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = "#f0a8bf";
    ctx.beginPath(); ctx.moveTo(0, -earR * 0.98);
    ctx.bezierCurveTo(-earR*0.24, -earR*0.40, -earR*0.32, earR*0.05, 0, earR*0.13);
    ctx.bezierCurveTo( earR*0.32,  earR*0.05,  earR*0.24, -earR*0.40, 0, -earR*0.98);
    ctx.fill();
    ctx.restore();
  });
  drawHeadband(ctx, face, lm, "#b08840", face.w * 0.016);
  ctx.restore();
}

function drawFrogGlasses(ctx, face, lm) {
  const b = B(face, lm);
  ctx.save();

  drawHeadband(ctx, face, lm, "#3a8c3f", face.w * 0.022);

  const lEyePt = cbz(b, 0.28);
  const rEyePt = cbz(b, 0.72);
  const eyeR   = face.w * 0.075;

  [lEyePt, rEyePt].forEach(({ x, y }) => {
    const ex = x, ey = y - eyeR * 0.6;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.arc(ex + eyeR * 0.08, ey + eyeR * 0.12, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2a6e2e";
    ctx.beginPath(); ctx.arc(ex, ey, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5abf5e";
    ctx.beginPath(); ctx.arc(ex, ey, eyeR * 0.88, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d4b820";
    ctx.beginPath(); ctx.arc(ex, ey, eyeR * 0.58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0d0d0d";
    ctx.beginPath(); ctx.ellipse(ex, ey, eyeR * 0.30, eyeR * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.90)";
    ctx.beginPath(); ctx.arc(ex - eyeR * 0.10, ey - eyeR * 0.12, eyeR * 0.10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath(); ctx.arc(ex + eyeR * 0.14, ey - eyeR * 0.06, eyeR * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(160,230,160,0.50)";
    ctx.lineWidth = eyeR * 0.08;
    ctx.beginPath();
    ctx.arc(ex, ey, eyeR * 0.80, Math.PI * 1.20, Math.PI * 1.85);
    ctx.stroke();
  });

  let lx, rx, ey_pos;
  if (lm) {
    const le  = lm.getLeftEye();
    const re  = lm.getRightEye();
    const leC = avgPts(le);
    const reC = avgPts(re);
    lx     = leC.x;
    rx     = reC.x;
    ey_pos = (leC.y + reC.y) / 2;
  } else {
    lx     = face.x + face.w * 0.34;
    rx     = face.x + face.w * 0.66;
    ey_pos = face.y + face.h * 0.40;
  }

  const lensR  = face.w * 0.085;
  const lensCol = "#3a8c3f";
  const lw      = face.w * 0.018;

  ctx.fillStyle = "rgba(58,140,63,0.18)";
  ctx.beginPath(); ctx.arc(lx, ey_pos, lensR, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(rx, ey_pos, lensR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = lensCol; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(lx, ey_pos, lensR, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(rx, ey_pos, lensR, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = lw * 0.65;
  ctx.beginPath();
  ctx.moveTo(lx + lensR, ey_pos - lensR * 0.05);
  ctx.bezierCurveTo(lx + lensR + face.w * 0.018, ey_pos - lensR * 0.32, rx - lensR - face.w * 0.018, ey_pos - lensR * 0.32, rx - lensR, ey_pos - lensR * 0.05);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx - lensR, ey_pos - lensR * 0.06); ctx.lineTo(face.x - face.w * 0.04, ey_pos - lensR * 0.20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx + lensR, ey_pos - lensR * 0.06); ctx.lineTo(face.x + face.w * 1.04, ey_pos - lensR * 0.20); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.36)";
  ctx.beginPath(); ctx.ellipse(lx - lensR * 0.24, ey_pos - lensR * 0.28, lensR * 0.20, lensR * 0.12, -0.36, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(rx - lensR * 0.24, ey_pos - lensR * 0.28, lensR * 0.20, lensR * 0.12, -0.36, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

export const PROP_DRAWERS = {
  minnie:      (ctx, face, lm) => drawMinnieBow(ctx, face, lm),
  pastelbow:   (ctx, face, lm) => drawPastelBow(ctx, face, lm),
  polkadot:    (ctx, face, lm) => drawPolkaDotBow(ctx, face, lm),
  bearears:    (ctx, face, lm) => drawBearEars(ctx, face, lm),
  bunnyears:   (ctx, face, lm) => drawBunnyEars(ctx, face, lm),
  fluffycat:   (ctx, face, lm) => drawFluffyCatEars(ctx, face, lm),
};

export const PROPS = [
  { id: "none",        label: "None"       },
  { id: "minnie",      label: "Minnie"     },
  { id: "pastelbow",   label: "Pastel Bow" },
  { id: "polkadot",    label: "Polka Bow"  },
  { id: "bearears",    label: "Bear Ears"  },
  { id: "bunnyears",   label: "Bunny"      },
  { id: "fluffycat",   label: "Cat Ears"   },
];

