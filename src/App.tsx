/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Backpack, 
  Map, 
  ChevronRight, 
  RefreshCw, 
  Image as ImageIcon, 
  Settings, 
  Play,
  Loader2,
  AlertCircle,
  Key
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { GameState, ImageSize } from './types';
import { generateStoryBeat, generateSceneImage, checkApiKey, openApiKeySelector } from './services/gemini';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ART_STYLES = [
  "Studio Ghibli Anime",
  "Cyberpunk Neon",
  "Dark Fantasy Oil Painting",
  "Classic 8-bit Pixel Art",
  "Vibrant Watercolor",
  "Noir Graphic Novel"
];

const IMAGE_SIZES: ImageSize[] = ["1K", "2K", "4K"];

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isSetup, setIsSetup] = useState(true);
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState<ImageSize>("1K");
  const [hasApiKey, setHasApiKey] = useState(false);

  // Setup state
  const [charDesc, setCharDesc] = useState("A brave explorer in a leather jacket");
  const [selectedStyle, setSelectedStyle] = useState(ART_STYLES[0]);

  useEffect(() => {
    const checkKey = async () => {
      const hasKey = await checkApiKey();
      setHasApiKey(hasKey);
    };
    checkKey();
  }, []);

  const handleStartGame = async () => {
    setLoading(true);
    setError(null);
    try {
      const initialState: GameState = {
        story: "",
        choices: [],
        inventory: [],
        currentQuest: "Begin your journey",
        imagePrompt: "",
        currentImage: null,
        history: [],
        artStyle: selectedStyle,
        characterDescription: charDesc
      };

      const response = await generateStoryBeat(initialState, null);
      
      const newState = {
        ...initialState,
        ...response,
        history: []
      };

      setGameState(newState);
      setIsSetup(false);
      
      // Generate initial image
      if (hasApiKey) {
        handleGenerateImage(response.imagePrompt, newState);
      }
    } catch (err) {
      setError("Failed to start adventure. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChoice = async (choice: string) => {
    if (!gameState || loading) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await generateStoryBeat(gameState, choice);
      
      const newState: GameState = {
        ...gameState,
        ...response,
        history: [...gameState.history, { story: gameState.story, choice }]
      };

      setGameState(newState);
      
      // Generate image for new scene
      if (hasApiKey) {
        handleGenerateImage(response.imagePrompt, newState);
      }
    } catch (err) {
      setError("The story encountered a rift. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateImage = async (prompt: string, state: GameState) => {
    setImageLoading(true);
    try {
      const imageUrl = await generateSceneImage(prompt, imageSize);
      setGameState(prev => prev ? { ...prev, currentImage: imageUrl } : null);
    } catch (err) {
      console.error("Image generation failed:", err);
      // Don't block the story if image fails
    } finally {
      setImageLoading(false);
    }
  };

  const handleOpenKeySelector = async () => {
    await openApiKeySelector();
    const hasKey = await checkApiKey();
    setHasApiKey(hasKey);
  };

  if (isSetup) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white font-sans flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl w-full bg-[#141414] border border-white/10 rounded-2xl p-8 shadow-2xl"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Play className="text-black fill-current" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Infinite Odyssey</h1>
              <p className="text-white/50 text-sm">Craft your own legend</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-white/70 mb-2 uppercase tracking-wider">Your Character</label>
              <textarea 
                value={charDesc}
                onChange={(e) => setCharDesc(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl p-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none h-24"
                placeholder="Describe your hero..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/70 mb-2 uppercase tracking-wider">Art Style</label>
              <div className="grid grid-cols-2 gap-3">
                {ART_STYLES.map((style) => (
                  <button
                    key={style}
                    onClick={() => setSelectedStyle(style)}
                    className={cn(
                      "p-3 rounded-xl border text-sm transition-all text-left",
                      selectedStyle === style 
                        ? "bg-emerald-500 border-emerald-500 text-black font-semibold" 
                        : "bg-white/5 border-white/10 hover:bg-white/10"
                    )}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 flex flex-col gap-4">
              {!hasApiKey && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex items-start gap-3">
                  <AlertCircle className="text-amber-500 shrink-0 mt-0.5" size={18} />
                  <div className="text-sm text-amber-200/80">
                    <p className="font-semibold text-amber-500 mb-1">Image Generation Requires API Key</p>
                    <p>To see your adventure come to life, you need to select a paid Google Cloud API key.</p>
                    <button 
                      onClick={handleOpenKeySelector}
                      className="mt-2 flex items-center gap-2 text-amber-500 hover:text-amber-400 font-bold underline underline-offset-4"
                    >
                      <Key size={14} /> Select API Key
                    </button>
                    <a 
                      href="https://ai.google.dev/gemini-api/docs/billing" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="block mt-1 text-xs opacity-60 hover:opacity-100"
                    >
                      Learn about billing
                    </a>
                  </div>
                </div>
              )}

              <button
                onClick={handleStartGame}
                disabled={loading}
                className="w-full bg-white text-black font-bold py-4 rounded-xl hover:bg-emerald-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin" /> : <ChevronRight />}
                {loading ? "Forging the World..." : "Begin Adventure"}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col lg:flex-row overflow-hidden">
      {/* Sidebar */}
      <aside className="w-full lg:w-80 bg-[#141414] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col shrink-0">
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <Play size={16} className="text-black fill-current" />
            </div>
            <span className="font-bold tracking-tight">Infinite Odyssey</span>
          </div>
          <button 
            onClick={() => setIsSetup(true)}
            className="p-2 hover:bg-white/5 rounded-lg text-white/50 hover:text-white transition-colors"
          >
            <Settings size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Current Quest */}
          <section>
            <div className="flex items-center gap-2 text-emerald-500 mb-3">
              <Map size={16} />
              <h3 className="text-xs font-bold uppercase tracking-widest">Current Quest</h3>
            </div>
            <div className="bg-white/5 rounded-xl p-4 border border-white/5">
              <p className="text-sm text-white/90 leading-relaxed italic">
                "{gameState?.currentQuest}"
              </p>
            </div>
          </section>

          {/* Inventory */}
          <section>
            <div className="flex items-center gap-2 text-emerald-500 mb-3">
              <Backpack size={16} />
              <h3 className="text-xs font-bold uppercase tracking-widest">Inventory</h3>
            </div>
            <div className="space-y-2">
              {gameState?.inventory.length === 0 ? (
                <p className="text-xs text-white/30 italic">Your pockets are empty...</p>
              ) : (
                gameState?.inventory.map((item, i) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={`${item}-${i}`}
                    className="bg-white/5 rounded-lg p-3 text-sm border border-white/5 flex items-center gap-2"
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {item}
                  </motion.div>
                ))
              )}
            </div>
          </section>

          {/* Image Settings */}
          <section className="pt-4 border-t border-white/10">
            <div className="flex items-center gap-2 text-white/50 mb-3">
              <ImageIcon size={16} />
              <h3 className="text-xs font-bold uppercase tracking-widest">Visuals</h3>
            </div>
            <div className="flex gap-2">
              {IMAGE_SIZES.map(size => (
                <button
                  key={size}
                  onClick={() => setImageSize(size)}
                  className={cn(
                    "flex-1 py-2 rounded-lg text-xs font-bold border transition-all",
                    imageSize === size 
                      ? "bg-white text-black border-white" 
                      : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10"
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
            {!hasApiKey && (
              <button 
                onClick={handleOpenKeySelector}
                className="mt-4 w-full py-2 bg-amber-500/20 text-amber-500 rounded-lg text-xs font-bold hover:bg-amber-500/30 transition-all flex items-center justify-center gap-2"
              >
                <Key size={12} /> Enable Images
              </button>
            )}
          </section>
        </div>
      </aside>

      {/* Main Game Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Background Image Layer */}
        <AnimatePresence mode="wait">
          {gameState?.currentImage && (
            <motion.div 
              key={gameState.currentImage}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.15 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-0"
            >
              <img 
                src={gameState.currentImage} 
                alt="Scene Background" 
                className="w-full h-full object-cover grayscale"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent" />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 overflow-y-auto p-6 lg:p-12 relative z-10">
          <div className="max-w-3xl mx-auto space-y-12">
            {/* Image Display */}
            <div className="relative aspect-square lg:aspect-video bg-white/5 rounded-2xl overflow-hidden border border-white/10 shadow-2xl group">
              {imageLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-20">
                  <RefreshCw className="animate-spin text-emerald-500 mb-4" size={32} />
                  <p className="text-sm font-bold tracking-widest uppercase animate-pulse">Visualizing the scene...</p>
                </div>
              )}
              
              {gameState?.currentImage ? (
                <img 
                  src={gameState.currentImage} 
                  alt="Current Scene" 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/20">
                  <ImageIcon size={48} strokeWidth={1} />
                  <p className="mt-4 text-sm font-medium">No visual generated</p>
                </div>
              )}
              
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/50 font-bold">
                  {gameState?.artStyle} • {imageSize}
                </p>
              </div>
            </div>

            {/* Story Text */}
            <motion.div 
              key={gameState?.story}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="prose prose-invert max-w-none">
                {gameState?.story.split('\n').map((para, i) => (
                  <p key={i} className="text-lg lg:text-xl leading-relaxed text-white/90 font-serif">
                    {para}
                  </p>
                ))}
              </div>
            </motion.div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-3 text-red-400">
                <AlertCircle size={20} />
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}

            {/* Choices */}
            <div className="grid grid-cols-1 gap-4 pt-8 pb-12">
              {gameState?.choices.map((choice, i) => (
                <motion.button
                  key={choice}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  onClick={() => handleChoice(choice)}
                  disabled={loading}
                  className="group relative flex items-center justify-between p-5 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 hover:border-emerald-500/50 transition-all disabled:opacity-50 text-left"
                >
                  <span className="text-lg font-medium group-hover:text-emerald-400 transition-colors pr-8">
                    {choice}
                  </span>
                  <ChevronRight className="text-white/20 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all shrink-0" />
                  
                  {/* Hover Accent */}
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-0 group-hover:h-1/2 bg-emerald-500 transition-all rounded-r-full" />
                </motion.button>
              ))}
              
              {loading && (
                <div className="flex items-center justify-center py-8 gap-3 text-white/30">
                  <Loader2 className="animate-spin" size={20} />
                  <span className="text-sm font-bold uppercase tracking-widest animate-pulse">The story unfolds...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
