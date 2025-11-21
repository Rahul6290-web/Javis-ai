import React, { useState, useRef } from 'react';
import { Upload, Wand2, Download, Loader2, Image as ImageIcon, ArrowRight } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

const VisionMode: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setOriginalImage(event.target.result as string);
          setMimeType(file.type);
          setGeneratedImage(null); // Reset previous result
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!originalImage || !prompt.trim()) return;

    setIsProcessing(true);
    setGeneratedImage(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Extract base64 data without prefix
      const base64Data = originalImage.split(',')[1];

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                {
                    inlineData: {
                        data: base64Data,
                        mimeType: mimeType
                    }
                },
                {
                    text: prompt
                }
            ]
        }
      });

      // Iterate to find image part
      let foundImage = false;
      if (response.candidates?.[0]?.content?.parts) {
          for (const part of response.candidates[0].content.parts) {
              if (part.inlineData) {
                  const imgUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
                  setGeneratedImage(imgUrl);
                  foundImage = true;
                  break;
              }
          }
      }
      
      if (!foundImage) {
          alert("The model did not return an image. It might have refused the request or returned text only.");
      }

    } catch (error) {
      console.error("Generation error:", error);
      alert("An error occurred during image generation.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 overflow-y-auto">
      <div className="p-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-20">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Wand2 className="w-5 h-5 text-cyan-400" />
          Vision Modification
        </h2>
        <p className="text-slate-400 text-sm mt-1">Edit images using natural language via Gemini 2.5 Flash Image</p>
      </div>

      <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
          
          {/* Left: Input */}
          <div className="flex flex-col gap-4">
            <div className="bg-slate-900/50 border-2 border-dashed border-slate-700 rounded-2xl flex-1 min-h-[300px] relative overflow-hidden group hover:border-cyan-500/50 transition-colors">
              {originalImage ? (
                <div className="relative w-full h-full flex items-center justify-center bg-black/40">
                  <img src={originalImage} alt="Original" className="max-w-full max-h-full object-contain" />
                  <button 
                    onClick={() => setOriginalImage(null)} 
                    className="absolute top-4 right-4 bg-slate-900/80 text-white p-2 rounded-full hover:bg-red-500/80 transition-colors"
                  >
                    <Upload className="w-4 h-4 rotate-45" />
                  </button>
                </div>
              ) : (
                <div 
                    className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                >
                  <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Upload className="w-8 h-8 text-slate-400 group-hover:text-cyan-400" />
                  </div>
                  <p className="text-slate-300 font-medium">Upload Source Image</p>
                  <p className="text-slate-500 text-sm mt-2">Click to select file</p>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleFileChange} 
              />
            </div>
            
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
               <label className="text-xs text-slate-400 uppercase font-bold mb-2 block">Instruction</label>
               <div className="flex gap-3">
                   <input 
                     type="text" 
                     value={prompt}
                     onChange={(e) => setPrompt(e.target.value)}
                     placeholder="E.g., 'Add a futuristic neon city background', 'Make it sketch style'"
                     className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-2 text-slate-200 focus:border-cyan-500 outline-none"
                   />
                   <button 
                     onClick={handleGenerate}
                     disabled={!originalImage || !prompt || isProcessing}
                     className="bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-500 text-white px-6 py-2 rounded-lg font-medium transition-all flex items-center gap-2"
                   >
                      {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                      <span className="hidden sm:inline">Execute</span>
                   </button>
               </div>
            </div>
          </div>

          {/* Right: Output */}
          <div className="flex flex-col gap-4">
             <div className="bg-slate-900/50 border border-slate-800 rounded-2xl flex-1 min-h-[300px] relative overflow-hidden flex items-center justify-center">
                {generatedImage ? (
                    <div className="relative w-full h-full flex items-center justify-center bg-black/40 p-2">
                        <img src={generatedImage} alt="Generated" className="max-w-full max-h-full object-contain rounded-lg shadow-2xl shadow-black" />
                        <a 
                            href={generatedImage} 
                            download="jarvis_vision_output.png"
                            className="absolute bottom-6 right-6 bg-cyan-600 hover:bg-cyan-500 text-white p-3 rounded-full shadow-lg transition-all hover:scale-110"
                        >
                            <Download className="w-5 h-5" />
                        </a>
                    </div>
                ) : (
                    <div className="text-center p-8">
                        {isProcessing ? (
                            <div className="flex flex-col items-center">
                                <div className="relative w-20 h-20 mb-4">
                                    <div className="absolute inset-0 border-4 border-slate-800 rounded-full"></div>
                                    <div className="absolute inset-0 border-4 border-t-cyan-500 rounded-full animate-spin"></div>
                                </div>
                                <p className="text-cyan-400 font-mono animate-pulse">PROCESSING NEURAL DATA...</p>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center text-slate-600">
                                <ImageIcon className="w-16 h-16 mb-4 opacity-20" />
                                <p>Output will appear here</p>
                            </div>
                        )}
                    </div>
                )}
             </div>
             
             {/* Status/Info */}
             <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${generatedImage ? 'bg-green-500' : 'bg-slate-600'}`}></div>
                    <span className="text-sm text-slate-400 font-mono">
                        STATUS: {isProcessing ? 'GENERATING' : generatedImage ? 'COMPLETE' : 'IDLE'}
                    </span>
                </div>
                {generatedImage && (
                     <span className="text-xs text-cyan-500 bg-cyan-950/30 px-2 py-1 rounded border border-cyan-900">
                         GEMINI 2.5 FLASH IMG
                     </span>
                )}
             </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default VisionMode;
