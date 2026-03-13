// import { useState, useRef, useEffect, useCallback } from "react";
// import { useLocation, useNavigate } from "react-router-dom";
// import * as faceapi from "@vladmandic/face-api";
// import { PROPS, PROP_DRAWERS } from "./propDrawers";
// import "../TakePhotos.css";

// // ── Filters ────────────────────────────────────────────────────────────────
// const FILTERS = [
//   { id: "normal",  label: "Normal",  css: "none" },
//   { id: "bw",      label: "B&W",     css: "grayscale(100%)" },
//   { id: "vintage", label: "Vintage", css: "sepia(65%) contrast(1.1) brightness(0.88)" },
//   { id: "warm",    label: "Warm",    css: "saturate(1.4) hue-rotate(-15deg) brightness(1.06)" },
//   { id: "cool",    label: "Cool",    css: "saturate(0.85) hue-rotate(20deg) brightness(1.06)" },
//   { id: "fade",    label: "Fade",    css: "contrast(0.82) brightness(1.18) saturate(0.75)" },
//   { id: "vivid",   label: "Vivid",   css: "saturate(1.7) contrast(1.12)" },
//   { id: "matte",   label: "Matte",   css: "contrast(0.9) brightness(1.1) saturate(0.6) sepia(15%)" },
//   { id: "rosy",    label: "Rosy",    css: "sepia(20%) saturate(1.3) hue-rotate(-10deg) brightness(1.05)" },
// ];

// const TIMERS = [3, 5, 10];
// const MODELS_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model";

// export default function TakePhotos() {
//   const navigate    = useNavigate();
//   const { state }   = useLocation();
//   const frameCount  = state?.frameCount  ?? 3;
//   const stripBg     = state?.stripBg     ?? "#f8f0e2";
//   const stripBorder = state?.stripBorder ?? "none";

//   const videoRef         = useRef(null);
//   const canvasRef        = useRef(null);
//   const captureCanvasRef = useRef(null);
//   const streamRef        = useRef(null);
//   const detectionRef     = useRef(null);
//   const countdownRef     = useRef(null);
//   const lastFaceBoxRef   = useRef(null);
//   const smoothedAnglesRef  = useRef({});
//   const baselineAnglesRef  = useRef({});
//   const baselineCountRef   = useRef({});

//   const [modelsLoaded,    setModelsLoaded]   = useState(false);
//   const [cameraReady,     setCameraReady]    = useState(false);
//   const [permissionState, setPermissionState] = useState("idle");
//   const [selectedFilter,  setSelectedFilter] = useState("normal");
//   const [selectedProp,    setSelectedProp]   = useState("none");
//   const [timerSeconds,    setTimerSeconds]   = useState(3);
//   const [countdown,       setCountdown]      = useState(null);
//   const [isShooting,      setIsShooting]     = useState(false);
//   const [photos,          setPhotos]         = useState([]);
//   const [retakeIndex,     setRetakeIndex]    = useState(null);

//   const currentFilter = FILTERS.find(f => f.id === selectedFilter);

//   // ── Load models ───────────────────────────────────────────────────────────
//   useEffect(() => {
//     async function loadModels() {
//       try {
//         await Promise.all([
//           faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_URL),
//           faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODELS_URL),
//         ]);
//       } catch { /* fallback */ }
//       setModelsLoaded(true);
//     }
//     loadModels();
//   }, []);

//   // ── Camera ────────────────────────────────────────────────────────────────
//   const requestCamera = useCallback(async () => {
//     try {
//       const stream = await navigator.mediaDevices.getUserMedia({
//         video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
//         audio: false,
//       });
//       streamRef.current = stream;
//       setPermissionState("granted");
//       if (videoRef.current) {
//         videoRef.current.srcObject = stream;
//         videoRef.current.onloadedmetadata = () => setCameraReady(true);
//       }
//     } catch (err) {
//       console.error("Camera error:", err);
//       setPermissionState("denied");
//     }
//   }, []);

//   useEffect(() => {
//     return () => {
//       streamRef.current?.getTracks().forEach(t => t.stop());
//       cancelAnimationFrame(detectionRef.current);
//       clearInterval(countdownRef.current);
//     };
//   }, []);

//   // ── Face detection ────────────────────────────────────────────────────────
//   const faceDetectIntervalRef = useRef(null);

//   useEffect(() => {
//     if (!cameraReady || !modelsLoaded) return;

//     async function detect() {
//       const video = videoRef.current;
//       if (!video || video.readyState < 2) return;
//       try {
//         const dets = await faceapi
//           .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({
//             inputSize: 320,
//             scoreThreshold: 0.3,
//           }))
//           .withFaceLandmarks(true);

