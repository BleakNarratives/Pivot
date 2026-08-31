import { FingerCapConfig, FingerId, FingerCapKinematics, TrainedGesture, Point2D } from '../types';

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleanHex = hex.replace('#', '');
  const bigint = parseInt(cleanHex, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
}

export function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (max !== min) {
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s, v };
}

export const DEFAULT_FINGER_CAPS: { [key in FingerId]: FingerCapConfig } = {
  thumb: {
    id: 'thumb',
    name: 'Thumb Cap',
    colorHex: '#06b6d4', // Cyan
    hsv: rgbToHsv(6, 182, 212),
    tolerance: 0.22,
    active: true,
    isDetected: false,
    currentPos: { x: 0.42, y: 0.52 },
    confidence: 0,
  },
  index: {
    id: 'index',
    name: 'Index Cap',
    colorHex: '#10b981', // Emerald
    hsv: rgbToHsv(16, 185, 129),
    tolerance: 0.22,
    active: true,
    isDetected: false,
    currentPos: { x: 0.48, y: 0.42 },
    confidence: 0,
  },
  middle: {
    id: 'middle',
    name: 'Middle Cap',
    colorHex: '#8b5cf6', // Violet
    hsv: rgbToHsv(139, 92, 246),
    tolerance: 0.24,
    active: true,
    isDetected: false,
    currentPos: { x: 0.54, y: 0.38 },
    confidence: 0,
  },
  ring: {
    id: 'ring',
    name: 'Ring Cap',
    colorHex: '#f59e0b', // Amber
    hsv: rgbToHsv(245, 158, 11),
    tolerance: 0.22,
    active: true,
    isDetected: false,
    currentPos: { x: 0.58, y: 0.44 },
    confidence: 0,
  },
  pinky: {
    id: 'pinky',
    name: 'Pinky Cap',
    colorHex: '#f43f5e', // Rose
    hsv: rgbToHsv(244, 63, 94),
    tolerance: 0.22,
    active: true,
    isDetected: false,
    currentPos: { x: 0.62, y: 0.50 },
    confidence: 0,
  },
  palm: {
    id: 'palm',
    name: 'Palm Base',
    colorHex: '#38bdf8', // Sky
    hsv: rgbToHsv(56, 189, 248),
    tolerance: 0.25,
    active: false,
    isDetected: false,
    currentPos: { x: 0.50, y: 0.65 },
    confidence: 0,
  },
};

export const DEFAULT_TRAINED_GESTURES: TrainedGesture[] = [
  {
    id: 'ok_pinch',
    name: 'OK-Sign Proximity Pinch',
    description: 'Thumb and Index cap contact loop. Drives 6-DoF continuous zoom and tiered haptic synesthesia.',
    capDistances: { 'thumb-index': 0.08 },
    minConfidence: 0.82,
    actionTrigger: 'zoom_detent',
  },
  {
    id: 'precision_point',
    name: 'Index Precision Pointer',
    description: 'Index cap extended forward while thumb and other caps are tucked. Drives spatial cursor anchor.',
    capDistances: { 'thumb-index': 0.26, 'index-middle': 0.22 },
    minConfidence: 0.75,
    actionTrigger: 'cursor_select',
  },
  {
    id: 'peace_vector',
    name: 'Two-Finger Dual Vector',
    description: 'Index and Middle caps extended in V formation. Triggers 3D perspective rotation and tilt scrub.',
    capDistances: { 'thumb-index': 0.24, 'index-middle': 0.12 },
    minConfidence: 0.78,
    actionTrigger: 'rotate_stage',
  },
  {
    id: 'open_palm',
    name: 'Open Palm Calibration',
    description: 'All 5 caps spread wide. Triggers global spatial canvas center reset and zero horizon calibration.',
    capDistances: { 'thumb-index': 0.22, 'index-middle': 0.16, 'middle-ring': 0.15, 'ring-pinky': 0.15 },
    minConfidence: 0.85,
    actionTrigger: 'zero_horizon',
  },
];

