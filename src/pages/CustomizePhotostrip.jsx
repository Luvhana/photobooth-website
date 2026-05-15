import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../CustomizePhotostrip.css";

import axolotl  from "../assets/stickers/axolotl.png";
import bubble   from "../assets/stickers/bubble1.png";
import goldfish from "../assets/stickers/goldfish.png";
import leaf     from "../assets/stickers/leaf.png";
import octopus  from "../assets/stickers/octopus.png";
import seaweed1 from "../assets/stickers/seaweed1.png";
import seaweed2 from "../assets/stickers/seaweed2.png";
import shell    from "../assets/stickers/shell.png";
import sparkles from "../assets/stickers/sparkles.png";

const STICKERS = [
  { id: "axolotl",  src: axolotl,  label: "Axolotl"   },
  { id: "bubble",   src: bubble,   label: "Bubble"    },
  { id: "goldfish", src: goldfish, label: "Fish"      },
  { id: "leaf",     src: leaf,     label: "Leaf"      },
  { id: "octopus",  src: octopus,  label: "Octopus"   },
  { id: "seaweed1", src: seaweed1, label: "Seaweed"   },
  { id: "seaweed2", src: seaweed2, label: "Seaweed 2" },
  { id: "shell",    src: shell,    label: "Shell"     },
  { id: "sparkles", src: sparkles, label: "Sparkles"  },
];

let nextId = 1;

