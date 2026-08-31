import { StegoTopologyState, PerturbationNexusPoint, IntentNode, IntentEdge } from '../types';

export class StegoTopologyEngine {
  private telemetryBuffer: number[] = [];
  private maxBufferSize = 64;
  private currentHash = '0xDE4B7A91';
  private activeStateEntropy = 0.84;

  /**
   * Register interaction telemetry to evolve the cryptographic steganographic topology over time
   */
  public ingestTelemetry(zoomVelocity: number, bearingJitter: number, confidence: number) {
    const rawVal = Math.abs(zoomVelocity) * 0.4 + Math.abs(bearingJitter) * 0.4 + confidence * 0.2;
    this.telemetryBuffer.push(rawVal);
    if (this.telemetryBuffer.length > this.maxBufferSize) {
      this.telemetryBuffer.shift();
    }

    this.recalculateTopology();
  }

  private recalculateTopology() {
    if (this.telemetryBuffer.length < 4) return;

    // Calculate Shannon entropy over telemetry distribution
    const buckets = new Array(10).fill(0);
    this.telemetryBuffer.forEach((val) => {
      const idx = Math.min(9, Math.floor(val * 10));
      buckets[idx]++;
    });

    let entropy = 0;
    const total = this.telemetryBuffer.length;
    buckets.forEach((count) => {
      if (count > 0) {
        const p = count / total;
        entropy -= p * Math.log2(p);
      }
    });

    this.activeStateEntropy = Math.min(1.0, entropy / 3.32); // Normalized 0..1

    // Evolve pseudo-random self-referential hash
    let hash = 0x811c9dc5;
    for (let i = 0; i < this.telemetryBuffer.length; i++) {
      hash ^= Math.floor(this.telemetryBuffer[i] * 1000);
      hash = Math.imul(hash, 0x01000193);
    }
    this.currentHash = '0x' + (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  }

  public getStegoState(): StegoTopologyState {
    const matrix: number[][] = [];
    for (let r = 0; r < 4; r++) {
      const row: number[] = [];
      for (let c = 0; c < 4; c++) {
        row.push(Number((Math.sin(r * 1.5 + c * 0.7 + this.activeStateEntropy * 4) * 0.5 + 0.5).toFixed(3)));
      }
      matrix.push(row);
    }

    return {
      temporalHash: this.currentHash,
      stateEntropy: Number(this.activeStateEntropy.toFixed(3)),
      carrierNoiseSeed: Math.floor(this.activeStateEntropy * 10000),
      userParameterVectors: {
        intentDepth: Number((0.4 + this.activeStateEntropy * 0.5).toFixed(2)),
        driftTolerance: Number((0.15 + (1 - this.activeStateEntropy) * 0.3).toFixed(2)),
        samplingCadenceHz: Math.round(60 + this.activeStateEntropy * 60),
        spatialAnchorWeight: 0.88,
      },
      securityIntegrity: Math.round(85 + this.activeStateEntropy * 14.5),
      activeKeyMatrix: matrix,
      lastEncryptedAt: Date.now(),
    };
  }

  /**
   * Generate intersecting nexus points arranged in tight grids as mesh layered data channels
   * for fractal expansion of quantized weights
   */
  public generateNexusGrid(gridSize = 6, jitter = 0.05): PerturbationNexusPoint[] {
    const points: PerturbationNexusPoint[] = [];
    const seed = parseInt(this.currentHash.slice(2, 6), 16) || 42;

    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        const id = `nexus-${x}-${y}`;
        const phase = ((x * 17 + y * 23 + seed) % 360) * (Math.PI / 180);
        const freq = 1.0 + ((x + y * 2) % 5) * 0.8;
        const baseAmp = 0.3 + ((x * y) % 7) * 0.1;
        
        // Randomized perturbation mechanism
        const perturbation = (Math.sin(phase + Date.now() * 0.001 * freq) * jitter);
        const quantizedWeight = Math.max(-1, Math.min(1, Math.sin(x * 0.9 + y * 1.1) + perturbation));

        points.push({
          id,
          gridX: x,
          gridY: y,
          frequency: freq,
          amplitude: Number(baseAmp.toFixed(2)),
          phase,
          quantizedWeight: Number(quantizedWeight.toFixed(3)),
          meshChannel: (x + y) % 4,
          active: Math.abs(quantizedWeight) > 0.25,
        });
      }
    }
    return points;
  }

  /**
   * Synthesize seed intent graph nodes and topological edges
   */
  public getInitialIntentGraph(): { nodes: IntentNode[]; edges: IntentEdge[] } {
    const nodes: IntentNode[] = [
      { id: 'n1', label: 'Proximity Zoom Kernel', category: 'primitive', vector: [0.8, 0.2, 0.5], weight: 0.95, timestamp: Date.now(), stegoEntropy: 0.78, status: 'active', x: 200, y: 150 },
      { id: 'n2', label: 'Tiered Haptic Pulse Bus', category: 'nexus', vector: [0.6, 0.7, 0.3], weight: 0.88, timestamp: Date.now(), stegoEntropy: 0.82, status: 'synced', x: 380, y: 120 },
      { id: 'n3', label: '6-DoF Bearing Parallax', category: 'topology', vector: [0.4, 0.9, 0.7], weight: 0.91, timestamp: Date.now(), stegoEntropy: 0.69, status: 'active', x: 180, y: 320 },
      { id: 'n4', label: 'Steganographic State Hash', category: 'security', vector: [0.9, 0.4, 0.8], weight: 0.99, timestamp: Date.now(), stegoEntropy: 0.94, status: 'encrypted', x: 420, y: 280 },
      { id: 'n5', label: 'Fractal Quantized Mesh', category: 'nexus', vector: [0.7, 0.8, 0.9], weight: 0.85, timestamp: Date.now(), stegoEntropy: 0.87, status: 'perturbated', x: 300, y: 220 },
      { id: 'n6', label: 'Discourse Drift Vector', category: 'discourse', vector: [0.3, 0.5, 0.8], weight: 0.76, timestamp: Date.now(), stegoEntropy: 0.73, status: 'active', x: 520, y: 180 },
      { id: 'n7', label: 'DEVide OS Primitive Shell', category: 'intent', vector: [0.9, 0.9, 0.6], weight: 0.97, timestamp: Date.now(), stegoEntropy: 0.91, status: 'active', x: 120, y: 220 },
    ];

    const edges: IntentEdge[] = [
      { source: 'n1', target: 'n2', strength: 0.92, channel: 'mesh' },
      { source: 'n1', target: 'n3', strength: 0.84, channel: 'quantum' },
      { source: 'n2', target: 'n5', strength: 0.78, channel: 'mesh' },
      { source: 'n3', target: 'n7', strength: 0.89, channel: 'stego' },
      { source: 'n4', target: 'n5', strength: 0.95, channel: 'stego' },
      { source: 'n5', target: 'n6', strength: 0.72, channel: 'discourse' },
      { source: 'n6', target: 'n7', strength: 0.81, channel: 'discourse' },
      { source: 'n4', target: 'n7', strength: 0.88, channel: 'stego' },
    ];

    return { nodes, edges };
  }
}

export const stegoTopology = new StegoTopologyEngine();
