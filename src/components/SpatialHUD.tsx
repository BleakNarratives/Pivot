import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Camera, RefreshCw, Eye, Sparkles, Volume2, VolumeX, Vibrate, Crosshair, Zap, Sliders, ShieldCheck } from 'lucide-react';
import { GestureState, CameraFacing, DeviceBearing, HapticSettings } from '../types';
import { spatialVision, VisionDetectionResult } from '../utils/visionEngine';
import { audioHaptics } from '../utils/audioHaptics';
import { stegoTopology } from '../utils/stegoTopology';

interface SpatialHUDProps {
  gestureState: GestureState;
  onGestureUpdate: (result: VisionDetectionResult) => void;
  deviceBearing: DeviceBearing;
  hapticSettings: HapticSettings;
  onToggleHaptics: () => void;
  onToggleAudio: () => void;
}

export const SpatialHUD: React.FC<SpatialHUDProps> = ({
  gestureState,
  onGestureUpdate,
  deviceBearing,
  hapticSettings,
  onToggleHaptics,
  onToggleAudio,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [facingMode, setFacingMode] = useState<CameraFacing>('user');
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [fps, setFps] = useState<number>(60);
  const [useSimulation, setUseSimulation] = useState<boolean>(false);
  const [simProximity, setSimProximity] = useState<number>(0.35);
  const [simCentroid, setSimCentroid] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const [simIsOk, setSimIsOk] = useState<boolean>(true);

  const prevOkRef = useRef<boolean>(false);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const frameCountRef = useRef<number>(0);

  // Initialize camera stream
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        spatialVision.setVideoSource(videoRef.current);
        setCameraActive(true);
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setCameraError('Camera stream inaccessible. Simulation rig auto-activated.');
      setCameraActive(false);
      setUseSimulation(true);
    }
  }, [facingMode]);

  useEffect(() => {
    startCamera();
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [startCamera]);

  // Main Vision & Telemetry Loop
  useEffect(() => {
    const loop = () => {
      const now = performance.now();
      frameCountRef.current++;
      if (now - lastTimeRef.current >= 1000) {
        setFps(Math.round((frameCountRef.current * 1000) / (now - lastTimeRef.current)));
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }

      let result: VisionDetectionResult;
      if (useSimulation || !cameraActive) {
        result = spatialVision.processFrame({
          isHandDetected: true,
          isOkGesture: simIsOk,
          normalizedProximity: simProximity,
          centroid: simCentroid,
          confidence: simIsOk ? 0.96 : 0.2,
        });
      } else {
        result = spatialVision.processFrame();
      }

      onGestureUpdate(result);

      // Trigger gesture lock/unlock sound & haptics
      if (result.gestureState.isOkGesture !== prevOkRef.current) {
        audioHaptics.playGestureLockSound(result.gestureState.isOkGesture);
        audioHaptics.triggerLockHaptic(result.gestureState.isOkGesture);
        prevOkRef.current = result.gestureState.isOkGesture;
      }

      // Update continuous spatial audio / haptics if OK gesture is active
      if (result.gestureState.isOkGesture) {
        audioHaptics.updateSpatialFeedback(
          result.gestureState.zoomFactor,
          result.gestureState.normalizedProximity,
          result.gestureState.centroid.x,
          hapticSettings.audioFeedbackEnabled,
          hapticSettings.enabled,
          hapticSettings.intensity
        );

        // Feed steganographic telemetry
        stegoTopology.ingestTelemetry(
          result.gestureState.zoomVelocity,
          deviceBearing.motionAcc.x + deviceBearing.motionAcc.y,
          result.gestureState.confidence
        );
      } else {
        audioHaptics.stopDrone();
      }

      // Draw cybernetic HUD overlay
      drawHUD(result);

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [useSimulation, cameraActive, simProximity, simCentroid, simIsOk, hapticSettings, deviceBearing, onGestureUpdate]);

  const drawHUD = (result: VisionDetectionResult) => {
    const canvas = hudCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const { gestureState, landmarks } = result;

    const w = canvas.width;
    const h = canvas.height;

    // Corner tech brackets
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.5;
    const bracketSize = 16;
    
    // Top-left
    ctx.beginPath();
    ctx.moveTo(8, 8 + bracketSize); ctx.lineTo(8, 8); ctx.lineTo(8 + bracketSize, 8); ctx.stroke();
    // Top-right
    ctx.beginPath();
    ctx.moveTo(w - 8 - bracketSize, 8); ctx.lineTo(w - 8, 8); ctx.lineTo(w - 8, 8 + bracketSize); ctx.stroke();
    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(8, h - 8 - bracketSize); ctx.lineTo(8, h - 8); ctx.lineTo(8 + bracketSize, h - 8); ctx.stroke();
    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(w - 8 - bracketSize, h - 8); ctx.lineTo(w - 8, h - 8); ctx.lineTo(w - 8, h - 8 - bracketSize); ctx.stroke();

    if (gestureState.isHandDetected) {
      const cx = gestureState.centroid.x * w;
      const cy = gestureState.centroid.y * h;
      const ringR = Math.max(16, gestureState.ringRadius * (w / 160));

      // Draw Calibrated Finger Cap Overlays if available
      const caps = gestureState.fingerCaps;
      if (caps) {
        const thumb = caps.thumb?.currentPos;
        const index = caps.index?.currentPos;
        const middle = caps.middle?.currentPos;
        const ring = caps.ring?.currentPos;
        const pinky = caps.pinky?.currentPos;

        // Draw kinematic skeletal bones between caps
        const drawLink = (p1?: { x: number; y: number }, p2?: { x: number; y: number }, col = 'rgba(6,182,212,0.4)') => {
          if (!p1 || !p2) return;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p1.x * w, p1.y * h);
          ctx.lineTo(p2.x * w, p2.y * h);
          ctx.stroke();
        };

        if (thumb && index) {
          const isPinch = gestureState.kinematics?.isPinching || gestureState.isOkGesture;
          drawLink(thumb, index, isPinch ? '#10b981' : 'rgba(6,182,212,0.5)');
        }
        if (index && middle) drawLink(index, middle);
        if (middle && ring) drawLink(middle, ring);
        if (ring && pinky) drawLink(ring, pinky);

        // Draw each active cap
        (Object.keys(caps) as (keyof typeof caps)[]).forEach((k) => {
          const cap = caps[k];
          if (!cap || !cap.active) return;
          const px = cap.currentPos.x * w;
          const py = cap.currentPos.y * h;

          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, cap.isDetected ? 6 : 4, 0, Math.PI * 2);
          ctx.strokeStyle = cap.colorHex;
          ctx.lineWidth = 2;
          ctx.shadowColor = cap.colorHex;
          ctx.shadowBlur = cap.isDetected ? 8 : 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = cap.isDetected ? cap.colorHex : 'rgba(255,255,255,0.4)';
          ctx.fill();

          ctx.font = '8px monospace';
          ctx.fillStyle = '#e2e8f0';
          ctx.shadowColor = '#000';
          ctx.shadowBlur = 3;
          ctx.fillText(cap.name.substring(0, 1), px + 8, py + 3);
          ctx.restore();
        });
      }

      if (gestureState.isOkGesture) {
        // High-tech OK Sign Target Ring
        const tierColor =
          gestureState.tier === 'tier-4-critical' ? '#ef4444' :
          gestureState.tier === 'tier-3-high' ? '#f59e0b' :
          gestureState.tier === 'tier-2-moderate' ? '#10b981' : '#38bdf8';

        // Outer rotating dashed targeting reticle
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = tierColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, ringR + 8, 0, Math.PI * 2);
        ctx.stroke();

        // Inner solid glow circle
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        // Crosshairs
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.beginPath();
        ctx.moveTo(-ringR - 12, 0); ctx.lineTo(-ringR + 4, 0);
        ctx.moveTo(ringR - 4, 0); ctx.lineTo(ringR + 12, 0);
        ctx.moveTo(0, -ringR - 12); ctx.lineTo(0, -ringR + 4);
        ctx.moveTo(0, ringR - 4); ctx.lineTo(0, ringR + 12);
        ctx.stroke();

        // Reticle Center Dot
        ctx.fillStyle = tierColor;
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        // Proximity Zoom HUD Tag
        ctx.font = '600 11px JetBrains Mono';
        ctx.fillStyle = tierColor;
        ctx.fillText(`OK PINCH · ${gestureState.zoomFactor}x`, ringR + 14, 4);

        ctx.font = '500 9px JetBrains Mono';
        ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
        ctx.fillText(`PROX: ${Math.round(gestureState.normalizedProximity * 100)}%`, ringR + 14, 16);
        ctx.restore();
      } else {
        // Hand detected but not making OK sign
        ctx.strokeStyle = 'rgba(234, 179, 8, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = '500 10px JetBrains Mono';
        ctx.fillStyle = 'rgba(234, 179, 8, 0.9)';
        ctx.fillText('AWAITING PINCH...', cx + 30, cy + 4);
      }
    }
  };

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  return (
    <div id="spatial-hud-root" className="relative flex flex-col bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-3.5 shadow-2xl overflow-hidden">
      {/* HUD Header */}
      <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="relative flex h-2.5 w-2.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${gestureState.isOkGesture ? 'bg-emerald-400' : 'bg-cyan-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${gestureState.isOkGesture ? 'bg-emerald-500' : 'bg-cyan-500'}`}></span>
          </div>
          <span className="text-[11px] font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
            Spatial Input Layers
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono text-slate-300 px-2 py-0.5 rounded-lg bg-white/5 border border-white/10">
            {fps} FPS
          </span>
          <button
            id="btn-toggle-camera-facing"
            onClick={toggleCameraFacing}
            title="Switch front/rear camera"
            className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            id="btn-toggle-audio-feedback"
            onClick={onToggleAudio}
            title="Toggle Spatial Audio Synth"
            className={`p-1.5 rounded-lg transition ${hapticSettings.audioFeedbackEnabled ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.25)]' : 'bg-white/5 text-slate-400 border border-white/10'}`}
          >
            {hapticSettings.audioFeedbackEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            id="btn-toggle-haptics-feedback"
            onClick={onToggleHaptics}
            title="Toggle Tiered Haptics"
            className={`p-1.5 rounded-lg transition ${hapticSettings.enabled ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-[0_0_8px_rgba(168,85,247,0.25)]' : 'bg-white/5 text-slate-400 border border-white/10'}`}
          >
            <Vibrate className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Video & HUD Canvas Viewport (Frosted Glass Container) */}
      <div className="relative aspect-video w-full rounded-xl bg-slate-950/60 backdrop-blur-md overflow-hidden border border-white/10">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 w-full h-full object-cover transform ${facingMode === 'user' ? 'scale-x-[-1]' : ''} ${!cameraActive ? 'opacity-20' : 'opacity-85'}`}
        />

        <canvas
          ref={hudCanvasRef}
          width={320}
          height={180}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* Top-left Proximity Speedometer Badge */}
        <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-2 bg-slate-900/80 backdrop-blur-xl px-2.5 py-1 rounded-lg border border-white/15 shadow-xl">
          <Crosshair className={`w-3.5 h-3.5 ${gestureState.isOkGesture ? 'text-emerald-400 animate-spin' : 'text-cyan-400'}`} />
          <div className="flex flex-col">
            <span className="text-[8px] font-mono uppercase tracking-widest text-slate-400 leading-tight">Scale Factor</span>
            <span className="text-xs font-mono font-bold text-cyan-300 leading-none">{gestureState.zoomFactor.toFixed(1)}×</span>
          </div>
        </div>

        {/* Top-right Status / Facing badge */}
        <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-xl px-2 py-1 rounded-lg border border-white/15 text-[10px] font-mono text-slate-200">
          <Camera className="w-3 h-3 text-cyan-400" />
          <span className="uppercase">{facingMode === 'user' ? 'Front' : 'Rear'}</span>
        </div>

        {/* Bottom Gesture Overlay Ribbon */}
        <div className="absolute bottom-2 inset-x-2 z-20 flex items-center justify-between bg-slate-900/85 backdrop-blur-xl px-2.5 py-1.5 rounded-lg border border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-[9px] uppercase tracking-wider text-slate-400">Gesture:</span>
            <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded ${
              gestureState.isOkGesture 
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]' 
                : gestureState.isHandDetected 
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-white/5 text-slate-400 border border-white/10'
            }`}>
              {gestureState.isOkGesture ? 'OK_SIGN (LOCKED)' : gestureState.isHandDetected ? 'HAND DETECTED' : 'AWAITING GESTURE'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[9px] uppercase tracking-wider text-slate-400">Proximity:</span>
            <span className="text-[10px] font-mono font-bold text-cyan-300">
              {(gestureState.normalizedProximity * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      {/* Proximity & Simulation Rig Controller */}
      <div className="mt-2.5 pt-2.5 border-t border-white/10 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <button
            id="btn-toggle-simulation-rig"
            onClick={() => setUseSimulation(!useSimulation)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-mono transition backdrop-blur-md ${
              useSimulation 
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-[0_0_10px_rgba(6,182,212,0.2)]' 
                : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
            }`}
          >
            <Sliders className="w-3 h-3" />
            <span>{useSimulation ? 'Manual Rig (Active)' : 'Enable Manual Test Rig'}</span>
          </button>

          <span className="text-[10px] font-mono text-slate-400">
            Tier: <strong className="text-cyan-300">{gestureState.tier.replace('tier-', 'T-').toUpperCase()}</strong>
          </span>
        </div>

        {useSimulation && (
          <div className="p-3 rounded-xl bg-white/5 backdrop-blur-lg border border-white/10 flex flex-col gap-2.5 animate-fadeIn">
            <div className="flex items-center justify-between text-[11px] font-mono text-cyan-300">
              <span>Simulated Hand Proximity</span>
              <span>{simProximity.toFixed(2)}m</span>
            </div>
            <input
              id="slider-sim-proximity"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={simProximity}
              onChange={(e) => setSimProximity(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-1.5 text-[11px] font-mono text-slate-200 cursor-pointer">
                <input
                  id="chk-sim-ok-gesture"
                  type="checkbox"
                  checked={simIsOk}
                  onChange={(e) => setSimIsOk(e.target.checked)}
                  className="rounded bg-white/10 border-white/20 text-cyan-400 focus:ring-0"
                />
                <span>Simulate "OK" Pinch Sign</span>
              </label>

              <div className="flex gap-1.5">
                <button
                  onClick={() => setSimProximity(0.1)}
                  className="text-[9px] font-mono px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
                >
                  Far (1×)
                </button>
                <button
                  onClick={() => setSimProximity(0.5)}
                  className="text-[9px] font-mono px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
                >
                  Mid (5×)
                </button>
                <button
                  onClick={() => setSimProximity(0.95)}
                  className="text-[9px] font-mono px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
                >
                  Close (10×)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
