import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle2,
  Hand,
  Crosshair,
  Maximize2,
  Eye,
  Zap,
} from 'lucide-react';
import { GestureState } from '../types';
import { audioHaptics } from '../utils/audioHaptics';

interface OnboardingTourProps {
  isOpen: boolean;
  onClose: () => void;
  gestureState: GestureState;
}

const STORAGE_KEY = 'devide_has_seen_onboarding_tour_v1';

export const hasSeenOnboardingTour = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

export const markOnboardingTourSeen = (): void => {
  try {
    localStorage.setItem(STORAGE_KEY, 'true');
  } catch {
    // Ignore storage restrictions
  }
};

export const resetOnboardingTourSeen = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
};

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  isOpen,
  onClose,
  gestureState,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(true);

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleNext = () => {
    audioHaptics.triggerDetentHaptic();
    if (currentStep < 2) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    audioHaptics.triggerDetentHaptic();
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleComplete = () => {
    if (dontShowAgain) {
      markOnboardingTourSeen();
    }
    audioHaptics.playGestureLockSound(true);
    onClose();
  };

  const isHandInView = gestureState.isHandDetected;
  const isOkDetected = gestureState.isOkGesture;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div className="relative w-full max-w-xl bg-slate-900/95 border border-white/15 rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col gap-6 text-slate-100 overflow-hidden">
        {/* Ambient Glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header */}
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">
                Step {currentStep + 1} of 3 · Hand Positioning Guide
              </span>
              <h2 className="text-base font-mono font-bold text-white">
                {currentStep === 0 && 'Position Hand in Camera View'}
                {currentStep === 1 && "Form the 'OK' Circular Pinch"}
                {currentStep === 2 && 'Control Spatial Proximity Zoom'}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition"
            title="Close Tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Visual Diagrams & Instructions */}
        <div className="relative flex flex-col gap-4">
          {/* STEP 1: Hand Placement */}
          {currentStep === 0 && (
            <div className="flex flex-col gap-4">
              <div className="relative w-full h-48 rounded-2xl bg-slate-950/80 border border-white/10 flex items-center justify-center overflow-hidden">
                {/* Visual Viewfinder Overlay */}
                <div className="absolute inset-4 border border-dashed border-cyan-500/30 rounded-xl flex items-center justify-center">
                  {/* Visual Hand Diagram */}
                  <svg
                    viewBox="0 0 200 200"
                    className="w-32 h-32 text-cyan-400 drop-shadow-[0_0_12px_rgba(6,182,212,0.5)] transition-all animate-pulse"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {/* Palm & Wrist */}
                    <path d="M 85 170 L 85 140 C 85 125 70 120 70 100 L 70 85 C 70 78 80 78 80 85 L 80 115" stroke="rgba(255,255,255,0.7)" />
                    {/* Thumb */}
                    <path d="M 70 120 C 50 115 45 95 55 85 C 65 75 75 90 75 105" />
                    {/* Index */}
                    <path d="M 85 115 L 85 55 C 85 45 98 45 98 55 L 98 115" />
                    {/* Middle */}
                    <path d="M 98 115 L 98 40 C 98 30 112 30 112 40 L 112 115" />
                    {/* Ring */}
                    <path d="M 112 115 L 112 50 C 112 40 125 40 125 50 L 125 120" />
                    {/* Pinky */}
                    <path d="M 125 120 L 125 70 C 125 62 138 62 138 70 L 138 135 C 138 155 120 170 85 170 Z" stroke="rgba(255,255,255,0.7)" />
                    {/* Optimal distance indicator */}
                    <circle cx="100" cy="100" r="70" stroke="rgba(6,182,212,0.2)" strokeDasharray="4 4" />
                  </svg>
                </div>

                <div className="absolute bottom-2.5 right-3 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-white/10 text-[11px] font-mono text-cyan-300">
                  Ideal Distance: 30–60 cm (1–2 ft)
                </div>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                <p>
                  <strong>1. Face Palm Forward:</strong> Hold your hand upright facing the camera with your fingers naturally relaxed and spread.
                </p>
                <p className="text-slate-400">
                  <strong>2. Maintain Clear Lighting:</strong> Ensure your hand is visibly contrasted against the background so optical sensors can detect your palm centroid.
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: 'OK' Sign Pinch Form */}
          {currentStep === 1 && (
            <div className="flex flex-col gap-4">
              <div className="relative w-full h-48 rounded-2xl bg-slate-950/80 border border-white/10 flex items-center justify-center overflow-hidden">
                {/* Visual OK Sign Pinch Diagram */}
                <svg
                  viewBox="0 0 200 200"
                  className="w-36 h-36 drop-shadow-[0_0_16px_rgba(16,185,129,0.6)]"
                  fill="none"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {/* Palm base */}
                  <path d="M 85 175 L 85 140 C 85 125 70 120 70 110" stroke="rgba(255,255,255,0.6)" />
                  {/* OK Circular Ring formed by Thumb & Index touching */}
                  <circle cx="85" cy="85" r="28" stroke="#10b981" strokeWidth="4" className="animate-pulse" />
                  {/* Extended Middle finger */}
                  <path d="M 108 95 L 115 35 C 115 25 128 25 128 35 L 122 110" stroke="#06b6d4" />
                  {/* Extended Ring finger */}
                  <path d="M 122 110 L 132 45 C 132 35 144 35 144 45 L 136 120" stroke="#06b6d4" />
                  {/* Extended Pinky finger */}
                  <path d="M 136 120 L 148 65 C 148 57 158 57 158 65 L 148 135 C 148 160 125 175 85 175 Z" stroke="rgba(255,255,255,0.6)" />
                  {/* Optical Reticle Target at the pinch point */}
                  <circle cx="85" cy="85" r="8" fill="#10b981" />
                  <path d="M 85 65 L 85 105 M 65 85 L 105 85" stroke="#34d399" strokeWidth="2" />
                </svg>

                <div className="absolute top-2.5 left-3 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-[11px] font-mono text-emerald-300 font-bold flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>Thumb + Index Ring Contact</span>
                </div>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                <p>
                  <strong>1. Touch Fingertips Together:</strong> Bring the tips of your <strong>Thumb</strong> and <strong>Index</strong> finger together to form an open circular loop (aperture).
                </p>
                <p className="text-slate-400">
                  <strong>2. Keep 3 Fingers Extended:</strong> Keep your Middle, Ring, and Pinky fingers upright or slightly extended. The vision engine locks onto the distinct circular ring geometry.
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: Depth & Proximity Zoom */}
          {currentStep === 2 && (
            <div className="flex flex-col gap-4">
              <div className="relative w-full h-48 rounded-2xl bg-slate-950/80 border border-white/10 flex items-center justify-center overflow-hidden">
                {/* Proximity Motion Diagram */}
                <div className="flex items-center justify-center gap-8 w-full px-6">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                      <span className="text-sm font-mono font-bold">1.0×</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">Far (Wide View)</span>
                  </div>

                  {/* Motion Arrows */}
                  <div className="flex flex-col items-center text-cyan-400 animate-pulse">
                    <ChevronRight className="w-8 h-8 stroke-[3]" />
                    <span className="text-[9px] font-mono text-cyan-300 uppercase tracking-wider">Move Closer</span>
                  </div>

                  <div className="flex flex-col items-center gap-2 text-center">
                    <div className="w-18 h-18 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.3)]">
                      <span className="text-base font-mono font-bold">10.0×</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-300 font-bold">Near (Macro Zoom)</span>
                  </div>
                </div>

                <div className="absolute bottom-2.5 right-3 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-white/10 text-[11px] font-mono text-emerald-300">
                  Continuous 0.5× – 10.0× Scale
                </div>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                <p>
                  <strong>1. Push Forward to Zoom In:</strong> While maintaining the OK pinch, move your hand closer to the camera to smoothly glide through zoom detents.
                </p>
                <p className="text-slate-400">
                  <strong>2. Sensory Detents:</strong> Acoustic chime tones and subtle haptic vibrations automatically confirm depth levels as you scale.
                </p>
              </div>
            </div>
          )}

          {/* Real-time Live Sensor Test Bar */}
          <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400">Live Camera Test:</span>
              {isOkDetected ? (
                <span className="flex items-center gap-1 text-xs font-mono font-bold text-emerald-400 animate-pulse">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>OK Gesture Detected ({gestureState.zoomFactor.toFixed(1)}×)</span>
                </span>
              ) : isHandInView ? (
                <span className="flex items-center gap-1 text-xs font-mono text-amber-400">
                  <Hand className="w-3.5 h-3.5" />
                  <span>Hand in Frame — Now Pinch Thumb + Index</span>
                </span>
              ) : (
                <span className="text-xs font-mono text-slate-500">
                  Position hand in front of camera to test
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${isOkDetected ? 'bg-emerald-400' : isHandInView ? 'bg-amber-400' : 'bg-slate-700'}`} />
            </div>
          </div>
        </div>

        {/* Footer Navigation Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <label className="flex items-center gap-2 text-xs font-mono text-slate-400 cursor-pointer hover:text-slate-200">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded bg-slate-800 border-white/20 text-cyan-500 focus:ring-0 cursor-pointer"
            />
            <span>Don't show automatically on startup</span>
          </label>

          <div className="flex items-center gap-2">
            {currentStep > 0 && (
              <button
                onClick={handlePrev}
                className="flex items-center gap-1 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-mono transition"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            )}

            {currentStep < 2 ? (
              <button
                onClick={handleNext}
                className="flex items-center gap-1 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono font-bold text-xs transition shadow-lg"
              >
                <span>Next Step</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleComplete}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs transition shadow-[0_0_16px_rgba(16,185,129,0.4)]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Start Exploring</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
