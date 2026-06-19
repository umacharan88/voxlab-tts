/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Settings, 
  Mic, 
  Moon, 
  Sun, 
  Sliders, 
  Play, 
  User, 
  History, 
  Layers, 
  FileAudio, 
  HelpCircle, 
  Info,
  ShieldCheck,
  Crown,
  Smartphone
} from 'lucide-react';
import { audioDB, SavedTrack, VoiceProfile } from './utils/audioDB';
import AudioWorkbench from './components/AudioWorkbench';
import AudioPlayer from './components/AudioPlayer';
import VoiceCloner from './components/VoiceCloner';
import Library from './components/Library';
import MobileAppInstall from './components/MobileAppInstall';

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState<'studio' | 'cloner' | 'mobile' | 'guide'>('studio');
  const [loading, setLoading] = useState(true);
  
  // Library states
  const [tracks, setTracks] = useState<SavedTrack[]>([]);
  const [activeTrack, setActiveTrack] = useState<SavedTrack | null>(null);
  
  // Voice Profile state
  const [savedProfiles, setSavedProfiles] = useState<VoiceProfile[]>([]);

  // Local account details (simulating user auth elegantly with local profile selection)
  const [userProfile, setUserProfile] = useState({
    username: 'Creator Studio',
    plan: 'Unlimited Free',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&fit=crop&q=80',
  });

  // Initialize database and load tracks/profiles
  useEffect(() => {
    async function loadData() {
      try {
        await audioDB.init();
        
        // Fetch all generated vocal files
        const allTracks = await audioDB.getAllTracks();
        setTracks(allTracks);
        if (allTracks.length > 0) {
          setActiveTrack(allTracks[0]); // Load the most recent generated track automatically
        }

        // Fetch custom cloned profiles
        const allProfiles = await audioDB.getAllProfiles();
        setSavedProfiles(allProfiles);
      } catch (err) {
        console.error('Failed to initialize local IndexedDB database:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Sync state modifications: tracks
  const handleTrackGenerated = (newTrack: SavedTrack) => {
    setTracks((prev) => [newTrack, ...prev]);
    setActiveTrack(newTrack); // Auto-load in player
  };

  const handleDeleteTrack = async (id: string) => {
    try {
      await audioDB.deleteTrack(id);
      setTracks((prev) => prev.filter((t) => t.id !== id));
      if (activeTrack?.id === id) {
        setActiveTrack(null);
      }
    } catch (err) {
      console.error('Error deleting track:', err);
    }
  };

  const handleClearAllTracks = async () => {
    if (window.confirm('Are you sure you want to delete all generated speech files in your history?')) {
      try {
        await audioDB.clearAllTracks();
        setTracks([]);
        setActiveTrack(null);
      } catch (err) {
        console.error('Error clearing tracks:', err);
      }
    }
  };

  // Sync state modifications: Voice Profiles
  const handleProfileCreated = (newProfile: VoiceProfile) => {
    setSavedProfiles((prev) => [newProfile, ...prev]);
    alert(`Voice Profile "${newProfile.name}" cloned successfully and added to your Workbench voices!`);
    setActiveTab('studio'); // Redirect to Workbench to try it out!
  };

  const handleDeleteProfile = async (id: string) => {
    try {
      await audioDB.deleteProfile(id);
      setSavedProfiles((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error('Error deleting profile:', err);
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex flex-col justify-center items-center ${darkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
          <Sparkles className="w-6 h-6 text-indigo-400 absolute animate-pulse" />
        </div>
        <p className="mt-4 font-display font-medium text-sm tracking-wide">Initializing Voiceover Studio...</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex font-sans transition-all duration-300 ${darkMode ? 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-950 via-slate-900 to-black text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      
      {/* Sidebar Navigation */}
      <aside className={`w-64 border-r shrink-0 hidden md:flex flex-col justify-between p-5 ${darkMode ? 'bg-slate-950/85 border-slate-900/60' : 'bg-white border-slate-200'}`}>
        <div className="space-y-6">
          {/* Logo Header Brand */}
          <div className="flex items-center space-x-2 px-1">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center font-bold text-white shadow-md shadow-indigo-500/10">
              <FileAudio className="w-4.5 h-4.5" />
            </div>
            <div>
              <h1 className="font-display font-bold tracking-tight text-sm text-slate-900 dark:text-white leading-none">VoxLab</h1>
              <span className="text-[10px] text-slate-400 font-mono">STUDIO v2.5</span>
            </div>
          </div>

          {/* User Account Card simulation */}
          <div className={`p-3 rounded-xl border flex items-center space-x-3 ${darkMode ? 'bg-slate-900/30 border-slate-800/80' : 'bg-slate-100/50 border-slate-200'}`}>
            <img src={userProfile.avatar} alt="User Avatar" className="w-9 h-9 rounded-full object-cover ring-2 ring-indigo-500/30" />
            <div className="overflow-hidden">
              <h4 className="font-semibold text-xs truncate text-slate-800 dark:text-slate-200">{userProfile.username}</h4>
              <div className="flex items-center space-x-1 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="text-[9px] text-emerald-500 font-mono font-bold uppercase tracking-wider">{userProfile.plan}</span>
              </div>
            </div>
          </div>

          {/* Navigation Items List */}
          <nav className="space-y-1.5 pt-2">
            <button 
              onClick={() => setActiveTab('studio')} 
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition cursor-pointer select-none ${activeTab === 'studio' ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/15 font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-indigo-400 hover:bg-slate-900/30'}`}
            >
              <Sliders className="w-4 h-4" />
              <span>Studio Workspace</span>
            </button>

            <button 
              onClick={() => setActiveTab('cloner')} 
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition cursor-pointer select-none ${activeTab === 'cloner' ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/15 font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-indigo-400 hover:bg-slate-900/30'}`}
            >
              <Mic className="w-4 h-4" />
              <span>Voice Cloning Lab</span>
            </button>

            <button 
              onClick={() => setActiveTab('mobile')} 
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition cursor-pointer select-none ${activeTab === 'mobile' ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/15 font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-indigo-400 hover:bg-slate-900/30'}`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Mobile App / APK</span>
            </button>

            <button 
              onClick={() => setActiveTab('guide')} 
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition cursor-pointer select-none ${activeTab === 'guide' ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/15 font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-indigo-400 hover:bg-slate-900/30'}`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Resource Hub</span>
            </button>
          </nav>
        </div>

        {/* Outer Utilities Sidebar bottom */}
        <div className="space-y-4 pt-4 border-t border-slate-200/50 dark:border-slate-900">
          {/* Audio Safety Info */}
          <div className="flex items-start space-x-2 text-[10px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 mt-0.5 text-emerald-500 shrink-0" />
            <span>Encrypted local storage with secure server proxy.</span>
          </div>

          {/* Theme toggler */}
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-500 font-mono">Appearance</span>
            <button 
              onClick={() => setDarkMode(!darkMode)} 
              className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-900 hover:bg-slate-300 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Panel Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* Navigation Responsive Header details */}
        <header className={`p-4 border-b flex items-center justify-between md:px-8 shrink-0 ${darkMode ? 'bg-slate-950/40 border-slate-900/60' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center space-x-3">
            <div className="md:hidden p-1.5 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-500 text-white">
              <FileAudio className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-display font-semibold text-sm md:text-base text-slate-900 dark:text-white">Studio-Grade TTS Environment</h1>
              <p className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400 leading-none mt-0.5">Prisinte audio synthesis with professional multi-voice engines</p>
            </div>
          </div>

          {/* Responsive Header Mobile Selection Trigger tabs */}
          <div className="flex items-center space-x-2">
            <div className="flex md:hidden bg-slate-200 dark:bg-slate-900 p-1 rounded-lg text-[10px] font-bold uppercase">
              <button onClick={() => setActiveTab('studio')} className={`px-2.5 py-1 rounded transition cursor-pointer select-none ${activeTab === 'studio' ? 'bg-indigo-600 text-white shadow-sm' : ''}`}>Studio</button>
              <button onClick={() => setActiveTab('cloner')} className={`px-2.5 py-1 rounded transition cursor-pointer select-none ${activeTab === 'cloner' ? 'bg-indigo-600 text-white shadow-sm' : ''}`}>Clone</button>
              <button onClick={() => setActiveTab('mobile')} className={`px-2.5 py-1 rounded transition cursor-pointer select-none ${activeTab === 'mobile' ? 'bg-indigo-600 text-white shadow-sm' : ''}`}>APK</button>
              <button onClick={() => setActiveTab('guide')} className={`px-2.5 py-1 rounded transition cursor-pointer select-none ${activeTab === 'guide' ? 'bg-indigo-600 text-white shadow-sm' : ''}`}>Guide</button>
            </div>

            <span className="text-[10px] font-mono font-bold text-emerald-400 border border-emerald-500/25 px-2 py-0.5 rounded uppercase hidden sm:inline bg-emerald-500/5 animate-pulse">100% Free - Unlimited Studio Access</span>
            
            {/* Theme switcher on mobile */}
            <button 
              onClick={() => setDarkMode(!darkMode)} 
              className="md:hidden p-1.5 rounded-lg bg-slate-200 dark:bg-slate-900 hover:bg-slate-300 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        {/* Scrollable workspace viewport */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
          {activeTab === 'studio' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start max-w-7xl mx-auto">
              
              {/* Left Column: Input workbench */}
              <div className="lg:col-span-2 space-y-6">
                <AudioWorkbench 
                  darkMode={darkMode} 
                  onTrackGenerated={handleTrackGenerated} 
                  savedProfiles={savedProfiles}
                />
              </div>

              {/* Right Column: Audio player and history */}
              <div className="space-y-6">
                <AudioPlayer 
                  darkMode={darkMode} 
                  activeTrack={activeTrack} 
                />
                
                <Library 
                  darkMode={darkMode}
                  tracks={tracks}
                  activeTrackId={activeTrack?.id || null}
                  onSelectTrack={(track) => setActiveTrack(track)}
                  onDeleteTrack={handleDeleteTrack}
                  onClearAll={handleClearAllTracks}
                />
              </div>

            </div>
          )}

          {activeTab === 'cloner' && (
            <div className="max-w-4xl mx-auto">
              <VoiceCloner 
                darkMode={darkMode}
                onProfileCreated={handleProfileCreated}
                savedProfiles={savedProfiles}
                onDeleteProfile={handleDeleteProfile}
              />
            </div>
          )}

          {activeTab === 'mobile' && (
            <div className="max-w-4xl mx-auto">
              <MobileAppInstall darkMode={darkMode} />
            </div>
          )}

          {activeTab === 'guide' && (
            <div className={`max-w-3xl mx-auto p-6 rounded-2xl ${darkMode ? 'glass-effect text-white' : 'glass-effect-light text-slate-800'} shadow-xl space-y-6`}>
              <div className="flex items-center space-x-3 pb-4 border-b border-slate-200/50 dark:border-slate-800/50">
                <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">Studio Resource Hub & Voice Tips</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Learn how to configure scripts and record crisp, flawless voice clones</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 leading-relaxed text-xs">
                <div className="space-y-3">
                  <h3 className="font-semibold text-indigo-400 text-sm flex items-center space-x-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>Configuring the Perfect Script</span>
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300">
                    AI Speech Synthesis uses phonetic mapping to read script texts. In Hindi, Assamese, and other regional scripts, spelling pronunciation counts heavily:
                  </p>
                  <ul className="list-disc list-inside space-y-2.5 text-slate-500 text-xxs pl-1">
                    <li>Maintain clean punctuation to guide natural inhalation pauses.</li>
                    <li>Slightly slow speaking speeds are more readable for complicated, informational audio scripts.</li>
                    <li>Check words carefully; use commas liberally to break up dense clauses.</li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold text-emerald-400 text-sm flex items-center space-x-1.5">
                    <Mic className="w-4 h-4" />
                    <span>Crystal-Clear Voice Clones</span>
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300">
                    To train VoxLab's clone generator simulation with high clarity, follow these recording rules:
                  </p>
                  <ul className="list-disc list-inside space-y-2.5 text-slate-500 text-xxs pl-1">
                    <li>Speak at a steady distance from your microphone (about 5-10 inches away).</li>
                    <li>Ensure there are no background rumbles, fans, or clicks in the quiet workspace.</li>
                    <li>Read an engaging narrative piece with expressive energy to capture real speed and pitch depth.</li>
                  </ul>
                </div>
              </div>

              {/* Extra banner */}
              <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-xl flex items-start space-x-3">
                <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <h4 className="font-semibold mb-1 text-slate-900 dark:text-slate-200">How the Clone Simulation Works</h4>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-xxs">
                    Our cloning lab uses multimodal audio-to-text semantic maps (via Gemini). When you upload a vocal recording, Gemini builds a custom, structured speech fingerprint detailing gender pitch range, pacing speed, and tone characteristics. This fingerprint acts as an expressive stylistic prompt wrapper, customizing the prebuilt text-to-speech voice generator to mimic your unique style!
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

    </div>
  );
}