//         if (dets && dets.length > 0) {
//           lastFaceBoxRef.current = dets.map(det => ({
//             face: {
//               x: det.detection.box.x,
//               y: det.detection.box.y,
//               w: det.detection.box.width,
//               h: det.detection.box.height,
//             },
//             landmarks: {
//               getLeftEye:    () => det.landmarks.getLeftEye(),
//               getRightEye:   () => det.landmarks.getRightEye(),
//               getNose:       () => det.landmarks.getNose(),
//               getJawOutline: () => det.landmarks.getJawOutline(),
//             },
//           }));
//         }
//       } catch { /* silent */ }
//     }

//     faceDetectIntervalRef.current = setInterval(detect, 120);
//     return () => clearInterval(faceDetectIntervalRef.current);
//   }, [cameraReady, modelsLoaded]);

//   // ── Adaptive face transform ───────────────────────────────────────────────
//   // py = eyeY - face.h * 0.52
//   //   This is the crown PEAK of the new B() curve:
//   //     bezier peak ≈ 0.25*(eyeY - 0.20h) + 0.75*(eyeY - 0.63h) = eyeY - 0.52h
//   //   Pivot here means props rotate IN PLACE on the head crown — no swinging.
//   const getFaceTransform = useCallback((face, lm, faceIndex) => {
//     if (!lm) return { angle: 0, px: face.x + face.w / 2, py: face.y };

//     const le  = lm.getLeftEye();
//     const re  = lm.getRightEye();
//     const leC = {
//       x: le.reduce((s, p) => s + p.x, 0) / le.length,
//       y: le.reduce((s, p) => s + p.y, 0) / le.length,
//     };
//     const reC = {
//       x: re.reduce((s, p) => s + p.x, 0) / re.length,
//       y: re.reduce((s, p) => s + p.y, 0) / re.length,
//     };

//     const rawAngle = Math.atan2(reC.y - leC.y, reC.x - leC.x);

//     // Baseline — first 12 frames
//     const BASELINE_FRAMES = 12;
//     const count = baselineCountRef.current[faceIndex] ?? 0;
//     if (count < BASELINE_FRAMES) {
//       const prev = baselineAnglesRef.current[faceIndex] ?? rawAngle;
//       baselineAnglesRef.current[faceIndex] = prev + (rawAngle - prev) / (count + 1);
//       baselineCountRef.current[faceIndex]  = count + 1;
//     }
//     const baseline = baselineAnglesRef.current[faceIndex] ?? rawAngle;

//     let relAngle = rawAngle - baseline;
//     if (relAngle >  Math.PI) relAngle -= 2 * Math.PI;
//     if (relAngle < -Math.PI) relAngle += 2 * Math.PI;

//     // Deadzone ±2°
//     const DEADZONE = 2 * Math.PI / 180;
//     if (Math.abs(relAngle) < DEADZONE) relAngle = 0;
//     else relAngle -= Math.sign(relAngle) * DEADZONE;

//     // Adaptive smoothing
//     const ALPHA = Math.abs(relAngle) > 0.08 ? 0.28 : 0.11;
//     const prev  = smoothedAnglesRef.current[faceIndex] ?? relAngle;
//     let diff    = relAngle - prev;
//     if (diff >  Math.PI) diff -= 2 * Math.PI;
//     if (diff < -Math.PI) diff += 2 * Math.PI;
//     const smoothed = prev + ALPHA * diff;
//     smoothedAnglesRef.current[faceIndex] = smoothed;

//     // Pivot at the crown peak of the B() curve
//     const px   = (leC.x + reC.x) / 2;
//     const eyeY = (leC.y + reC.y) / 2;
//     const py   = eyeY - face.h * 0.52;   // matches bezier crown peak

//     return { angle: smoothed, px, py };
//   }, []);

//   // ── Drawing loop ──────────────────────────────────────────────────────────
//   const drawLoop = useCallback(() => {
//     const video  = videoRef.current;
//     const canvas = canvasRef.current;
//     if (!video || !canvas || video.readyState < 2) {
//       detectionRef.current = requestAnimationFrame(drawLoop);
//       return;
//     }

//     const vw = video.videoWidth;
//     const vh = video.videoHeight;
//     if (canvas.width !== vw || canvas.height !== vh) {
//       canvas.width  = vw;
//       canvas.height = vh;
//     }

//     const ctx = canvas.getContext("2d");
//     ctx.clearRect(0, 0, vw, vh);

//     const drawer = PROP_DRAWERS[selectedProp];
//     if (drawer) {
//       const detections = lastFaceBoxRef.current;
//       if (detections && detections.length > 0) {
//         detections.forEach(({ face, landmarks }, faceIndex) => {
//           const { angle, px, py } = getFaceTransform(face, landmarks, faceIndex);
//           ctx.save();
//           ctx.translate(px, py);
//           ctx.rotate(angle);
//           ctx.translate(-px, -py);
//           drawer(ctx, face, landmarks);
//           ctx.restore();
//         });
//       } else {
//         drawer(ctx, { x: vw * 0.2, y: vh * 0.05, w: vw * 0.6, h: vh * 0.75 }, null);
//       }
//     }

