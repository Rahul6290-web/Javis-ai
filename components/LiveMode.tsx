import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Mic, MicOff, Radio, Activity } from 'lucide-react';
import { createPcmBlob, decodeAudio, decodeAudioData } from '../services/audioUtils';

const LiveMode: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [volume, setVolume] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Audio Context Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionRef = useRef<Promise<any> | null>(null);

  // Visualizer Canvas
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initializeAudioContexts = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (!inputAudioContextRef.current) {
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    }
  };

  const connect = async () => {
    setIsConnecting(true);
    setError(null);
    
    try {
      initializeAudioContexts();
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // 1. Get user media
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });

      // 2. Establish Live Connection
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            console.log('Live session opened');
            setIsConnected(true);
            setIsConnecting(false);
            
            // Start Audio Input Stream
            if (!inputAudioContextRef.current || !streamRef.current) return;
            
            const inputCtx = inputAudioContextRef.current;
            sourceRef.current = inputCtx.createMediaStreamSource(streamRef.current);
            processorRef.current = inputCtx.createScriptProcessor(4096, 1, 1);
            
            processorRef.current.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              // Calculate volume for visualizer
              let sum = 0;
              for (let i = 0; i < inputData.length; i++) {
                sum += inputData[i] * inputData[i];
              }
              setVolume(Math.sqrt(sum / inputData.length));

              const pcmBlob = createPcmBlob(inputData);
              sessionPromise.then(session => {
                 session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            sourceRef.current.connect(processorRef.current);
            processorRef.current.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
             const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             
             if (base64Audio && audioContextRef.current) {
                 const ctx = audioContextRef.current;
                 nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                 
                 try {
                    const audioBuffer = await decodeAudioData(
                        decodeAudio(base64Audio),
                        ctx,
                        24000,
                        1
                    );
                    
                    const source = ctx.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(ctx.destination);
                    
                    source.addEventListener('ended', () => {
                        audioSourcesRef.current.delete(source);
                    });
                    
                    source.start(nextStartTimeRef.current);
                    nextStartTimeRef.current += audioBuffer.duration;
                    audioSourcesRef.current.add(source);
                    
                 } catch (e) {
                     console.error("Error decoding audio", e);
                 }
             }

             const interrupted = message.serverContent?.interrupted;
             if (interrupted) {
                 audioSourcesRef.current.forEach(src => src.stop());
                 audioSourcesRef.current.clear();
                 nextStartTimeRef.current = 0;
             }
          },
          onclose: () => {
            console.log('Live session closed');
            setIsConnected(false);
          },
          onerror: (err) => {
            console.error('Live session error:', err);
            setError("Connection error occurred.");
            disconnect();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: "You are J.A.R.V.I.S., an intelligent voice assistant. Speak concisely and clearly.",
        }
      });
      
      sessionRef.current = sessionPromise;

    } catch (err) {
      console.error("Failed to connect:", err);
      setError("Failed to access microphone or connect to API.");
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    // Close microphone stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    // Disconnect nodes
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    
    // Stop playing audio
    audioSourcesRef.current.forEach(src => src.stop());
    audioSourcesRef.current.clear();
    
    // Note: We cannot explicitly close the sessionPromise from the SDK side easily without a close method on the session object if available, 
    // but cutting the stream effectively ends the interaction loop.
    // The SDK doc mentions session.close() if available. 
    sessionRef.current?.then(session => {
        if (session.close) session.close();
    });
    sessionRef.current = null;

    setIsConnected(false);
    setIsConnecting(false);
    setVolume(0);
  };

  // Visualizer Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      
      ctx.clearRect(0, 0, width, height);
      
      // Draw a circle that pulses with volume
      const centerX = width / 2;
      const centerY = height / 2;
      const maxRadius = Math.min(width, height) / 3;
      
      // Base circle
      ctx.beginPath();
      ctx.arc(centerX, centerY, 40, 0, 2 * Math.PI);
      ctx.fillStyle = isConnected ? '#06b6d4' : '#334155'; // cyan-500 or slate-700
      ctx.fill();
      
      // Pulsing rings
      if (isConnected) {
        const pulseSize = volume * 500; 
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, 40 + pulseSize, 0, 2 * Math.PI);
        ctx.strokeStyle = `rgba(34, 211, 238, ${Math.min(0.8, volume * 2)})`; // cyan-400
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, 40 + (pulseSize * 1.5), 0, 2 * Math.PI);
        ctx.strokeStyle = `rgba(34, 211, 238, ${Math.min(0.4, volume)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      animationFrameRef.current = requestAnimationFrame(draw);
    };
    
    draw();
    
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isConnected, volume]);

  return (
    <div className="h-full flex flex-col items-center justify-center bg-slate-950 relative overflow-hidden p-6">
       {/* Decorative grid */}
       <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
       
       <div className="relative z-10 flex flex-col items-center w-full max-w-md">
          <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Voice Uplink</h2>
              <p className="text-slate-400">Real-time bidirectional audio stream</p>
          </div>

          <div className="relative w-64 h-64 mb-12 flex items-center justify-center">
             {/* Canvas Overlay for smooth animation */}
             <canvas 
                ref={canvasRef} 
                width={300} 
                height={300} 
                className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none"
             />
             
             {/* Status Icon inside */}
             <div className={`relative z-10 pointer-events-none transition-all duration-500 ${isConnected ? 'text-white' : 'text-slate-400'}`}>
                 {isConnected ? <Activity className="w-10 h-10 animate-pulse" /> : <Radio className="w-10 h-10" />}
             </div>
          </div>

          {error && (
            <div className="mb-6 p-3 bg-red-900/30 border border-red-500/30 rounded-lg text-red-200 text-sm text-center">
                {error}
            </div>
          )}

          <button
            onClick={isConnected ? disconnect : connect}
            disabled={isConnecting}
            className={`
                group relative px-8 py-4 rounded-full font-semibold text-lg transition-all duration-300 flex items-center gap-3
                ${isConnected 
                    ? 'bg-red-500/10 text-red-400 border border-red-500/50 hover:bg-red-500/20 hover:shadow-[0_0_20px_rgba(239,68,68,0.3)]' 
                    : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)]'
                }
                ${isConnecting ? 'opacity-70 cursor-wait' : ''}
            `}
          >
            {isConnected ? (
                <>
                    <MicOff className="w-5 h-5" />
                    Terminate Link
                </>
            ) : (
                <>
                    <Mic className="w-5 h-5" />
                    {isConnecting ? 'Initializing...' : 'Establish Uplink'}
                </>
            )}
          </button>
          
          <div className="mt-8 text-xs text-slate-600 font-mono">
             LATENCY: {isConnected ? '< 200ms' : 'OFFLINE'} | FREQ: 24kHz | MODEL: GEMINI-2.5-NATIVE
          </div>
       </div>
    </div>
  );
};

export default LiveMode;
