/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

// Ensure the Gemini API key is configured
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn('Warning: GEMINI_API_KEY is not defined. Features calling Gemini will fail.');
}

const ai = new GoogleGenAI({
  apiKey: apiKey || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const app = express();
const PORT = 3000;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Increase payload limit for file uploads and audio payloads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// --- API Endpoints ---

/**
 * Health Check
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

/**
 * Text-to-Speech API
 * Accepts text and voice configuration; handles long text by chunking dynamically.
 */
app.post('/api/tts', async (req, res) => {
  try {
    const { text, voiceName, style, pitch, speed } = req.body;

    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Text content is required' });
      return;
    }

    const ttsVoice = voiceName || 'Kore';
    
    // Chunking logic for long stories/narrations to prevent token limit cutoffs
    // Standard TTS usually expects < 500 characters for comfortable expressiveness.
    const maxChunkLength = 400;
    const pieces: string[] = [];
    
    if (text.length <= maxChunkLength) {
      pieces.push(text);
    } else {
      // Split by paragraph or sentences
      const sentences = text.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [text];
      let currentChunk = '';
      
      for (const sentence of sentences) {
        if ((currentChunk + sentence).length > maxChunkLength) {
          if (currentChunk.trim()) {
            pieces.push(currentChunk.trim());
          }
          currentChunk = sentence;
        } else {
          currentChunk += sentence;
        }
      }
      if (currentChunk.trim()) {
        pieces.push(currentChunk.trim());
      }
    }

    console.log(`Processing TTS with ${pieces.length} chunks...`);

    // Fetch TTS audio chunks in parallel for extremely fast processing!
    const audioPromises = pieces.map(async (piece) => {
      // Resolve virtual voices and map them to supported prebuilt voices
      let finalVoice = ttsVoice;
      let extraVoiceInstruction = '';

      if (ttsVoice === 'Atlas') {
        finalVoice = 'Fenrir';
        extraVoiceInstruction = 'in a deep, gravelly, powerful and commanding masculine voice, ';
      } else if (ttsVoice === 'Helios') {
        finalVoice = 'Charon';
        extraVoiceInstruction = 'in a warm, highly charismatic, professional radio host tone, ';
      } else if (ttsVoice === 'Hermes') {
        finalVoice = 'Puck';
        extraVoiceInstruction = 'in a fast-paced, highly energetic, crisp youthful tone, ';
      } else if (ttsVoice === 'Orpheus') {
        finalVoice = 'Charon';
        extraVoiceInstruction = 'in an extremely gentle, soothing, melodic and calm voice, ';
      } else if (ttsVoice === 'Borean') {
        finalVoice = 'Fenrir';
        extraVoiceInstruction = 'in a resonant, slow, cold and atmospheric baritone style, ';
      } else if (ttsVoice === 'Rohit') {
        finalVoice = 'Charon';
        extraVoiceInstruction = 'in a deep, rich, authoritative, epic television documentary narrator voice with dramatic pacing and cinematic articulation, ';
      }

      // Formulate expressive tone instruction based on configurations
      let instruction = extraVoiceInstruction;
      if (pitch === 'high') {
        instruction += 'with a higher pitch, ';
      } else if (pitch === 'low') {
        instruction += 'with a deeper, low-frequency pitch, ';
      }

      if (speed === 'slow') {
        instruction += 'speaking slowly and clearly, ';
      } else if (speed === 'fast') {
        instruction += 'speaking rapidly and energetically, ';
      }

      if (style === 'narrator') {
        instruction += 'in an expressive, immersive, story-telling narrative voice, ';
      } else if (style === 'news') {
        instruction += 'in a highly calm, professional, and clear broadcasting news-anchor style, ';
      } else if (style === 'playful') {
        instruction += 'in a friendly, cheerful, animated, and playful voice tone, ';
      } else if (style === 'whisper') {
        instruction += 'in an intimate, soft, whispering, and light breathy sound, ';
      } else if (style === 'excited') {
        instruction += 'with dramatic warmth and high, enthusiastic energy, ';
      } else if (style && style.startsWith('clone:')) {
        // Voice characteristics for cloning simulation
        const profileDesc = style.substring(6);
        instruction += `strictly replicating these voice attributes: ${profileDesc}, `;
      }

      const prompt = instruction 
        ? `Read the following text ${instruction.trim().replace(/,$/, '')}:\n\n${piece}`
        : piece;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: finalVoice },
            },
          },
        },
      });

      const base64Data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Data) {
        throw new Error('TTS generation failed to return audio bytes.');
      }
      return Buffer.from(base64Data, 'base64');
    });

    const audioBuffers = await Promise.all(audioPromises);
    
    // Concatenate all RAW PCM buffers together!
    const mergedBuffer = Buffer.concat(audioBuffers);
    const mergedBase64 = mergedBuffer.toString('base64');

    res.json({
      audio: mergedBase64,
      sampleRate: 24000,
      format: 'pcm16',
      totalChunks: pieces.length,
    });
  } catch (error: any) {
    console.error('Error generating speech:', error);
    res.status(500).json({ error: error.message || 'Error occurred during speech synthesis' });
  }
});

