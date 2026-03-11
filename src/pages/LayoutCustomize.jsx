import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../LayoutCustomize.css";

// ── Pre-made template definitions ──────────────────────────────────────────
const TEMPLATES = [
  { id: "cream",    label: "Cream",    bg: "#f8f0e2", photoOpacity: 0.18 },
  { id: "blush",    label: "Blush",    bg: "#fde8f0", photoOpacity: 0.18 },
  { id: "vintage",  label: "Vintage",  bg: "#d6d0c8", photoOpacity: 0.20 },
  { id: "sage",     label: "Sage",     bg: "#d4e8d8", photoOpacity: 0.20 },
  { id: "lavender", label: "Lavender", bg: "#e8ddf7", photoOpacity: 0.18 },
  { id: "midnight", label: "Midnight", bg: "#1e1a2e", photoOpacity: 0.12, dark: true },
  { id: "peach",    label: "Peach",    bg: "#fde8d4", photoOpacity: 0.18 },
  { id: "sky",      label: "Sky",      bg: "#daeef8", photoOpacity: 0.18 },
];

const SWATCHES = [
  "#f8f0e2", "#fde8f0", "#e8ddf7", "#d4e8d8",
  "#daeef8", "#fde8d4", "#1e1a2e", "#d6d0c8", "#ffffff",
];

const BORDER_OPTIONS = [
  { label: "None",    value: "none" },
  { label: "Classic", value: "3px solid #1a1412" },
  { label: "Dashed",  value: "3px dashed #c4a882" },
  { label: "Double",  value: "4px double #b07060" },
  { label: "Pink",    value: "3px solid #f57eb0" },
];


export default function LayoutCustomize() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const frameCount = state?.frameCount ?? 3;

  const [stripBg, setStripBg]           = useState("#f8f0e2");
  const [stripBorder, setStripBorder]   = useState("none");
  const [activeStickers, setActiveStickers] = useState(new Set());
  const [selectedTemplate, setSelectedTemplate] = useState("cream");
  const [selectedSwatch, setSelectedSwatch]     = useState("#f8f0e2");
  const [selectedBorder, setSelectedBorder]     = useState("none");
  const [customColor, setCustomColor]           = useState("#f8f0e2");

  // ── Handlers ──────────────────────────────────────────────────────────────
  function handleTemplate(tpl) {
    setSelectedTemplate(tpl.id);
    setStripBg(tpl.bg);
    setSelectedSwatch(null);
  }

  function handleSwatch(color) {
    setSelectedSwatch(color);
    setStripBg(color);
    setSelectedTemplate(null);
  }

  function handleCustomColor(val) {
    setCustomColor(val);
    setStripBg(val);
    setSelectedSwatch(null);
    setSelectedTemplate(null);
  }

  function handleBorder(val) {
    setSelectedBorder(val);
    setStripBorder(val);
  }

  function handleNext() {
    navigate("/TakePhotos", {
      state: { ...state, stripBg, stripBorder },
    });
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const isDark = stripBg === "#1e1a2e";

  return (
    <main>
      {/* Progress */}
       <div className="progress-container">
            <div className="step active">Choose Frame</div>
            <div className="line"></div>
            <div className="step">Take Photos</div>
            <div className="line"></div>
            <div className="step">Preview</div>
            <div className="line"></div>
            <div className="step">Customize</div>
            <div className="line"></div>
            <div className="step">Download & Share</div>
        </div>

      {/* Page heading */}
      <p className="layout-text">Customize your Strip ✦</p>

      {/* Background blob */}
      <div className="center-layout-animation" />

      {/* Two-column grid */}
      <div className="customize-grid">

        {/* ── LEFT: Live Preview ── */}
        <div className="customize-panel preview-panel">
          <p className="panel-label">Live Preview</p>

          <div className="strip-badge">
            ✦ {frameCount} Frames
          </div>

          <div
            className="strip-outer"
            style={{
              background: stripBg,
              outline: stripBorder === "none" ? "none" : stripBorder,
            }}
          >
            {/* Frame slots */}
            <div className="strip-frames">
              {Array.from({ length: frameCount }).map((_, i) => (
                <div
                  key={i}
                  className="frame-slot"
                  style={{
                    background: isDark
                      ? "rgba(255,255,255,0.08)"
                      : "rgba(255,255,255,0.45)",
                    border: isDark
                      ? "1px solid rgba(255,255,255,0.1)"
                      : "1px solid rgba(0,0,0,0.08)",
                  }}
                >
                  <span
                    className="frame-placeholder"
                    style={{ color: isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)" }}
                  >
                    Photo {i + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT: Options ── */}
        <div className="options-col">

          {/* Templates */}
          <div className="customize-panel">
            <p className="panel-label">Pre-made Templates</p>
            <div className="templates-grid">
              {TEMPLATES.map(tpl => (
                <button
                  key={tpl.id}
                  className={`tpl-card ${selectedTemplate === tpl.id ? "tpl-card--selected" : ""}`}
                  onClick={() => handleTemplate(tpl)}
                >
                  <div className="tpl-strip" style={{ background: tpl.bg }}>
                    {[0, 1, 2].map(i => (
                      <div
                        key={i}
                        className="tpl-photo"
                        style={{
                          background: tpl.dark
                            ? `rgba(255,255,255,${tpl.photoOpacity})`
                            : `rgba(0,0,0,${tpl.photoOpacity})`,
                        }}
                      />
                    ))}
                  </div>
                  <span className="tpl-name">{tpl.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom color */}
          <div className="customize-panel">
            <p className="panel-label">Custom Frame Color</p>
            <div className="swatch-row">
              {SWATCHES.map(color => (
                <button
                  key={color}
                  className={`swatch ${selectedSwatch === color ? "swatch--selected" : ""}`}
                  style={{ background: color }}
                  onClick={() => handleSwatch(color)}
                />
              ))}
              {/* Color picker */}
              <label className="swatch swatch-rainbow" title="Pick any color">
                <input
                  type="color"
                  value={customColor}
                  onChange={e => handleCustomColor(e.target.value)}
                  className="color-input"
                />
              </label>
            </div>
          </div>

          {/* Border */}
          <div className="customize-panel">
            <p className="panel-label">Strip Border</p>
            <div className="chip-row">
              {BORDER_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  className={`chip ${selectedBorder === opt.value ? "chip--selected" : ""}`}
                  onClick={() => handleBorder(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="cta-row">
        <button className="cta-btn cta-btn--ghost" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <button className="cta-btn cta-btn--primary" onClick={handleNext}>
          Take Photos →
        </button>
      </div>
    </main>
  );
}
