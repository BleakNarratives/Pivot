import React, { useState } from 'react';
import { Sparkles, Check, ChevronRight, X, Hand, Crosshair, Zap, Pipette } from 'lucide-react';
import { GestureState } from '../types';

interface ARCoachBarProps {
  gestureState: GestureState;
  onOpenColorSampler: () => void;
  onDismiss: () => void;
  isDismissed: boolean;
}

const COACH_STEPS = [
  {
    id: 1,
    title: 'Show Hand to Camera',
    instruction: 'Position your hand inside the camera frame',
    check: (state: GestureState) => state.isHandDetected,
    successMsg: 'Hand Locked in Field of View',
    icon: Hand,
  },
  {
    id: 2,
    title: 'Form OK-Sign Pinch',
    instruction: 'Touch your Thumb and Index fingertips together',
    check: (state: GestureState) => state.isOkGesture,
    successMsg: 'OK Pinch Engaged & Locked',
    icon: Crosshair,
  },
  {
    id: 3,
    title: 'Move Hand for Proximity Zoom',
    instruction: 'Bring your hand closer to camera to scale zoom past 2.0×',
    check: (state: GestureState) => state.isOkGesture && state.zoomFactor >= 2.0,
    successMsg: 'Spatial Depth Detent Activated',
    icon: Zap,
  },
  {
    id: 4,
    title: 'Tap to Calibrate Caps',
    instruction: 'Click on any fingertip on screen to sample cap color',
    check: () => true, // User can click directly
    successMsg: 'Optical Color Tracking Ready',
    icon: Pipette,
  },
];

export const ARCoachBar: React.FC<ARCoachBarProps> = ({
  gestureState,
  onOpenColorSampler,
  onDismiss,
  isDismissed,
}) => {
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  const currentStep = COACH_STEPS[currentStepIdx];
  const isCurrentDone = currentStep.check(gestureState);

  // Auto advance if step condition is satisfied
  React.useEffect(() => {
    if (isCurrentDone && !completedSteps.includes(currentStepIdx)) {
      setCompletedSteps((prev) => [...prev, currentStepIdx]);
      if (currentStepIdx < COACH_STEPS.length - 1) {
        const timer = setTimeout(() => {
          setCurrentStepIdx((prev) => Math.min(COACH_STEPS.length - 1, prev + 1));
        }, 1200);
        return () => clearTimeout(timer);
      }
    }
  }, [isCurrentDone, currentStepIdx, completedSteps]);

  if (isDismissed) {
    return (
      <button
        onClick={onDismiss}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-800/90 text-cyan-300 border border-cyan-500/30 backdrop-blur-md text-xs font-mono shadow-lg transition"
      >
        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
        <span>Live AR Coach ({completedSteps.length}/{COACH_STEPS.length})</span>
      </button>
    );
  }

  const StepIcon = currentStep.icon;

  return (
    <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-white/15 text-slate-100 shadow-2xl transition-all max-w-xl w-full">
      <div className={`p-2 rounded-xl shrink-0 transition-all ${
        isCurrentDone
          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
          : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
      }`}>
        {isCurrentDone ? <Check className="w-4 h-4" /> : <StepIcon className="w-4 h-4" />}
      </div>

      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">
            Step {currentStepIdx + 1} of {COACH_STEPS.length} · {currentStep.title}
          </span>
          <div className="flex items-center gap-1">
            {COACH_STEPS.map((_, i) => (
              <span
                key={i}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  i === currentStepIdx
                    ? 'bg-cyan-400 scale-125'
                    : completedSteps.includes(i)
                    ? 'bg-emerald-400'
                    : 'bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-300 truncate">
          {isCurrentDone ? currentStep.successMsg : currentStep.instruction}
        </p>
      </div>

      {currentStepIdx < COACH_STEPS.length - 1 ? (
        <button
          onClick={() => setCurrentStepIdx((prev) => prev + 1)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0"
          title="Next Tip"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      ) : (
        <button
          onClick={onDismiss}
          className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-xs font-mono font-bold hover:bg-emerald-400 transition shrink-0"
        >
          Done
        </button>
      )}

      <button
        onClick={onDismiss}
        className="p-1 rounded-lg text-slate-500 hover:text-slate-300 transition shrink-0"
        title="Hide Coach"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
