/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface VoiceOption {
  id: string;
  name: string;
  gender: 'Male' | 'Female';
  description: string;
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  sampleText: string;
}

export interface StyleOption {
  id: string;
  name: string;
  iconName: string;
  description: string;
}

export const VOICES: VoiceOption[] = [
  { id: 'Zephyr', name: 'Zephyr', gender: 'Female', description: 'Crisp, articulate, elegant narration' },
  { id: 'Kore', name: 'Kore', gender: 'Female', description: 'Friendly, warm, conversational' },
  { id: 'Aoede', name: 'Aoede', gender: 'Female', description: 'Clear, modern, engaging and melodic' },
  { id: 'Fenrir', name: 'Fenrir', gender: 'Male', description: 'Deep, resonant, authoritative depth' },
  { id: 'Charon', name: 'Charon', gender: 'Male', description: 'Professional, calm, educational' },
  { id: 'Puck', name: 'Puck', gender: 'Male', description: 'Energetic, youthful, clear' },
  { id: 'Atlas', name: 'Atlas', gender: 'Male', description: 'Powerful, deep, gravelly and commanding' },
  { id: 'Helios', name: 'Helios', gender: 'Male', description: 'Charismatic, bright, premium radio-host warmth' },
  { id: 'Hermes', name: 'Hermes', gender: 'Male', description: 'Swift, sharp, lively and highly energetic' },
  { id: 'Orpheus', name: 'Orpheus', gender: 'Male', description: 'Gentle, slow, soothing and highly melodic' },
  { id: 'Borean', name: 'Borean', gender: 'Male', description: 'Resonant, cold, mysterious atmospheric baritone' },
  { id: 'Rohit', name: 'Rohit (Documentary)', gender: 'Male', description: 'Deep, epic, rich documentary-style voice narration' },
];

export const LANGUAGES: LanguageOption[] = [
  { 
    code: 'en', 
    name: 'English', 
    nativeName: 'English (US/UK)', 
    sampleText: 'Welcome to the advanced AI text-to-speech studio. Type anything here to transform your ideas into pristine, studio-grade voices instantly. Adjust the playback speed, fine-tune the pitches, choose custom styles, and download lossless master audio file.' 
  },
  { 
    code: 'hi', 
    name: 'Hindi', 
    nativeName: 'हिन्दी', 
    sampleText: 'उन्नत एआई पाठ-से-भाषण स्टूडियो में आपका स्वागत है। अपने विचारों को तुरंत प्राकृतिक मानव जैसी आवाजों में बदलने के लिए यहाँ कुछ भी लिखें। गति और पिच को नियंत्रित करें और अपनी आवाज को डाउनलोड करें।' 
  },
  { 
    code: 'as', 
    name: 'Assamese', 
    nativeName: 'অসমীয়া', 
    sampleText: 'আমাৰ এআই টেক্সট-টু-স্পীচ ষ্টুডিঅ’লৈ আপোনাক স্বাগতম জনাইছো। আপোনাৰ চিন্তাবোৰক নিখুঁত মানুহৰ দৰে স্বাভাৱিক মাত এটালৈ সলনি কৰিবলৈ ইয়াত যিকোনো কথা লিখক। শব্দৰ গতি আৰু তীক্ষ্ণতা নিয়ন্ত্ৰণ কৰি নিজৰ কাম সহজ কৰক।' 
  },
  { 
    code: 'es', 
    name: 'Spanish', 
    nativeName: 'Español', 
    sampleText: 'Bienvenido al estudio avanzado de texto a voz con Inteligencia Artificial. Escriba cualquier texto para transformarlo en voces naturales y profesionales al instante.' 
  },
  { 
    code: 'fr', 
    name: 'French', 
    nativeName: 'Français', 
    sampleText: 'Bienvenue dans le studio de synthèse vocale IA de qualité supérieure. Saisissez votre texte ici pour générer instantanément des voix naturelles et réalistes d\'un niveau professionnel.' 
  },
  { 
    code: 'de', 
    name: 'German', 
    nativeName: 'Deutsch', 
    sampleText: 'Willkommen im professionellen KI-Text-zu-Sprache-Studio. Geben Sie hier beliebigen Text ein, um ihn sofort in natürliche, studioreife Stimmen zu verwandeln.' 
  },
  { 
    code: 'ja', 
    name: 'Japanese', 
    nativeName: '日本語', 
    sampleText: '最先端のAIテキスト読み上げ機能付きスタジオへようこそ。ここにテキストを入力するだけで、瞬時でリアルかつ自然な高品質の音声へと変換することができます。' 
  },
];

export const STYLES: StyleOption[] = [
  { id: 'standard', name: 'Standard Flow', iconName: 'MessageSquare', description: 'Default conversational cadence' },
  { id: 'narrator', name: 'Storyteller', iconName: 'BookOpen', description: 'Expressive and immersive audio drama' },
  { id: 'news', name: 'News Anchor', iconName: 'Radio', description: 'Calm, formal, articulate broadcast voice' },
  { id: 'playful', name: 'Playful Vibe', iconName: 'Smile', description: 'Cheerful, lively and animated pitch styles' },
  { id: 'whisper', name: 'ASMR Whisper', iconName: 'Wind', description: 'Soft, quiet, breathy, intimate speech' },
  { id: 'excited', name: 'Hype / Energetic', iconName: 'Zap', description: 'Highly enthusiastic, high-impact style' },
];