/**
 * Text Extraction API
 * Extracts verbatim, raw text from PDFs, images, or standard text files using Gemini 3.5 Flash.
 */
app.post('/api/extract-text', async (req, res) => {
  try {
    const { fileBase64, mimeType, fileName } = req.body;

    if (!fileBase64 || !mimeType) {
      res.status(400).json({ error: 'fileBase64 and mimeType are required' });
      return;
    }

    // Direct text file handling (speed up & simplify)
    if (mimeType === 'text/plain') {
      const decodedText = Buffer.from(fileBase64, 'base64').toString('utf-8');
      res.json({ text: decodedText });
      return;
    }

    console.log(`Extracting text from ${fileName || 'uploaded document'} (${mimeType})...`);

    // Multimodal text extraction with Gemini 3.5-flash
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        {
          inlineData: {
            data: fileBase64,
            mimeType: mimeType,
          },
        },
        'Extract all the verbatim text content from this document or image. Return the full extracted text string directly, without any summary, notes, description, commentary, or markdown wrapping.',
      ],
    });

    const extractedText = response.text || '';
    res.json({ text: extractedText.trim() });
  } catch (error: any) {
    console.error('Error extracting text:', error);
    res.status(500).json({ error: error.message || 'Error occurred during text extraction' });
  }
});

/**
 * Analyze Voice Profile API
 * Uses Gemini 3.5 Flash on an audio recording to extract detailed voice traits
 * for prompt-based cloning.
 */
app.post('/api/analyze-voice', async (req, res) => {
  try {
    const { audioBase64, mimeType } = req.body;

    if (!audioBase64 || !mimeType) {
      res.status(400).json({ error: 'audioBase64 and mimeType are required' });
      return;
    }

    console.log('Analyzing voice characteristics for voice cloning simulation...');

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        {
          inlineData: {
            data: audioBase64,
            mimeType: mimeType,
          },
        },
        `Analyze this voice recording. You are a professional voice print analyzer. Provide a voice analysis profile.
         Your response must be a single, valid JSON object strictly matching this schema (do not wrap in markdown or backticks):
         {
           "gender": "Male" | "Female" | "Neutral",
           "pitch": "High" | "Medium" | "Low",
           "speed": "Fast" | "Normal" | "Slow",
           "tone": "Brief description of vibe/tone (e.g. warm, raspy, soft, robust, whispering, dry, clear)",
           "accent": "Brief description of nationality / native accent",
           "descriptors": "A concise instruction prompt for an AI TTS generator to sound like this voice (e.g. 'Speak with an affectionate, whispering, higher-pitched adult female voice')"
         }`,
      ],
    });

    const parsedText = response.text || '{}';
    // Deep-clean code block format if Gemini wrapped it in markdown
    const jsonString = parsedText
      .replace(/^```json/i, '')
      .replace(/^```/i, '')
      .replace(/```$/i, '')
      .trim();

    const voiceProfile = JSON.parse(jsonString);
    res.json(voiceProfile);
  } catch (error: any) {
    console.error('Error analyzing voice profile:', error);
    res.status(500).json({ error: error.message || 'Error occurred during voice analysis' });
  }
});

// --- Vite Dev Middleware and Production Serving ---

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Serve index.html for all unrelated single-page routes
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
