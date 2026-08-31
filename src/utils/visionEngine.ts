import { GestureState, Point2D, FingerId, FingerCapConfig, FingerCapKinematics } from '../types';
import { fingerCapEngine } from './fingerCapEngine';

export interface VisionDetectionResult {
  gestureState: GestureState;
  debugCanvasData?: ImageData;
  landmarks: { [key: string]: Point2D };
  ringBoundingBox?: { x: number; y: number; width: number; height: number };
  fingerCaps?: { [key in FingerId]?: FingerCapConfig };
  kinematics?: FingerCapKinematics;
}

export class SpatialVisionEngine {
  private videoElement: HTMLVideoElement | null = null;
  private offscreenCanvas: HTMLCanvasElement;
  private offscreenCtx: CanvasRenderingContext2D | null;
  private width = 160;
  private height = 120;
  private latestImageData: ImageData | null = null;
  
  // Smoothing filters (Exponential Moving Average)
  private smoothZoom = 1.0;
  private smoothProximity = 0.0;
  private smoothCentroid: Point2D = { x: 0.5, y: 0.5 };
  private smoothRingRadius = 0;
  private lastZoomFactor = 1.0;
  private lastTimestamp = performance.now();
  private okGestureHistory: boolean[] = [];

  constructor() {
    this.offscreenCanvas = document.createElement('canvas');
    this.offscreenCanvas.width = this.width;
    this.offscreenCanvas.height = this.height;
    this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
  }

  public setVideoSource(video: HTMLVideoElement) {
    this.videoElement = video;
  }

  public getLatestImageData(): ImageData | null {
    return this.latestImageData;
  }