export default function CustomizePhotostrip() {
  const navigate      = useNavigate();
  const { state }     = useLocation();
  const photos        = state?.photos        ?? [];
  const stripBg       = state?.stripBg       ?? "#f8f0e2";
  const stripBorder   = state?.stripBorder   ?? "none";
  const frameCount    = state?.frameCount    ?? photos.length;

  // Placed stickers: { uid, src, label, x, y, size, rot }
  // x, y are px inside the strip div; size is px width
  const [placed,      setPlaced]      = useState([]);
  const [activeUid,   setActiveUid]   = useState(null);  // selected sticker uid

  const stripRef      = useRef(null);
  const dragState     = useRef(null);  // { uid, startX, startY, origX, origY }
  const [downloading, setDownloading] = useState(false);

  // ── Place sticker on click from tray ────────────────────────────────────
  const addSticker = useCallback((sticker) => {
    const strip = stripRef.current;
    if (!strip) return;
    const { width, height } = strip.getBoundingClientRect();
    const size = Math.min(width * 0.28, 80);
    setPlaced(prev => [...prev, {
      uid:   nextId++,
      src:   sticker.src,
      label: sticker.label,
      x:     width  / 2 - size / 2 + (Math.random() - 0.5) * 40,
      y:     height / 2 - size / 2 + (Math.random() - 0.5) * 40,
      size,
      rot:   (Math.random() - 0.5) * 20,
    }]);
  }, []);

  // ── Delete selected sticker ──────────────────────────────────────────────
  const deleteActive = useCallback(() => {
    if (activeUid === null) return;
    setPlaced(prev => prev.filter(s => s.uid !== activeUid));
    setActiveUid(null);
  }, [activeUid]);

  // ── Resize selected sticker ──────────────────────────────────────────────
  const resizeActive = useCallback((delta) => {
    if (activeUid === null) return;
    setPlaced(prev => prev.map(s =>
      s.uid === activeUid
        ? { ...s, size: Math.max(24, Math.min(160, s.size + delta)) }
        : s
    ));
  }, [activeUid]);

  // ── Rotate selected sticker ──────────────────────────────────────────────
  const rotateActive = useCallback((delta) => {
    if (activeUid === null) return;
    setPlaced(prev => prev.map(s =>
      s.uid === activeUid ? { ...s, rot: s.rot + delta } : s
    ));
  }, [activeUid]);

  // ── Drag — pointer events ────────────────────────────────────────────────
  const onPointerDown = useCallback((e, uid) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveUid(uid);
    const sticker = placed.find(s => s.uid === uid);
    if (!sticker) return;
    dragState.current = {
      uid,
      startX: e.clientX,
      startY: e.clientY,
      origX:  sticker.x,
      origY:  sticker.y,
    };
  }, [placed]);

  const onPointerMove = useCallback((e) => {
    if (!dragState.current) return;
    const { uid, startX, startY, origX, origY } = dragState.current;
    const strip = stripRef.current;
    if (!strip) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    setPlaced(prev => prev.map(s =>
      s.uid === uid ? { ...s, x: origX + dx, y: origY + dy } : s
    ));
  }, []);

  const onPointerUp = useCallback(() => {
    dragState.current = null;
  }, []);

  // Deselect when clicking strip background
  const onStripClick = useCallback((e) => {
    if (e.target === stripRef.current || e.target.classList.contains("cps-photo")) {
      setActiveUid(null);
    }
  }, []);

  // ── Download ─────────────────────────────────────────────────────────────
  const handleDownload = useCallback(async () => {
    setDownloading(true);
    try {
      const strip = stripRef.current;
      if (!strip) return;

      const stripRect = strip.getBoundingClientRect();
      const SCALE     = 2;
      const W         = stripRect.width  * SCALE;
      const H         = stripRect.height * SCALE;

      const canvas = document.createElement("canvas");
      canvas.width  = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");

      // Background
      ctx.fillStyle = stripBg;
      ctx.fillRect(0, 0, W, H);

      // Border
      if (stripBorder && stripBorder !== "none") {
        ctx.strokeStyle = "#000";
        ctx.lineWidth   = 4 * SCALE;
        ctx.strokeRect(0, 0, W, H);
      }

      // Photos
      const slots = strip.querySelectorAll(".cps-photo");
      for (const slot of slots) {
        const img = slot.querySelector("img");
        if (!img) continue;
        const r = slot.getBoundingClientRect();
        const sx = (r.left - stripRect.left) * SCALE;
        const sy = (r.top  - stripRect.top)  * SCALE;
        const sw = r.width  * SCALE;
        const sh = r.height * SCALE;

        // Round corners clip
        ctx.save();
        const cr = 6 * SCALE;
        ctx.beginPath();
        ctx.moveTo(sx + cr, sy);
        ctx.lineTo(sx + sw - cr, sy);
        ctx.quadraticCurveTo(sx + sw, sy, sx + sw, sy + cr);
        ctx.lineTo(sx + sw, sy + sh - cr);
        ctx.quadraticCurveTo(sx + sw, sy + sh, sx + sw - cr, sy + sh);
        ctx.lineTo(sx + cr, sy + sh);
        ctx.quadraticCurveTo(sx, sy + sh, sx, sy + sh - cr);
        ctx.lineTo(sx, sy + cr);
        ctx.quadraticCurveTo(sx, sy, sx + cr, sy);
        ctx.closePath();
        ctx.clip();

        await new Promise(res => {
          const tmp = new Image();
          tmp.crossOrigin = "anonymous";
          tmp.onload = () => { ctx.drawImage(tmp, sx, sy, sw, sh); res(); };
          tmp.onerror = res;
          tmp.src = img.src;
        });
        ctx.restore();
      }

      // Stickers
      for (const s of placed) {
        await new Promise(res => {
          const img = new Image();
          img.onload = () => {
            const sx  = s.x * SCALE;
            const sy  = s.y * SCALE;
            const ssz = s.size * SCALE;
            ctx.save();
            ctx.translate(sx + ssz / 2, sy + ssz / 2);
            ctx.rotate(s.rot * Math.PI / 180);
            ctx.drawImage(img, -ssz / 2, -ssz / 2, ssz, ssz);
            ctx.restore();
            res();
          };
          img.onerror = res;
          img.src = s.src;
        });
      }

      const url  = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href     = url;
      link.download = "photostrip.png";
      link.click();
    } finally {
      setDownloading(false);
    }
  }, [placed, stripBg, stripBorder]);

  // ── Share ─────────────────────────────────────────────────────────────────
  const handleShare = useCallback(async () => {
    try {
      const strip = stripRef.current;
      if (!strip) return;
      const stripRect = strip.getBoundingClientRect();
      const SCALE = 2;
      const canvas = document.createElement("canvas");
      canvas.width  = stripRect.width  * SCALE;
      canvas.height = stripRect.height * SCALE;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = stripBg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw photos
      const slots = strip.querySelectorAll(".cps-photo");
      for (const slot of slots) {
        const img = slot.querySelector("img");
        if (!img) continue;
        const r  = slot.getBoundingClientRect();
        const sx = (r.left - stripRect.left) * SCALE;
        const sy = (r.top  - stripRect.top)  * SCALE;
        await new Promise(res => {
          const tmp = new Image();
          tmp.crossOrigin = "anonymous";
          tmp.onload = () => { ctx.drawImage(tmp, sx, sy, r.width * SCALE, r.height * SCALE); res(); };
          tmp.onerror = res;
          tmp.src = img.src;
        });
      }

      // Draw stickers
      for (const s of placed) {
        await new Promise(res => {
          const img = new Image();
          img.onload = () => {
            const ssz = s.size * SCALE;
            ctx.save();
            ctx.translate(s.x * SCALE + ssz / 2, s.y * SCALE + ssz / 2);
            ctx.rotate(s.rot * Math.PI / 180);
            ctx.drawImage(img, -ssz / 2, -ssz / 2, ssz, ssz);
            ctx.restore();
            res();
          };
          img.onerror = res;
          img.src = s.src;
        });
      }

      canvas.toBlob(async (blob) => {
        if (navigator.share && blob) {
          try {
            const file = new File([blob], "photostrip.png", { type: "image/png" });
            await navigator.share({ files: [file], title: "My Photostrip!" });
          } catch {
            alert("Sharing cancelled or not supported.");
          }
        } else {
          alert("Web Share not available. Use Download instead!");
        }
      }, "image/png");
    } catch (err) {
      console.error(err);
    }
  }, [placed, stripBg]);

  // ── Print ─────────────────────────────────────────────────────────────────
  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  return (
    <main className="cps-root" onClick={() => setActiveUid(null)}>

      {/* ── Progress bar ── */}
      <div className="progress-container">
        <div className="step active">Choose Frame</div>
        <div className="line" />
        <div className="step active">Take Photos & Preview</div>
        <div className="line" />
        <div className="step active">Customize, Download &amp; Share</div>
      </div>

      <p className="layout-text">Decorate your strip ✦</p>

      <div className="cps-layout">

        {/* ── LEFT: Photostrip ── */}
        <div className="cps-strip-col">
          <div
            ref={stripRef}
            className="cps-strip"
            style={{ background: stripBg, outline: stripBorder === "none" ? "none" : stripBorder }}
            onClick={onStripClick}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          >
            {/* Photos */}
            {Array.from({ length: frameCount }).map((_, i) => (
              <div key={i} className="cps-photo">
                {photos[i]
                  ? <img src={photos[i]} alt={`Frame ${i + 1}`} draggable={false} />
                  : <div className="cps-photo-empty">{i + 1}</div>
                }
              </div>
            ))}

            {/* Placed stickers */}
            {placed.map(s => (
              <div
                key={s.uid}
                className={`cps-sticker-placed ${activeUid === s.uid ? "cps-sticker-active" : ""}`}
                style={{
                  left:      s.x,
                  top:       s.y,
                  width:     s.size,
                  height:    s.size,
                  transform: `rotate(${s.rot}deg)`,
                }}
                onPointerDown={(e) => onPointerDown(e, s.uid)}
                onClick={(e) => { e.stopPropagation(); setActiveUid(s.uid); }}
              >
                <img src={s.src} alt={s.label} draggable={false} />
                {activeUid === s.uid && (
                  <button
                    className="cps-sticker-delete"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => { e.stopPropagation(); deleteActive(); }}
                    title="Remove"
                  >×</button>
                )}
              </div>
            ))}
          </div>

          {/* Sticker controls when one is selected */}
          {activeUid !== null && (
            <div className="cps-sticker-controls" onClick={e => e.stopPropagation()}>
              <button onClick={() => resizeActive(-8)} title="Shrink">−</button>
              <span className="cps-ctrl-label">Size</span>
              <button onClick={() => resizeActive(8)}  title="Grow">+</button>
              <div className="cps-ctrl-divider" />
              <button onClick={() => rotateActive(-15)} title="Rotate left">↺</button>
              <span className="cps-ctrl-label">Rotate</span>
              <button onClick={() => rotateActive(15)}  title="Rotate right">↻</button>
              <div className="cps-ctrl-divider" />
              <button className="cps-ctrl-del" onClick={deleteActive} title="Delete">🗑</button>
            </div>
          )}
        </div>

        {/* ── RIGHT: Sticker tray + actions ── */}
        <div className="cps-right-col">

          {/* Sticker tray */}
          <div className="cps-panel">
            <h3 className="cps-panel-title">Stickers</h3>
            <p className="cps-panel-hint">Tap a sticker to drop it on the strip, then drag to move it around.</p>
            <div className="cps-sticker-grid">
              {STICKERS.map(s => (
                <button
                  key={s.id}
                  className="cps-sticker-btn"
                  onClick={(e) => { e.stopPropagation(); addSticker(s); }}
                  title={s.label}
                >
                  <img src={s.src} alt={s.label} />
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="cps-actions">
            <button
              className="cps-action-btn cps-action-download"
              onClick={(e) => { e.stopPropagation(); handleDownload(); }}
              disabled={downloading}
            >
              {downloading ? "Saving…" : "⬇ Download"}
            </button>
            <button
              className="cps-action-btn cps-action-share"
              onClick={(e) => { e.stopPropagation(); handleShare(); }}
            >
              ↗ Share
            </button>
            <button
              className="cps-action-btn cps-action-print"
              onClick={(e) => { e.stopPropagation(); handlePrint(); }}
            >
              🖨 Print
            </button>
          </div>

        </div>
      </div>
    </main>
  );
}
