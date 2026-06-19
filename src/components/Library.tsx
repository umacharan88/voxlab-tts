/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Play, Download, Trash2, Calendar, User, Globe, Clock, Sparkles } from 'lucide-react';
import { SavedTrack } from '../utils/audioDB';

interface LibraryProps {
  darkMode: boolean;
  tracks: SavedTrack[];
  activeTrackId: string | null;
  onSelectTrack: (track: SavedTrack) => void;
  onDeleteTrack: (id: string) => void;
  onClearAll: () => void;
}

export default function Library({
  darkMode,
  tracks,
  activeTrackId,
  onSelectTrack,
  onDeleteTrack,
  onClearAll,
}: LibraryProps) {
  const formatDuration = (seconds: number) => {
    if (isNaN(seconds) || seconds === Infinity) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDownload = (track: SavedTrack) => {
    const url = URL.createObjectURL(track.audioBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voice-generation-${track.id}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`p-6 rounded-2xl ${darkMode ? 'glass-effect text-white' : 'glass-effect-light text-slate-800'} shadow-xl transition-all duration-300`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
            <Clock className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">Workspace History</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Your generated audio files stored safely in your browser database</p>
          </div>
        </div>
        {tracks.length > 0 && (
          <button onClick={onClearAll} className="text-xs px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-lg transition border border-rose-500/20 font-medium cursor-pointer">
            Clear Library
          </button>
        )}
      </div>

      {tracks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
          <div className="p-4 bg-slate-950/20 dark:bg-slate-900/30 rounded-full border border-slate-800/10 dark:border-slate-800/50 mb-3">
            <Sparkles className="w-7 h-7 text-slate-400 opacity-60" />
          </div>
          <p className="font-medium text-sm text-slate-600 dark:text-slate-400">Your vocal library is empty</p>
          <p className="text-xs text-slate-500 mt-1 max-w-[280px]">Generate some studio speechess from the workbench to start building your library.</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[450px] overflow-y-auto pr-1">
          {tracks.map((track) => {
            const isActive = activeTrackId === track.id;
            return (
              <div key={track.id} className={`p-4 rounded-xl border transition-all duration-300 ${isActive ? 'bg-indigo-600/10 border-indigo-500/50 ring-1 ring-indigo-500/25' : 'bg-slate-950/10 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800/50 hover:bg-slate-950/20 dark:hover:bg-slate-950/60'}`}>
                {/* Text excerpt */}
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200 line-clamp-2 leading-relaxed mb-3">
                  "{track.text}"
                </p>

                {/* Tags and Information */}
                <div className="flex flex-wrap gap-2 mb-3">
                  <span className="flex items-center text-[10px] space-x-1 px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded">
                    <User className="w-3 h-3" />
                    <span>{track.voiceName}</span>
                  </span>
                  
                  <span className="flex items-center text-[10px] space-x-1 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded capitalize">
                    <Globe className="w-3 h-3" />
                    <span>{track.lang}</span>
                  </span>

                  <span className="flex items-center text-[10px] space-x-1 px-2 py-0.5 bg-slate-500/10 border border-slate-500/10 dark:border-slate-800 text-slate-600 dark:text-slate-300 rounded">
                    <Clock className="w-3 h-3" />
                    <span>{formatDuration(track.duration)}</span>
                  </span>

                  <span className="flex items-center text-[10px] space-x-1 px-2 py-0.5 bg-sky-500/10 border border-sky-500/10 dark:border-sky-500/10 text-sky-600 dark:text-sky-400 rounded ml-auto">
                    <Calendar className="w-3 h-3" />
                    <span>{formatDate(track.timestamp)}</span>
                  </span>
                </div>

                {/* Controls Area */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-slate-800/40 text-xs">
                  <button onClick={() => onSelectTrack(track)} className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all font-medium cursor-pointer ${isActive ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md' : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700'}`}>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isActive ? 'Active on Player' : 'Load Audio'}</span>
                  </button>

                  <div className="flex items-center space-x-2">
                    <button onClick={() => handleDownload(track)} className="p-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded-lg transition text-slate-700 dark:text-slate-300 cursor-pointer" title="Download Master File">
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => onDeleteTrack(track.id)} className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-lg transition cursor-pointer" title="Delete Track">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
