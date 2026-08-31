import React from 'react';
import { Compass, Vibrate, Volume2, Sliders, Shield, Zap, RefreshCw, Smartphone, Radio } from 'lucide-react';
import { DeviceBearing, HapticSettings } from '../types';
import { audioHaptics } from '../utils/audioHaptics';

interface HapticBearingDialsProps {
  deviceBearing: DeviceBearing;
  onUpdateBearing: (bearing: Partial<DeviceBearing>) => void;
  hapticSettings: HapticSettings;
  onUpdateHaptics: (settings: Partial<HapticSettings>) => void;
}

export const HapticBearingDials: React.FC<HapticBearingDialsProps> = ({
  deviceBearing,
  onUpdateBearing,
  hapticSettings,
  onUpdateHaptics,
}) => {
  const triggerTestTier = (tier: number) => {
    const intensity = hapticSettings.intensity;
    audioHaptics.playNotchClick(tier * 2.5);
    if (tier === 1) audioHaptics.triggerTierHaptics(1.5, 0.2, intensity);
    else if (tier === 2) audioHaptics.triggerTierHaptics(3.0, 0.45, intensity);
    else if (tier === 3) audioHaptics.triggerTierHaptics(6.0, 0.75, intensity);
    else audioHaptics.triggerTierHaptics(10.0, 0.95, intensity);
  };

  const handleResetCalibration = () => {
    onUpdateBearing({
      beta: 0,
      gamma: 0,
      alpha: 0,
      calibrationOffset: {
        alpha: deviceBearing.alpha,
        beta: deviceBearing.beta,
        gamma: deviceBearing.gamma,
      },
    });
    audioHaptics.triggerDetentHaptic();
  };

  return (
    <div id="haptic-bearing-root" className="flex flex-col gap-3 p-3.5 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
            <Compass className="w-3.5 h-3.5" />
          </div>
          <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase tracking-[0.2em]">
            6-DoF Bearing & Haptics
          </span>
        </div>

        <button
          id="btn-calibrate-bearing"
          onClick={handleResetCalibration}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-[10px] font-mono transition"
        >
          <RefreshCw className="w-2.5 h-2.5" />
          <span>Zero Horizon</span>
        </button>
      </div>

      {/* 6-DoF Gyroscope & Compass Visualizer (Frosted Cards) */}
      <div className="grid grid-cols-3 gap-2">
        {/* Pitch (Beta) */}
        <div className="p-2.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col items-center gap-1">
          <span className="text-[10px] font-mono text-slate-400">Pitch (X)</span>
          <span className="text-sm font-mono font-bold text-cyan-400">{Math.round(deviceBearing.beta)}°</span>
          <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all duration-75 shadow-[0_0_8px_#22d3ee]"
              style={{ width: `${Math.min(100, Math.max(0, ((deviceBearing.beta + 90) / 180) * 100))}%` }}
            />
          </div>
        </div>

        {/* Roll (Gamma) */}
        <div className="p-2.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col items-center gap-1">
          <span className="text-[10px] font-mono text-slate-400">Roll (Y)</span>
          <span className="text-sm font-mono font-bold text-purple-400">{Math.round(deviceBearing.gamma)}°</span>
          <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-400 transition-all duration-75 shadow-[0_0_8px_#c084fc]"
              style={{ width: `${Math.min(100, Math.max(0, ((deviceBearing.gamma + 90) / 180) * 100))}%` }}
            />
          </div>
        </div>

        {/* Azimuth / Yaw (Alpha) */}
        <div className="p-2.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col items-center gap-1">
          <span className="text-[10px] font-mono text-slate-400">Azimuth (Z)</span>
          <span className="text-sm font-mono font-bold text-emerald-400">{Math.round(deviceBearing.alpha)}°</span>
          <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-75 shadow-[0_0_8px_#34d399]"
              style={{ width: `${(deviceBearing.alpha / 360) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Manual 6-DoF Gyro Tilt Simulation Sliders */}
      <div className="p-2.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span className="flex items-center gap-1 text-slate-200">
            <Smartphone className="w-3 h-3 text-cyan-400" />
            Tilt Simulation Rig
          </span>
          <button
            onClick={() => onUpdateBearing({ beta: 0, gamma: 0, alpha: 0 })}
            className="text-[9px] text-slate-400 hover:text-slate-200"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <div className="flex justify-between text-[9px] font-mono text-slate-400 mb-1">
              <span>Pitch Tilt</span>
              <span className="text-cyan-300">{Math.round(deviceBearing.beta)}°</span>
            </div>
            <input
              type="range"
              min="-60"
              max="60"
              value={deviceBearing.beta}
              onChange={(e) => onUpdateBearing({ beta: parseFloat(e.target.value), manualOverride: true })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>
          <div>
            <div className="flex justify-between text-[9px] font-mono text-slate-400 mb-1">
              <span>Roll Tilt</span>
              <span className="text-purple-300">{Math.round(deviceBearing.gamma)}°</span>
            </div>
            <input
              type="range"
              min="-60"
              max="60"
              value={deviceBearing.gamma}
              onChange={(e) => onUpdateBearing({ gamma: parseFloat(e.target.value), manualOverride: true })}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-400"
            />
          </div>
        </div>
      </div>

      {/* Tiered Haptics & Synesthesia Matrix Controls */}
      <div className="p-2.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-200">
            <Vibrate className="w-3.5 h-3.5 text-purple-400" />
            <span>Tiered Haptic Intensity</span>
          </div>
          <span className="text-xs font-mono font-bold text-purple-300">
            {Math.round(hapticSettings.intensity * 100)}%
          </span>
        </div>

        <input
          type="range"
          min="0.1"
          max="1.0"
          step="0.05"
          value={hapticSettings.intensity}
          onChange={(e) => onUpdateHaptics({ intensity: parseFloat(e.target.value) })}
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-400"
        />

        {/* Quick Tier Test Buttons (Frosted Badges) */}
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          <button
            onClick={() => triggerTestTier(1)}
            className="p-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 transition text-center"
          >
            Tier 1<br /><span className="text-[8px] opacity-75">15ms Tick</span>
          </button>
          <button
            onClick={() => triggerTestTier(2)}
            className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-mono text-emerald-300 transition text-center"
          >
            Tier 2<br /><span className="text-[8px] opacity-75">Double</span>
          </button>
          <button
            onClick={() => triggerTestTier(3)}
            className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[10px] font-mono text-amber-300 transition text-center"
          >
            Tier 3<br /><span className="text-[8px] opacity-75">Burst</span>
          </button>
          <button
            onClick={() => triggerTestTier(4)}
            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-[10px] font-mono text-rose-300 transition text-center"
          >
            Tier 4<br /><span className="text-[8px] opacity-75">Resonance</span>
          </button>
        </div>
      </div>
    </div>
  );
};
