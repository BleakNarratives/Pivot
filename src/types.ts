export type CameraFacing = 'user' | 'environment';

export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface HandLandmark {
  x: number;
  y: number;
  z?: number;
  confidence: number;
}

export type FingerId = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky' | 'palm';

export interface FingerCapConfig {
  id: FingerId;
  name: string;
  colorHex: string; // e.g. #06b6d4
  hsv: { h: number; s: number; v: number };
  tolerance: number; // 0.05 to 0.40
  active: boolean;
  isDetected: boolean;
  currentPos: Point2D;
  confidence: number;
}

export interface FingerCapKinematics {
  thumbIndexDist: number; // 0.0 to 1.0 (normalized)
  thumbMiddleDist: number;
  indexMiddleDist: number;
  isPinching: boolean;
  isPointing: boolean;
  isPeaceSign: boolean;
  isOpenPalm: boolean;
  isFist: boolean;
  detectedGestureName: string;
  gestureConfidence: number;
}

export interface TrainedGesture {
  id: string;
  name: string;
  description: string;
  iconName?: string;
  capDistances: { [pair: string]: number }; // e.g. "thumb-index": 0.08
  minConfidence: number;
  actionTrigger: string; // e.g. "zoom", "select", "pan", "switch_layer"
  isCustom?: boolean;
}

export interface GestureState {
  isHandDetected: boolean;
  isOkGesture: boolean;
  confidence: number;
  ringCenter: Point2D;
  ringRadius: number;
  normalizedProximity: number; // 0.0 (far) to 1.0 (very close)
  zoomFactor: number; // e.g. 0.5x to 10.0x
  zoomVelocity: number;
  tier: 'tier-0-idle' | 'tier-1-subtle' | 'tier-2-moderate' | 'tier-3-high' | 'tier-4-critical';
  centroid: Point2D;
  handSpan: number;
  timestamp: number;
  fingerCaps?: { [key in FingerId]?: FingerCapConfig };
  kinematics?: FingerCapKinematics;
  activeTrainedGesture?: string;
}

export type AppExperienceMode = 'walkthrough' | 'finger_caps_lab' | 'pro_studio';

export interface WalkthroughStep {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  requirementText: string;
  hint: string;
  isCompleted: boolean;
}

export interface DeviceBearing {
  alpha: number; // 0-360 deg compass
  beta: number;  // -180 to 180 deg pitch
  gamma: number; // -90 to 90 deg roll
  heading: number;
  motionAcc: Point3D;
  isGyroAvailable: boolean;
  manualOverride: boolean;
  calibrationOffset: { alpha: number; beta: number; gamma: number };
}

export interface HapticSettings {
  enabled: boolean;
  audioFeedbackEnabled: boolean;
  intensity: number; // 0.1 to 1.0
  notchDetentsEnabled: boolean;
  continuousVibeEnabled: boolean;
  binauralSpatialAudio: boolean;
}

export interface IntentNode {
  id: string;
  label: string;
  category: 'intent' | 'discourse' | 'security' | 'topology' | 'nexus' | 'primitive';
  vector: [number, number, number];
  weight: number;
  timestamp: number;
  stegoEntropy: number;
  status: 'active' | 'synced' | 'perturbated' | 'encrypted';
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

export interface IntentEdge {
  source: string;
  target: string;
  strength: number;
  channel: 'mesh' | 'stego' | 'discourse' | 'quantum';
}

export interface StegoTopologyState {
  temporalHash: string;
  stateEntropy: number;
  carrierNoiseSeed: number;
  userParameterVectors: {
    intentDepth: number;
    driftTolerance: number;
    samplingCadenceHz: number;
    spatialAnchorWeight: number;
  };
  securityIntegrity: number; // 0% to 100%
  activeKeyMatrix: number[][];
  lastEncryptedAt: number;
}

export interface PerturbationNexusPoint {
  id: string;
  gridX: number;
  gridY: number;
  frequency: number;
  amplitude: number;
  phase: number;
  quantizedWeight: number;
  meshChannel: number;
  active: boolean;
}

export interface QuantizationProfile {
  format: 'Q4_K_M' | 'Q5_K_M' | 'Q8_0' | 'FP16';
  bitsPerWeight: number;
  compressionRatio: number;
  activeNexusPoints: number;
  perturbationJitter: number;
  localBackend: 'ollama' | 'llama.cpp' | 'gemini-server' | 'direct-mesh';
  endpointUrl: string;
}

export interface OSPrimitive {
  id: string;
  title: string;
  type: 'spatial_canvas' | 'video_timeline' | 'intent_graph' | 'nexus_matrix' | 'stego_vault' | 'terminal_ai' | 'audio_haptics';
  x: number;
  y: number;
  z: number;
  rotationX: number;
  rotationY: number;
  scale: number;
  pinned: boolean;
  minimized: boolean;
}

export interface VisionDetectionResult {
  gestureState: GestureState;
  debugCanvasData?: ImageData;
  landmarks: { [key: string]: Point2D };
  ringBoundingBox?: { x: number; y: number; width: number; height: number };
  fingerCaps?: { [key in FingerId]?: FingerCapConfig };
  kinematics?: FingerCapKinematics;
}

export interface CreativeAsset {
  id: string;
  title: string;
  type: 'vector' | 'video' | 'shader' | '3d_mesh' | 'data_stream';
  resolution: string;
  duration?: number;
  fps?: number;
  thumbnailUrl?: string;
  tags: string[];
}

