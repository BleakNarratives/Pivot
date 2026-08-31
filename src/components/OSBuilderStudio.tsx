import React, { useState } from 'react';
import { Terminal, Send, Sparkles, Box, Code, Play, RefreshCw, Cpu, Layers, ShieldCheck, CheckCircle2, Copy } from 'lucide-react';
import confetti from 'canvas-confetti';
import { OSPrimitive, StegoTopologyState, GestureState, DeviceBearing } from '../types';
import { audioHaptics } from '../utils/audioHaptics';

interface OSBuilderStudioProps {
  stegoState: StegoTopologyState;
  gestureState: GestureState;
  deviceBearing: DeviceBearing;
  onSpawnPrimitive?: (primitive: OSPrimitive) => void;
}

export const OSBuilderStudio: React.FC<OSBuilderStudioProps> = ({
  stegoState,
  gestureState,
  deviceBearing,
  onSpawnPrimitive,
}) => {
  const [promptInput, setPromptInput] = useState<string>(
    'Synthesize a 6-DoF spatial haptic timeline scrubber bound to OK-sign pinch proximity and steganographic user state'
  );
  const [isSynthesizing, setIsSynthesizing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'console' | 'primitives' | 'architecture'>('console');
  const [synthesisOutput, setSynthesisOutput] = useState<any>(null);
  const [commandHistory, setCommandHistory] = useState<string[]>([
    'DEVide/ideAL/4ward Spatial OS Builder Kernel v4.2-alpha online.',
    'Ready for natural language discourse iterations and spatial primitive synthesis.',
  ]);

  const handleSynthesize = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!promptInput.trim() || isSynthesizing) return;

    setIsSynthesizing(true);
    audioHaptics.triggerDetentHaptic();

    setCommandHistory((prev) => [
      `> discourse: "${promptInput}"`,
      'Evaluating semantic intent vector and steganographic topology drift...',
      ...prev,
    ]);

    try {
      const response = await fetch('/api/os/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptInput,
          currentTopology: stegoState,
          telemetry: {
            zoomFactor: gestureState.zoomFactor,
            isOkGesture: gestureState.isOkGesture,
            tier: gestureState.tier,
            bearing: {
              pitch: deviceBearing.beta,
              roll: deviceBearing.gamma,
              azimuth: deviceBearing.alpha,
            },
          },
        }),
      });

      const json = await response.json();
      if (json.success && json.data) {
        setSynthesisOutput(json.data);
        audioHaptics.playNotchClick(4);
        confetti({ particleCount: 35, spread: 60, origin: { y: 0.8 } });

        setCommandHistory((prev) => [
          `[SUCCESS] Synthesized primitive: ${json.data.spatialPrimitive?.title || 'Spatial Primitive'}`,
          `[INTENT] Scope: ${json.data.discourseAnalysis?.scopeCategory} (Coherence: ${json.data.discourseAnalysis?.coherenceScore})`,
          `[STEGO] Cryptographic Hash Update: ${json.data.stegoSecurity?.newTemporalHash}`,
          ...prev,
        ]);
      }
    } catch (err) {
      console.error('Synthesis error:', err);
      setCommandHistory((prev) => ['[ERROR] Synthesis timed out. Fallback kernel state deployed.', ...prev]);
    } finally {
      setIsSynthesizing(false);
    }
  };

  return (
    <div id="os-builder-root" className="flex flex-col gap-3 p-3.5 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
            <Terminal className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase tracking-[0.2em]">
            DEVide / ideAL / 4ward OS Builder Primitive
          </span>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center bg-white/5 backdrop-blur-md rounded-xl p-0.5 border border-white/10">
          <button
            onClick={() => setActiveTab('console')}
            className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition ${
              activeTab === 'console' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(6,182,212,0.35)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            Discourse Console
          </button>
          <button
            onClick={() => setActiveTab('primitives')}
            className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition ${
              activeTab === 'primitives' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(6,182,212,0.35)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            Synthesized Primitive
          </button>
          <button
            onClick={() => setActiveTab('architecture')}
            className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition ${
              activeTab === 'architecture' ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_10px_rgba(6,182,212,0.35)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            OS Architecture
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="flex-1 min-h-[260px] flex flex-col overflow-hidden">
        {activeTab === 'console' && (
          <div className="flex-1 flex flex-col gap-2.5">
            {/* Terminal Output Log */}
            <div className="flex-1 p-3.5 rounded-xl bg-slate-950/70 backdrop-blur-md border border-white/10 font-mono text-[11px] text-slate-300 overflow-y-auto max-h-56 flex flex-col-reverse gap-1 shadow-inner">
              {commandHistory.map((line, idx) => (
                <div
                  key={idx}
                  className={
                    line.startsWith('>')
                      ? 'text-cyan-400 font-semibold'
                      : line.startsWith('[SUCCESS]')
                      ? 'text-emerald-400 font-bold'
                      : line.startsWith('[INTENT]')
                      ? 'text-purple-300'
                      : line.startsWith('[STEGO]')
                      ? 'text-amber-300'
                      : 'text-slate-400'
                  }
                >
                  {line}
                </div>
              ))}
            </div>

            {/* Discourse Input Form */}
            <form onSubmit={handleSynthesize} className="flex gap-2">
              <input
                id="input-discourse-prompt"
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Iterate natural language discourse or specify new spatial OS primitive..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/10 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition shadow-inner"
              />
              <button
                type="submit"
                disabled={isSynthesizing}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-slate-950 text-xs font-mono font-bold shadow-[0_0_12px_rgba(6,182,212,0.35)] transition disabled:opacity-50"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isSynthesizing ? 'animate-spin' : ''}`} />
                <span>{isSynthesizing ? 'Synthesizing...' : 'Synthesize'}</span>
              </button>
            </form>
          </div>
        )}

        {activeTab === 'primitives' && (
          <div className="flex-1 flex flex-col gap-2.5 p-3.5 rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/10 overflow-y-auto max-h-72">
            {synthesisOutput ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Box className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-mono font-bold text-slate-200">
                      {synthesisOutput.spatialPrimitive?.title}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold">
                    TYPE: {synthesisOutput.spatialPrimitive?.type}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {synthesisOutput.spatialPrimitive?.description}
                </p>

                {/* Initial 3D Transform Spec */}
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] font-mono text-slate-400 backdrop-blur-sm">
                  <span className="text-slate-200 font-semibold mb-1 block">3D Spatial Transform Anchor:</span>
                  <div className="grid grid-cols-3 gap-1.5 text-slate-300">
                    <span>X: <strong className="text-cyan-300">{synthesisOutput.spatialPrimitive?.initialTransform?.x}px</strong></span>
                    <span>Y: <strong className="text-cyan-300">{synthesisOutput.spatialPrimitive?.initialTransform?.y}px</strong></span>
                    <span>Z: <strong className="text-cyan-300">{synthesisOutput.spatialPrimitive?.initialTransform?.z}px</strong></span>
                    <span>Scale: <strong className="text-purple-300">{synthesisOutput.spatialPrimitive?.initialTransform?.scale}×</strong></span>
                    <span>RX: <strong className="text-purple-300">{synthesisOutput.spatialPrimitive?.initialTransform?.rx ?? 0}°</strong></span>
                    <span>RY: <strong className="text-purple-300">{synthesisOutput.spatialPrimitive?.initialTransform?.ry ?? 0}°</strong></span>
                  </div>
                </div>

                {/* Execution Script */}
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] font-mono text-slate-400 backdrop-blur-sm">
                  <span className="text-cyan-300 font-semibold mb-1 block">Execution Script:</span>
                  <code className="text-slate-200">
                    {synthesisOutput.spatialPrimitive?.executionScript}
                  </code>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs font-mono gap-2 py-8">
                <Box className="w-8 h-8 opacity-40 text-cyan-400" />
                <span>No custom primitive synthesized yet. Run a discourse prompt above!</span>
              </div>
            )}
          </div>
        )}

        {activeTab === 'architecture' && (
          <div className="flex-1 flex flex-col gap-2.5 p-3.5 rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/10 font-mono text-xs text-slate-300 overflow-y-auto max-h-72">
            <div className="flex items-center gap-2 text-cyan-400 font-bold mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Alternative OS Builder Scaffold (DEVide / ideAL / 4ward)</span>
            </div>

            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1 text-[11px] backdrop-blur-sm">
              <strong className="text-cyan-300">1. Spatial Vision & Gesture Proximity Layer</strong>
              <span className="text-slate-400">Continuous OK-sign finger pinch loop detection driving 0.5× to 10.0× continuous depth zoom.</span>
            </div>

            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1 text-[11px] backdrop-blur-sm">
              <strong className="text-purple-300">2. Tiered Haptic & Acoustic Detent Synesthesia</strong>
              <span className="text-slate-400">Sub-bass harmonic carrier drones + tiered multi-level vibration pulses calibrated to zoom velocity.</span>
            </div>

            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1 text-[11px] backdrop-blur-sm">
              <strong className="text-emerald-300">3. 6-DoF Bearing Geometry & Parallax Canvas</strong>
              <span className="text-slate-400">Real-world gyro orientation & tilt influence timeline scrubbing and 3D spatial window rotation.</span>
            </div>

            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1 text-[11px] backdrop-blur-sm">
              <strong className="text-amber-300">4. Steganographic Security Topology & Intent Vector Graph</strong>
              <span className="text-slate-400">Persistent interaction entropy monitoring evolving cryptographic self-referential hash matrices.</span>
            </div>

            <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1 text-[11px] backdrop-blur-sm">
              <strong className="text-rose-300">5. Quantized Weight Perturbation Nexus</strong>
              <span className="text-slate-400">Intersecting mesh data channels providing fractal weight expansion for local Llama.cpp / Ollama / Gemini inferences.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