//     detectionRef.current = requestAnimationFrame(drawLoop);
//   }, [selectedProp, getFaceTransform]);

//   useEffect(() => {
//     if (cameraReady) {
//       cancelAnimationFrame(detectionRef.current);
//       detectionRef.current = requestAnimationFrame(drawLoop);
//     }
//     return () => cancelAnimationFrame(detectionRef.current);
//   }, [cameraReady, drawLoop]);

//   // ── Capture ───────────────────────────────────────────────────────────────
//   const captureFrame = useCallback(() => {
//     const video   = videoRef.current;
//     const overlay = canvasRef.current;
//     const capture = captureCanvasRef.current;
//     if (!video || !capture) return null;

//     const w = video.videoWidth, h = video.videoHeight;
//     capture.width = w; capture.height = h;
//     const ctx = capture.getContext("2d");

//     ctx.filter = currentFilter.css === "none" ? "" : currentFilter.css;
//     ctx.save(); ctx.scale(-1, 1); ctx.drawImage(video, -w, 0, w, h); ctx.restore();
//     ctx.filter = "";
//     if (overlay) {
//       ctx.save(); ctx.scale(-1, 1); ctx.drawImage(overlay, -w, 0, w, h); ctx.restore();
//     }

//     return capture.toDataURL("image/png");
//   }, [currentFilter]);

//   // ── Shoot ─────────────────────────────────────────────────────────────────
//   const startShooting = useCallback((retake = null) => {
//     if (isShooting) return;
//     setIsShooting(true);
//     setRetakeIndex(retake);
//     let tick = timerSeconds;
//     setCountdown(tick);

//     countdownRef.current = setInterval(() => {
//       tick -= 1;
//       if (tick > 0) { setCountdown(tick); }
//       else {
//         clearInterval(countdownRef.current);
//         setCountdown("📸");
//         setTimeout(() => {
//           const dataUrl = captureFrame();
//           setPhotos(prev => {
//             const next = [...prev];
//             if (retake !== null) next[retake] = dataUrl;
//             else next.push(dataUrl);
//             return next;
//           });
//           setCountdown(null);
//           setIsShooting(false);
//           setRetakeIndex(null);
//         }, 300);
//       }
//     }, 1000);
//   }, [isShooting, timerSeconds, captureFrame]);

//   useEffect(() => {
//     if (!isShooting && retakeIndex === null && photos.length > 0 && photos.length < frameCount) {
//       const t = setTimeout(() => startShooting(), 1400);
//       return () => clearTimeout(t);
//     }
//   }, [photos.length, isShooting, frameCount, retakeIndex]); // eslint-disable-line

//   const allDone     = photos.length >= frameCount;
//   const filterStyle = currentFilter.css === "none" ? {} : { filter: currentFilter.css };

//   function handleProceed() {
//     navigate("/Preview", { state: { ...state, photos, stripBg, stripBorder } });
//   }

//   return (
//     <main>
//       <div className="progress-container">
//         <div className="step done">Choose Frame</div>
//         <div className="line" />
//         <div className="step active">Take Photos</div>
//         <div className="line" />
//         <div className="step">Preview</div>
//         <div className="line" />
//         <div className="step">Customize</div>
//         <div className="line" />
//         <div className="step">Download &amp; Share</div>
//       </div>

//       <p className="layout-text">Strike a pose! 📸</p>
//       <div className="center-layout-animation" />

//       <div className="takephotos-grid">
//         <div className="camera-col">
//           <div className="filter-scroll">
//             {FILTERS.map(f => (
//               <button
//                 key={f.id}
//                 className={`filter-chip ${selectedFilter === f.id ? "filter-chip--active" : ""}`}
//                 onClick={() => setSelectedFilter(f.id)}
//               >
//                 <span className="filter-preview" style={{ filter: f.css === "none" ? "" : f.css }} />
//                 <span>{f.label}</span>
//               </button>
//             ))}
//           </div>

//           <div className="camera-viewport">
//             {permissionState === "idle" && (
//               <div className="permission-gate">
//                 <div className="permission-card">
//                   <div className="permission-icon">📷</div>
//                   <h3 className="permission-title">Camera Access Needed</h3>
//                   <p className="permission-desc">
//                     We need your camera to take photos and apply AR props.
//                     Your camera is only used while you're on this page.
//                   </p>
//                   <button className="permission-btn" onClick={requestCamera}>Allow Camera</button>
//                 </div>
//               </div>
//             )}
//             {permissionState === "denied" && (
//               <div className="permission-gate permission-gate--denied">
//                 <div className="permission-card">
//                   <div className="permission-icon">🚫</div>
//                   <h3 className="permission-title">Camera Access Denied</h3>
//                   <p className="permission-desc">
//                     Please allow camera access in your browser settings and refresh the page.
//                   </p>
//                   <button className="permission-btn permission-btn--retry" onClick={requestCamera}>Try Again</button>
//                 </div>
//               </div>
//             )}
//             <video ref={videoRef} autoPlay playsInline muted className="camera-video" style={filterStyle} />
//             <canvas ref={canvasRef} className="prop-canvas" />
//             <canvas ref={captureCanvasRef} style={{ display: "none" }} />
//             {countdown !== null && (
//               <div className={`countdown-overlay ${countdown === "📸" ? "countdown-snap" : ""}`}>
//                 {countdown}
//               </div>
//             )}
//             <div className="frame-counter">{photos.length} / {frameCount}</div>
//           </div>

