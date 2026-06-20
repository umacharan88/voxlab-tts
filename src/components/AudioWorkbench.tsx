/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Trash2, Copy, FileText, Upload, RefreshCw, Layers, Sliders, Play, AlertCircle, Check } from 'lucide-react';
import { audioDB, SavedTrack, VoiceProfile } from '../utils/audioDB';
import { LANGUAGES, VOICES, STYLES } from '../utils/constants';

interface AudioWorkbenchProps {
  darkMode: boolean;
  onTrackGenerated: (track: SavedTrack) => void;
  savedProfiles: VoiceProfile[];
}

export default function AudioWorkbench({
  darkMode,
  onTrackGenerated,
  savedProfiles,
}: AudioWorkbenchProps) {
  const [text, setText] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [selectedVoice, setSelectedVoice] = useState('Zephyr');
  const [selectedStyle, setSelectedStyle] = useState('standard');
  const [pitch, setPitch] = useState<'normal' | 'high' | 'low'>('normal');
  const [speed, setSpeed] = useState<'normal' | 'fast' | 'slow'>('normal');

  const [isCopied, setIsCopied] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Set default text depending on chosen language
  useEffect(() => {
    const lang = LANGUAGES.find((l) => l.code === selectedLanguage);
    if (lang && !text.trim()) {
      setText(lang.sampleText);
    }
  }, [selectedLanguage]);

  // Copy text helper
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  const handleClear = () => {
    setText('');
  };

  // Drag and drop setup for documents text extraction
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileSelected(files[0]);
    }
  };

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelected(files[0]);
    }
  };

  const handleFileSelected = (file: File) => {
    setUploadError(null);
    setIsExtracting(true);

    if (file.size > 8 * 1024 * 1024) { // Limit size to 8MB max
      setUploadError('Document size exceeds the 8MB limit for processing.');
      setIsExtracting(false);
      return;
    }

    const reader = new FileReader();
    
    if (file.type === 'text/plain') {
      reader.onload = (e) => {
        const fileContent = e.target?.result as string;
        setText(fileContent);
        setIsExtracting(false);
      };
      reader.readAsText(file);
    } else {
      // PDF or Images base64 extraction
      reader.onloadend = async () => {
        try {
          const base64Content = (reader.result as string).split(',')[1];
          const response = await fetch('https://voxlab-tts.onrender.com/api/extract-text', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              fileBase64: base64Content,
              mimeType: file.type || 'application/pdf',
              fileName: file.name,
            }),
          });

          if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Server rejected extraction');
          }

          const data = await response.json();
          if (data.text) {
            setText(data.text);
          } else {
            setUploadError('Could not find any readable text in the document.');
          }
        } catch (err: any) {
          console.error(err);
          setUploadError('AI Text extraction failed: ' + (err.message || 'Check document format.'));
        } finally {
          setIsExtracting(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Estimates speech duration on words count (approx 135 words per minute)
  const calculateEstimatedDuration = () => {
    if (!text) return 0;
    const wordCount = text.trim().split(/\s+/).length;
    let factor = 1.0;
    if (speed === 'slow') factor = 1.25;
    if (speed === 'fast') factor = 0.8;
    return (wordCount / 135) * 60 * factor;
  };

  const formatEstimatedTime = (seconds: number) => {
    const rounded = Math.ceil(seconds);
    if (rounded < 60) return `~${rounded} sec`;
    const mins = Math.floor(rounded / 60);
    const secs = rounded % 60;
    return `~${mins}m ${secs}s`;
  };

  // WAV header mapping helper
  const createWavBlob = (pcmBytes: Uint8Array, sampleRate = 24000): Blob => {
    const buffer = new ArrayBuffer(44 + pcmBytes.byteLength);
    const view = new DataView(buffer);
    
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + pcmBytes.byteLength, true); // size of file minus RIFF + size tags
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true); // format chunk size
    view.setUint16(20, 1, true); // compress format (Uncompressed PCM)
    view.setUint16(22, 1, true); // mono channel
    view.setUint32(24, sampleRate, true); // samplerates
    view.setUint32(28, sampleRate * 2, true); // byterate: sampleRate * channels * bytesPerSample (24000 * 1 * 2)
    view.setUint16(32, 2, true); // blockalign
    view.setUint16(34, 16, true); // bit depth 16-bit
    writeString(36, 'data');
    view.setUint32(40, pcmBytes.byteLength, true); // length bytes chunk

    // Paste actual audio samples
    new Uint8Array(buffer, 44).set(pcmBytes);

    return new Blob([buffer], { type: 'audio/wav' });
  };

  // Convert base64 text into speech
  const handleSynthesize = async () => {
    if (!text.trim()) return;
    setIsSynthesizing(true);
    setTtsError(null);

    // If a cloned voice is selected, pass the profileDescriptors inside stylistic configs
    let styleOverride = selectedStyle;
    const isProfile = selectedVoice.startsWith('clone:');
    let speakerVoice = selectedVoice;

    if (isProfile) {
      const profileId = selectedVoice.substring(6);
      const activeProf = savedProfiles.find((p) => p.id === profileId);
      if (activeProf) {
        // Send descriptors as styling indicators
        styleOverride = `clone:${activeProf.descriptors}`;
        // Standard backing voice for phonetic guidance
        speakerVoice = activeProf.gender === 'Female' ? 'Zephyr' : 'Fenrir';
      }
    }

    try {
      const response = await fetch('https://voxlab-tts.onrender.com/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          voiceName: speakerVoice,
          style: styleOverride,
          pitch,
          speed,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Server failed to generate voice audio');
      }

      const data = await response.json();
      
      // Parse base64 base into uint8 array
      const binaryString = atob(data.audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Convert to wav structure
      const wavBlob = createWavBlob(bytes, data.sampleRate || 24000);

      // Create tracking entry record
      const trackId = 'tts_' + Date.now();
      const newTrack: SavedTrack = {
        id: trackId,
        text: text.substring(0, 180) + (text.length > 180 ? '...' : ''),
        voiceName: isProfile ? `Clone (${speakerVoice})` : speakerVoice,
        lang: LANGUAGES.find((l) => l.code === selectedLanguage)?.name || 'English',
        speed: speed === 'normal' ? 1.0 : speed === 'fast' ? 1.25 : 0.8,
        pitch: pitch === 'normal' ? 0 : pitch === 'high' ? 3 : -3,
        style: selectedStyle,
        timestamp: Date.now(),
        audioBlob: wavBlob,
        duration: calculateEstimatedDuration(),
      };

      // Store generated track persistently!
      await audioDB.saveTrack(newTrack);
      onTrackGenerated(newTrack);
    } catch (err: any) {
      console.error(err);
      setTtsError(err.message || 'Failed to synthesize speech. Check your server connection & API keys.');
    } finally {
      setIsSynthesizing(false);
    }
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const characterCount = text.length;

  return (
    <div className={`p-6 rounded-2xl ${darkMode ? 'glass-effect text-white' : 'glass-effect-light text-slate-800'} shadow-xl transition-all duration-300`}>
      <h2 className="font-display font-semibold text-lg border-b border-slate-200/50 dark:border-slate-800/50 pb-4 flex items-center space-x-2 text-slate-800 dark:text-white">
        <Sparkles className="w-5 h-5 text-indigo-400" />
        <span>Studio Speech Workbench</span>
      </h2>

      {ttsError && (
        <div className="mt-4 flex items-start space-x-2 bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3.5 rounded-xl text-xs leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{ttsError}</span>
        </div>
      )}

      {/* Editor & Extractions panel */}
      <div className="mt-5 space-y-4">
        {/* Document Parser Dropzone */}
        <div onDragOver={handleDragOver} onDrop={handleDrop} className={`border-2 border-dashed rounded-xl p-4 text-center transition cursor-pointer relative ${isExtracting ? 'border-indigo-500 bg-indigo-500/5 cursor-wait' : 'border-slate-300 dark:border-slate-800 hover:border-indigo-500 hover:bg-slate-900/10 dark:hover:bg-slate-900/40'}`}>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".txt, .pdf, image/*" className="hidden" />
          
          {isExtracting ? (
            <div className="flex flex-col items-center justify-center space-y-2 py-2">
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-400" />
              <p className="text-xs font-semibold text-indigo-400">Gemini reading document and extracting text...</p>
            </div>
          ) : (
            <div onClick={handleFileClick} className="flex items-center justify-center space-x-2 text-xs">
              <Upload className="w-4 h-4 text-slate-400" />
              <p className="text-slate-500 dark:text-slate-400 leading-none">
                <strong>Drop PDF / TXT / Image</strong> here or <span className="text-indigo-400 font-semibold underline decoration-dotted">Browse file</span> to extract script
              </p>
            </div>
          )}

          {uploadError && (
            <p className="text-xxs text-rose-400 font-medium mt-1">{uploadError}</p>
          )}
        </div>

        {/* Text Input area */}
        <div className={`relative rounded-xl border overflow-hidden transition-all duration-300 ${darkMode ? 'bg-slate-950/60 border-slate-800/80 focus-within:border-indigo-500' : 'bg-white border-slate-200 focus-within:border-indigo-600'}`}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste your script here..." className="w-full h-44 p-4 text-sm resize-none outline-none leading-relaxed bg-transparent" />
          
          {/* Bottom Editor Utilities bar */}
          <div className="flex items-center justify-between p-3 border-t border-slate-200/50 dark:border-slate-800/45 bg-slate-900/5 dark:bg-slate-950/40">
            <div className="flex space-x-4 text-[11px] font-mono text-slate-500">
              <span><strong>{characterCount}</strong> chars</span>
              <span>•</span>
              <span><strong>{wordCount}</strong> words</span>
              <span>•</span>
              <span className="text-indigo-400 font-semibold flex items-center space-x-1">
                <span>Est. Duration:</span>
                <strong className="underline decoration-dotted">{formatEstimatedTime(calculateEstimatedDuration())}</strong>
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button onClick={handleCopy} disabled={!text} className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800/20 rounded-lg transition disabled:opacity-45 cursor-pointer flex items-center space-x-1" title="Copy script">
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400 animate-scale" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="text-xxs leading-none hidden sm:inline">{isCopied ? 'Copied' : 'Copy'}</span>
              </button>
              <button onClick={handleClear} disabled={!text} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition disabled:opacity-45 cursor-pointer flex items-center space-x-1" title="Clear input">
                <Trash2 className="w-3.5 h-3.5" />
                <span className="text-xxs leading-none hidden sm:inline">Clear</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Synthesis Configuration Grid */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
        
        {/* Language selector */}
        <div className="space-y-1.5 text-xs">
          <label className="text-xxs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Speaking Language</label>
          <select value={selectedLanguage} onChange={(e) => setSelectedLanguage(e.target.value)} className={`w-full p-2.5 rounded-lg outline-none cursor-pointer border ${darkMode ? 'bg-slate-900/80 border-slate-800 text-white focus:border-indigo-500' : 'bg-white border-slate-200 text-slate-800 focus:border-indigo-600'}`}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name} ({l.nativeName})
              </option>
            ))}
          </select>
        </div>

        {/* Voice Selection */}
        <div className="space-y-1.5 text-xs">
          <label className="text-xxs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Speaker Profile</label>
          <select value={selectedVoice} onChange={(e) => setSelectedVoice(e.target.value)} className={`w-full p-2.5 rounded-lg outline-none cursor-pointer border ${darkMode ? 'bg-slate-900/80 border-slate-800 text-white focus:border-indigo-500' : 'bg-white border-slate-200 text-slate-800 focus:border-indigo-600'}`}>
            <optgroup label="Prebuilt Natural Voices">
              {VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.gender})
                </option>
              ))}
            </optgroup>
            {savedProfiles.length > 0 && (
              <optgroup label="Your Cloned Voices">
                {savedProfiles.map((p) => (
                  <option key={p.id} value={`clone:${p.id}`}>
                    {p.name} ({p.gender})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {/* Speech Style Style Selection */}
        <div className="space-y-1.5 text-xs">
          <label className="text-xxs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Speaking Style Preset</label>
          <select value={selectedStyle} onChange={(e) => setSelectedStyle(e.target.value)} className={`w-full p-2.5 rounded-lg outline-none cursor-pointer border ${darkMode ? 'bg-slate-900/80 border-slate-800 text-white focus:border-indigo-500' : 'bg-white border-slate-200 text-slate-800 focus:border-indigo-600'}`}>
            {STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Pitch Range slider simulation */}
        <div className="space-y-1.5 text-xs">
          <span className="text-xxs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Base Voice Pitch</span>
          <div className="flex space-x-2">
            {(['low', 'normal', 'high'] as const).map((p) => (
              <button key={p} onClick={() => setPitch(p)} className={`flex-1 py-2 text-[10px] uppercase font-bold rounded-lg border cursor-pointer select-none transition ${pitch === p ? 'bg-indigo-600 border-transparent text-white' : 'bg-slate-100/10 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800 hover:border-slate-600'}`}>
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Speed cadences */}
        <div className="space-y-1.5 text-xs">
          <span className="text-xxs text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold block">Base Voice Speed</span>
          <div className="flex space-x-2">
            {(['slow', 'normal', 'fast'] as const).map((s) => (
              <button key={s} onClick={() => setSpeed(s)} className={`flex-1 py-2 text-[10px] uppercase font-bold rounded-lg border cursor-pointer select-none transition ${speed === s ? 'bg-indigo-600 border-transparent text-white' : 'bg-slate-100/10 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800 hover:border-slate-600'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Generate triggers */}
        <div className="flex items-end text-xs">
          <button onClick={handleSynthesize} disabled={isSynthesizing || !text.trim()} className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 flex items-center justify-center space-x-2 text-white font-semibold rounded-xl disabled:opacity-45 shadow-lg active:scale-95 transition cursor-pointer">
            {isSynthesizing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Synthesizing Studio Audio...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-yellow-300 animate-pulse" />
                <span>Generate Natural Speech</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