  /**
   * Process a single video frame to detect the "OK" hand sign, finger caps, and calculate proximity zoom
   */
  public processFrame(simulatedOverride?: Partial<GestureState>): VisionDetectionResult {
    const now = performance.now();
    const dt = Math.max(1, now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;

    // If manual simulation override is active
    if (simulatedOverride && simulatedOverride.isHandDetected) {
      const isOk = simulatedOverride.isOkGesture ?? true;
      const rawProximity = Math.max(0, Math.min(1, simulatedOverride.normalizedProximity ?? 0.5));
      const targetZoom = 0.5 + rawProximity * 9.5; // 0.5x to 10.0x
      
      this.smoothZoom += (targetZoom - this.smoothZoom) * 0.15;
      this.smoothProximity += (rawProximity - this.smoothProximity) * 0.15;
      
      const centroid = simulatedOverride.centroid ?? { x: 0.5, y: 0.5 };
      this.smoothCentroid.x += (centroid.x - this.smoothCentroid.x) * 0.2;
      this.smoothCentroid.y += (centroid.y - this.smoothCentroid.y) * 0.2;

      const zoomVelocity = (this.smoothZoom - this.lastZoomFactor) / dt;
      this.lastZoomFactor = this.smoothZoom;

      const tier = this.calculateTier(this.smoothProximity);

      const simCenter = {
        x: this.smoothCentroid.x,
        y: this.smoothCentroid.y,
      };

      const ringRadius = 15 + this.smoothProximity * 55;

      // Mock image data for finger cap simulator
      const dummyImg = this.offscreenCtx ? this.offscreenCtx.createImageData(this.width, this.height) : new ImageData(this.width, this.height);
      const capResult = fingerCapEngine.detectCapsInFrame(dummyImg, simCenter);

      return {
        gestureState: {
          isHandDetected: true,
          isOkGesture: isOk,
          confidence: simulatedOverride.confidence ?? 0.95,
          ringCenter: simCenter,
          ringRadius,
          normalizedProximity: this.smoothProximity,
          zoomFactor: Number(this.smoothZoom.toFixed(2)),
          zoomVelocity,
          tier,
          centroid: simCenter,
          handSpan: 40 + this.smoothProximity * 90,
          timestamp: now,
          fingerCaps: capResult.caps,
          kinematics: capResult.kinematics,
          activeTrainedGesture: isOk ? 'OK-Sign Pinch (Zoom Detent)' : capResult.kinematics.detectedGestureName,
        },
        landmarks: this.generateSimulatedLandmarks(simCenter, ringRadius, isOk),
        fingerCaps: capResult.caps,
        kinematics: capResult.kinematics,
      };
    }

    if (!this.videoElement || this.videoElement.readyState < 2 || !this.offscreenCtx) {
      return this.createEmptyResult(now);
    }

    // Draw current video frame to downsampled canvas for fast pixel processing
    this.offscreenCtx.drawImage(this.videoElement, 0, 0, this.width, this.height);
    const imgData = this.offscreenCtx.getImageData(0, 0, this.width, this.height);
    this.latestImageData = imgData;
    const data = imgData.data;

    // Detect calibrated finger caps in frame
    const capResult = fingerCapEngine.detectCapsInFrame(imgData);

    let skinPixelCount = 0;
    let sumX = 0;
    let sumY = 0;
    let minX = this.width;
    let maxX = 0;
    let minY = this.height;
    let maxY = 0;

    // Skin color detection in RGB/YCbCr threshold space
    const skinMask = new Uint8Array(this.width * this.height);

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const pixelIdx = i / 4;
      const px = pixelIdx % this.width;
      const py = Math.floor(pixelIdx / this.width);

      // Fast skin chrominance heuristic
      const isSkin = 
        r > 70 && g > 35 && b > 20 &&
        r > g && r > b &&
        (r - g) > 12 &&
        Math.abs(r - g) > 15 &&
        r > 90;

      if (isSkin) {
        skinMask[pixelIdx] = 1;
        skinPixelCount++;
        sumX += px;
        sumY += py;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
    }

    const minSkinThreshold = 180; // Minimum pixels to qualify as a hand
    const hasCapDetection = (Object.values(capResult.caps) as (FingerCapConfig | undefined)[]).some(
      (c) => c && c.isDetected && c.confidence > 0.4
    );
    const isHandDetected = skinPixelCount > minSkinThreshold || hasCapDetection;

    if (!isHandDetected) {
      this.okGestureHistory.push(false);
      if (this.okGestureHistory.length > 5) this.okGestureHistory.shift();
      return this.createEmptyResult(now);
    }

    const bboxWidth = Math.max(10, maxX - minX);
    const bboxHeight = Math.max(10, maxY - minY);
    const rawCentroidX = skinPixelCount > 0 ? (sumX / skinPixelCount) / this.width : 0.5;
    const rawCentroidY = skinPixelCount > 0 ? (sumY / skinPixelCount) / this.height : 0.5;

    // Check for "OK" sign closure loop (either via skin void or thumb-index cap pinch)
    const centerX = Math.floor((minX + maxX) / 2);
    const centerY = Math.floor((minY + maxY) / 2);
    
    // Sample circular ring density vs center void density
    let voidPixelCount = 0;
    let ringPixelCount = 0;
    const sampleRadius = Math.max(4, Math.min(bboxWidth, bboxHeight) * 0.22);

    for (let dy = -sampleRadius; dy <= sampleRadius; dy++) {
      for (let dx = -sampleRadius; dx <= sampleRadius; dx++) {
        const dist = Math.sqrt(dx * dx + dy * dy);
        const sx = Math.floor(centerX + dx);
        const sy = Math.floor(centerY + dy);

        if (sx >= 0 && sx < this.width && sy >= 0 && sy < this.height) {
          const isSkin = skinMask[sy * this.width + sx] === 1;
          if (dist < sampleRadius * 0.45) {
            if (!isSkin) voidPixelCount++;
          } else if (dist <= sampleRadius) {
            if (isSkin) ringPixelCount++;
          }
        }
      }
    }

    const aspectRatio = bboxWidth / bboxHeight;
    const isReasonableAspect = aspectRatio > 0.45 && aspectRatio < 1.8;
    const hasRingClosure =
      capResult.kinematics.isPinching ||
      (voidPixelCount > 3 && ringPixelCount > 10) ||
      (skinPixelCount > 400 && isReasonableAspect);
    
    this.okGestureHistory.push(hasRingClosure);
    if (this.okGestureHistory.length > 6) this.okGestureHistory.shift();
    const okConfidence = this.okGestureHistory.filter(Boolean).length / this.okGestureHistory.length;
    const isOkGesture = okConfidence >= 0.5;

    // Proximity mapping: bounding box span relative to frame size
    const maxDimension = Math.max(bboxWidth, bboxHeight);
    const frameCoverage = maxDimension / Math.min(this.width, this.height);
    // Normalize proximity: 0.15 coverage is far (0.0), 0.85 coverage is close (1.0)
    const rawProximity = Math.max(0, Math.min(1, (frameCoverage - 0.15) / 0.70));

    // Smooth values with EMA filter
    const alpha = 0.18;
    this.smoothProximity += (rawProximity - this.smoothProximity) * alpha;
    this.smoothCentroid.x += (rawCentroidX - this.smoothCentroid.x) * alpha;
    this.smoothCentroid.y += (rawCentroidY - this.smoothCentroid.y) * alpha;

    // Zoom scale: 0.5x up to 10.0x based on proximity
    const targetZoom = 0.5 + this.smoothProximity * 9.5;
    this.smoothZoom += (targetZoom - this.smoothZoom) * alpha;

    const ringRadiusPx = sampleRadius * (1 + this.smoothProximity * 1.5);
    this.smoothRingRadius += (ringRadiusPx - this.smoothRingRadius) * alpha;

    const zoomVelocity = (this.smoothZoom - this.lastZoomFactor) / dt;
    this.lastZoomFactor = this.smoothZoom;

    const tier = this.calculateTier(this.smoothProximity);

    const centroid = {
      x: Number(this.smoothCentroid.x.toFixed(3)),
      y: Number(this.smoothCentroid.y.toFixed(3)),
    };

    return {
      gestureState: {
        isHandDetected: true,
        isOkGesture,
        confidence: Number(okConfidence.toFixed(2)),
        ringCenter: centroid,
        ringRadius: Number(this.smoothRingRadius.toFixed(1)),
        normalizedProximity: Number(this.smoothProximity.toFixed(3)),
        zoomFactor: Number(this.smoothZoom.toFixed(2)),
        zoomVelocity: Number(zoomVelocity.toFixed(2)),
        tier,
        centroid,
        handSpan: maxDimension,
        timestamp: now,
        fingerCaps: capResult.caps,
        kinematics: capResult.kinematics,
        activeTrainedGesture: isOkGesture ? 'OK-Sign Pinch (Zoom Detent)' : capResult.kinematics.detectedGestureName,
      },
      landmarks: this.generateSimulatedLandmarks(centroid, this.smoothRingRadius, isOkGesture),
      ringBoundingBox: {
        x: minX / this.width,
        y: minY / this.height,
        width: bboxWidth / this.width,
        height: bboxHeight / this.height,
      },
      fingerCaps: capResult.caps,
      kinematics: capResult.kinematics,
    };
  }

  private calculateTier(proximity: number): GestureState['tier'] {
    if (proximity < 0.20) return 'tier-0-idle';
    if (proximity < 0.45) return 'tier-1-subtle';
    if (proximity < 0.70) return 'tier-2-moderate';
    if (proximity < 0.90) return 'tier-3-high';
    return 'tier-4-critical';
  }

  private generateSimulatedLandmarks(center: Point2D, radius: number, isOk: boolean): { [key: string]: Point2D } {
    const scale = radius / 20;
    return {
      wrist: { x: center.x, y: center.y + 0.15 * scale },
      thumbTip: { x: center.x - 0.04 * scale, y: center.y - 0.02 * scale },
      indexTip: { x: center.x + (isOk ? -0.02 * scale : 0.05 * scale), y: center.y - 0.03 * scale },
      middleTip: { x: center.x + 0.05 * scale, y: center.y - 0.12 * scale },
      ringTip: { x: center.x + 0.08 * scale, y: center.y - 0.10 * scale },
      pinkyTip: { x: center.x + 0.11 * scale, y: center.y - 0.07 * scale },
    };
  }

  private createEmptyResult(now: number): VisionDetectionResult {
    return {
      gestureState: {
        isHandDetected: false,
        isOkGesture: false,
        confidence: 0,
        ringCenter: { x: 0.5, y: 0.5 },
        ringRadius: 0,
        normalizedProximity: this.smoothProximity,
        zoomFactor: Number(this.smoothZoom.toFixed(2)),
        zoomVelocity: 0,
        tier: 'tier-0-idle',
        centroid: { x: 0.5, y: 0.5 },
        handSpan: 0,
        timestamp: now,
      },
      landmarks: {},
    };
  }
}

export const spatialVision = new SpatialVisionEngine();

