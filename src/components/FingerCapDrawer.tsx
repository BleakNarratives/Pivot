import React, { useState } from 'react';
import { X, Sliders, Sparkles, Hand, Check, Plus, Trash2, Zap, RotateCcw } from 'lucide-react';
import { FingerId, FingerCapConfig, TrainedGesture } from '../types';
import { fingerCapEngine, DEFAULT_FINGER_CAPS } from '../utils/fingerCapEngine';
import { audioHaptics } from '../utils/audioHaptics';

interface FingerCapDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFinger: FingerId;
  onSelectFinger: (f: FingerId) => void;
}

const PRESET_COLORS = [
  { name: 'Neon Cyan', hex: '#06b6d4' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'UV Violet', hex: '#8b5cf6' },
  { name: 'Amber Gold', hex: '#f59e0b' },
  { name: 'Hot Rose', hex: '#f43f5e' },
  { name: 'Electric Lime', hex: '#84cc16' },
  { name: 'Bright Coral', hex: '#fb7185' },
];

export const FingerCapDrawer: React.FC<FingerCapDrawerProps> = ({
  isOpen,
  onClose,
  selectedFinger,
  onSelectFinger,
}) => {
  const [configs, setConfigs] = useState<{ [key in FingerId]: FingerCapConfig }>(
    fingerCapEngine.getCapConfigs()
  );
  const [gestures, setGestures] = useState<TrainedGesture[]>(
    fingerCapEngine.getTrainedGestures()
  );
  const [isAddingGesture, setIsAddingGesture] = useState<boolean>(false);
  const [newGestureName, setNewGestureName] = useState<string>('');

  if (!isOpen) return null;

  const currentCap = configs[selectedFinger];

  const handleUpdateColor = (hex: string) => {
    fingerCapEngine.updateCapConfig(selectedFinger, { colorHex: hex });
    setConfigs({ ...fingerCapEngine.getCapConfigs() });
    audioHaptics.triggerDetentHaptic();
  };

  const handleUpdateTolerance = (val: number) => {
    fingerCapEngine.updateCapConfig(selectedFinger, { tolerance: val });
    setConfigs({ ...fingerCapEngine.getCapConfigs() });
  };

  const handleToggleCap = () => {
    fingerCapEngine.updateCapConfig(selectedFinger, { active: !currentCap.active });
    setConfigs({ ...fingerCapEngine.getCapConfigs() });
  };

  const handleTrainGesture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGestureName.trim()) return;
    fingerCapEngine.trainCustomGesture(
      newGestureName.trim(),
      'Custom fingertip geometry snapshot.',
      'zoom_detent'
    );
    setGestures([...fingerCapEngine.getTrainedGestures()]);
    setNewGestureName('');
    setIsAddingGesture(false);
    audioHaptics.playGestureLockSound(true);
  };

  const handleDeleteGesture = (id: string) => {
    fingerCapEngine.deleteCustomGesture(id);
    setGestures([...fingerCapEngine.getTrainedGestures()]);
  };

  const fingerList: FingerId[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-slate-950/95 border border-white/15 rounded-3xl p-5 shadow-2xl flex flex-col gap-4 text-slate-100 max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-mono font-bold uppercase tracking-wider">
                Finger Cap Calibration & Sensitivity
              </h3>
              <p className="text-xs text-slate-400">
                Fine-tune RGB/HSV color filters and track custom physical caps.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fingertip Selector */}
        <div className="flex items-center gap-1.5 p-1 bg-white/5 rounded-2xl border border-white/10">
          {fingerList.map((id) => {
            const cap = configs[id];
            const isSelected = selectedFinger === id;
            return (
              <button
                key={id}
                onClick={() => onSelectFinger(id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-mono transition ${
                  isSelected
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cap.colorHex }} />
                <span>{cap.name.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Active Cap Tuning Panel */}
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="w-4 h-4 rounded-full border border-white/20 shadow-sm"
                style={{ backgroundColor: currentCap.colorHex }}
              />
              <span className="text-xs font-mono font-bold text-slate-200">
                {currentCap.name} Target Color
              </span>
            </div>

            <button
              onClick={handleToggleCap}
              className={`px-3 py-1 rounded-xl text-xs font-mono border transition ${
                currentCap.active
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-white/5 text-slate-500 border-white/10'
              }`}
            >
              {currentCap.active ? 'Tracking Active' : 'Disabled'}
            </button>
          </div>

          {/* Color Presets */}
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c.hex}
                onClick={() => handleUpdateColor(c.hex)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-mono border transition ${
                  currentCap.colorHex.toLowerCase() === c.hex.toLowerCase()
                    ? 'border-cyan-400 bg-white/20 text-white font-bold'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                <span>{c.name}</span>
              </button>
            ))}
          </div>

          {/* Tolerance Slider */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">Color Match Tolerance:</span>
              <span className="text-cyan-400 font-bold">{(currentCap.tolerance * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.08"
              max="0.45"
              step="0.01"
              value={currentCap.tolerance}
              onChange={(e) => handleUpdateTolerance(parseFloat(e.target.value))}
              className="accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        {/* Gesture Profiles */}
        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-slate-200">
                Trained Gesture Hand Configurations
              </span>
            </div>

            <button
              onClick={() => setIsAddingGesture(!isAddingGesture)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-cyan-500 text-slate-950 text-xs font-mono font-bold hover:bg-cyan-400 transition"
            >
              <Plus className="w-3 h-3" />
              <span>Snapshot Current</span>
            </button>
          </div>

          {isAddingGesture && (
            <form onSubmit={handleTrainGesture} className="flex gap-2">
              <input
                type="text"
                placeholder="Gesture Name (e.g. 3-Finger Tap)"
                value={newGestureName}
                onChange={(e) => setNewGestureName(e.target.value)}
                required
                className="flex-1 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-mono font-bold text-xs"
              >
                Save
              </button>
            </form>
          )}

          <div className="flex flex-col gap-2 max-h-36 overflow-y-auto">
            {gestures.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-white/10 text-xs font-mono"
              >
                <div className="flex flex-col">
                  <span className="font-bold text-slate-200">{g.name}</span>
                  <span className="text-[11px] text-slate-400">{g.description}</span>
                </div>
                {g.isCustom && (
                  <button
                    onClick={() => handleDeleteGesture(g.id)}
                    className="p-1 rounded text-slate-500 hover:text-rose-400 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer Close */}
        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-mono font-bold transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
