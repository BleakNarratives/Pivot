import React, { useRef, useEffect, useState } from 'react';
import { Network, Shield, Lock, Activity, Eye, Zap, Plus, RefreshCw, Hash, Cpu } from 'lucide-react';
import { IntentNode, IntentEdge, StegoTopologyState } from '../types';
import { stegoTopology } from '../utils/stegoTopology';
import { audioHaptics } from '../utils/audioHaptics';

interface IntentTopologyGraphProps {
  stegoState: StegoTopologyState;
  onUpdateStego: (state: Partial<StegoTopologyState>) => void;
}

export const IntentTopologyGraph: React.FC<IntentTopologyGraphProps> = ({
  stegoState,
  onUpdateStego,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [nodes, setNodes] = useState<IntentNode[]>([]);
  const [edges, setEdges] = useState<IntentEdge[]>([]);
  const [selectedNode, setSelectedNode] = useState<IntentNode | null>(null);
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);

  // Initialize seed graph
  useEffect(() => {
    const seed = stegoTopology.getInitialIntentGraph();
    setNodes(seed.nodes);
    setEdges(seed.edges);
    setSelectedNode(seed.nodes[0]);
  }, []);

  // Force simulation animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width;
      const h = canvas.height;

      // Draw channel lines with animated packet pulses
      edges.forEach((edge) => {
        const sourceNode = nodes.find((n) => n.id === edge.source);
        const targetNode = nodes.find((n) => n.id === edge.target);
        if (!sourceNode || !targetNode) return;

        const sx = sourceNode.x ?? w / 2;
        const sy = sourceNode.y ?? h / 2;
        const tx = targetNode.x ?? w / 2;
        const ty = targetNode.y ?? h / 2;

        const isQuantum = edge.channel === 'quantum';
        const isStego = edge.channel === 'stego';

        ctx.strokeStyle = isQuantum ? 'rgba(56, 189, 248, 0.4)' : isStego ? 'rgba(52, 211, 153, 0.4)' : 'rgba(168, 85, 247, 0.3)';
        ctx.lineWidth = edge.strength * 2.2;
        ctx.setLineDash(isQuantum ? [6, 4] : isStego ? [2, 2] : []);

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        // Traveling particle pulse
        const t = (Date.now() * 0.001 * (1 + edge.strength)) % 1;
        const px = sx + (tx - sx) * t;
        const py = sy + (ty - sy) * t;

        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = isQuantum ? '#38bdf8' : isStego ? '#34d399' : '#c084fc';
        ctx.fill();
      });

      // Draw intent & discourse nodes
      nodes.forEach((node) => {
        const nx = node.x ?? w / 2;
        const ny = node.y ?? h / 2;
        const isSelected = selectedNode?.id === node.id;

        const categoryColor =
          node.category === 'security' ? '#10b981' :
          node.category === 'nexus' ? '#a855f7' :
          node.category === 'intent' ? '#38bdf8' :
          node.category === 'discourse' ? '#f59e0b' : '#64748b';

        // Outer glow on selection
        if (isSelected) {
          ctx.beginPath();
          ctx.arc(nx, ny, 16, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Inner node body
        ctx.beginPath();
        ctx.arc(nx, ny, 8 + node.weight * 4, 0, Math.PI * 2);
        ctx.fillStyle = categoryColor;
        ctx.fill();

        // Label
        ctx.font = '500 10px JetBrains Mono';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(node.label, nx + 12, ny + 3);
      });

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [nodes, edges, selectedNode]);

  // Handle canvas mouse interaction (node dragging / selection)
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const clicked = nodes.find((n) => {
      const nx = n.x ?? 0;
      const ny = n.y ?? 0;
      return Math.hypot(nx - mx, ny - my) < 20;
    });

    if (clicked) {
      setSelectedNode(clicked);
      setDraggedNodeId(clicked.id);
      audioHaptics.triggerDetentHaptic();
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggedNodeId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    setNodes((prev) =>
      prev.map((n) => (n.id === draggedNodeId ? { ...n, x: mx, y: my } : n))
    );
  };

  const handleMouseUp = () => {
    setDraggedNodeId(null);
  };

  const handleAddIntentNode = () => {
    const newNode: IntentNode = {
      id: `intent-${Date.now()}`,
      label: `Intent Vector #${nodes.length + 1}`,
      category: 'intent',
      vector: [0.75, 0.62, 0.88],
      weight: 0.85,
      timestamp: Date.now(),
      stegoEntropy: Number((0.7 + Math.random() * 0.25).toFixed(2)),
      status: 'active',
      x: 100 + Math.random() * 300,
      y: 80 + Math.random() * 180,
    };

    setNodes((prev) => [...prev, newNode]);
    if (nodes.length > 0) {
      const targetId = nodes[Math.floor(Math.random() * nodes.length)].id;
      setEdges((prev) => [
        ...prev,
        { source: newNode.id, target: targetId, strength: 0.85, channel: 'mesh' },
      ]);
    }

    setSelectedNode(newNode);
    audioHaptics.playNotchClick(2);
    audioHaptics.triggerDetentHaptic();
  };

  return (
    <div id="intent-topology-root" className="flex flex-col gap-3 p-3.5 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <Shield className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase tracking-[0.2em]">
            Steganographic Intent Topology Graph
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 flex items-center gap-1 shadow-[0_0_8px_rgba(16,185,129,0.2)]">
            <Lock className="w-2.5 h-2.5" />
            {stegoState.temporalHash}
          </span>
          <button
            onClick={handleAddIntentNode}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] font-mono font-bold shadow-[0_0_10px_rgba(6,182,212,0.3)] transition"
          >
            <Plus className="w-3 h-3" />
            <span>Add Intent Node</span>
          </button>
        </div>
      </div>

      {/* Force-Directed Graph Canvas */}
      <div className="relative flex-1 min-h-[260px] rounded-xl bg-slate-950/60 backdrop-blur-md border border-white/10 overflow-hidden dense-grid-bg">
        <canvas
          ref={canvasRef}
          width={640}
          height={300}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Floating Stego Security Badge */}
        <div className="absolute top-2.5 left-2.5 bg-slate-900/80 backdrop-blur-xl px-3 py-1.5 rounded-xl border border-white/15 shadow-xl flex items-center gap-3 text-[10px] font-mono">
          <Activity className="w-3 h-3 text-emerald-400 animate-pulse" />
          <span className="text-slate-400">STATE ENTROPY:</span>
          <strong className="text-emerald-300">{stegoState.stateEntropy} H(x)</strong>
          <span className="text-slate-400">INTEGRITY:</span>
          <strong className="text-cyan-300">{stegoState.securityIntegrity}%</strong>
        </div>
      </div>

      {/* User Parameter Vectors & Steganographic 4x4 Key Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
        {/* User Parameter Vector Controls */}
        <div className="p-2.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col gap-2">
          <span className="text-[10px] font-mono text-slate-300 uppercase font-semibold">
            User Parameter Topology Weights
          </span>

          <div className="flex flex-col gap-1.5 text-[11px] font-mono">
            <div className="flex justify-between text-slate-300">
              <span>Intent Depth Scope:</span>
              <strong className="text-cyan-400">{stegoState.userParameterVectors.intentDepth}</strong>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={stegoState.userParameterVectors.intentDepth}
              onChange={(e) =>
                onUpdateStego({
                  userParameterVectors: {
                    ...stegoState.userParameterVectors,
                    intentDepth: parseFloat(e.target.value),
                  },
                })
              }
              className="w-full h-1 bg-slate-800 rounded appearance-none accent-cyan-400"
            />

            <div className="flex justify-between text-slate-300 pt-1">
              <span>Drift Tolerance Threshold:</span>
              <strong className="text-purple-400">{stegoState.userParameterVectors.driftTolerance}</strong>
            </div>
            <input
              type="range"
              min="0.05"
              max="0.5"
              step="0.01"
              value={stegoState.userParameterVectors.driftTolerance}
              onChange={(e) =>
                onUpdateStego({
                  userParameterVectors: {
                    ...stegoState.userParameterVectors,
                    driftTolerance: parseFloat(e.target.value),
                  },
                })
              }
              className="w-full h-1 bg-slate-800 rounded appearance-none accent-purple-400"
            />
          </div>
        </div>

        {/* Stego 4x4 Key Matrix Visualizer */}
        <div className="p-2.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
            <span className="font-semibold uppercase">Self-Referential 4×4 Crypt Matrix</span>
            <span className="text-emerald-400 font-bold">Locked</span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {stegoState.activeKeyMatrix.map((row, r) =>
              row.map((val, c) => (
                <div
                  key={`${r}-${c}`}
                  className="p-1 rounded-lg bg-white/5 border border-white/10 text-center font-mono text-[9px] text-emerald-300 backdrop-blur-sm"
                  style={{
                    backgroundColor: `rgba(16, 185, 129, ${0.08 + val * 0.25})`,
                  }}
                >
                  {val.toFixed(2)}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
