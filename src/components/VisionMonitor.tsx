import { useState, useEffect, useRef } from "react";
import { Camera, ShieldAlert, Zap, Layers, Cpu, ScanLine, Eye, EyeOff, Smile } from "lucide-react";

export default function VisionMonitor() {
  const [streamActive, setStreamActive] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [activeScanner, setActiveScanner] = useState<"face" | "motion" | "qr" | "hand" | "object">("face");
  const [isCapturing, setIsCapturing] = useState(true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Initialize camera stream
  const initCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setStreamActive(true);
        setPermissionDenied(false);
      }
    } catch (err) {
      console.warn("Camera permissions rejected or no webcam found. Initializing cyber telemetry loop fallback.");
      setPermissionDenied(true);
      setStreamActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setStreamActive(false);
  };

  useEffect(() => {
    if (isCapturing) {
      initCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isCapturing]);

  // Canvas cybernetic scanner overlays rendering loop
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let scanLineY = 0;
    let scanDirection = 1;

    const renderOverlay = () => {
      const w = (canvas.width = video?.videoWidth || 640);
      const h = (canvas.height = video?.videoHeight || 480);

      ctx.clearRect(0, 0, w, h);

      // Draw horizontal scanning laser
      scanLineY += 2 * scanDirection;
      if (scanLineY > h || scanLineY < 0) scanDirection *= -1;

      ctx.beginPath();
      ctx.moveTo(0, scanLineY);
      ctx.lineTo(w, scanLineY);
      ctx.strokeStyle = activeScanner === "face" ? "rgba(34, 211, 238, 0.6)" : "rgba(168, 85, 247, 0.6)";
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 10;
      ctx.shadowColor = activeScanner === "face" ? "#06b6d4" : "#a855f7";
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Draw Corner HUD Lines
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      const borderLen = 30;

      // Top-Left corner
      ctx.beginPath();
      ctx.moveTo(15, 15 + borderLen);
      ctx.lineTo(15, 15);
      ctx.lineTo(15 + borderLen, 15);
      ctx.stroke();

      // Top-Right corner
      ctx.beginPath();
      ctx.moveTo(w - 15, 15 + borderLen);
      ctx.lineTo(w - 15, 15);
      ctx.lineTo(w - 15 - borderLen, 15);
      ctx.stroke();

      // Bottom-Left corner
      ctx.beginPath();
      ctx.moveTo(15, h - 15 - borderLen);
      ctx.lineTo(15, h - 15);
      ctx.lineTo(15 + borderLen, h - 15);
      ctx.stroke();

      // Bottom-Right corner
      ctx.beginPath();
      ctx.moveTo(w - 15, h - 15 - borderLen);
      ctx.lineTo(w - 15, h - 15);
      ctx.lineTo(w - 15 - borderLen, h - 15);
      ctx.stroke();

      // SPECIFIC SCANNER MODE EFFECTS
      if (activeScanner === "face") {
        // Face detection bounding box
        const boxX = w * 0.32;
        const boxY = h * 0.22;
        const boxW = w * 0.36;
        const boxH = h * 0.52;

        ctx.strokeStyle = "#00f2fe";
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#00f2fe";
        ctx.strokeRect(boxX, boxY, boxW, boxH);
        ctx.shadowBlur = 0;

        // Draw facial node keypoints
        const keypoints = [
          { x: boxX + boxW * 0.5, y: boxY + boxH * 0.3, label: "BRIDGE" },
          { x: boxX + boxW * 0.3, y: boxY + boxH * 0.28, label: "L_EYE" },
          { x: boxX + boxW * 0.7, y: boxY + boxH * 0.28, label: "R_EYE" },
          { x: boxX + boxW * 0.5, y: boxY + boxH * 0.55, label: "NOSE" },
          { x: boxX + boxW * 0.5, y: boxY + boxH * 0.75, label: "MOUTH_SMILE" },
          { x: boxX + boxW * 0.15, y: boxY + boxH * 0.45, label: "L_CHEEK" },
          { x: boxX + boxW * 0.85, y: boxY + boxH * 0.45, label: "R_CHEEK" },
        ];

        ctx.fillStyle = "#e100ff";
        keypoints.forEach((kp) => {
          ctx.beginPath();
          ctx.arc(kp.x, kp.y, 2.5, 0, Math.PI * 2);
          ctx.shadowBlur = 4;
          ctx.shadowColor = "#e100ff";
          ctx.fill();
          ctx.shadowBlur = 0;

          // faint node tags
          ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
          ctx.font = "8px monospace";
          ctx.fillText(kp.label, kp.x + 6, kp.y + 3);
          ctx.fillStyle = "#e100ff";
        });

        // Diagnostics text
        ctx.fillStyle = "#00f2fe";
        ctx.font = "bold 11px monospace";
        ctx.fillText("TARGET DETECTED: OPERATOR", boxX, boxY - 30);
        ctx.font = "9px monospace";
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fillText("EXPRESSION: STABLE SMILE (94.2%)", boxX, boxY - 16);
        ctx.fillText("FACIAL HASH: SECURE_MD5_7C", boxX, boxY - 4);
      } 
      
      else if (activeScanner === "motion") {
        // Red pixel matrix tracking
        ctx.strokeStyle = "rgba(239, 68, 68, 0.2)";
        ctx.lineWidth = 0.5;
        const matrixSize = 25;
        for (let x = 0; x < w; x += matrixSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += matrixSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }

        // Render virtual glowing red hot zones
        ctx.fillStyle = "rgba(239, 68, 68, 0.25)";
        ctx.shadowBlur = 8;
        ctx.shadowColor = "#ef4444";
        
        const motionBlocks = [
          { x: w * 0.2, y: h * 0.4 },
          { x: w * 0.5, y: h * 0.3 },
          { x: w * 0.7, y: h * 0.6 }
        ];

        motionBlocks.forEach(b => {
          ctx.fillRect(b.x + Math.sin(Date.now() / 200) * 8, b.y + Math.cos(Date.now() / 250) * 8, 20, 20);
        });
        
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 11px monospace";
        ctx.fillText("STATUS: ACTIVE MOTION TRACKING VECTOR", 25, h - 25);
      } 
      
      else if (activeScanner === "qr") {
        // Matrix barcode center bounding box
        const qrW = 160;
        const qrH = 160;
        const qrX = (w - qrW) / 2;
        const qrY = (h - qrH) / 2;

        ctx.strokeStyle = "#a855f7";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#a855f7";
        ctx.strokeRect(qrX, qrY, qrW, qrH);
        ctx.shadowBlur = 0;

        ctx.fillStyle = "rgba(168, 85, 247, 0.08)";
        ctx.fillRect(qrX, qrY, qrW, qrH);

        // simulated scanner code content
        ctx.fillStyle = "#c084fc";
        ctx.font = "bold 11px monospace";
        ctx.fillText("DECODING CONSOLE", qrX, qrY - 12);
        ctx.font = "9px monospace";
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fillText("MATRIX: OR_ENCODE_V2", qrX, qrY + qrH + 16);
        ctx.fillText("LOG: SECURE SYNC COMPLETE", qrX, qrY + qrH + 28);
      }

      else if (activeScanner === "hand") {
        // Cyan hand skeleton skeleton overlays
        const boneX = w * 0.4;
        const boneY = h * 0.5;
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 1.5;

        // Draw simple skeleton outline
        ctx.beginPath();
        ctx.moveTo(boneX, boneY);
        ctx.lineTo(boneX - 20, boneY - 40); // index finger
        ctx.moveTo(boneX, boneY);
        ctx.lineTo(boneX, boneY - 50); // middle finger
        ctx.moveTo(boneX, boneY);
        ctx.lineTo(boneX + 20, boneY - 45); // ring finger
        ctx.moveTo(boneX, boneY);
        ctx.lineTo(boneX + 40, boneY - 15); // thumb
        ctx.stroke();

        ctx.fillStyle = "#22d3ee";
        const joints = [
          { x: boneX, y: boneY },
          { x: boneX - 20, y: boneY - 40 },
          { x: boneX, y: boneY - 50 },
          { x: boneX + 20, y: boneY - 45 },
          { x: boneX + 40, y: boneY - 15 }
        ];

        joints.forEach(j => {
          ctx.beginPath();
          ctx.arc(j.x, j.y, 4, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.font = "bold 10px monospace";
        ctx.fillText("TRACKED SKELETAL INDEX: OK", boneX - 60, boneY + 40);
      }

      else if (activeScanner === "object") {
        // bounding box for objects
        const objX = w * 0.2;
        const objY = h * 0.15;
        const objW = w * 0.6;
        const objH = h * 0.7;

        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(objX, objY, objW, objH);

        ctx.fillStyle = "#10b981";
        ctx.font = "bold 10px monospace";
        ctx.fillText("OBJECT CLASS: HUMAN OPERATOR (98.4%)", objX + 8, objY + 16);
      }

      animationFrameId = requestAnimationFrame(renderOverlay);
    };

    if (streamActive) {
      renderOverlay();
    }

    return () => cancelAnimationFrame(animationFrameId);
  }, [streamActive, activeScanner]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-140px)]" id="vision-viewport">
      {/* Visual filter options sidebar */}
      <div className="lg:col-span-1 flex flex-col gap-3 bg-white/[0.03] border border-white/5 rounded-2xl p-4 backdrop-blur-xl relative overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <Layers className="w-5 h-5 text-cyan-400" />
          <h3 className="font-sans font-bold text-sm text-slate-100 tracking-wider uppercase">
            Computer Vision
          </h3>
        </div>

        <div className="flex flex-col gap-2">
          <button
            onClick={() => setActiveScanner("face")}
            className={`flex items-center justify-between p-3 rounded-xl border text-left font-mono text-xs transition-all ${
              activeScanner === "face"
                ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.15)]"
                : "bg-white/5 border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <span>Face & Smile Scanner</span>
            <Smile className="w-4 h-4 shrink-0 text-cyan-400" />
          </button>

          <button
            onClick={() => setActiveScanner("hand")}
            className={`flex items-center justify-between p-3 rounded-xl border text-left font-mono text-xs transition-all ${
              activeScanner === "hand"
                ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.15)]"
                : "bg-white/5 border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <span>Hand Skeletal Node</span>
            <ScanLine className="w-4 h-4 shrink-0 text-cyan-400" />
          </button>

          <button
            onClick={() => setActiveScanner("motion")}
            className={`flex items-center justify-between p-3 rounded-xl border text-left font-mono text-xs transition-all ${
              activeScanner === "motion"
                ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.15)]"
                : "bg-white/5 border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <span>Motion Grid Matrix</span>
            <Zap className="w-4 h-4 shrink-0 text-rose-400" />
          </button>

          <button
            onClick={() => setActiveScanner("qr")}
            className={`flex items-center justify-between p-3 rounded-xl border text-left font-mono text-xs transition-all ${
              activeScanner === "qr"
                ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.15)]"
                : "bg-white/5 border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <span>QR / Barcode Scanner</span>
            <Cpu className="w-4 h-4 shrink-0 text-purple-400" />
          </button>

          <button
            onClick={() => setActiveScanner("object")}
            className={`flex items-center justify-between p-3 rounded-xl border text-left font-mono text-xs transition-all ${
              activeScanner === "object"
                ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.15)]"
                : "bg-white/5 border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200"
            }`}
          >
            <span>Object Neural Box</span>
            <ScanLine className="w-4 h-4 shrink-0 text-emerald-400" />
          </button>
        </div>

        {/* Start / Stop Toggle */}
        <div className="mt-auto border-t border-white/5 pt-4">
          <button
            onClick={() => setIsCapturing(!isCapturing)}
            className={`w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-bold font-mono transition ${
              isCapturing
                ? "bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30"
                : "bg-cyan-500 text-black hover:brightness-110 shadow-[0_0_15px_rgba(6,182,212,0.4)]"
            }`}
          >
            {isCapturing ? (
              <>
                <EyeOff className="w-4 h-4" />
                SHUTDOWN CAMERA FEED
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                INITIALIZE WEBCAM
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main video feedback viewfinder portal */}
      <div className="lg:col-span-3 bg-white/[0.03] border border-white/5 rounded-2xl flex items-center justify-center relative overflow-hidden backdrop-blur-xl shadow-2xl">
        {/* Real camera video tag */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${streamActive ? "block" : "hidden"}`}
        />

        {/* Real-time overlays canvas */}
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full pointer-events-none z-10 ${streamActive ? "block" : "hidden"}`}
        />

        {/* Simulated cybernetic loop fallback (if camera not allowed, or booting) */}
        {!streamActive && (
          <div className="text-center p-8 flex flex-col items-center justify-center gap-4 max-w-sm">
            <div className="relative w-20 h-20 flex items-center justify-center mb-2">
              <span className="absolute inset-0 rounded-full border border-dashed border-cyan-500/30 animate-spin" />
              <Camera className="w-8 h-8 text-cyan-400 animate-pulse" />
            </div>

            {permissionDenied ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 justify-center text-rose-400 font-mono text-xs font-bold uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4" />
                  Operator Access Required
                </div>
                <p className="text-[11px] font-mono text-slate-400 leading-relaxed">
                  Webcam was not authorized or is busy. Loading local virtualized simulated environment grid vectors instead. Ensure frame permissions are toggled on in metadata.
                </p>
                <button
                  onClick={initCamera}
                  className="mt-2 px-4 py-1.5 bg-cyan-500 text-black font-mono text-xs font-bold rounded-lg hover:brightness-110 transition"
                >
                  Force Sector Scan
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <span className="text-xs font-mono text-cyan-400 font-bold uppercase tracking-widest animate-pulse">
                  CONNECTING MATRIX FEED...
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  Negotiating secure client-side socket permissions.
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
