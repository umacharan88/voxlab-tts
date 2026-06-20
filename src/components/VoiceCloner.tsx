/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, RefreshCw, Sparkles, Check, Trash2, ShieldAlert } from 'lucide-react';
import { audioDB, VoiceProfile } from '../utils/audioDB';

interface VoiceClonerProps {
  darkMode: boolean;
  onProfileCreated: (profile: VoiceProfile) => void;
  savedProfiles: VoiceProfile[];
  onDeleteProfile: (id: string) => void;
}

export default function VoiceCloner({
  darkMode,
  onProfileCreated,
  savedProfiles,
  onDeleteProfile,
}: VoiceClonerProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [profileName, setProfileName] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [derivedProfile, setDerivedProfile] = useState<Omit<VoiceProfile, 'id' | 'name' | 'timestamp'> | null>(null);
  const [isPlayingRecorded, setIsPlayingRecorded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const playerRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, []);

  const stopAllMedia = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (playerRef.current) {
      playerRef.current.pause();
    }
  };

  const startRecording = async () => {
    setErrorMsg(null);
    setRecordedBlob(null);
    setRecordedUrl(null);
    setDerivedProfile(null);
    audioChunksRef.current = [];

    // Ensure browser frame permissions match and trigger native prompt
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(audioBlob);
        setRecordedUrl(URL.createObjectURL(audioBlob));
        
        // Setup simple HTML5 audio player
        const audio = new Audio(URL.createObjectURL(audioBlob));
        playerRef.current = audio;
        audio.onended = () => setIsPlayingRecorded(false);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 15) { // Recommended recording limit
            stopRecording();
            return 15;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: any) {
      console.error('Mic access error:', err);
      setErrorMsg('Microphone access is required to clone a voice profile. Please check browser permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      stopAllMedia();
    }
  };

  const playRecording = () => {
    if (playerRef.current) {
      if (isPlayingRecorded) {
        playerRef.current.pause();
        setIsPlayingRecorded(false);
      } else {
        playerRef.current.currentTime = 0;
        playerRef.current.play();
        setIsPlayingRecorded(true);
      }
    }
  };

  const handleAnalyze = async () => {
    if (!recordedBlob) return;
    setIsAnalyzing(true);
    setErrorMsg(null);

    try {
      // Convert recorded sound to base64
      const reader = new FileReader();
      reader.readAsDataURL(recordedBlob);
      reader.onloadend = async () => {
        const base64data = (reader.result as string).split(',')[1];
        
        const response = await fetch('https://voxlab-tts.onrender.com/api/analyze-voice', {
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            audioBase64: base64data,
            mimeType: 'audio/webm',
          }),
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || 'Server failed to analyze the voice audio');
        }

        const data = await response.json();
        setDerivedProfile({
          gender: data.gender || 'Unknown',
          pitch: data.pitch || 'Normal',
          speed: data.speed || 'Normal',
          tone: data.tone || 'Calm',
          accent: data.accent || 'Neutral Accent',
          descriptors: data.descriptors || 'Friendly speak',
        });
        setIsAnalyzing(false);
      };
    } catch (err: any) {
      console.error('Error analyzing sound sample:', err);
      setErrorMsg(err.message || 'Error occurred during AI voice analyzing. Please record a clearer sample.');
      setIsAnalyzing(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!derivedProfile || !profileName.trim()) return;

    const newProfile: VoiceProfile = {
      id: 'voice_' + Date.now(),
      name: profileName.trim(),
      gender: derivedProfile.gender,
      pitch: derivedProfile.pitch,
      speed: derivedProfile.speed,
      tone: derivedProfile.tone,
      accent: derivedProfile.accent,
      descriptors: derivedProfile.descriptors,
      timestamp: Date.now(),
    };

    try {
      await audioDB.saveProfile(newProfile);
      onProfileCreated(newProfile);
      // Reset cloner form state
      setRecordedBlob(null);
      setRecordedUrl(null);
      setDerivedProfile(null);
      setProfileName('');
    } catch (err) {
      console.error('Error saving profile to IndexedDB:', err);
      setErrorMsg('Could not save profile to database');
    }
  };

  return (
    <div className={`p-6 rounded-2xl ${darkMode ? 'glass-effect text-white' : 'glass-effect-light text-slate-800'} shadow-xl transition-all duration-300`}>
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
          <Mic className="w-6 h-6" id="clone-mic-icon" />
        </div>
        <div>
          <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">AI Voice Cloning Simulator</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Record a short voice sample (5-15s) to analyze your vocal fingerprint</p>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 flex items-start space-x-2 bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3 rounded-lg text-xs leading-relaxed">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Cloner Main Area */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Side: Recording Control Panel */}
        <div className={`p-4 rounded-xl flex flex-col justify-between ${darkMode ? 'bg-slate-950/40 border border-slate-800/50' : 'bg-slate-100/50 border border-slate-200'}`}>
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-slate-700 dark:text-slate-300">Voice Capture Unit</h3>
            <div className="flex flex-col items-center justify-center py-6">
              {isRecording ? (
                <div className="relative mb-4">
                  {/* Dynamic pulse wave rings */}
                  <span className="absolute -inset-2 rounded-full bg-red-500/30 animate-ping"></span>
                  <div className="relative w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-white cursor-pointer" onClick={stopRecording}>
                    <Square className="w-6 h-6 fill-white" />
                  </div>
                </div>
              ) : (
                <div className="relative mb-4 group">
                  <div className="absolute -inset-1 rounded-full bg-indigo-500/25 blur group-hover:bg-indigo-500/40 transition"></div>
                  <button onClick={startRecording} className="relative w-16 h-16 rounded-full bg-indigo-600 hover:bg-indigo-700 flex items-center justify-center text-white transition-all cursor-pointer">
                    <Mic className="w-7 h-7" />
                  </button>
                </div>
              )}

              {/* Status Indicator */}
              <div className="text-center">
                <span className={`text-sm font-semibold tracking-wide ${isRecording ? 'text-red-500' : 'text-indigo-400'}`}>
                  {isRecording ? `Recording... (${recordingSeconds}/15s)` : recordedBlob ? 'Sample Captured' : 'Ready to Capture'}
                </span>
                <p className="text-xxs text-slate-500 mt-1">Make sure you are in a quiet room and speak into your device.</p>
              </div>
            </div>

            {/* Audio review triggers */}
            {recordedBlob && (
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-indigo-500/5 border border-indigo-500/10">
                <div className="flex items-center space-x-2">
                  <button onClick={playRecording} className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full transition cursor-pointer">
                    {isPlayingRecorded ? <Square className="w-3.5 h-3.5 fill-white" /> : <Play className="w-3.5 h-3.5 fill-white ml-0.5" />}
                  </button>
                  <span className="text-xs text-slate-500">Preview Voice Sample</span>
                </div>
                <button onClick={handleAnalyze} disabled={isAnalyzing} className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-xs flex items-center space-x-1.5 cursor-pointer disabled:opacity-50">
                  {isAnalyzing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Analyze Profile</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: AI Analysis Display and Save */}
        <div className={`p-4 rounded-xl flex flex-col justify-between ${darkMode ? 'bg-slate-950/40 border border-slate-800/50' : 'bg-slate-100/50 border border-slate-200'}`}>
          {isAnalyzing ? (
            <div className="flex flex-col items-center justify-center h-full py-12 space-y-3">
              <Sparkles className="w-8 h-8 text-indigo-400 animate-pulse" />
              <div className="text-center">
                <p className="text-sm font-medium">Extracting Vocal DNA...</p>
                <p className="text-xs text-slate-500 mt-1">Analyzing tone frequency, pronunciation habits, speed and cadence.</p>
              </div>
            </div>
          ) : derivedProfile ? (
            <div className="space-y-4 h-full flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-sm text-indigo-400">AI Detected DNA Profile</h3>
                  <span className="text-xxs px-2 py-0.5 bg-indigo-500/10 text-indigo-300 rounded border border-indigo-500/20 uppercase font-mono tracking-wider">Analysis Complete</span>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-slate-900/10 dark:bg-slate-900/30 rounded border border-slate-800/10 dark:border-slate-800/40">
                    <span className="text-xxs text-slate-500 block">Gender</span>
                    <span className="font-medium">{derivedProfile.gender}</span>
                  </div>
                  <div className="p-2 bg-slate-900/10 dark:bg-slate-900/30 rounded border border-slate-800/10 dark:border-slate-800/40">
                    <span className="text-xxs text-slate-500 block">Pitch Range</span>
                    <span className="font-medium">{derivedProfile.pitch}</span>
                  </div>
                  <div className="p-2 bg-slate-900/10 dark:bg-slate-900/30 rounded border border-slate-800/10 dark:border-slate-800/40">
                    <span className="text-xxs text-slate-500 block">Speaking Pace</span>
                    <span className="font-medium">{derivedProfile.speed}</span>
                  </div>
                  <div className="p-2 bg-slate-900/10 dark:bg-slate-900/30 rounded border border-slate-800/10 dark:border-slate-800/40">
                    <span className="text-xxs text-slate-500 block">Tone Characteristic</span>
                    <span className="font-medium max-w-full truncate block">{derivedProfile.tone}</span>
                  </div>
                </div>

                <div className="p-2.5 bg-indigo-500/5 dark:bg-indigo-500/5 rounded-lg border border-indigo-500/10 text-xs">
                  <span className="text-xxs text-indigo-400 uppercase font-mono tracking-wider font-semibold block mb-1">Generated Prompt Blueprint</span>
                  <p className="italic text-slate-600 dark:text-slate-300 leading-relaxed text-xxs">"{derivedProfile.descriptors}"</p>
                </div>

                <div>
                  <label className="block text-xxs text-slate-500 mb-1 uppercase tracking-wider">Unique Profile Name</label>
                  <input type="text" placeholder="e.g. My Smart clone, Dad's Voice..." value={profileName} onChange={(e) => setProfileName(e.target.value)} className={`w-full text-xs px-3 py-2 rounded-lg outline-none border transition ${darkMode ? 'bg-slate-900 border-slate-800 text-white focus:border-indigo-500' : 'bg-white border-slate-200 text-slate-800 focus:border-indigo-600'}`} />
                </div>
              </div>

              <button onClick={handleSaveProfile} disabled={!profileName.trim()} className="w-full mt-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition cursor-pointer">
                <Check className="w-4 h-4" />
                <span>Save Cloned Voice Profile</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center text-slate-500">
              <Sparkles className="w-7 h-7 text-slate-400 mb-2 opacity-50" />
              <p className="text-xs">Once you record a voice sample, click "Analyze Profile" and let the AI map your vocal characteristics.</p>
            </div>
          )}
        </div>
      </div>

      {/* Cloned Profiles List */}
      {savedProfiles.length > 0 && (
        <div className="mt-6 pt-5 border-t border-slate-200/50 dark:border-slate-800/50">
          <h3 className="font-display font-medium text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Saved Custom Voices ({savedProfiles.length})</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedProfiles.map((profile) => (
              <div key={profile.id} className={`flex items-center justify-between p-3 rounded-xl border transition ${darkMode ? 'bg-slate-900/30 border-slate-800 hover:border-slate-700/80' : 'bg-slate-100/40 border-slate-200 hover:border-slate-300/85'}`}>
                <div className="space-y-1 overflow-hidden min-w-0 pr-2">
                  <span className="font-semibold text-xs text-slate-800 dark:text-white truncate block">{profile.name}</span>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-[10px] px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded leading-none">{profile.gender}</span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded leading-none truncate max-w-[100px]">{profile.tone}</span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded leading-none truncate max-w-[100px]">{profile.accent}</span>
                  </div>
                </div>
                <button onClick={() => onDeleteProfile(profile.id)} className="p-2 text-rose-400 hover:text-rose-500 hover:bg-rose-500/15 rounded-lg transition cursor-pointer shrink-0">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
