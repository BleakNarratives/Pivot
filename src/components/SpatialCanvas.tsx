import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, ZoomIn, ZoomOut, Layers, Compass, Film, Grid, Sparkles, Sliders, Box, Cpu, Move, Maximize2 } from 'lucide-react';
import { GestureState, DeviceBearing, CreativeAsset } from '../types';
import { audioHaptics } from '../utils/audioHaptics';

interface SpatialCanvasProps {
  gestureState: GestureState;
  deviceBearing: DeviceBearing;
}

export const SpatialCanvas: React.FC<SpatialCanvasProps> = ({
  gestureState,
  deviceBearing,
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [timelinePlayhead, setTimelinePlayhead] = useState<number>(34); // Frame 0 to 100
  const [activeLayerTab, setActiveLayerTab] = useState<'timeline' | 'artboard' | 'spatial_3d'>('timeline');
  const [activeFilter, setActiveFilter] = useState<'raw' | 'stego_layer' | 'quantum_mesh'>('raw');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);

  // Auto playback loop
  useEffect(() => {
    let lastTime = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (isPlaying) {
        setTimelinePlayhead((prev) => {
          const next = prev + dt * 15;
          return next > 100 ? 0 : next;
        });
      }

      // Render generative vector artboard canvas
      renderArtboard();

      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isPlaying, gestureState.zoomFactor, timelinePlayhead, activeFilter]);

  // Influence timeline scrubbing via device bearing pitch
  useEffect(() => {
    if (!isPlaying && Math.abs(deviceBearing.beta) > 10) {
      const scrubDelta = (deviceBearing.beta / 90) * 0.5;
      setTimelinePlayhead((prev) => Math.max(0, Math.min(100, prev + scrubDelta)));
    }
  }, [deviceBearing.beta, isPlaying]);

  const renderArtboard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const zoom = gestureState.zoomFactor;
    const cx = w / 2;
    const cy = h / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(Math.min(3.0, 0.6 + zoom * 0.3), Math.min(3.0, 0.6 + zoom * 0.3));

    // Dynamic fractal vector rings responding to zoom factor
    const numRings = Math.min(12, Math.floor(4 + zoom * 1.5));
    for (let i = 0; i < numRings; i++) {
      const r = (i + 1) * 22;
      const angleOffset = (timelinePlayhead * 0.05 + i * 0.4);

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = `hsla(${(i * 35 + timelinePlayhead * 2) % 360}, 80%, 65%, ${0.2 + (i / numRings) * 0.6})`;
      ctx.lineWidth = i % 2 === 0 ? 1.5 : 0.75;
      ctx.stroke();

      // Satellite node points
      const sx = Math.cos(angleOffset) * r;
      const sy = Math.sin(angleOffset) * r;
      ctx.beginPath();
      ctx.arc(sx, sy, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#a855f7';
      ctx.fill();

      // Steganographic payload markers
      if (activeFilter === 'stego_layer') {
        ctx.font = '8px JetBrains Mono';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.fillText(`0x${(i * 1337).toString(16)}`, sx + 5, sy + 3);
      }
    }

    // Center focal aperture
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  };

  // Compute 3D perspective rotation matrix from bearing + hand centroid
  const rotX = Number((deviceBearing.beta * 0.4 + (gestureState.centroid.y - 0.5) * -20).toFixed(2));
  const rotY = Number((deviceBearing.gamma * 0.5 + (gestureState.centroid.x - 0.5) * 25).toFixed(2));
  const transZ = Number(((gestureState.zoomFactor - 1) * 45).toFixed(1));

  return (
    <div id="spatial-canvas-root" className="relative flex flex-col h-full bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
      {/* Workspace Header Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-white/5 backdrop-blur-xl border-b border-white/10 z-30">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            <Box className="w-3.5 h-3.5" />
            <span className="text-xs font-mono font-bold tracking-wider">6-DoF Spatial Workspace</span>
          </div>

          {/* Layer Selector */}
          <div className="flex items-center bg-white/5 backdrop-blur-md rounded-xl p-0.5 border border-white/10">
            <button
              onClick={() => setActiveLayerTab('timeline')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-medium transition ${
                activeLayerTab === 'timeline' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(6,182,212,0.35)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Film className="w-3 h-3" />
              <span>Timeline</span>
            </button>
            <button
              onClick={() => setActiveLayerTab('artboard')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-medium transition ${
                activeLayerTab === 'artboard' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(6,182,212,0.35)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Grid className="w-3 h-3" />
              <span>Generative Artboard</span>
            </button>
            <button
              onClick={() => setActiveLayerTab('spatial_3d')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono font-medium transition ${
                activeLayerTab === 'spatial_3d' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(6,182,212,0.35)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>Spatial 3D Stack</span>
            </button>
          </div>
        </div>

        {/* Zoom Factor & Bearing Readout */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 text-xs font-mono backdrop-blur-md">
            <ZoomIn className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400">Scale:</span>
            <strong className="text-cyan-300">{gestureState.zoomFactor.toFixed(1)}×</strong>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10 text-xs font-mono backdrop-blur-md">
            <Compass className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-slate-400">Pitch:</span>
            <span className="text-slate-200">{Math.round(deviceBearing.beta)}°</span>
            <span className="text-slate-400">Roll:</span>
            <span className="text-slate-200">{Math.round(deviceBearing.gamma)}°</span>
          </div>
        </div>
      </div>

      {/* 3D Transform Stage */}
      <div className="relative flex-1 perspective-1000 overflow-hidden nexus-grid-bg flex items-center justify-center p-6">
        <div
          id="spatial-3d-stage"
          className="relative w-full max-w-4xl h-full max-h-[520px] rounded-2xl bg-slate-900/40 border border-white/15 shadow-2xl backdrop-blur-xl transform-style-3d transition-transform duration-100 ease-out flex flex-col overflow-hidden"
          style={{
            transform: `rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(${transZ}px) scale(${Math.min(1.4, 0.95 + gestureState.zoomFactor * 0.05)})`,
          }}
        >
          {/* Spatial 3D Lighting & Edge Accents */}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-cyan-500/5 via-transparent to-purple-500/10 rounded-2xl" />

          {/* VIEW: Timeline & Motion Sequencer */}
          {activeLayerTab === 'timeline' && (
            <div className="flex-1 flex flex-col p-4 z-10">
              {/* Timeline Info Bar */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-200">SPATIAL SEQUENCE A-1</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    60 FPS · 4K UHD
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    HAPTIC DETENT SYNC
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setIsPlaying(!isPlaying);
                      audioHaptics.triggerDetentHaptic();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-[0_0_12px_rgba(6,182,212,0.35)] transition"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    onClick={() => setTimelinePlayhead(0)}
                    className="p-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Multi-Track Sequencer Rows */}
              <div className="flex-1 flex flex-col gap-2.5 py-4 overflow-y-auto">
                {/* Track 1: Video Composite */}
                <div className="p-3 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                      <Film className="w-3 h-3 text-cyan-400" />
                      Track 01: Spatial Video Geometry
                    </span>
                    <span className="text-[10px] text-slate-400">Sub-pixel Zoom: {(gestureState.zoomFactor * 100).toFixed(0)}%</span>
                  </div>

                  {/* Waveform / Block Strip */}
                  <div className="relative h-10 bg-slate-950/70 rounded-lg overflow-hidden border border-white/10 flex items-center">
                    {/* Playhead marker */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-cyan-400 z-20 shadow-[0_0_10px_#22d3ee]"
                      style={{ left: `${timelinePlayhead}%` }}
                    >
                      <div className="w-2.5 h-2.5 -ml-1 -top-1 absolute bg-cyan-400 rotate-45" />
                    </div>

                    {/* Dynamic Waveform Bars */}
                    <div className="flex items-center w-full h-full px-2 gap-0.5">
                      {Array.from({ length: 48 }).map((_, i) => {
                        const height = 15 + Math.sin(i * 0.4 + timelinePlayhead * 0.1) * 12 + (i % 3) * 6;
                        return (
                          <div
                            key={i}
                            className="flex-1 rounded-sm bg-gradient-to-t from-cyan-600 to-cyan-400 opacity-75 transition-all duration-75"
                            style={{ height: `${height}px` }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Track 2: Haptic Vibration Pulses */}
                <div className="p-3 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-purple-300 font-semibold flex items-center gap-1.5">
                      <Cpu className="w-3 h-3 text-purple-400" />
                      Track 02: Tiered Haptic & Acoustic Detents
                    </span>
                    <span className="text-[10px] text-purple-400 font-bold">
                      Tier: {gestureState.tier.toUpperCase()}
                    </span>
                  </div>

                  <div className="relative h-9 bg-slate-950/70 rounded-lg overflow-hidden border border-purple-900/40 flex items-center">
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-purple-400 z-20 shadow-[0_0_10px_#c084fc]"
                      style={{ left: `${timelinePlayhead}%` }}
                    />
                    <div className="flex items-center w-full h-full px-2 gap-1">
                      {Array.from({ length: 32 }).map((_, i) => (
                        <div
                          key={i}
                          className={`flex-1 rounded-sm transition-all duration-100 ${
                            i % 4 === 0
                              ? 'h-6 bg-purple-400 opacity-90'
                              : 'h-2.5 bg-purple-900/50 opacity-40'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Track 3: Steganographic Key Topology */}
                <div className="p-3 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-emerald-400" />
                      Track 03: Latent Cryptographic Entropy Layer
                    </span>
                    <span className="text-[10px] text-emerald-400 font-bold">Entropy: 0.89 H(x)</span>
                  </div>

                  <div className="relative h-8 bg-slate-950/70 rounded-lg overflow-hidden border border-emerald-900/40 flex items-center">
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-emerald-400 z-20"
                      style={{ left: `${timelinePlayhead}%` }}
                    />
                    <div className="flex items-center w-full h-full px-2 gap-1.5">
                      {Array.from({ length: 24 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-3 flex-1 rounded bg-emerald-500/30 border border-emerald-500/30"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW: Generative Vector Artboard */}
          {activeLayerTab === 'artboard' && (
            <div className="flex-1 flex flex-col p-4 z-10">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <span className="text-xs font-mono font-semibold text-slate-200">
                  GENERATIVE VECTOR APERTURE · {gestureState.zoomFactor.toFixed(2)}× PROXIMITY
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setActiveFilter('raw')}
                    className={`px-2.5 py-0.5 rounded-lg text-[10px] font-mono transition ${activeFilter === 'raw' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-white/5 border border-white/10 text-slate-400'}`}
                  >
                    Raw Vector
                  </button>
                  <button
                    onClick={() => setActiveFilter('stego_layer')}
                    className={`px-2.5 py-0.5 rounded-lg text-[10px] font-mono transition ${activeFilter === 'stego_layer' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-white/5 border border-white/10 text-slate-400'}`}
                  >
                    Stego Payloads
                  </button>
                </div>
              </div>

              <div className="flex-1 flex items-center justify-center p-2">
                <canvas
                  ref={canvasRef}
                  width={520}
                  height={320}
                  className="rounded-xl border border-white/10 bg-slate-950/80 shadow-inner"
                />
              </div>
            </div>
          )}

          {/* VIEW: Spatial 3D Stack */}
          {activeLayerTab === 'spatial_3d' && (
            <div className="flex-1 flex flex-col p-6 z-10 justify-center items-center">
              <div className="relative w-80 h-64 transform-style-3d flex items-center justify-center">
                {/* 3D Stacked Planes */}
                <div
                  className="absolute inset-0 rounded-2xl border border-cyan-500/40 bg-cyan-950/20 backdrop-blur-md p-4 flex flex-col justify-between shadow-2xl"
                  style={{ transform: `translateZ(${transZ + 40}px)` }}
                >
                  <span className="text-xs font-mono text-cyan-300 font-bold">L1: OK-GESTURE PINCH KERNEL</span>
                  <div className="text-[11px] font-mono text-slate-300">
                    Proximity Delta: {gestureState.normalizedProximity.toFixed(2)}<br />
                    Zoom Velocity: {gestureState.zoomVelocity.toFixed(1)}x/s
                  </div>
                </div>

                <div
                  className="absolute inset-0 rounded-2xl border border-purple-500/40 bg-purple-950/20 backdrop-blur-md p-4 flex flex-col justify-between shadow-2xl"
                  style={{ transform: `translateZ(${transZ}px)` }}
                >
                  <span className="text-xs font-mono text-purple-300 font-bold">L2: 6-DoF BEARING MATRIX</span>
                  <div className="text-[11px] font-mono text-slate-300">
                    Pitch: {deviceBearing.beta.toFixed(1)}° | Roll: {deviceBearing.gamma.toFixed(1)}°<br />
                    Azimuth: {deviceBearing.alpha.toFixed(1)}°
                  </div>
                </div>

                <div
                  className="absolute inset-0 rounded-2xl border border-emerald-500/40 bg-emerald-950/20 backdrop-blur-md p-4 flex flex-col justify-between shadow-2xl"
                  style={{ transform: `translateZ(${transZ - 40}px)` }}
                >
                  <span className="text-xs font-mono text-emerald-300 font-bold">L3: STEGANOGRAPHIC VAULT</span>
                  <div className="text-[11px] font-mono text-slate-300">
                    Key Integrity: 99.4%<br />
                    Channel: Quantum Perturbation Mesh
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Bar Details */}
          <div className="px-4 py-2 bg-slate-950/80 backdrop-blur-md border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              SPATIAL INTERFACING LAYER ACTIVE
            </span>
            <span className="text-slate-300">
              FRAME: <strong className="text-cyan-400">{Math.floor(timelinePlayhead * 0.6)}</strong> / 60
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
