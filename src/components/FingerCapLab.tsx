import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Pipette,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  RefreshCw,
  Eye,
  Hand,
  Activity,
  Layers,
  Zap,
  Info,
} from 'lucide-react';
import {
  FingerId,
  FingerCapConfig,
  GestureState,
  TrainedGesture,
  VisionDetectionResult,
} from '../types';
import { fingerCapEngine, DEFAULT_FINGER_CAPS } from '../utils/fingerCapEngine';
import { spatialVision } from '../utils/visionEngine';
import { audioHaptics } from '../utils/audioHaptics';

interface FingerCapLabProps {
  gestureState: GestureState;
  onSelectGesture?: (gestureName: string) => void;
}

const PRESET_COLORS = [
  { name: 'Neon Cyan', hex: '#06b6d4' },
  { name: 'Emerald Green', hex: '#10b981' },
  { name: 'UV Violet', hex: '#8b5cf6' },
  { name: 'Solar Amber', hex: '#f59e0b' },
  { name: 'Hot Rose', hex: '#f43f5e' },
  { name: 'Electric Lime', hex: '#84cc16' },
  { name: 'High-Vis White', hex: '#f8fafc' },
];

export const FingerCapLab: React.FC<FingerCapLabProps> = ({
  gestureState,
  onSelectGesture,
}) => {
  const [capConfigs, setCapConfigs] = useState<{ [key in FingerId]: FingerCapConfig }>(
    fingerCapEngine.getCapConfigs()
  );
  const [trainedGestures, setTrainedGestures] = useState<TrainedGesture[]>(
    fingerCapEngine.getTrainedGestures()
  );
  const [selectedFinger, setSelectedFinger] = useState<FingerId>('thumb');
  const [isEyeDropperActive, setIsEyeDropperActive] = useState<boolean>(false);
  const [isRecordingCustom, setIsRecordingCustom] = useState<boolean>(false);
  const [customName, setCustomName] = useState<string>('');
  const [customDesc, setCustomDesc] = useState<string>('');
  const [customAction, setCustomAction] = useState<string>('zoom_detent');
  const [sampleSuccessMsg, setSampleSuccessMsg] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync state from engine
  useEffect(() => {
    setCapConfigs(fingerCapEngine.getCapConfigs());
    setTrainedGestures(fingerCapEngine.getTrainedGestures());
  }, []);

  const handleUpdateTolerance = (id: FingerId, tol: number) => {
    fingerCapEngine.updateCapConfig(id, { tolerance: tol });
    setCapConfigs({ ...fingerCapEngine.getCapConfigs() });
  };

  const handleUpdateColor = (id: FingerId, hex: string) => {
    fingerCapEngine.updateCapConfig(id, { colorHex: hex });
    setCapConfigs({ ...fingerCapEngine.getCapConfigs() });
    audioHaptics.triggerDetentHaptic();
  };

  const handleToggleCap = (id: FingerId) => {
    const current = capConfigs[id].active;
    fingerCapEngine.updateCapConfig(id, { active: !current });
    setCapConfigs({ ...fingerCapEngine.getCapConfigs() });
  };

  const handleResetDefaults = () => {
    fingerCapEngine.resetToDefaults();
    setCapConfigs({ ...fingerCapEngine.getCapConfigs() });
    setTrainedGestures([...fingerCapEngine.getTrainedGestures()]);
    audioHaptics.triggerDetentHaptic();
  };

  // Canvas click handler for eye-dropper sampling
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isEyeDropperActive) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const xNorm = (e.clientX - rect.left) / rect.width;
    const yNorm = (e.clientY - rect.top) / rect.height;

    const latestImg = spatialVision.getLatestImageData();
    if (latestImg) {
      const sampledHex = fingerCapEngine.sampleColorFromFrame(
        selectedFinger,
        xNorm,
        yNorm,
        latestImg,
        8
      );
      setCapConfigs({ ...fingerCapEngine.getCapConfigs() });
      setSampleSuccessMsg(`Sampled ${capConfigs[selectedFinger].name} color: ${sampledHex.toUpperCase()}`);
      setIsEyeDropperActive(false);
      audioHaptics.playGestureLockSound(true);
      audioHaptics.triggerLockHaptic(true);

      setTimeout(() => setSampleSuccessMsg(null), 3000);
    }
  };

  const handleTrainGesture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const newG = fingerCapEngine.trainCustomGesture(
      customName.trim(),
      customDesc.trim() || 'Custom trained gesture based on current cap geometry.',
      customAction
    );

    setTrainedGestures([...fingerCapEngine.getTrainedGestures()]);
    setIsRecordingCustom(false);
    setCustomName('');
    setCustomDesc('');
    audioHaptics.playGestureLockSound(true);
    audioHaptics.triggerLockHaptic(true);
  };

  const handleDeleteGesture = (id: string) => {
    fingerCapEngine.deleteCustomGesture(id);
    setTrainedGestures([...fingerCapEngine.getTrainedGestures()]);
  };

  // Draw 2D Hand Kinematic Skeleton on canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width;
      const h = canvas.height;

      // Draw subtle spatial grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const caps = gestureState.fingerCaps || capConfigs;
      const kinematics = gestureState.kinematics;

      // Draw bone linkages
      const thumb = caps.thumb?.currentPos;
      const index = caps.index?.currentPos;
      const middle = caps.middle?.currentPos;
      const ring = caps.ring?.currentPos;
      const pinky = caps.pinky?.currentPos;
      const palm = caps.palm?.currentPos || { x: 0.5, y: 0.65 };

      const drawBone = (p1?: { x: number; y: number }, p2?: { x: number; y: number }, color = 'rgba(6, 182, 212, 0.3)', width = 2) => {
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

      // Pinch link
      if (kinematics?.isPinching && thumb && index) {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 12;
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
        const isDetected = cap.isDetected;
        const isSelected = selectedFinger === id;

        // Glow ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, isSelected ? 18 : 12, 0, Math.PI * 2);
        ctx.strokeStyle = cap.colorHex;
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.shadowColor = cap.colorHex;
        ctx.shadowBlur = isDetected ? 14 : 4;
        ctx.stroke();

        // Inner solid core
        ctx.beginPath();
        ctx.arc(px, py, isDetected ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = isDetected ? cap.colorHex : 'rgba(255, 255, 255, 0.3)';
        ctx.fill();

        // Label
        ctx.font = '9px monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 4;
        ctx.fillText(cap.name.split(' ')[0], px + 14, py + 3);
        ctx.restore();
      });

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [gestureState, capConfigs, selectedFinger]);

  const fingerList: FingerId[] = ['thumb', 'index', 'middle', 'ring', 'pinky', 'palm'];

  return (
    <div id="finger-cap-lab-root" className="flex flex-col gap-4 p-4 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
            <Hand className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-mono font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
              Finger Cap Optical Calibration & Gesture Trainer
            </h2>
            <p className="text-xs text-slate-400">
              Calibrate physical colored finger caps, tune RGB/HSV color masks, and train custom 3D gesture kinematics.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-mono border border-white/10 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {sampleSuccessMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{sampleSuccessMsg}</span>
        </div>
      )}

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Interactive Visual Rig & Kinematic Monitor (6 cols) */}
        <div className="lg:col-span-6 flex flex-col gap-3">
          {/* Kinematics Live Canvas */}
          <div className="relative rounded-2xl bg-slate-950/70 border border-white/10 overflow-hidden aspect-video flex items-center justify-center shadow-inner">
            <canvas
              ref={previewCanvasRef}
              width={400}
              height={260}
              onClick={handleCanvasClick}
              className={`w-full h-full object-contain ${
                isEyeDropperActive ? 'cursor-crosshair' : 'cursor-default'
              }`}
            />

            {/* Eye Dropper Floating Status */}
            {isEyeDropperActive && (
              <div className="absolute top-3 left-3 right-3 p-2 rounded-xl bg-cyan-950/90 border border-cyan-400 text-cyan-200 text-xs font-mono flex items-center justify-between backdrop-blur-md shadow-xl animate-pulse">
                <div className="flex items-center gap-2">
                  <Pipette className="w-4 h-4 text-cyan-400" />
                  <span>Click on the {capConfigs[selectedFinger].name} cap in the live camera feed</span>
                </div>
                <button
                  onClick={() => setIsEyeDropperActive(false)}
                  className="px-2 py-0.5 rounded bg-cyan-800 text-cyan-100 hover:bg-cyan-700 text-[10px]"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Gesture Classification Tag */}
            <div className="absolute bottom-3 left-3 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/10 text-xs font-mono text-cyan-300 shadow-lg">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {gestureState.kinematics?.detectedGestureName || 'Tracking Kinematics...'}
              </span>
            </div>

            {/* Detection Count Badge */}
            <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-white/5 backdrop-blur-md border border-white/10 text-[11px] font-mono text-slate-300">
              Caps Active:{' '}
              <strong className="text-emerald-400">
                {(Object.values(gestureState.fingerCaps || capConfigs) as FingerCapConfig[]).filter((c) => c && c.isDetected).length}
              </strong>
              /{(Object.values(capConfigs) as FingerCapConfig[]).filter((c) => c && c.active).length}
            </div>
          </div>

          {/* Pairwise Kinematics Distance Matrix */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-2.5">
            <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center justify-between">
              <span>Kinematic Distance Proximity Gauges</span>
              <span className="text-[10px] text-cyan-400 font-normal">Real-Time Euclidean Metric</span>
            </span>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="p-2 rounded-xl bg-slate-950/60 border border-white/10 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Thumb-to-Index (Pinch):</span>
                  <span className={`font-bold ${
                    (gestureState.kinematics?.thumbIndexDist ?? 1) < 0.11 ? 'text-emerald-400' : 'text-cyan-300'
                  }`}>
                    {(gestureState.kinematics?.thumbIndexDist ?? 0).toFixed(3)}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      (gestureState.kinematics?.thumbIndexDist ?? 1) < 0.11 ? 'bg-emerald-400' : 'bg-cyan-500'
                    }`}
                    style={{ width: `${Math.min(100, (gestureState.kinematics?.thumbIndexDist ?? 0) * 300)}%` }}
                  />
                </div>
              </div>

              <div className="p-2 rounded-xl bg-slate-950/60 border border-white/10 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Thumb-to-Middle:</span>
                  <span className="text-purple-300 font-bold">
                    {(gestureState.kinematics?.thumbMiddleDist ?? 0).toFixed(3)}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-purple-500 transition-all"
                    style={{ width: `${Math.min(100, (gestureState.kinematics?.thumbMiddleDist ?? 0) * 300)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Finger Cap Calibrator & Gesture Library (6 cols) */}
        <div className="lg:col-span-6 flex flex-col gap-3">
          {/* Finger Cap Selector Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/50 p-1.5 rounded-2xl border border-white/10">
            {fingerList.map((id) => {
              const cap = capConfigs[id];
              const isSelected = selectedFinger === id;
              return (
                <button
                  key={id}
                  onClick={() => setSelectedFinger(id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono transition ${
                    isSelected
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(6,182,212,0.35)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/40 shadow-sm"
                    style={{ backgroundColor: cap.colorHex }}
                  />
                  <span>{cap.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Active Finger Cap Parameter Editor Card */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-3 backdrop-blur-sm">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span
                  className="w-4 h-4 rounded-full border border-white/20 shadow-md"
                  style={{ backgroundColor: capConfigs[selectedFinger].colorHex }}
                />
                <span className="text-xs font-mono font-bold text-slate-200">
                  {capConfigs[selectedFinger].name} Calibration
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleToggleCap(selectedFinger)}
                  className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono border transition ${
                    capConfigs[selectedFinger].active
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-white/5 text-slate-400 border-white/10'
                  }`}
                >
                  {capConfigs[selectedFinger].active ? 'Tracking Active' : 'Disabled'}
                </button>

                <button
                  onClick={() => setIsEyeDropperActive(true)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-mono font-bold border transition ${
                    isEyeDropperActive
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md'
                      : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/30'
                  }`}
                >
                  <Pipette className="w-3.5 h-3.5" />
                  <span>{isEyeDropperActive ? 'Sampling...' : 'Eye-Drop Color'}</span>
                </button>
              </div>
            </div>

            {/* Preset Color Swatches */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-mono text-slate-400">High-Contrast Color Presets:</span>
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => handleUpdateColor(selectedFinger, c.hex)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border transition ${
                      capConfigs[selectedFinger].colorHex.toLowerCase() === c.hex.toLowerCase()
                        ? 'border-cyan-400 bg-white/15 text-white font-bold'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Tolerance & Sensitivity Slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300">Color Distance Tolerance (Delta-E / HSV):</span>
                <span className="text-cyan-400 font-bold">
                  {(capConfigs[selectedFinger].tolerance * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0.08"
                max="0.45"
                step="0.01"
                value={capConfigs[selectedFinger].tolerance}
                onChange={(e) => handleUpdateTolerance(selectedFinger, parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
            </div>
          </div>

          {/* Trained Gestures Library */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-3 backdrop-blur-sm">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-mono font-bold text-slate-200">
                  Trained Gesture Profiles
                </span>
              </div>

              <button
                onClick={() => setIsRecordingCustom(!isRecordingCustom)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 text-xs font-mono font-bold shadow-md hover:from-cyan-400 hover:to-indigo-400 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Train New Gesture</span>
              </button>
            </div>

            {/* Custom Gesture Recording Form */}
            {isRecordingCustom && (
              <form onSubmit={handleTrainGesture} className="p-3 rounded-xl bg-slate-950/80 border border-cyan-500/40 flex flex-col gap-2.5">
                <span className="text-xs font-mono font-bold text-cyan-300">
                  Snapshot Current Finger Cap Geometry:
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Gesture Name (e.g. 3-Finger Zoom)"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    required
                    className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <select
                    value={customAction}
                    onChange={(e) => setCustomAction(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400"
                  >
                    <option value="zoom_detent">Action: Proximity Zoom Detent</option>
                    <option value="cursor_select">Action: Precision Cursor Select</option>
                    <option value="rotate_stage">Action: 3D Stage Rotation</option>
                    <option value="zero_horizon">Action: Zero Horizon Calibration</option>
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Optional description of intent or trigger mechanics..."
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsRecordingCustom(false)}
                    className="px-3 py-1 rounded-lg bg-white/5 text-slate-400 hover:text-white text-xs font-mono"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1 rounded-lg bg-cyan-500 text-slate-950 font-mono font-bold text-xs shadow-md hover:bg-cyan-400"
                  >
                    Save & Train Gesture
                  </button>
                </div>
              </form>
            )}

            {/* Gesture Profile List */}
            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
              {trainedGestures.map((g) => (
                <div
                  key={g.id}
                  className="p-2.5 rounded-xl bg-slate-950/50 border border-white/10 flex items-center justify-between hover:border-white/20 transition"
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-200">
                        {g.name}
                      </span>
                      {g.isCustom ? (
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          Custom
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                          Standard
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {g.description}
                    </p>
                  </div>

                  {g.isCustom && (
                    <button
                      onClick={() => handleDeleteGesture(g.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                      title="Delete Gesture"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
