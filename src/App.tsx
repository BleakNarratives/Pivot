import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Camera,
  Hand,
  Crosshair,
  Volume2,
  Vibrate,
  Sliders,
  Shield,
  RotateCcw,
} from 'lucide-react';
import {
  GestureState,
  FingerId,
  FingerCapConfig,
  VisionDetectionResult,
} from './types';
import { LiveCameraViewport } from './components/LiveCameraViewport';
import { MeetControlsToolbar } from './components/MeetControlsToolbar';
import { ARCoachBar } from './components/ARCoachBar';
import { FingerCapDrawer } from './components/FingerCapDrawer';
import { OnboardingTour, hasSeenOnboardingTour } from './components/OnboardingTour';
import { fingerCapEngine } from './utils/fingerCapEngine';
import { audioHaptics } from './utils/audioHaptics';

export function App() {
  const [gestureState, setGestureState] = useState<GestureState>({
    isHandDetected: false,
    isOkGesture: false,
    confidence: 0,
    ringCenter: { x: 0.5, y: 0.5 },
    ringRadius: 0,
    normalizedProximity: 0,
    zoomFactor: 1.0,
    zoomVelocity: 0,
    tier: 'tier-0-idle',
    centroid: { x: 0.5, y: 0.5 },
    handSpan: 0,
    timestamp: performance.now(),
  });

  const [selectedSampleFinger, setSelectedSampleFinger] = useState<FingerId>('thumb');
  const [audioFeedbackEnabled, setAudioFeedbackEnabled] = useState<boolean>(true);
  const [hapticEnabled, setHapticEnabled] = useState<boolean>(true);
  const [hapticIntensity, setHapticIntensity] = useState<number>(0.8);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isCoachDismissed, setIsCoachDismissed] = useState<boolean>(false);
  const [isTourOpen, setIsTourOpen] = useState<boolean>(() => !hasSeenOnboardingTour());

  const handleGestureUpdate = useCallback((result: VisionDetectionResult) => {
    setGestureState(result.gestureState);
  }, []);

  const handleColorSampled = (finger: FingerId, hex: string) => {
    fingerCapEngine.updateCapConfig(finger, { colorHex: hex });
  };

  const handleResetDefaults = () => {
    fingerCapEngine.resetToDefaults();
    audioHaptics.triggerDetentHaptic();
  };

  return (
    <div
      id="devide-app-root"
      className="relative w-screen h-screen overflow-hidden bg-slate-950 text-slate-100 flex flex-col font-sans select-none"
    >
      {/* Top Floating Glass Header (Google Meet / YouTube Style) */}
      <header className="absolute top-4 left-4 right-4 z-30 flex items-center justify-between pointer-events-none">
        {/* Left Brand Badge */}
        <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-slate-950/80 backdrop-blur-xl border border-white/15 shadow-xl">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center text-slate-950 shadow-md">
            <Hand className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-xs font-mono font-bold text-slate-100 tracking-wider">
              DEVide AR STUDIO
            </h1>
            <span className="text-[10px] font-mono text-cyan-400">
              REAL-TIME OPTICAL KINEMATICS
            </span>
          </div>
        </div>

        {/* Center Floating Live AR Coach */}
        <div className="pointer-events-auto hidden sm:flex items-center justify-center flex-1 max-w-lg mx-4">
          <ARCoachBar
            gestureState={gestureState}
            onOpenColorSampler={() => setIsDrawerOpen(true)}
            onDismiss={() => setIsCoachDismissed(!isCoachDismissed)}
            isDismissed={isCoachDismissed}
          />
        </div>

        {/* Right Status Pill & Guide Trigger */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => setIsTourOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-xs font-mono text-cyan-300 backdrop-blur-xl shadow-xl transition"
            title="Open 3-Step Hand Positioning Tour"
          >
            <Hand className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Hand Tour</span>
          </button>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-950/80 backdrop-blur-xl border border-white/15 text-xs font-mono shadow-xl">
            <div className={`w-2 h-2 rounded-full ${gestureState.isHandDetected ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
            <span className="text-slate-300">
              {gestureState.isOkGesture
                ? `${gestureState.zoomFactor.toFixed(1)}× ZOOM DETENT`
                : gestureState.isHandDetected
                ? 'HAND IN FRAME'
                : 'STANDBY'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Fullscreen Real-Time Camera Viewport */}
      <main className="flex-1 w-full h-full p-2 sm:p-4 flex items-center justify-center">
        <div className="w-full h-full max-w-7xl max-h-[92vh] flex items-center justify-center">
          <LiveCameraViewport
            gestureState={gestureState}
            onGestureUpdate={handleGestureUpdate}
            selectedSampleFinger={selectedSampleFinger}
            onColorSampled={handleColorSampled}
            audioFeedbackEnabled={audioFeedbackEnabled}
            hapticEnabled={hapticEnabled}
            hapticIntensity={hapticIntensity}
          />
        </div>
      </main>

      {/* Bottom Floating Control Bar (Google Meet Style) */}
      <footer className="absolute bottom-5 left-4 right-4 z-30 flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto">
          <MeetControlsToolbar
            isCameraOn={true}
            onToggleCamera={() => {}}
            audioFeedbackEnabled={audioFeedbackEnabled}
            onToggleAudio={() => setAudioFeedbackEnabled((prev) => !prev)}
            hapticEnabled={hapticEnabled}
            onToggleHaptics={() => setHapticEnabled((prev) => !prev)}
            isDrawerOpen={isDrawerOpen}
            onToggleDrawer={() => setIsDrawerOpen((prev) => !prev)}
            selectedSampleFinger={selectedSampleFinger}
            onSelectSampleFinger={(f) => setSelectedSampleFinger(f)}
            onResetDefaults={handleResetDefaults}
            onOpenTour={() => setIsTourOpen(true)}
          />
        </div>
      </footer>

      {/* Slide-Up Finger Cap Calibration Drawer */}
      <FingerCapDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        selectedFinger={selectedSampleFinger}
        onSelectFinger={(f) => setSelectedSampleFinger(f)}
      />

      {/* Guided 3-Step Onboarding Tour */}
      <OnboardingTour
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        gestureState={gestureState}
      />
    </div>
  );
}

export default App;
