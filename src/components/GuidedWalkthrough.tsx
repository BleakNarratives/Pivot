import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Circle,
  Eye,
  Hand,
  Crosshair,
  Volume2,
  Compass,
  Zap,
  Shield,
  Layers,
  ArrowRight,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import { GestureState, DeviceBearing, HapticSettings, WalkthroughStep } from '../types';
import { audioHaptics } from '../utils/audioHaptics';

interface GuidedWalkthroughProps {
  gestureState: GestureState;
  deviceBearing: DeviceBearing;
  hapticSettings: HapticSettings;
  onCompleteWalkthrough: () => void;
  onOpenFingerCapLab: () => void;
}

const STEPS_DATA: Omit<WalkthroughStep, 'isCompleted'>[] = [
  {
    id: 1,
    badge: 'Stage 1 of 6',
    title: 'Optical Sensor & Hand Detection',
    subtitle: 'Welcome to the DEVide Spatial OS Primitive',
    description:
      'DEVide is a touchless, spatial computing environment powered by real-time computer vision and 6-DoF gyro kinematics. To begin, let the camera detect your hand in the sensor view.',
    requirementText: 'Raise your hand into the camera frame or activate the interactive simulation rig.',
    hint: 'A glowing cyan targeting box will lock onto your hand once optical tracking is established.',
  },
  {
    id: 2,
    badge: 'Stage 2 of 6',
    title: 'The Finger Cap Calibration System',
    subtitle: 'High-Precision Color Marker Tracking',
    description:
      'For maximum optical accuracy, you can wear colored finger caps (or colored stickers/tape) on your fingertips. The system tracks Thumb, Index, Middle, Ring, Pinky, and Palm markers individually.',
    requirementText: 'Verify that the Thumb Cap (Cyan) and Index Cap (Emerald) are detected in the tracking aperture.',
    hint: 'You can customize or eye-drop any physical cap colors in the Finger Cap Lab anytime.',
  },
  {
    id: 3,
    badge: 'Stage 3 of 6',
    title: 'The OK-Sign Pinch Gesture',
    subtitle: 'Optical Aperture Loop & Gesture Locking',
    description:
      'Forming an "OK" gesture by touching your Thumb and Index finger creates a circular tracking aperture. This locks the spatial interaction loop and engages acoustic & haptic detents.',
    requirementText: 'Pinch your thumb and index fingertips together to trigger the OK_PINCH gesture lock.',
    hint: 'Listen for the lock chime and feel the haptic pulse when the pinch loop closes.',
  },
  {
    id: 4,
    badge: 'Stage 4 of 6',
    title: 'Proximity Zoom & Tiered Detents',
    subtitle: 'Continuous 0.5× to 10.0× Spatial Scaling',
    description:
      'With the OK-sign active, moving your hand closer or further from the camera continuously scales the 3D workspace. As you cross depth thresholds, tiered harmonic audio drones and haptic vibrations guide your speed.',
    requirementText: 'Hold the OK pinch and bring your hand closer to zoom past 2.0× (Tier 2 Moderate).',
    hint: 'The proximity bar at the top reflects your depth position from Tier 0 (Idle) to Tier 4 (Critical).',
  },
  {
    id: 5,
    badge: 'Stage 5 of 6',
    title: '6-DoF Orientation & Spatial Tilting',
    subtitle: 'Gyro Parallax & 3D Layer Navigation',
    description:
      'DEVide uses your device orientation (or the 6-DoF manual tilt controls) to rotate canvas artboards and scrub multi-track timelines with physical tilt dynamics.',
    requirementText: 'Tilt your device or adjust the Pitch/Roll dials by > 15° to observe parallax depth.',
    hint: 'Notice how the layered canvas tracks shift in 3D perspective as your bearing changes.',
  },
  {
    id: 6,
    badge: 'Stage 6 of 6',
    title: 'Graduation to Full Spatial OS Studio',
    subtitle: 'Mastering the Advanced Architecture',
    description:
      'You are now fully trained on the foundational mechanics: Finger Cap Tracking, OK-Sign Pinch Locking, Tiered Proximity Zoom, and 6-DoF Spatial Parallax. The full studio with Stego Topology and the AI Primitive Synthesizer is now unlocked.',
    requirementText: 'Click Launch Full Spatial Studio to explore the comprehensive OS environment!',
    hint: 'You can return to this walkthrough or open the Finger Cap Lab anytime from the top bar.',
  },
];

