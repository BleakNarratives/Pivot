import React, { useState, useEffect, useRef } from 'react';
import { Cpu, Grid, Zap, Radio, RefreshCw, Layers, Terminal, Sparkles, Sliders } from 'lucide-react';
import { PerturbationNexusPoint, QuantizationProfile } from '../types';
import { stegoTopology } from '../utils/stegoTopology';
import { audioHaptics } from '../utils/audioHaptics';

export const FractalNexusMatrix: React.FC = () => {
  const [quantization, setQuantization] = useState<QuantizationProfile>({
    format: 'Q4_K_M',
    bitsPerWeight: 4.5,
    compressionRatio: 3.8,
    activeNexusPoints: 36,
    perturbationJitter: 0.06,
    localBackend: 'ollama',
    endpointUrl: 'http://localhost:11434/api/generate',
  });

  const [nexusGrid, setNexusGrid] = useState<PerturbationNexusPoint[]>([]);
  const [activeChannel, setActiveChannel] = useState<number | 'all'>('all');
  const [promptText, setPromptText] = useState<string>('Expand 4-bit quantized tensor manifold with fractal perturbation');
  const [inferenceLog, setInferenceLog] = useState<string[]>([]);
  const [isInferencing, setIsInferencing] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize and update nexus points
  useEffect(() => {
    const points = stegoTopology.generateNexusGrid(6, quantization.perturbationJitter);
    setNexusGrid(points);

    const interval = setInterval(() => {
      setNexusGrid(stegoTopology.generateNexusGrid(6, quantization.perturbationJitter));
    }, 150);

    return () => clearInterval(interval);
  }, [quantization.perturbationJitter]);

  // Draw tight intersecting grid canvas with phase waves
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const w = canvas.width;
    const h = canvas.height;

    const gridSize = 6;
    const cellW = w / (gridSize + 1);
    const cellH = h / (gridSize + 1);

    // Draw intersecting grid mesh lines
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.2)';
    ctx.lineWidth = 1;

    for (let i = 1; i <= gridSize; i++) {
      ctx.beginPath();
      ctx.moveTo(cellW * i, cellH);
      ctx.lineTo(cellW * i, cellH * gridSize);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cellW, cellH * i);
      ctx.lineTo(cellW * gridSize, cellH * i);
      ctx.stroke();
    }

    // Draw nexus intersection points with dynamic quantized weight activations
    nexusGrid.forEach((p) => {
      if (activeChannel !== 'all' && p.meshChannel !== activeChannel) return;

      const px = cellW * (p.gridX + 1);
      const py = cellH * (p.gridY + 1);

      const channelColors = ['#38bdf8', '#a855f7', '#10b981', '#f59e0b'];
      const color = channelColors[p.meshChannel % channelColors.length];

      // Outer wave ripple
      ctx.beginPath();
      ctx.arc(px, py, 6 + Math.abs(p.quantizedWeight) * 8, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Core point
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = p.active ? color : 'rgba(148, 163, 184, 0.4)';
      ctx.fill();

      // Quantized weight number badge
      ctx.font = '8px JetBrains Mono';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
      ctx.fillText(p.quantizedWeight.toFixed(2), px + 8, py - 4);
    });
  }, [nexusGrid, activeChannel]);

  const runLocalInference = () => {
    setIsInferencing(true);
    audioHaptics.triggerDetentHaptic();

    const timestamp = new Date().toLocaleTimeString();
    setInferenceLog((prev) => [
      `[${timestamp}] Initiating ${quantization.format} quantization manifold via ${quantization.localBackend}...`,
      `[${timestamp}] Injected 36 randomized perturbation nexus vectors (jitter: ${quantization.perturbationJitter})...`,
      `[${timestamp}] Model weight manifold expanded fractally across ${quantization.bitsPerWeight} bits/weight.`,
      `[${timestamp}] Synthesized dynamic spatial token stream: [OK_SCALE_LOCK, GYRO_6DOF_PARALLAX_SYNTH]`,
      ...prev.slice(0, 12),
    ]);

    setTimeout(() => {
      setIsInferencing(false);
      audioHaptics.playNotchClick(3);
    }, 600);
  };

  return (
    <div id="fractal-nexus-root" className="flex flex-col gap-3 p-3.5 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-purple-500/20 text-purple-400 border border-purple-500/30">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase tracking-[0.2em]">
            Quantized Weight Perturbation Nexus
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Quantization Format Selector */}
          <select
            value={quantization.format}
            onChange={(e) => {
              const fmt = e.target.value as QuantizationProfile['format'];
              const bits = fmt === 'Q4_K_M' ? 4.5 : fmt === 'Q5_K_M' ? 5.5 : fmt === 'Q8_0' ? 8.0 : 16.0;
              setQuantization((prev) => ({
                ...prev,
                format: fmt,
                bitsPerWeight: bits,
                compressionRatio: Number((16 / bits).toFixed(1)),
              }));
              audioHaptics.triggerDetentHaptic();
            }}
            className="px-2.5 py-1 rounded-lg bg-white/5 backdrop-blur-md border border-white/10 text-xs font-mono text-purple-300 focus:outline-none focus:border-cyan-400"
          >
            <option value="Q4_K_M" className="bg-slate-900 text-slate-200">Q4_K_M (4.5 bpw)</option>
            <option value="Q5_K_M" className="bg-slate-900 text-slate-200">Q5_K_M (5.5 bpw)</option>
            <option value="Q8_0" className="bg-slate-900 text-slate-200">Q8_0 (8.0 bpw)</option>
            <option value="FP16" className="bg-slate-900 text-slate-200">FP16 Full Precision</option>
          </select>

          {/* Backend Selector */}
          <select
            value={quantization.localBackend}
            onChange={(e) => setQuantization((prev) => ({ ...prev, localBackend: e.target.value as any }))}
            className="px-2.5 py-1 rounded-lg bg-white/5 backdrop-blur-md border border-white/10 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-400"
          >
            <option value="ollama" className="bg-slate-900 text-slate-200">Ollama Local Bridge</option>
            <option value="llama.cpp" className="bg-slate-900 text-slate-200">llama.cpp Engine</option>
            <option value="gemini-server" className="bg-slate-900 text-slate-200">Gemini 3.7 Server</option>
          </select>
        </div>
      </div>

      {/* Grid Canvas & Mesh Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Visual Intersecting Nexus Grid Canvas */}
        <div className="lg:col-span-2 relative aspect-video rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/10 overflow-hidden dense-grid-bg flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={480}
            height={280}
            className="w-full h-full"
          />

          {/* Overlay Channel Tabs */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-slate-900/80 backdrop-blur-xl p-1 rounded-xl border border-white/15 text-[10px] font-mono shadow-lg">
            <span className="text-slate-400 px-1">CHANNEL:</span>
            <button
              onClick={() => setActiveChannel('all')}
              className={`px-2 py-0.5 rounded-lg font-bold transition ${activeChannel === 'all' ? 'bg-cyan-500 text-slate-950 shadow-[0_0_8px_rgba(6,182,212,0.3)]' : 'text-slate-400 hover:text-slate-200'}`}
            >
              ALL
            </button>
            {[0, 1, 2, 3].map((ch) => (
              <button
                key={ch}
                onClick={() => setActiveChannel(ch)}
                className={`px-2 py-0.5 rounded-lg font-bold transition ${activeChannel === ch ? 'bg-cyan-500 text-slate-950 shadow-[0_0_8px_rgba(6,182,212,0.3)]' : 'text-slate-400 hover:text-slate-200'}`}
              >
                CH{ch}
              </button>
            ))}
          </div>
        </div>

        {/* Perturbation Config & Fractal Metrics */}
        <div className="flex flex-col gap-2 p-3 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-200 font-semibold">Fractal Expansion</span>
              <span className="text-purple-300 font-bold">{quantization.compressionRatio}×</span>
            </div>

            <div className="flex flex-col gap-1 text-[11px] font-mono">
              <div className="flex justify-between text-slate-300">
                <span>Perturbation Jitter:</span>
                <span className="text-cyan-300 font-bold">{(quantization.perturbationJitter * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.25"
                step="0.005"
                value={quantization.perturbationJitter}
                onChange={(e) =>
                  setQuantization((prev) => ({ ...prev, perturbationJitter: parseFloat(e.target.value) }))
                }
                className="w-full h-1 bg-slate-800 rounded appearance-none accent-cyan-400"
              />
            </div>

            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-[10px] font-mono text-slate-400 flex flex-col gap-1 backdrop-blur-sm">
              <div className="flex justify-between">
                <span>Active Nexus Points:</span>
                <strong className="text-slate-200">{quantization.activeNexusPoints}</strong>
              </div>
              <div className="flex justify-between">
                <span>Bits Per Weight:</span>
                <strong className="text-purple-300">{quantization.bitsPerWeight} bpw</strong>
              </div>
              <div className="flex justify-between">
                <span>Mesh Data Channels:</span>
                <strong className="text-emerald-300">4 Intersecting</strong>
              </div>
            </div>
          </div>

          <button
            onClick={runLocalInference}
            disabled={isInferencing}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-slate-950 font-mono text-xs font-bold shadow-[0_0_15px_rgba(6,182,212,0.35)] transition"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isInferencing ? 'animate-spin' : ''}`} />
            <span>{isInferencing ? 'Expanding Manifold...' : 'Execute Perturbation Burst'}</span>
          </button>
        </div>
      </div>

      {/* Inference & Token Stream Console */}
      <div className="p-2.5 rounded-xl bg-slate-950/70 backdrop-blur-md border border-white/10 font-mono text-[10px] text-slate-400 max-h-24 overflow-y-auto flex flex-col gap-0.5">
        <div className="text-purple-400 font-semibold mb-0.5 flex items-center gap-1">
          <Terminal className="w-3 h-3" />
          <span>Local Model Bridge Telemetry</span>
        </div>
        {inferenceLog.length === 0 ? (
          <span className="text-slate-500">Awaiting inference or perturbation command...</span>
        ) : (
          inferenceLog.map((log, idx) => <div key={idx} className="text-slate-300">{log}</div>)
        )}
      </div>
    </div>
  );
};