export class FingerCapEngine {
  private capConfigs: { [key in FingerId]: FingerCapConfig } = JSON.parse(JSON.stringify(DEFAULT_FINGER_CAPS));
  private trainedGestures: TrainedGesture[] = JSON.parse(JSON.stringify(DEFAULT_TRAINED_GESTURES));
  private smoothCaps: { [key in FingerId]?: Point2D } = {};

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const savedCaps = localStorage.getItem('devide_finger_caps_config');
      if (savedCaps) {
        this.capConfigs = { ...this.capConfigs, ...JSON.parse(savedCaps) };
      }
      const savedGestures = localStorage.getItem('devide_trained_gestures');
      if (savedGestures) {
        this.trainedGestures = JSON.parse(savedGestures);
      }
    } catch {
      // fallback to defaults
    }
  }

  public saveToStorage() {
    try {
      localStorage.setItem('devide_finger_caps_config', JSON.stringify(this.capConfigs));
      localStorage.setItem('devide_trained_gestures', JSON.stringify(this.trainedGestures));
    } catch {
      // ignore
    }
  }

  public getCapConfigs(): { [key in FingerId]: FingerCapConfig } {
    return this.capConfigs;
  }

  public getTrainedGestures(): TrainedGesture[] {
    return this.trainedGestures;
  }

  public updateCapConfig(id: FingerId, update: Partial<FingerCapConfig>) {
    if (this.capConfigs[id]) {
      this.capConfigs[id] = { ...this.capConfigs[id], ...update };
      if (update.colorHex) {
        const rgb = hexToRgb(update.colorHex);
        this.capConfigs[id].hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
      }
      this.saveToStorage();
    }
  }

  public resetToDefaults() {
    this.capConfigs = JSON.parse(JSON.stringify(DEFAULT_FINGER_CAPS));
    this.trainedGestures = JSON.parse(JSON.stringify(DEFAULT_TRAINED_GESTURES));
    this.saveToStorage();
  }

  /**
   * Sample the average color in a normalized region from the video frame to calibrate a specific cap
   */
  public sampleColorFromFrame(
    id: FingerId,
    normX: number,
    normY: number,
    imageData: ImageData,
    sampleRadius = 6
  ): string {
    const w = imageData.width;
    const h = imageData.height;
    const cx = Math.floor(normX * w);
    const cy = Math.floor(normY * h);

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let count = 0;

    for (let dy = -sampleRadius; dy <= sampleRadius; dy++) {
      for (let dx = -sampleRadius; dx <= sampleRadius; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        if (px >= 0 && px < w && py >= 0 && py < h) {
          const idx = (py * w + px) * 4;
          sumR += imageData.data[idx];
          sumG += imageData.data[idx + 1];
          sumB += imageData.data[idx + 2];
          count++;
        }
      }
    }

    if (count === 0) return this.capConfigs[id].colorHex;

    const avgR = Math.round(sumR / count);
    const avgG = Math.round(sumG / count);
    const avgB = Math.round(sumB / count);
    const hex = rgbToHex(avgR, avgG, avgB);

    this.updateCapConfig(id, {
      colorHex: hex,
      hsv: rgbToHsv(avgR, avgG, avgB),
    });

    return hex;
  }

  /**
   * Process a downsampled frame to locate all active finger caps based on calibrated color ranges
   */
  public detectCapsInFrame(
    imageData: ImageData,
    simulatedFallbackCenter?: Point2D
  ): {
    caps: { [key in FingerId]?: FingerCapConfig };
    kinematics: FingerCapKinematics;
  } {
    const w = imageData.width;
    const h = imageData.height;
    const data = imageData.data;

    const clusters: {
      [key in FingerId]?: { sumX: number; sumY: number; count: number };
    } = {};

    const activeIds = (Object.keys(this.capConfigs) as FingerId[]).filter(
      (id) => this.capConfigs[id].active
    );

    activeIds.forEach((id) => {
      clusters[id] = { sumX: 0, sumY: 0, count: 0 };
    });

    // Scan pixels
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const pixelIdx = i / 4;
      const px = pixelIdx % w;
      const py = Math.floor(pixelIdx / w);

      // Skip dark or near-white background noise
      if (r + g + b < 60 || (r > 245 && g > 245 && b > 245)) continue;

      const hsv = rgbToHsv(r, g, b);

      for (const id of activeIds) {
        const target = this.capConfigs[id];
        const hueDiff = Math.min(
          Math.abs(hsv.h - target.hsv.h),
          360 - Math.abs(hsv.h - target.hsv.h)
        ) / 180; // 0 to 1

        const satDiff = Math.abs(hsv.s - target.hsv.s);
        const valDiff = Math.abs(hsv.v - target.hsv.v);

        const colorDistance = hueDiff * 0.65 + satDiff * 0.20 + valDiff * 0.15;

        if (colorDistance < target.tolerance && hsv.s > 0.25) {
          const cluster = clusters[id]!;
          cluster.sumX += px;
          cluster.sumY += py;
          cluster.count++;
          break; // assign to closest unique cap
        }
      }
    }

    const minClusterPixels = 12;
    const outputCaps: { [key in FingerId]?: FingerCapConfig } = {};

    activeIds.forEach((id) => {
      const cluster = clusters[id];
      const current = this.capConfigs[id];

      if (cluster && cluster.count >= minClusterPixels) {
        const rawX = cluster.sumX / cluster.count / w;
        const rawY = cluster.sumY / cluster.count / h;

        if (!this.smoothCaps[id]) {
          this.smoothCaps[id] = { x: rawX, y: rawY };
        } else {
          this.smoothCaps[id]!.x += (rawX - this.smoothCaps[id]!.x) * 0.25;
          this.smoothCaps[id]!.y += (rawY - this.smoothCaps[id]!.y) * 0.25;
        }

        const confidence = Math.min(1.0, cluster.count / 120);

        outputCaps[id] = {
          ...current,
          isDetected: true,
          currentPos: { ...this.smoothCaps[id]! },
          confidence: Number(confidence.toFixed(2)),
        };
      } else {
        // If simulation or hand detected, supply smooth kinematic positions based on fallback center
        if (simulatedFallbackCenter) {
          const simOffsets: { [key in FingerId]: Point2D } = {
            thumb: { x: -0.04, y: 0.02 },
            index: { x: 0.03, y: -0.05 },
            middle: { x: 0.07, y: -0.09 },
            ring: { x: 0.11, y: -0.07 },
            pinky: { x: 0.14, y: -0.03 },
            palm: { x: 0.04, y: 0.08 },
          };

          const targetX = simulatedFallbackCenter.x + simOffsets[id].x;
          const targetY = simulatedFallbackCenter.y + simOffsets[id].y;

          if (!this.smoothCaps[id]) {
            this.smoothCaps[id] = { x: targetX, y: targetY };
          } else {
            this.smoothCaps[id]!.x += (targetX - this.smoothCaps[id]!.x) * 0.2;
            this.smoothCaps[id]!.y += (targetY - this.smoothCaps[id]!.y) * 0.2;
          }

          outputCaps[id] = {
            ...current,
            isDetected: true,
            currentPos: { ...this.smoothCaps[id]! },
            confidence: 0.88,
          };
        } else {
          outputCaps[id] = {
            ...current,
            isDetected: false,
            confidence: 0,
          };
        }
      }
    });

    // Compute Kinematics & Gesture Classifications
    const kinematics = this.evaluateKinematics(outputCaps);

    return {
      caps: outputCaps,
      kinematics,
    };
  }

  private evaluateKinematics(caps: { [key in FingerId]?: FingerCapConfig }): FingerCapKinematics {
    const thumb = caps.thumb?.currentPos;
    const index = caps.index?.currentPos;
    const middle = caps.middle?.currentPos;

    const calcDist = (p1?: Point2D, p2?: Point2D): number => {
      if (!p1 || !p2) return 1.0;
      const dx = p1.x - p2.x;
      const dy = p1.y - p2.y;
      return Math.sqrt(dx * dx + dy * dy);
    };

    const thumbIndexDist = Number(calcDist(thumb, index).toFixed(3));
    const thumbMiddleDist = Number(calcDist(thumb, middle).toFixed(3));
    const indexMiddleDist = Number(calcDist(index, middle).toFixed(3));

    const isPinching = thumbIndexDist < 0.11;
    const isPointing = !isPinching && indexMiddleDist > 0.16 && thumbIndexDist > 0.18;
    const isPeaceSign = !isPinching && indexMiddleDist < 0.10 && thumbIndexDist > 0.18;
    const isOpenPalm = thumbIndexDist > 0.16 && indexMiddleDist > 0.10 && thumbMiddleDist > 0.20;
    const isFist = thumbIndexDist < 0.14 && indexMiddleDist < 0.08 && thumbMiddleDist < 0.12;

    let detectedGestureName = 'Awaiting Gesture';
    let gestureConfidence = 0.4;

    if (isPinching) {
      detectedGestureName = 'OK-Sign Pinch (Zoom Detent)';
      gestureConfidence = 0.94;
    } else if (isPointing) {
      detectedGestureName = 'Index Precision Point';
      gestureConfidence = 0.88;
    } else if (isPeaceSign) {
      detectedGestureName = 'Two-Finger Dual Vector';
      gestureConfidence = 0.86;
    } else if (isOpenPalm) {
      detectedGestureName = 'Open Palm (Spatial Pan)';
      gestureConfidence = 0.89;
    } else if (isFist) {
      detectedGestureName = 'Grasp / Scrub Fist';
      gestureConfidence = 0.82;
    }

    return {
      thumbIndexDist,
      thumbMiddleDist,
      indexMiddleDist,
      isPinching,
      isPointing,
      isPeaceSign,
      isOpenPalm,
      isFist,
      detectedGestureName,
      gestureConfidence,
    };
  }

  public trainCustomGesture(name: string, description: string, trigger: string): TrainedGesture {
    const thumb = this.capConfigs.thumb.currentPos;
    const index = this.capConfigs.index.currentPos;
    const middle = this.capConfigs.middle.currentPos;
    const ring = this.capConfigs.ring.currentPos;
    const pinky = this.capConfigs.pinky.currentPos;

    const calcDist = (p1?: Point2D, p2?: Point2D) => {
      if (!p1 || !p2) return 0.5;
      const dx = p1.x - p2.x;
      const dy = p1.y - p2.y;
      return Number(Math.sqrt(dx * dx + dy * dy).toFixed(3));
    };

    const newGesture: TrainedGesture = {
      id: `custom_${Date.now()}`,
      name,
      description,
      capDistances: {
        'thumb-index': calcDist(thumb, index),
        'thumb-middle': calcDist(thumb, middle),
        'index-middle': calcDist(index, middle),
        'middle-ring': calcDist(middle, ring),
        'ring-pinky': calcDist(ring, pinky),
      },
      minConfidence: 0.80,
      actionTrigger: trigger,
      isCustom: true,
    };

    this.trainedGestures.push(newGesture);
    this.saveToStorage();
    return newGesture;
  }

  public deleteCustomGesture(id: string) {
    this.trainedGestures = this.trainedGestures.filter((g) => g.id !== id);
    this.saveToStorage();
  }
}

export const fingerCapEngine = new FingerCapEngine();