export const GuidedWalkthrough: React.FC<GuidedWalkthroughProps> = ({
  gestureState,
  deviceBearing,
  hapticSettings,
  onCompleteWalkthrough,
  onOpenFingerCapLab,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  const currentStep = STEPS_DATA[currentStepIndex];

  // Evaluate interactive requirements for current step
  useEffect(() => {
    let completed = false;

    if (currentStepIndex === 0) {
      // Step 1: Hand detected
      if (gestureState.isHandDetected) completed = true;
    } else if (currentStepIndex === 1) {
      // Step 2: Finger caps active
      const caps = gestureState.fingerCaps;
      if (caps && (caps.thumb?.isDetected || caps.index?.isDetected || gestureState.isHandDetected)) {
        completed = true;
      }
    } else if (currentStepIndex === 2) {
      // Step 3: OK sign pinch
      if (gestureState.isOkGesture) completed = true;
    } else if (currentStepIndex === 3) {
      // Step 4: Zoom past 2.0x
      if (gestureState.isOkGesture && gestureState.zoomFactor >= 2.0) completed = true;
    } else if (currentStepIndex === 4) {
      // Step 5: Tilt pitch or roll > 15 deg
      if (Math.abs(deviceBearing.beta) > 15 || Math.abs(deviceBearing.gamma) > 15 || Math.abs(deviceBearing.alpha - 45) > 20) {
        completed = true;
      }
    } else if (currentStepIndex === 5) {
      // Step 6: Final
      completed = true;
    }

    if (completed && !completedSteps.has(currentStep.id)) {
      setCompletedSteps((prev) => {
        const next = new Set(prev);
        next.add(currentStep.id);
        return next;
      });
      audioHaptics.playGestureLockSound(true);
      audioHaptics.triggerLockHaptic(true);
    }
  }, [gestureState, deviceBearing, currentStepIndex, completedSteps, currentStep.id]);

  const handleNext = () => {
    if (currentStepIndex < STEPS_DATA.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
      audioHaptics.triggerDetentHaptic();
    } else {
      onCompleteWalkthrough();
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
      audioHaptics.triggerDetentHaptic();
    }
  };

  return (
    <div id="guided-walkthrough-root" className="flex flex-col gap-5 p-6 bg-white/5 backdrop-blur-2xl rounded-3xl border border-white/10 shadow-2xl max-w-5xl mx-auto my-auto overflow-hidden">
      {/* Top Walkthrough Progress Bar */}
      <div className="flex flex-col gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-widest">
              Guided Spatial OS Walkthrough
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-400">
              Step <strong className="text-cyan-400">{currentStepIndex + 1}</strong> of {STEPS_DATA.length}
            </span>
            <button
              onClick={onCompleteWalkthrough}
              className="text-xs font-mono text-slate-400 hover:text-cyan-300 underline underline-offset-4 transition"
            >
              Skip to Pro Studio
            </button>
          </div>
        </div>

        {/* Milestone Steps Bar */}
        <div className="grid grid-cols-6 gap-2">
          {STEPS_DATA.map((step, idx) => {
            const isCurrent = currentStepIndex === idx;
            const isDone = completedSteps.has(step.id);

            return (
              <button
                key={step.id}
                onClick={() => {
                  setCurrentStepIndex(idx);
                  audioHaptics.triggerDetentHaptic();
                }}
                className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-center transition ${
                  isCurrent
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                    : isDone
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-white/5 border-white/10 text-slate-500 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center gap-1">
                  {isDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Circle className="w-3.5 h-3.5" />
                  )}
                  <span className="text-[10px] font-mono font-bold">Step {idx + 1}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Step Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Step Explanation & Directives (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              {currentStep.badge}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {currentStep.subtitle}
            </span>
          </div>

          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
            {currentStep.title}
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed">
            {currentStep.description}
          </p>

          {/* Interactive Requirement Card */}
          <div className={`p-4 rounded-2xl border transition-all ${
            completedSteps.has(currentStep.id)
              ? 'bg-emerald-500/15 border-emerald-500/40 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
              : 'bg-slate-950/60 border-white/10'
          }`}>
            <div className="flex items-start gap-3">
              <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                completedSteps.has(currentStep.id) ? 'bg-emerald-500/20 text-emerald-400' : 'bg-cyan-500/20 text-cyan-400'
              }`}>
                {completedSteps.has(currentStep.id) ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Crosshair className="w-4 h-4 animate-spin" />
                )}
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-mono font-bold text-slate-200">
                  {completedSteps.has(currentStep.id) ? 'Objective Completed!' : 'Live Interactive Objective:'}
                </span>
                <span className="text-xs text-slate-300">
                  {currentStep.requirementText}
                </span>
              </div>
            </div>
          </div>

          {/* Hint */}
          <p className="text-xs font-mono text-slate-400 italic">
            💡 {currentStep.hint}
          </p>

          {/* Action Links */}
          {currentStepIndex === 1 && (
            <div className="pt-1">
              <button
                onClick={onOpenFingerCapLab}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 font-mono font-bold text-xs shadow-lg hover:from-cyan-400 hover:to-indigo-400 transition"
              >
                <Hand className="w-4 h-4" />
                <span>Open Finger Cap Calibration Studio</span>
              </button>
            </div>
          )}
        </div>

        {/* Live Interactive Telemetry Box (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-3 p-4 rounded-2xl bg-slate-950/70 border border-white/10 shadow-inner">
          <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider flex items-center justify-between">
            <span>Live Sensory Status</span>
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          </span>

          <div className="flex flex-col gap-2.5 text-xs font-mono">
            {/* Hand Tracking Status */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Hand className="w-3.5 h-3.5 text-cyan-400" />
                <span>Hand Presence:</span>
              </span>
              <span className={`font-bold ${gestureState.isHandDetected ? 'text-emerald-400' : 'text-slate-500'}`}>
                {gestureState.isHandDetected ? 'DETECTED' : 'AWAITING HAND'}
              </span>
            </div>

            {/* OK Gesture Status */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
                <span>OK-Sign Pinch:</span>
              </span>
              <span className={`font-bold ${gestureState.isOkGesture ? 'text-emerald-400' : 'text-slate-500'}`}>
                {gestureState.isOkGesture ? `LOCKED (${(gestureState.confidence * 100).toFixed(0)}%)` : 'OPEN'}
              </span>
            </div>

            {/* Proximity & Zoom Scale */}
            <div className="flex flex-col gap-1 p-2.5 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Proximity Zoom:</span>
                <span className="text-cyan-300 font-bold">{gestureState.zoomFactor.toFixed(1)}× ({gestureState.tier})</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-rose-500 transition-all duration-150"
                  style={{ width: `${Math.min(100, gestureState.normalizedProximity * 100)}%` }}
                />
              </div>
            </div>

            {/* 6-DoF Bearing */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/10">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-purple-400" />
                <span>Pitch / Roll Tilt:</span>
              </span>
              <span className="text-purple-300 font-bold">
                P:{Math.round(deviceBearing.beta)}° · R:{Math.round(deviceBearing.gamma)}°
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation Buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-white/10">
        <button
          onClick={handlePrev}
          disabled={currentStepIndex === 0}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 text-slate-300 hover:text-white text-xs font-mono border border-white/10 transition"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Step</span>
        </button>

        <div className="flex items-center gap-3">
          {currentStepIndex === STEPS_DATA.length - 1 ? (
            <button
              onClick={onCompleteWalkthrough}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-mono font-bold text-xs shadow-[0_0_16px_rgba(16,185,129,0.35)] hover:from-emerald-400 hover:to-cyan-400 transition"
            >
              <span>Launch Full Spatial Studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 font-mono font-bold text-xs shadow-[0_0_14px_rgba(6,182,212,0.35)] hover:from-cyan-400 hover:to-indigo-400 transition"
            >
              <span>Next Step</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