//           <div className="props-section">
//             <p className="props-label">Props</p>
//             <div className="props-scroll">
//               {PROPS.map(p => (
//                 <button
//                   key={p.id}
//                   className={`prop-chip ${selectedProp === p.id ? "prop-chip--active" : ""}`}
//                   onClick={() => setSelectedProp(p.id)}
//                 >
//                   <PropPreview propId={p.id} />
//                   <span>{p.label}</span>
//                 </button>
//               ))}
//             </div>
//           </div>

//           <div className="controls-row">
//             <div className="timer-group">
//               {TIMERS.map(t => (
//                 <button
//                   key={t}
//                   className={`timer-btn ${timerSeconds === t ? "timer-btn--active" : ""}`}
//                   onClick={() => setTimerSeconds(t)}
//                   disabled={isShooting}
//                 >
//                   {t}s
//                 </button>
//               ))}
//             </div>
//             {!allDone ? (
//               <button
//                 className="shoot-btn"
//                 onClick={() => startShooting()}
//                 disabled={isShooting || !cameraReady}
//               >
//                 {isShooting ? `${countdown}` : "Start 📸"}
//               </button>
//             ) : (
//               <button className="shoot-btn shoot-btn--done" onClick={handleProceed}>
//                 Preview →
//               </button>
//             )}
//           </div>
//         </div>

//         <div className="strip-preview-col">
//           <p className="panel-label">Your Strip</p>
//           <div
//             className="strip-preview-outer"
//             style={{ background: stripBg, outline: stripBorder === "none" ? "none" : stripBorder }}
//           >
//             {Array.from({ length: frameCount }).map((_, i) => (
//               <div key={i} className="strip-preview-slot">
//                 {photos[i] ? (
//                   <>
//                     <img src={photos[i]} alt={`Frame ${i + 1}`} className="strip-preview-img" />
//                     <button
//                       className="retake-btn"
//                       onClick={() => startShooting(i)}
//                       disabled={isShooting}
//                       title="Retake"
//                     >↺</button>
//                   </>
//                 ) : (
//                   <span className="strip-preview-empty">
//                     {i === photos.length && isShooting ? countdown : i + 1}
//                   </span>
//                 )}
//               </div>
//             ))}
//           </div>
//           {allDone && (
//             <p className="all-done-hint">All frames captured! ✨<br />Proceed to preview.</p>
//           )}
//         </div>
//       </div>
//     </main>
//   );
// }

// function PropPreview({ propId }) {
//   const ref = useRef(null);
//   useEffect(() => {
//     const canvas = ref.current;
//     if (!canvas) return;
//     const ctx = canvas.getContext("2d");
//     ctx.clearRect(0, 0, 60, 60);
//     const drawer = PROP_DRAWERS[propId];
//     if (!drawer) {
//       ctx.strokeStyle = "#ccc"; ctx.lineWidth = 2;
//       ctx.beginPath(); ctx.moveTo(18, 18); ctx.lineTo(42, 42); ctx.stroke();
//       ctx.beginPath(); ctx.moveTo(42, 18); ctx.lineTo(18, 42); ctx.stroke();
//       return;
//     }
//     drawer(ctx, { x: 4, y: 8, w: 52, h: 50 }, null);
//   }, [propId]);
//   return <canvas ref={ref} width={60} height={60} className="prop-preview-canvas" />;
// }

import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import * as faceapi from "@vladmandic/face-api";
import { PROPS, PROP_DRAWERS } from "./propDrawers";
import "../TakePhotos.css";

// ── Filters ────────────────────────────────────────────────────────────────
const FILTERS = [
  { id: "normal",  label: "Normal",  css: "none" },
  { id: "bw",      label: "B&W",     css: "grayscale(100%)" },
  { id: "vintage", label: "Vintage", css: "sepia(65%) contrast(1.1) brightness(0.88)" },
  { id: "warm",    label: "Warm",    css: "saturate(1.4) hue-rotate(-15deg) brightness(1.06)" },
  { id: "cool",    label: "Cool",    css: "saturate(0.85) hue-rotate(20deg) brightness(1.06)" },
  { id: "fade",    label: "Fade",    css: "contrast(0.82) brightness(1.18) saturate(0.75)" },
  { id: "vivid",   label: "Vivid",   css: "saturate(1.7) contrast(1.12)" },
  { id: "matte",   label: "Matte",   css: "contrast(0.9) brightness(1.1) saturate(0.6) sepia(15%)" },
  { id: "rosy",    label: "Rosy",    css: "sepia(20%) saturate(1.3) hue-rotate(-10deg) brightness(1.05)" },
];

