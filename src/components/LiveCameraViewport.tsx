import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Camera, Eye, Zap, Crosshair, AlertCircle, RefreshCw, Hand, Sliders, Volume2, Sparkles, Pipette } from 'lucide-react';
import { GestureState, CameraFacing, Point2D, FingerId, FingerCapConfig } from '../types';
import { spatialVision, VisionDetectionResult } from '../utils/visionEngine';
import { fingerCapEngine } from '../utils/fingerCapEngine';
import { audioHaptics } from '../utils/audioHaptics';

interface LiveCameraViewportProps {
  gestureState: GestureState;
  onGestureUpdate: (result: VisionDetectionResult) => void;
  selectedSampleFinger: FingerId | null;
  onColorSampled: (finger: FingerId, hex: string) => void;
  audioFeedbackEnabled: boolean;
  hapticEnabled: boolean;
  hapticIntensity: number;
}

export const LiveCameraViewport: React.FC<LiveCameraViewportProps> = ({
  gestureState,
  onGestureUpdate,
  selectedSampleFinger,
  onColorSampled,
  audioFeedbackEnabled,
  hapticEnabled,
  hapticIntensity,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [facingMode, setFacingMode] = useState<CameraFacing>('user');
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [fps, setFps] = useState<number>(60);
  const [simPos, setSimPos] = useState<Point2D>({ x: 0.5, y: 0.5 });
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simPinch, setSimPinch] = useState<boolean>(false);
  const [simDepth, setSimDepth] = useState<number>(0.4);
  const [sampleFlash, setSampleFlash] = useState<{ x: number; y: number; color: string } | null>(null);

  const prevOkRef = useRef<boolean>(false);
  const frameCountRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(performance.now());
  const animFrameRef = useRef<number | null>(null);

  // Initialize camera stream
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        spatialVision.setVideoSource(videoRef.current);
        setCameraActive(true);
        setIsSimulating(false);
      }
    } catch (err: any) {
      console.warn('Camera access unavailable:', err);
      setCameraError('Camera stream inaccessible. Interactive simulation active.');
      setCameraActive(false);
      setIsSimulating(true);
    }
  }, [facingMode]);

  useEffect(() => {
    startCamera();
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
      }
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [startCamera]);

  // Main Detection & Render Loop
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
      if (isSimulating || !cameraActive) {
        result = spatialVision.processFrame({
          isHandDetected: true,
          isOkGesture: simPinch,
          normalizedProximity: simDepth,
          centroid: simPos,
          confidence: simPinch ? 0.98 : 0.4,
        });
      } else {
        result = spatialVision.processFrame();
      }

      onGestureUpdate(result);

      // Sound & haptic triggers on gesture lock
      if (result.gestureState.isOkGesture !== prevOkRef.current) {
        audioHaptics.playGestureLockSound(result.gestureState.isOkGesture);
        audioHaptics.triggerLockHaptic(result.gestureState.isOkGesture);
        prevOkRef.current = result.gestureState.isOkGesture;
      }

      // Continuous spatial audio feedback
      if (result.gestureState.isOkGesture) {
        audioHaptics.updateSpatialFeedback(
          result.gestureState.zoomFactor,
          result.gestureState.normalizedProximity,
          result.gestureState.centroid.x,
          audioFeedbackEnabled,
          hapticEnabled,
          hapticIntensity
        );
      } else {
        audioHaptics.stopDrone();
      }

      // Draw AR HUD over the live video
      renderAROverlay(result);

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [cameraActive, isSimulating, simPinch, simDepth, simPos, audioFeedbackEnabled, hapticEnabled, hapticIntensity, onGestureUpdate]);

  // Render Real-time High-tech AR Overlay on top of live camera stream
  const renderAROverlay = (result: VisionDetectionResult) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const { isHandDetected, isOkGesture, centroid, ringRadius, zoomFactor, normalizedProximity, fingerCaps, kinematics } = result.gestureState;

    if (!isHandDetected) {
      // Subtle search reticle in center
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(w * 0.25, h * 0.2, w * 0.5, h * 0.6);
      ctx.setLineDash([]);

      ctx.font = '12px JetBrains Mono, monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.textAlign = 'center';
      ctx.fillText('AWAITING HAND IN CAMERA VIEW', w * 0.5, h * 0.5);
      return;
    }

    const cx = centroid.x * w;
    const cy = centroid.y * h;

    // 1. Draw Kinematic Bone Links Between Detected Finger Caps
    if (fingerCaps) {
      const caps = fingerCaps;
      const thumb = caps.thumb?.currentPos;
      const index = caps.index?.currentPos;
      const middle = caps.middle?.currentPos;
      const ring = caps.ring?.currentPos;
      const pinky = caps.pinky?.currentPos;
      const palm = caps.palm?.currentPos || { x: centroid.x, y: centroid.y + 0.1 };

      const drawBone = (p1?: Point2D, p2?: Point2D, color = 'rgba(6, 182, 212, 0.4)', width = 2) => {
        if (!p1 || !p2) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(p1.x * w, p1.y * h);
        ctx.lineTo(p2.x * w, p2.y * h);
        ctx.stroke();
      };

      // Palm to finger roots
      drawBone(palm, thumb, 'rgba(255, 255, 255, 0.2)', 2);
      drawBone(palm, index, 'rgba(255, 255, 255, 0.2)', 2);
      drawBone(palm, middle, 'rgba(255, 255, 255, 0.2)', 2);
      drawBone(palm, ring, 'rgba(255, 255, 255, 0.2)', 2);
      drawBone(palm, pinky, 'rgba(255, 255, 255, 0.2)', 2);

      // Adjacent connections
      if (index && middle) drawBone(index, middle, 'rgba(6, 182, 212, 0.3)', 1.5);
      if (middle && ring) drawBone(middle, ring, 'rgba(6, 182, 212, 0.3)', 1.5);
      if (ring && pinky) drawBone(ring, pinky, 'rgba(6, 182, 212, 0.3)', 1.5);

      // Pinch connection beam
      if (isOkGesture && thumb && index) {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(thumb.x * w, thumb.y * h);
        ctx.lineTo(index.x * w, index.y * h);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Draw Cap Markers
      (Object.keys(caps) as FingerId[]).forEach((id) => {
        const cap = caps[id];
        if (!cap || !cap.active) return;
        const px = cap.currentPos.x * w;
        const py = cap.currentPos.y * h;

        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, cap.isDetected ? 10 : 7, 0, Math.PI * 2);
        ctx.strokeStyle = cap.colorHex;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = cap.colorHex;
        ctx.shadowBlur = cap.isDetected ? 12 : 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fillStyle = cap.isDetected ? cap.colorHex : 'rgba(255,255,255,0.6)';
        ctx.fill();

        // Marker label tag
        ctx.font = 'bold 9px JetBrains Mono, monospace';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 4;
        ctx.textAlign = 'left';
        ctx.fillText(cap.name.split(' ')[0].toUpperCase(), px + 14, py + 3);
        ctx.restore();
      });
    }

    // 2. High-Tech OK-Sign Reticle & Zoom HUD
    if (isOkGesture) {
      const radius = Math.max(28, ringRadius * (w / 160));

      ctx.save();
      // Outer pulse ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 18;
      ctx.stroke();

      // Inner bracket crosshairs
      const bracketSize = 14;
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#34d399';

      // Top-Left
      ctx.beginPath();
      ctx.moveTo(cx - radius - bracketSize, cy);
      ctx.lineTo(cx - radius + 4, cy);
      ctx.stroke();

      // Top-Right
      ctx.beginPath();
      ctx.moveTo(cx + radius - 4, cy);
      ctx.lineTo(cx + radius + bracketSize, cy);
      ctx.stroke();

      // Top-Vertical
      ctx.beginPath();
      ctx.moveTo(cx, cy - radius - bracketSize);
      ctx.lineTo(cx, cy - radius + 4);
      ctx.stroke();

      // Bottom-Vertical
      ctx.beginPath();
      ctx.moveTo(cx, cy + radius - 4);
      ctx.lineTo(cx, cy + radius + bracketSize);
      ctx.stroke();

      // Real-time Zoom Tag Badge
      const badgeY = cy - radius - 16;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1;
      const text = `${zoomFactor.toFixed(1)}× ZOOM`;
      ctx.font = 'bold 13px JetBrains Mono, monospace';
      const textWidth = ctx.measureText(text).width;

      ctx.beginPath();
      ctx.roundRect(cx - textWidth / 2 - 10, badgeY - 14, textWidth + 20, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#10b981';
      ctx.textAlign = 'center';
      ctx.fillText(text, cx, badgeY + 2);

      // Depth Progress Bar below ring
      const barY = cy + radius + 14;
      const barW = 100;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.beginPath();
      ctx.roundRect(cx - barW / 2, barY, barW, 6, 3);
      ctx.fill();

      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.roundRect(cx - barW / 2, barY, barW * normalizedProximity, 6, 3);
      ctx.fill();

      ctx.restore();
    } else {
      // Hand present, awaiting pinch
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillStyle = '#f59e0b';
      ctx.textAlign = 'center';
      ctx.fillText('PINCH THUMB + INDEX', cx, cy + 34);
      ctx.restore();
    }

    // 3. Color Sampling Click Flash
    if (sampleFlash) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(sampleFlash.x * w, sampleFlash.y * h, 28, 0, Math.PI * 2);
      ctx.strokeStyle = sampleFlash.color;
      ctx.lineWidth = 4;
      ctx.shadowColor = sampleFlash.color;
      ctx.shadowBlur = 20;
      ctx.stroke();

      ctx.fillStyle = sampleFlash.color;
      ctx.beginPath();
      ctx.arc(sampleFlash.x * w, sampleFlash.y * h, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  // Interactive Live Canvas Click: Sample color from video stream
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xNorm = (e.clientX - rect.left) / rect.width;
    const yNorm = (e.clientY - rect.top) / rect.height;

    const fingerToSample: FingerId = selectedSampleFinger || 'thumb';
    const latestImg = spatialVision.getLatestImageData();

    if (latestImg) {
      const sampledHex = fingerCapEngine.sampleColorFromFrame(
        fingerToSample,
        xNorm,
        yNorm,
        latestImg,
        8
      );

      setSampleFlash({ x: xNorm, y: yNorm, color: sampledHex });
      setTimeout(() => setSampleFlash(null), 1200);

      onColorSampled(fingerToSample, sampledHex);
      audioHaptics.playGestureLockSound(true);
      audioHaptics.triggerLockHaptic(true);
    } else {
      // Fallback for simulation
      const presetHex = '#06b6d4';
      fingerCapEngine.updateCapConfig(fingerToSample, { colorHex: presetHex });
      setSampleFlash({ x: xNorm, y: yNorm, color: presetHex });
      setTimeout(() => setSampleFlash(null), 1200);
      onColorSampled(fingerToSample, presetHex);
    }
  };

  // Simulation Mouse / Touch Drag
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSimulating) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0.1, Math.min(0.9, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0.1, Math.min(0.9, (e.clientY - rect.top) / rect.height));
    setSimPos({ x, y });
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      className="relative w-full h-full rounded-3xl overflow-hidden bg-slate-950 flex items-center justify-center border border-white/10 shadow-2xl group select-none"
    >
      {/* Live Video Feed */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`w-full h-full object-cover transition-opacity duration-500 ${
          facingMode === 'user' ? 'scale-x-[-1]' : ''
        } ${cameraActive ? 'opacity-100' : 'opacity-20'}`}
      />

      {/* Synchronized Real-time AR Canvas Overlay */}
      <canvas
        ref={canvasRef}
        width={960}
        height={540}
        onClick={handleCanvasClick}
        className="absolute inset-0 w-full h-full object-cover cursor-crosshair z-10"
      />

      {/* Interactive Simulation Controls Overlay when camera is simulated/requested */}
      {isSimulating && (
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-2 p-3 rounded-2xl bg-slate-950/80 backdrop-blur-md border border-cyan-500/30 text-xs font-mono shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="text-cyan-300 font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sim Hand Rig</span>
            </span>
            <button
              onClick={() => setSimPinch(!simPinch)}
              className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                simPinch
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              {simPinch ? 'PINCH ACTIVE (LOCKED)' : 'PINCH OPEN'}
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Proximity Depth:</span>
              <span className="text-cyan-400">{(simDepth * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.05"
              max="1.0"
              step="0.02"
              value={simDepth}
              onChange={(e) => setSimDepth(parseFloat(e.target.value))}
              className="accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>
          <span className="text-[10px] text-slate-400 italic">
            Move mouse across viewport to steer hand position
          </span>
        </div>
      )}

      {/* Real-time Top Status Pills (Google Meet / YouTube Style) */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2.5">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/10 text-xs font-mono text-slate-200 shadow-lg">
          <span className={`w-2 h-2 rounded-full ${cameraActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          <span>{cameraActive ? `LIVE ${facingMode.toUpperCase()} CAM (${fps} FPS)` : 'SIMULATION MODE'}</span>
        </div>

        {gestureState.isOkGesture && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-500/40 text-xs font-mono text-emerald-300 font-bold shadow-[0_0_14px_rgba(16,185,129,0.3)] animate-pulse">
            <Crosshair className="w-3.5 h-3.5" />
            <span>OK PINCH: {gestureState.zoomFactor.toFixed(1)}× ZOOM</span>
          </div>
        )}
      </div>

      {/* Bottom Subtle Guidance Hint */}
      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/10 text-[11px] font-mono text-slate-300">
        <Pipette className="w-3 h-3 text-cyan-400" />
        <span>Click on any fingertip to sample cap color directly</span>
      </div>

      {/* Switch Camera Button Top-Right */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        {!isSimulating && (
          <button
            onClick={() => setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/75 hover:bg-slate-900/90 text-slate-200 border border-white/15 text-xs font-mono backdrop-blur-md shadow-lg transition"
            title="Flip Camera"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Flip</span>
          </button>
        )}
      </div>
    </div>
  );
};
