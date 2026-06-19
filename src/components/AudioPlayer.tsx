/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Volume2, VolumeX, Sparkles, Sliders, Music, Check, Languages } from 'lucide-react';
import { SavedTrack } from '../utils/audioDB';

interface AudioPlayerProps {
  darkMode: boolean;
  activeTrack: SavedTrack | null;
}

export default function AudioPlayer({ darkMode, activeTrack }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  
  // Real-time custom effects settings
  const [isEnhanced, setIsEnhanced] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  // Web Audio API refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const highpassFilterRef = useRef<BiquadFilterNode | null>(null);
  const trebleBoostRef = useRef<BiquadFilterNode | null>(null);
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);

  // Load new audio URL whenever activeTrack changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      setCurrentTime(0);
    }

    if (!activeTrack) {
      setDuration(0);
      return;
    }

    const audioUrl = URL.createObjectURL(activeTrack.audioBlob);
    
    // Create new audio element to guarantee source loading
    const audio = new Audio(audioUrl);
    audio.crossOrigin = 'anonymous';
    audioRef.current = audio;

    audio.onloadedmetadata = () => {
      setDuration(audio.duration || activeTrack.duration || 0);
    };

    audio.ontimeupdate = () => {
      setCurrentTime(audio.currentTime);
    };

    audio.onended = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.volume = isMuted ? 0 : volume;
    audio.playbackRate = playbackSpeed;

    // Reset Audio Nodes and reconnect them with the new source if Context exists
    if (audioContextRef.current) {
      setupAudioPipeline();
    }

    return () => {
      audio.pause();
      URL.revokeObjectURL(audioUrl);
    };
  }, [activeTrack]);

  // Handle playback rate adjustment
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  // Volume adjusting controller
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Enhance Toggle Effect
  useEffect(() => {
    if (highpassFilterRef.current && trebleBoostRef.current && compressorRef.current && audioContextRef.current) {
      if (isEnhanced) {
        // Enhance pipeline: Low hum noise removal & high boost clarity
        highpassFilterRef.current.type = 'highpass';
        highpassFilterRef.current.frequency.setValueAtTime(100, audioContextRef.current.currentTime); // Filter low rumble

        trebleBoostRef.current.type = 'highshelf';
        trebleBoostRef.current.frequency.setValueAtTime(6000, audioContextRef.current.currentTime);
        trebleBoostRef.current.gain.setValueAtTime(2.5, audioContextRef.current.currentTime); // Add air presence
        
        compressorRef.current.threshold.setValueAtTime(-24, audioContextRef.current.currentTime);
        compressorRef.current.knee.setValueAtTime(30, audioContextRef.current.currentTime);
        compressorRef.current.ratio.setValueAtTime(12, audioContextRef.current.currentTime); // Solid flat normalization
      } else {
        // Bypass values to flat
        highpassFilterRef.current.frequency.setValueAtTime(10, audioContextRef.current.currentTime);
        trebleBoostRef.current.gain.setValueAtTime(0, audioContextRef.current.currentTime);
        compressorRef.current.threshold.setValueAtTime(0, audioContextRef.current.currentTime);
      }
    }
  }, [isEnhanced]);

  // Setup actual Web Audio Pipeline
  const setupAudioPipeline = () => {
    try {
      if (!audioRef.current) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      const ctx = audioContextRef.current;
      
      // Node initialization setup
      if (!analyserRef.current) {
        analyserRef.current = ctx.createAnalyser();
        analyserRef.current.fftSize = 256;
      }
      
      if (!highpassFilterRef.current) {
        highpassFilterRef.current = ctx.createBiquadFilter();
      }

      if (!trebleBoostRef.current) {
        trebleBoostRef.current = ctx.createBiquadFilter();
      }

      if (!compressorRef.current) {
        compressorRef.current = ctx.createDynamicsCompressor();
      }

      // Reconnect Source Node safely
      if (sourceNodeRef.current) {
        sourceNodeRef.current.disconnect();
      }

      sourceNodeRef.current = ctx.createMediaElementSource(audioRef.current);

      // Connect source -> background hum filter -> presence enhancement EQ -> master dynamic levels -> FFT Analyser -> Audio Out / Speakers
      sourceNodeRef.current.connect(highpassFilterRef.current);
      highpassFilterRef.current.connect(trebleBoostRef.current);
      trebleBoostRef.current.connect(compressorRef.current);
      compressorRef.current.connect(analyserRef.current);
      analyserRef.current.connect(ctx.destination);

      // Trigger the drawer loop sequence
      renderFreqWaveform();
    } catch (err) {
      console.warn('Web Audio pipelines creation warned (possibly running sequential sources):', err);
    }
  };

  const handlePlayPause = async () => {
    if (!audioRef.current) return;

    if (!audioContextRef.current) {
      setupAudioPipeline();
    }

    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
      renderFreqWaveform();
    }
  };

  const handleStop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      setCurrentTime(0);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (audioRef.current) {
      const seekValue = parseFloat(e.target.value);
      audioRef.current.currentTime = seekValue;
      setCurrentTime(seekValue);
    }
  };

  // Canvas visual rendering routine of active audio frequencies
  const renderFreqWaveform = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      const width = canvas.width;
      const height = canvas.height;
      canvasCtx.clearRect(0, 0, width, height);

      const barWidth = (width / bufferLength) * 1.6;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i];

        // Beautiful futuristic gradient nodes matching our design theme
        const grad = canvasCtx.createLinearGradient(0, height, 0, 0);
        grad.addColorStop(0, '#4f46e5'); // Indigo-600
        grad.addColorStop(0.5, '#8b5cf6'); // Violet-500
        grad.addColorStop(1, '#06b6d4'); // Cyan-500

        canvasCtx.fillStyle = grad;
        // Smooth rounded capsule bars
        canvasCtx.beginPath();
        const drawHeight = (barHeight / 255) * height * 0.95;
        canvasCtx.roundRect(x, height - drawHeight, barWidth - 1.5, drawHeight, [2, 2, 0, 0]);
        canvasCtx.fill();

        x += barWidth;
      }
    };

    draw();
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className={`p-6 rounded-2xl ${darkMode ? 'glass-effect text-white' : 'glass-effect-light text-slate-800'} shadow-xl transition-all duration-300`}>
      <h2 className="font-display font-semibold text-lg pb-4 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center space-x-2 text-slate-900 dark:text-white">
        <Music className="w-5 h-5 text-indigo-400" />
        <span>Vocal Processing Workshop</span>
      </h2>

      {!activeTrack ? (
        <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500">
          <div className="w-12 h-12 rounded-full border-2 border-slate-700/20 dark:border-slate-700/40 flex items-center justify-center mb-3">
            <Play className="w-5 h-5 opacity-40 translate-x-0.5" />
          </div>
          <p className="text-sm font-medium">No Voice Track Loaded</p>
          <p className="text-xs text-slate-400 mt-1">Select a track from history or write text above to play.</p>
        </div>
      ) : (
        <div className="space-y-6 pt-5">
          {/* Metadata Display */}
          <div className="flex items-center justify-between">
            <div className="overflow-hidden pr-3 space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-indigo-400">Now Playing</span>
              <h3 className="font-semibold text-sm truncate leading-snug">{activeTrack.text}</h3>
              <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Voice: <strong>{activeTrack.voiceName}</strong></span>
                <span>•</span>
                <span className="capitalize">Lang: <strong>{activeTrack.lang}</strong></span>
              </div>
            </div>

            {/* AI Enhancement Switcher */}
            <button onClick={() => setIsEnhanced(!isEnhanced)} className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold select-none cursor-pointer transition ${isEnhanced ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-transparent' : 'bg-slate-200/50 dark:bg-slate-900/50 hover:bg-slate-200 dark:hover:bg-slate-900 border-slate-300/40 dark:border-slate-800'}`}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Studio Master EQ</span>
            </button>
          </div>

          {/* Interactive Spectrum Visualizer */}
          <div className={`relative h-24 rounded-xl overflow-hidden flex items-end justify-center ${darkMode ? 'bg-slate-950/75 border border-slate-800/40' : 'bg-slate-100 border border-slate-200/80'}`}>
            <canvas ref={canvasRef} className="w-full h-full" width={400} height={96} />
            
            {/* Visualizer Floating Badge */}
            <span className="absolute top-2.5 right-3 text-[9px] px-1.5 py-0.5 rounded uppercase font-mono font-bold select-none tracking-wider bg-slate-900/40 text-cyan-400 border border-cyan-500/10">
              {isEnhanced ? 'EQ / Noise Filter Active' : 'PCM Raw Output'}
            </span>
          </div>

          {/* Timeline and Seeking Slider */}
          <div className="space-y-1">
            <input type="range" min={0} max={duration || 100} value={currentTime} onChange={handleSeek} className="w-full h-1 bg-slate-300 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500" />
            <div className="flex justify-between text-[11px] font-mono text-slate-500">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Audio Process Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200/45 dark:border-slate-800/40 text-xs">
            {/* Playback rate */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Playback Speed</span>
                <span className="font-mono font-bold text-indigo-400">{playbackSpeed.toFixed(2)}x</span>
              </div>
              <input type="range" min={0.5} max={2.0} step={0.25} value={playbackSpeed} onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))} className="w-full h-1 bg-slate-300 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500" />
            </div>

            {/* Master volume slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <button onClick={() => setIsMuted(!isMuted)} className="text-slate-500 dark:text-slate-400 flex items-center space-x-1 cursor-pointer hover:text-indigo-400">
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>Volume Level</span>
                </button>
                <span className="font-mono font-bold text-slate-400">{isMuted ? 'Muted' : `${Math.round(volume * 100)}%`}</span>
              </div>
              <input type="range" min={0} max={1.0} step={0.05} value={volume} onChange={(e) => setVolume(parseFloat(e.target.value))} className="w-full h-1 bg-slate-300 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500" />
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex items-center justify-center space-x-4 pt-1">
            <button onClick={handleStop} className="w-10 h-10 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700/80 flex items-center justify-center text-slate-700 dark:text-slate-300 transition cursor-pointer" title="Stop">
              <Square className="w-4 h-4 fill-current" />
            </button>

            <button onClick={handlePlayPause} className="w-14 h-14 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white flex items-center justify-center shadow-lg hover:shadow-indigo-500/20 active:scale-95 transition-all cursor-pointer" title={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white ml-1" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