const TIMERS = [3, 5, 10];
const MODELS_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model";

// ── Smoothing helpers ──────────────────────────────────────────────────────
// These live OUTSIDE components so refs survive across renders without
// needing to be stored in ref objects themselves.
function makeSmoothedBox() {
  return { x: null, y: null, w: null, h: null };
}

// Exponential moving average — higher ALPHA = more responsive but jitterier
const BOX_ALPHA   = 0.18;  // face box position smoothing (lower = smoother)
const ANGLE_ALPHA_FAST = 0.20;
const ANGLE_ALPHA_SLOW = 0.08;

function smoothBox(prev, next) {
  if (prev.x === null) return { ...next };
  return {
    x: prev.x + BOX_ALPHA * (next.x - prev.x),
    y: prev.y + BOX_ALPHA * (next.y - prev.y),
    w: prev.w + BOX_ALPHA * (next.w - prev.w),
    h: prev.h + BOX_ALPHA * (next.h - prev.h),
  };
}

// ──────────────────────────────────────────────────────────────────────────
export default function TakePhotos() {
  const navigate    = useNavigate();
  const { state }   = useLocation();
  const frameCount  = state?.frameCount  ?? 3;
  const stripBg     = state?.stripBg     ?? "#f8f0e2";
  const stripBorder = state?.stripBorder ?? "none";

  const videoRef         = useRef(null);
  const canvasRef        = useRef(null);
  const captureCanvasRef = useRef(null);
  const streamRef        = useRef(null);
  const detectionRef     = useRef(null);
  const countdownRef     = useRef(null);

  // Raw detections from face-api (updated at 120ms intervals)
  const rawDetectionsRef = useRef(null);

  // Smoothed state for drawing — updated every rAF
  // Array of { face: {x,y,w,h}, landmarks, smoothedBox }
  const smoothedFacesRef = useRef([]);

  // Per-face angle smoothing
  const smoothedAnglesRef  = useRef({});   // { [idx]: smoothed angle }
  const baselineAnglesRef  = useRef({});   // { [idx]: baseline }
  const baselineCountRef   = useRef({});   // { [idx]: count }

  const [modelsLoaded,    setModelsLoaded]   = useState(false);
  const [cameraReady,     setCameraReady]    = useState(false);
  const [permissionState, setPermissionState] = useState("idle");
  const [selectedFilter,  setSelectedFilter] = useState("normal");

  // Single-person global prop
  const [globalProp, setGlobalProp] = useState("none");

  // Multi-person: { [faceIndex]: propId }
  const [faceProps,  setFaceProps]  = useState({});

  // How many faces are currently stably detected
  const [faceCount,  setFaceCount]  = useState(0);
  // Stable face count — only update UI after N consistent frames
  const faceCountBufferRef = useRef([]);
  const FACE_COUNT_STABILITY = 8; // frames to confirm face count change

  const [timerSeconds, setTimerSeconds] = useState(3);
  const [countdown,    setCountdown]    = useState(null);
  const [isShooting,   setIsShooting]   = useState(false);
  const [photos,       setPhotos]       = useState([]);
  const [retakeIndex,  setRetakeIndex]  = useState(null);

  const currentFilter = FILTERS.find(f => f.id === selectedFilter);

  // Keep stable refs for values used in rAF loop
  const globalPropRef = useRef(globalProp);
  const facePropsRef  = useRef(faceProps);
  const faceCountRef  = useRef(faceCount);
  useEffect(() => { globalPropRef.current  = globalProp;  }, [globalProp]);
  useEffect(() => { facePropsRef.current   = faceProps;   }, [faceProps]);
  useEffect(() => { faceCountRef.current   = faceCount;   }, [faceCount]);

  // ── Load models ────────────────────────────────────────────────────────
  useEffect(() => {
    async function loadModels() {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_URL),
          faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODELS_URL),
        ]);
      } catch { /* fallback */ }
      setModelsLoaded(true);
    }
    loadModels();
  }, []);

  // ── Camera ─────────────────────────────────────────────────────────────
  const requestCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setPermissionState("granted");
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => setCameraReady(true);
      }
    } catch (err) {
      console.error("Camera error:", err);
      setPermissionState("denied");
    }
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach(t => t.stop());
      cancelAnimationFrame(detectionRef.current);
      clearInterval(countdownRef.current);
    };
  }, []);

  // ── Face detection — runs at 120ms, writes to ref only ─────────────────
  // Deliberately decoupled from drawing so detection lag doesn't cause jitter.
  const faceDetectIntervalRef = useRef(null);

  useEffect(() => {
    if (!cameraReady || !modelsLoaded) return;

    async function detect() {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      try {
        const dets = await faceapi
          .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions({
            inputSize: 224,        // smaller = faster = less lag per frame
            scoreThreshold: 0.35,
          }))
          .withFaceLandmarks(true);

        if (dets && dets.length > 0) {
          rawDetectionsRef.current = dets.map(det => ({
            face: {
              x: det.detection.box.x,
              y: det.detection.box.y,
              w: det.detection.box.width,
              h: det.detection.box.height,
            },
            landmarks: {
              getLeftEye:    () => det.landmarks.getLeftEye(),
              getRightEye:   () => det.landmarks.getRightEye(),
              getNose:       () => det.landmarks.getNose(),
              getJawOutline: () => det.landmarks.getJawOutline(),
            },
          }));
        } else {
          rawDetectionsRef.current = [];
        }

        // Stable face count — buffer to avoid flickering UI
        const buf = faceCountBufferRef.current;
        const n   = dets ? dets.length : 0;
        buf.push(n);
        if (buf.length > FACE_COUNT_STABILITY) buf.shift();
        if (buf.every(v => v === buf[0])) {
          setFaceCount(buf[0]);
        }
      } catch { /* silent */ }
    }

    faceDetectIntervalRef.current = setInterval(detect, 120);
    return () => clearInterval(faceDetectIntervalRef.current);
  }, [cameraReady, modelsLoaded]);

  // ── Per-face angle smoothing (called inside rAF loop) ──────────────────
  const getSmoothedAngle = useCallback((faceIndex, rawAngle) => {
    const BASELINE_FRAMES = 15;
    const count = baselineCountRef.current[faceIndex] ?? 0;

    if (count < BASELINE_FRAMES) {
      const prev = baselineAnglesRef.current[faceIndex] ?? rawAngle;
      baselineAnglesRef.current[faceIndex] = prev + (rawAngle - prev) / (count + 1);
      baselineCountRef.current[faceIndex]  = count + 1;
    }
    const baseline = baselineAnglesRef.current[faceIndex] ?? rawAngle;

    let rel = rawAngle - baseline;
    if (rel >  Math.PI) rel -= 2 * Math.PI;
    if (rel < -Math.PI) rel += 2 * Math.PI;

    // Wider deadzone to cut micro-jitter
    const DEADZONE = 3 * Math.PI / 180;
    if (Math.abs(rel) < DEADZONE) rel = 0;
    else rel -= Math.sign(rel) * DEADZONE;

    // Adaptive alpha: slower for small movements (reduces shimmer)
    const ALPHA = Math.abs(rel) > 0.10 ? ANGLE_ALPHA_FAST : ANGLE_ALPHA_SLOW;
    const prev  = smoothedAnglesRef.current[faceIndex] ?? rel;
    let diff    = rel - prev;
    if (diff >  Math.PI) diff -= 2 * Math.PI;
    if (diff < -Math.PI) diff += 2 * Math.PI;
    const smoothed = prev + ALPHA * diff;
    smoothedAnglesRef.current[faceIndex] = smoothed;
    return smoothed;
  }, []);

  // ── Drawing loop — runs every rAF ──────────────────────────────────────
  // Applies smoothing to raw detections then draws props.
  const drawLoop = useCallback(() => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) {
      detectionRef.current = requestAnimationFrame(drawLoop);
      return;
    }

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (canvas.width !== vw || canvas.height !== vh) {
      canvas.width  = vw;
      canvas.height = vh;
    }

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, vw, vh);

    const raw  = rawDetectionsRef.current;
    const prev = smoothedFacesRef.current;

    if (raw && raw.length > 0) {
      // Merge raw detections with smoothed positions
      const next = raw.map((det, i) => {
        const prevBox = prev[i]?.smoothedBox ?? makeSmoothedBox();
        const sBox    = smoothBox(prevBox, det.face);
        return { ...det, smoothedBox: sBox };
      });
      smoothedFacesRef.current = next;

      const curFaceCount = faceCountRef.current;

      next.forEach(({ smoothedBox, landmarks }, faceIndex) => {
        const propId = curFaceCount > 1
          ? (facePropsRef.current[faceIndex] ?? "none")
          : globalPropRef.current;
        const drawer = PROP_DRAWERS[propId];
        if (!drawer) return;

        // Compute angle from LANDMARK positions (more stable than box)
        let angle = 0, px = smoothedBox.x + smoothedBox.w / 2, py = smoothedBox.y;
        if (landmarks) {
          const le  = landmarks.getLeftEye();
          const re  = landmarks.getRightEye();
          const leC = { x: le.reduce((s,p)=>s+p.x,0)/le.length, y: le.reduce((s,p)=>s+p.y,0)/le.length };
          const reC = { x: re.reduce((s,p)=>s+p.x,0)/re.length, y: re.reduce((s,p)=>s+p.y,0)/re.length };
          const rawAngle = Math.atan2(reC.y - leC.y, reC.x - leC.x);
          angle = getSmoothedAngle(faceIndex, rawAngle);
          px    = (leC.x + reC.x) / 2;
          py    = (leC.y + reC.y) / 2 - smoothedBox.h * 0.52;
        }

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.translate(-px, -py);
        drawer(ctx, smoothedBox, landmarks);
        ctx.restore();
      });

    } else {
      // No face — clear smoothed state, draw fallback preview
      smoothedFacesRef.current = [];
      const propId = globalPropRef.current;
      const drawer = PROP_DRAWERS[propId];
      if (drawer) {
        drawer(ctx, { x: vw * 0.2, y: vh * 0.05, w: vw * 0.6, h: vh * 0.75 }, null);
      }
    }

    detectionRef.current = requestAnimationFrame(drawLoop);
  }, [getSmoothedAngle]);

  useEffect(() => {
    if (cameraReady) {
      cancelAnimationFrame(detectionRef.current);
      detectionRef.current = requestAnimationFrame(drawLoop);
    }
    return () => cancelAnimationFrame(detectionRef.current);
  }, [cameraReady, drawLoop]);

  // ── Capture ────────────────────────────────────────────────────────────
  const captureFrame = useCallback(() => {
    const video   = videoRef.current;
    const overlay = canvasRef.current;
    const capture = captureCanvasRef.current;
    if (!video || !capture) return null;

    const w = video.videoWidth, h = video.videoHeight;
    capture.width = w; capture.height = h;
    const ctx = capture.getContext("2d");

    ctx.filter = currentFilter.css === "none" ? "" : currentFilter.css;
    ctx.save(); ctx.scale(-1, 1); ctx.drawImage(video, -w, 0, w, h); ctx.restore();
    ctx.filter = "";
    if (overlay) {
      ctx.save(); ctx.scale(-1, 1); ctx.drawImage(overlay, -w, 0, w, h); ctx.restore();
    }
    return capture.toDataURL("image/png");
  }, [currentFilter]);

  // ── Shoot ──────────────────────────────────────────────────────────────
  const startShooting = useCallback((retake = null) => {
    if (isShooting) return;
    setIsShooting(true);
    setRetakeIndex(retake);
    let tick = timerSeconds;
    setCountdown(tick);

    countdownRef.current = setInterval(() => {
      tick -= 1;
      if (tick > 0) { setCountdown(tick); }
      else {
        clearInterval(countdownRef.current);
        setCountdown("📸");
        setTimeout(() => {
          const dataUrl = captureFrame();
          setPhotos(prev => {
            const next = [...prev];
            if (retake !== null) next[retake] = dataUrl;
            else next.push(dataUrl);
            return next;
          });
          setCountdown(null);
          setIsShooting(false);
          setRetakeIndex(null);
        }, 300);
      }
    }, 1000);
  }, [isShooting, timerSeconds, captureFrame]);

  useEffect(() => {
    if (!isShooting && retakeIndex === null && photos.length > 0 && photos.length < frameCount) {
      const t = setTimeout(() => startShooting(), 1400);
      return () => clearTimeout(t);
    }
  }, [photos.length, isShooting, frameCount, retakeIndex]); // eslint-disable-line

  const allDone     = photos.length >= frameCount;
  const filterStyle = currentFilter.css === "none" ? {} : { filter: currentFilter.css };
  const multiface   = faceCount > 1;

  const handleFacePropSelect = useCallback((faceIndex, propId) => {
    setFaceProps(prev => ({ ...prev, [faceIndex]: propId }));
  }, []);

  function handleProceed() {
    navigate("/CustomizePhotostrip", { state: { ...state, photos, stripBg, stripBorder } });
  }

  return (
    <main>
      <div className="progress-container">
        <div className="step active">Choose Frame</div>
        <div className="line" />
        <div className="step active">Take Photos & Preview</div>
        <div className="line" />
        <div className="step">Customize</div>
        <div className="line" />
        <div className="step">Download &amp; Share</div>
      </div>

      <p className="layout-text">Strike a pose! ✦ </p>
      <div className="center-layout-animation" />

      <div className="takephotos-grid">
        <div className="camera-col">

          {/* Filter strip */}
          <div className="filter-scroll">
            {FILTERS.map(f => (
              <button
                key={f.id}
                className={`filter-chip ${selectedFilter === f.id ? "filter-chip--active" : ""}`}
                onClick={() => setSelectedFilter(f.id)}
              >
                <span className="filter-preview" style={{ filter: f.css === "none" ? "" : f.css }} />
                <span>{f.label}</span>
              </button>
            ))}
          </div>

          {/* Camera viewport */}
          <div className="camera-viewport">
            {permissionState === "idle" && (
              <div className="permission-gate">
                <div className="permission-card">
                  <div className="permission-icon">📷</div>
                  <h3 className="permission-title">Camera Access Needed</h3>
                  <p className="permission-desc">
                    We need your camera to take photos and apply AR props.
                    Your camera is only used while you're on this page.
                  </p>
                  <button className="permission-btn" onClick={requestCamera}>Allow Camera</button>
                </div>
              </div>
            )}
            {permissionState === "denied" && (
              <div className="permission-gate permission-gate--denied">
                <div className="permission-card">
                  <div className="permission-icon">🚫</div>
                  <h3 className="permission-title">Camera Access Denied</h3>
                  <p className="permission-desc">
                    Please allow camera access in your browser settings and refresh the page.
                  </p>
                  <button className="permission-btn permission-btn--retry" onClick={requestCamera}>Try Again</button>
                </div>
              </div>
            )}
            <video ref={videoRef} autoPlay playsInline muted className="camera-video" style={filterStyle} />
            <canvas ref={canvasRef} className="prop-canvas" />
            <canvas ref={captureCanvasRef} style={{ display: "none" }} />
            {countdown !== null && (
              <div className={`countdown-overlay ${countdown === "📸" ? "countdown-snap" : ""}`}>
                {countdown}
              </div>
            )}
            <div className="frame-counter">{photos.length} / {frameCount}</div>
          </div>

          {/* ── Props section ── */}
          {/* Single person: one shared prop picker, same as original */}
          {!multiface && (
            <div className="props-section">
              <p className="props-label">Props</p>
              <div className="props-scroll">
                {PROPS.map(p => (
                  <button
                    key={p.id}
                    className={`prop-chip ${globalProp === p.id ? "prop-chip--active" : ""}`}
                    onClick={() => setGlobalProp(p.id)}
                  >
                    <PropPreview propId={p.id} />
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Multiple people: one labelled props-section per person */}
          {multiface && (
            <div className="props-section">
              <p className="props-label">🎉 {faceCount} people detected — each pick a prop!</p>
              {Array.from({ length: faceCount }).map((_, i) => (
                <div key={i} style={{ marginBottom: i < faceCount - 1 ? "10px" : 0 }}>
                  <p className="props-label" style={{ fontSize: "0.78rem", marginBottom: 4, opacity: 0.7 }}>
                    Person {i + 1}
                  </p>
                  <div className="props-scroll">
                    {PROPS.map(p => (
                      <button
                        key={p.id}
                        className={`prop-chip ${(faceProps[i] ?? "none") === p.id ? "prop-chip--active" : ""}`}
                        onClick={() => handleFacePropSelect(i, p.id)}
                      >
                        <PropPreview propId={p.id} />
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Controls */}
          <div className="controls-row">
            <div className="timer-group">
              {TIMERS.map(t => (
                <button
                  key={t}
                  className={`timer-btn ${timerSeconds === t ? "timer-btn--active" : ""}`}
                  onClick={() => setTimerSeconds(t)}
                  disabled={isShooting}
                >
                  {t}s
                </button>
              ))}
            </div>
            {!allDone ? (
              <button
                className="shoot-btn"
                onClick={() => startShooting()}
                disabled={isShooting || !cameraReady}
              >
                {isShooting ? `${countdown}` : "Start 📸"}
              </button>
            ) : (
              <button className="shoot-btn shoot-btn--done" onClick={handleProceed}>
                Customize →
              </button>
            )}
          </div>

        </div>{/* end camera-col */}

        {/* Strip preview — identical to original */}
        <div className="strip-preview-col">
          <p className="panel-label">Your Strip</p>
          <div
            className="strip-preview-outer"
            style={{ background: stripBg, outline: stripBorder === "none" ? "none" : stripBorder }}
          >
            {Array.from({ length: frameCount }).map((_, i) => (
              <div key={i} className="strip-preview-slot">
                {photos[i] ? (
                  <>
                    <img src={photos[i]} alt={`Frame ${i + 1}`} className="strip-preview-img" />
                    <button
                      className="retake-btn"
                      onClick={() => startShooting(i)}
                      disabled={isShooting}
                      title="Retake"
                    >↺</button>
                  </>
                ) : (
                  <span className="strip-preview-empty">
                    {i === photos.length && isShooting ? countdown : i + 1}
                  </span>
                )}
              </div>
            ))}
          </div>
          {allDone && (
            <p className="all-done-hint">All frames captured! ✨<br />Proceed to preview.</p>
          )}
        </div>

      </div>
    </main>
  );
}

function PropPreview({ propId }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 60, 60);
    const drawer = PROP_DRAWERS[propId];
    if (!drawer) {
      ctx.strokeStyle = "#ccc"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(18, 18); ctx.lineTo(42, 42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(42, 18); ctx.lineTo(18, 42); ctx.stroke();
      return;
    }
    drawer(ctx, { x: 4, y: 8, w: 52, h: 50 }, null);
  }, [propId]);
  return <canvas ref={ref} width={60} height={60} className="prop-preview-canvas" />;
}
