export enum AppMode {
  CHAT = 'CHAT',
  LIVE = 'LIVE',
  VISION = 'VISION'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isLoading?: boolean;
}

export interface VisionState {
  originalImage: string | null; // base64
  processedImage: string | null; // base64
  prompt: string;
  isProcessing: boolean;
  error: string | null;
}

// Helper types for Live API audio processing
export interface PCMData {
  data: Float32Array;
  sampleRate: number;
}
