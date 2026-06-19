/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Smartphone, 
  Download, 
  Sparkles, 
  ExternalLink, 
  Copy, 
  Check 
} from 'lucide-react';

interface MobileAppInstallProps {
  darkMode: boolean;
}

export default function MobileAppInstall({ darkMode }: MobileAppInstallProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  // Monitor the Chrome PWA installation event
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const currentUrl = window.location.origin;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleNativeInstall = async () => {
    if (!deferredPrompt) {
      alert("Note: To install natively, please open this app outside of the AI Studio frame inside your mobile browser (such as Google Chrome on Android or Safari on iOS), then tap the install option!");
      return;
    }
    
    try {
      setIsInstalling(true);
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User installation decision: ${outcome}`);
      setDeferredPrompt(null);
    } catch (err) {
      console.error("Install prompt error", err);
    } finally {
      setIsInstalling(false);
    }
  };

  // Triggers a custom compiled Android / PWA configuration instructions download package
  const handleDownloadOfflineGuide = () => {
    const configContent = `========================================================================
 VoxLab AI Text-to-Speech Studio - Mobile Integration Guide & Asset Bundle
========================================================================

Dear VoxLab Creator,

This package contains instructions and configuration settings to successfully 
compile and pack this exact application into a native Android APK or run it 
as a standalone WebAPK.

------------------------------------------------------------------------
Option 1: Build a Professional APK in 1-Click (Free & No Code)
------------------------------------------------------------------------
1. Copy your App's live URL:
   ${currentUrl}

2. Visit PWABuilder (by Microsoft):
   https://www.pwabuilder.com
   OR WebIntoApp:
   https://www.webintoapp.com

3. Enter your live URL and click "Generate APK".
4. Download your signed .apk package, copy it to your phone, and install it!

------------------------------------------------------------------------
Option 2: Native Android SDK Wrapper (Capacitor Framework)
------------------------------------------------------------------------
If you want to compile an actual binary .apk on your command line:

1. Download/Export the Source ZIP code from the AI Studio Settings menu (Top-Right).
2. Extract the folder, open your terminal inside it, and run:
   
   npm install
   npm run build
   npm install @capacitor/core @capacitor/cli
   npx cap init "VoxLab TTS" "com.voxlab.tts" --web-dir=dist
   npx cap add android
   npx cap copy
   npx cap open android

3. Android Studio will open automatically, allowing you to click:
   Build > Build Bundle(s) / APK(s) > Build APK(s)
4. Your native APK will be ready in:
   android/app/build/outputs/apk/debug/app-debug.apk

Thank you for choosing VoxLab Studio!
========================================================================`;

    const blob = new Blob([configContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `VoxLab-Android-APK-Setup-Package.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`p-6 rounded-2xl ${darkMode ? 'glass-effect text-white' : 'glass-effect-light text-slate-800'} shadow-xl transition-all duration-300 space-y-6`}>
      
      {/* Brand Header */}
      <div className="flex items-center space-x-3 pb-4 border-b border-slate-200/50 dark:border-slate-800/50">
        <div className="p-2.5 bg-indigo-500/10 rounded-xl text-indigo-400">
          <Smartphone className="w-6 h-6 animate-bounce" />
        </div>
        <div>
          <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">Mobile APK & App Installation Portal</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Convert, install, or run VoxLab as an actual app directly on your phone</p>
        </div>
      </div>

      {/* Main Overview Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        
        {/* Left Side: Dynamic Call-to-action */}
        <div className="md:col-span-7 space-y-4">
          <div className="p-4 bg-indigo-500/5 border border-indigo-500/15 rounded-xl space-y-3">
            <h3 className="font-semibold text-sm text-indigo-400 flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Standard Mobile Install (WebAPK)</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Did you know you don't need a bulky custom installer file? Google Android has added **native WebAPK** support. When you install this application via your mobile browser, it automatically turns into a **fully native APK with launcher icon**, smooth animations, and high performance – completely offline and fast!
            </p>

            <div className="pt-2 flex flex-wrap gap-2.5">
              <button 
                onClick={handleNativeInstall}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs transition active:scale-95 cursor-pointer flex items-center space-x-2 shadow-md hover:shadow-indigo-500/10"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>{deferredPrompt ? 'Install Directly' : 'Alternative Mobile Prompt'}</span>
              </button>
              
              <button 
                onClick={handleDownloadOfflineGuide}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-lg text-xs transition cursor-pointer flex items-center space-x-2"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download APK Source Guide</span>
              </button>
            </div>
          </div>

          {/* QR Code / Share Section */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-slate-900/10 dark:bg-slate-950/40 rounded-xl border border-slate-200 dark:border-slate-800/40 gap-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400">Scan or Share to Mobile</span>
              <p className="text-xxs text-slate-500 max-w-sm">
                Open this app in Google Chrome or Safari on your Android or iPhone device to start the setup!
              </p>
              <div className="pt-1.5 flex items-center space-x-2">
                <span className="text-xxs font-mono truncate max-w-[180px] bg-slate-100 dark:bg-slate-900/50 px-20 py-1 rounded select-all border border-slate-200 dark:border-slate-800">
                  {currentUrl}
                </span>
                <button onClick={handleCopyLink} className="p-1 px-2 border dark:border-slate-800 hover:bg-indigo-600 hover:text-white rounded text-xxs flex items-center space-x-1 cursor-pointer transition">
                  {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="bg-white p-2 rounded-lg shrink-0 flex items-center justify-center border border-slate-200 shadow shadow-slate-200">
              {/* Responsive SVG QR code */}
              <svg className="w-16 h-16 text-black" viewBox="0 0 29 29" shapeRendering="crispEdges">
                <path fill="#ffffff" d="M0 0h29v29H0z"/>
                <path fill="#000000" d="M0 0h7v7H0zm22 0h7v7h-7zM0 22h7v7H0zM2 2h3v3H2zm22 0h3v3h-3zM2 24h3v3H2zm10 0h3v5h-3zm2-4h4v2h-4zm5-6h3v4h-3zm-6-2h5v2h-5zm-3-4h4v3h-4zm9-2h4v3h-4z"/>
              </svg>
            </div>
          </div>

        </div>

        {/* Right Side: Virtual phone graphic */}
        <div className="md:col-span-5 flex justify-center">
          <div className="relative w-48 h-80 rounded-3xl border-4 border-slate-700/80 bg-slate-950 p-2 shadow-2xl overflow-hidden flex flex-col justify-between">
            {/* Camera cutout */}
            <div className="absolute top-1 right-1/2 translate-x-1/2 w-14 h-3 bg-slate-700/80 rounded-full"></div>
            
            {/* Top status bar inside phone simulation */}
            <div className="flex justify-between items-center text-[8px] font-mono select-none px-2 pt-1 text-slate-500">
              <span>9:41 AM</span>
              <div className="flex items-center space-x-1">
                <span>5G</span>
                <span>[■■■]</span>
              </div>
            </div>

            {/* Simulated installed homescreen wallpaper / mockup app icon */}
            <div className="flex-1 flex flex-col items-center justify-center space-y-3.5 my-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center font-bold text-white shadow-xl shadow-indigo-600/35 border border-indigo-400/25 animate-pulse">
                <Smartphone className="w-7 h-7" />
              </div>
              <div className="text-center">
                <h4 className="font-display font-black text-xs tracking-tight text-white leading-none">VoxLab</h4>
                <p className="text-[8px] font-mono text-cyan-400 mt-1 uppercase">Installable WebAPK</p>
              </div>

              {/* Dynamic Action in Phone Visualizer */}
              <div className="px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-[9px] text-center text-indigo-400 max-w-[140px] leading-snug">
                Supports stand-alone fullscreen viewing!
              </div>
            </div>

            {/* Bottom bar */}
            <div className="w-20 h-1 bg-slate-700 rounded-full mx-auto mb-1"></div>
          </div>
        </div>

      </div>

      {/* Structured Multi-Option APK Conversion Guide */}
      <div className="border-t border-slate-200/50 dark:border-slate-800/45 pt-6 space-y-4">
        <h3 className="font-semibold text-sm text-slate-800 dark:text-slate-100 flex items-center space-x-2">
          <span>⚙️ Step-by-Step Mobile Conversion Options</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
          
          {/* Method 1 */}
          <div className="p-4 bg-slate-100/40 dark:bg-slate-900/30 rounded-xl space-y-2 border border-slate-200 dark:border-slate-800/50">
            <h4 className="font-semibold text-indigo-400 flex items-center space-x-1.5">
              <span className="w-4.5 h-4.5 rounded bg-indigo-500/10 flex items-center justify-center font-bold font-mono text-indigo-400 text-xxs">1</span>
              <span>WebAPK / Chrome Install</span>
            </h4>
            <p className="text-slate-500 text-xxs">
              Perfect for quick Android installation:
            </p>
            <ol className="list-decimal pl-4 space-y-1 text-slate-500 text-xxs font-sans">
              <li>Open Chrome on your phone.</li>
              <li>Type/paste our dev URL: <strong className="underline select-all">{currentUrl}</strong></li>
              <li>Wait for prompt or select <strong className="text-slate-400">"Add to Home Screen"</strong> in menu.</li>
              <li>Get native app icon automatically!</li>
            </ol>
          </div>

          {/* Method 2 */}
          <div className="p-4 bg-slate-100/40 dark:bg-slate-900/30 rounded-xl space-y-2 border border-slate-200 dark:border-slate-800/50">
            <h4 className="font-semibold text-emerald-400 flex items-center space-x-1.5">
              <span className="w-4.5 h-4.5 rounded bg-emerald-500/10 flex items-center justify-center font-bold font-mono text-emerald-400 text-xxs">2</span>
              <span>1-Click APK Generator</span>
            </h4>
            <p className="text-slate-500 text-xxs">
              For downloading actual <strong className="text-emerald-400 font-mono">.apk</strong> files:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-500 text-xxs">
              <li>Visit <a href="https://www.webintoapp.com" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline font-semibold inline-flex items-center space-x-0.5"><span>WebIntoApp</span> <ExternalLink className="w-2.5 h-2.5" /></a></li>
              <li>Paste this workspace live URL in the input field.</li>
              <li>Select App Name "VoxLab" & click "Convert".</li>
              <li>Download the signed APK instantly and sideload it.</li>
            </ul>
          </div>

          {/* Method 3 */}
          <div className="p-4 bg-slate-100/40 dark:bg-slate-900/30 rounded-xl space-y-2 border border-slate-200 dark:border-slate-800/50">
            <h4 className="font-semibold text-sky-400 flex items-center space-x-1.5">
              <span className="w-4.5 h-4.5 rounded bg-sky-500/10 flex items-center justify-center font-bold font-mono text-sky-400 text-xxs">3</span>
              <span>Capacitor Native Build</span>
            </h4>
            <p className="text-slate-500 text-xxs">
              For professional engineering builds:
            </p>
            <ol className="list-decimal pl-4 space-y-1 text-slate-500 text-xxs">
              <li>Export project files as **ZIP** (Settings {`->`} Export ZIP).</li>
              <li>Install Capacitor dependencies in workspace terminal.</li>
              <li>Run <code className="bg-slate-900 p-0.5 rounded text-sky-300">npx cap add android</code>.</li>
              <li>Compile and build production APK in Android Studio!</li>
            </ol>
          </div>

        </div>
      </div>

    </div>
  );
}
