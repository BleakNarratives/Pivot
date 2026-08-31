import React from 'react';
import {
  Camera,
  CameraOff,
  Volume2,
  VolumeX,
  Vibrate,
  Sliders,
  Sparkles,
  Maximize,
  Pipette,
  Hand,
  RotateCcw,
} from 'lucide-react';
import { FingerId } from '../types';

interface MeetControlsToolbarProps {
  isCameraOn: boolean;
  onToggleCamera: () => void;
  audioFeedbackEnabled: boolean;
  onToggleAudio: () => void;
  hapticEnabled: boolean;
  onToggleHaptics: () => void;
  isDrawerOpen: boolean;
  onToggleDrawer: () => void;
  selectedSampleFinger: FingerId;
  onSelectSampleFinger: (finger: FingerId) => void;
  onResetDefaults: () => void;
  onOpenTour: () => void;
}

const FINGERS: { id: FingerId; label: string; color: string }[] = [
  { id: 'thumb', label: 'Thumb', color: '#06b6d4' },
  { id: 'index', label: 'Index', color: '#10b981' },
  { id: 'middle', label: 'Middle', color: '#8b5cf6' },
  { id: 'ring', label: 'Ring', color: '#f59e0b' },
  { id: 'pinky', label: 'Pinky', color: '#f43f5e' },
];

export const MeetControlsToolbar: React.FC<MeetControlsToolbarProps> = ({
  isCameraOn,
  onToggleCamera,
  audioFeedbackEnabled,
  onToggleAudio,
  hapticEnabled,
  onToggleHaptics,
  isDrawerOpen,
  onToggleDrawer,
  selectedSampleFinger,
  onSelectSampleFinger,
  onResetDefaults,
  onOpenTour,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 p-2.5 rounded-3xl bg-slate-950/80 backdrop-blur-xl border border-white/15 shadow-2xl">
      {/* Quick Color Sample Selector Chips */}
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/5 border border-white/10">
        <span className="text-[11px] font-mono text-slate-400 mr-1 flex items-center gap-1">
          <Pipette className="w-3 h-3 text-cyan-400" />
          <span>Eye-Drop Cap:</span>
        </span>
        {FINGERS.map((f) => {
          const isSelected = selectedSampleFinger === f.id;
          return (
            <button
              key={f.id}
              onClick={() => onSelectSampleFinger(f.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-mono transition ${
                isSelected
                  ? 'bg-white/20 text-white font-bold border border-white/30 shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: f.color }} />
              <span>{f.label}</span>
            </button>
          );
        })}
      </div>

      <div className="h-6 w-[1px] bg-white/15 mx-1 hidden sm:block" />

      {/* Main Broadcast Control Buttons (Google Meet Style Circular / Pill) */}
      <div className="flex items-center gap-2">
        {/* Toggle Audio Chimes */}
        <button
          onClick={onToggleAudio}
          className={`p-3 rounded-full transition-all ${
            audioFeedbackEnabled
              ? 'bg-cyan-500 text-slate-950 shadow-[0_0_14px_rgba(6,182,212,0.4)]'
              : 'bg-white/5 hover:bg-white/10 text-slate-400 border border-white/10'
          }`}
          title={audioFeedbackEnabled ? 'Audio Feedback Active' : 'Audio Feedback Muted'}
        >
          {audioFeedbackEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Toggle Haptics */}
        <button
          onClick={onToggleHaptics}
          className={`p-3 rounded-full transition-all ${
            hapticEnabled
              ? 'bg-purple-500 text-white shadow-[0_0_14px_rgba(168,85,247,0.4)]'
              : 'bg-white/5 hover:bg-white/10 text-slate-400 border border-white/10'
          }`}
          title={hapticEnabled ? 'Haptic Vibrations Active' : 'Haptics Disabled'}
        >
          <Vibrate className="w-4 h-4" />
        </button>

        {/* Drawer Settings Toggle */}
        <button
          onClick={onToggleDrawer}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-mono font-bold transition-all ${
            isDrawerOpen
              ? 'bg-emerald-500 text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.4)]'
              : 'bg-white/10 hover:bg-white/15 text-slate-200 border border-white/15'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Finger Cap Tuning</span>
        </button>

        {/* Hand Guide Onboarding Tour Button */}
        <button
          onClick={onOpenTour}
          className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs font-mono font-bold transition"
          title="Open Hand Positioning Guide"
        >
          <Hand className="w-4 h-4 text-cyan-400" />
          <span className="hidden sm:inline">Hand Guide</span>
        </button>

        {/* Reset Defaults */}
        <button
          onClick={onResetDefaults}
          className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 transition"
          title="Reset Calibration Defaults"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
