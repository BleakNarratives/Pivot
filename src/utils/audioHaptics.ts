/**
 * Audio and Haptic Synesthesia Engine for Spatial OS Interfacing
 */

class AudioHapticEngine {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private pannerNode: StereoPannerNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private isInitialized = false;
  private isDroneActive = false;
  private lastNotch = 1;
  private lastVibeTime = 0;

  public init() {
    if (this.isInitialized) return;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;

      this.audioCtx = new AudioContextClass();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.setValueAtTime(0.25, this.audioCtx.currentTime);

      this.filterNode = this.audioCtx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.setValueAtTime(440, this.audioCtx.currentTime);
      this.filterNode.Q.setValueAtTime(4.0, this.audioCtx.currentTime);

      if (this.audioCtx.createStereoPanner) {
        this.pannerNode = this.audioCtx.createStereoPanner();
        this.filterNode.connect(this.pannerNode);
        this.pannerNode.connect(this.masterGain);
      } else {
        this.filterNode.connect(this.masterGain);
      }

      this.masterGain.connect(this.audioCtx.destination);
      this.isInitialized = true;
    } catch {
      console.warn('Web Audio API not permitted or available');
    }
  }

  public ensureResume() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  /**
   * Start or update continuous harmonic drone tied to gesture proximity
   */
  public updateSpatialFeedback(
    zoomFactor: number,
    normalizedProximity: number,
    centroidX: number, // 0 to 1
    audioEnabled: boolean,
    hapticsEnabled: boolean,
    intensity: number = 1.0
  ) {
    if (!this.isInitialized && audioEnabled) {
      this.init();
    }

    // Trigger haptic tier pulse
    if (hapticsEnabled) {
      this.triggerTierHaptics(zoomFactor, normalizedProximity, intensity);
    }

    // Notch tick trigger
    const currentNotch = Math.floor(zoomFactor * 2) / 2; // Every 0.5x notch
    if (Math.abs(currentNotch - this.lastNotch) >= 0.5) {
      this.lastNotch = currentNotch;
      if (hapticsEnabled) this.triggerDetentHaptic();
      if (audioEnabled) this.playNotchClick(zoomFactor);
    }

    if (!audioEnabled || !this.audioCtx || !this.masterGain || !this.filterNode) {
      if (this.isDroneActive) this.stopDrone();
      return;
    }

    this.ensureResume();

    // Map centroid to stereo pan (-1 to 1)
    if (this.pannerNode) {
      const pan = Math.max(-1, Math.min(1, (centroidX - 0.5) * 2));
      this.pannerNode.pan.setTargetAtTime(pan, this.audioCtx.currentTime, 0.05);
    }

    // Dynamic filter frequency and drone pitch based on zoom
    const baseFreq = 55 + normalizedProximity * 220; // 55Hz (A1) to 275Hz (C#4)
    const filterCutoff = Math.min(8000, 200 + zoomFactor * 650);

    this.filterNode.frequency.setTargetAtTime(filterCutoff, this.audioCtx.currentTime, 0.08);

    if (!this.isDroneActive) {
      this.startDrone();
    }

    if (this.droneOsc && this.droneGain) {
      this.droneOsc.frequency.setTargetAtTime(baseFreq, this.audioCtx.currentTime, 0.05);
      const droneVolume = Math.min(0.2, 0.03 + normalizedProximity * 0.12) * intensity;
      this.droneGain.gain.setTargetAtTime(droneVolume, this.audioCtx.currentTime, 0.05);
    }
  }

  private startDrone() {
    if (!this.audioCtx || !this.filterNode) return;
    try {
      this.droneOsc = this.audioCtx.createOscillator();
      this.droneGain = this.audioCtx.createGain();

      this.droneOsc.type = 'sawtooth';
      this.droneOsc.frequency.setValueAtTime(55, this.audioCtx.currentTime);
      this.droneGain.gain.setValueAtTime(0.01, this.audioCtx.currentTime);

      this.droneOsc.connect(this.droneGain);
      this.droneGain.connect(this.filterNode);
      this.droneOsc.start();
      this.isDroneActive = true;
    } catch {
      // Ignored
    }
  }

  public stopDrone() {
    if (this.droneOsc && this.audioCtx && this.droneGain) {
      try {
        this.droneGain.gain.setTargetAtTime(0.0001, this.audioCtx.currentTime, 0.05);
        setTimeout(() => {
          try {
            this.droneOsc?.stop();
            this.droneOsc?.disconnect();
          } catch {}
          this.droneOsc = null;
          this.droneGain = null;
          this.isDroneActive = false;
        }, 60);
      } catch {
        this.isDroneActive = false;
      }
    }
  }

  /**
   * High-contrast crisp tactile click for notch crossing
   */
  public playNotchClick(zoomFactor: number) {
    if (!this.audioCtx || !this.masterGain) return;
    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      // Pitch goes up as zoom factor increases
      const pitch = 600 + Math.min(2400, zoomFactor * 250);
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.035);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.04);
    } catch {}
  }

  /**
   * Sound effect for gesture lock (OK-sign confirmed)
   */
  public playGestureLockSound(locked: boolean) {
    if (!this.audioCtx || !this.masterGain) return;
    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'triangle';
      if (locked) {
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      } else {
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
      }

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch {}
  }

  /**
   * Haptic vibration triggers using navigator.vibrate
   */
  public triggerTierHaptics(zoomFactor: number, normalizedProximity: number, intensity: number = 1.0) {
    if (!navigator.vibrate) return;

    const now = Date.now();
    // Throttle vibration pulses to avoid hardware lock
    const interval = Math.max(90, 400 - normalizedProximity * 300);
    if (now - this.lastVibeTime < interval) return;
    this.lastVibeTime = now;

    const scale = Math.max(0.5, intensity);

    if (normalizedProximity < 0.25) {
      // Tier 1: Subtle tick
      navigator.vibrate(Math.round(15 * scale));
    } else if (normalizedProximity < 0.55) {
      // Tier 2: Double tick
      navigator.vibrate([Math.round(20 * scale), 20, Math.round(20 * scale)]);
    } else if (normalizedProximity < 0.85) {
      // Tier 3: Intense burst
      navigator.vibrate([Math.round(35 * scale), 15, Math.round(35 * scale), 15, Math.round(50 * scale)]);
    } else {
      // Tier 4: Critical overdrive
      navigator.vibrate([Math.round(60 * scale), 20, Math.round(60 * scale), 20, Math.round(90 * scale)]);
    }
  }

  public triggerDetentHaptic() {
    if (navigator.vibrate) {
      navigator.vibrate(18);
    }
  }

  public triggerLockHaptic(locked: boolean) {
    if (navigator.vibrate) {
      if (locked) {
        navigator.vibrate([25, 30, 45]);
      } else {
        navigator.vibrate(20);
      }
    }
  }
}

export const audioHaptics = new AudioHapticEngine();
