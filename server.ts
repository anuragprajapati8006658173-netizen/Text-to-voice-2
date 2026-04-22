import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

// Initialize multer for handling audio file uploads
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- API ROUTES ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'VoxGen Neural API' });
  });

  // Voice Cloning Endpoint
  app.post('/api/clone-voice', upload.single('sample'), async (req, res) => {
    try {
      const { name, description } = req.body;
      const file = req.file;

      if (!file) {
        return res.status(400).json({ error: 'No audio sample provided' });
      }

      if (!process.env.ELEVENLABS_API_KEY) {
        return res.status(500).json({ error: 'ELEVENLABS_API_KEY is not configured in the environment.' });
      }

      console.log(`[VOICE CLONING] API Key present: ${!!process.env.ELEVENLABS_API_KEY}`);
      console.log(`[VOICE CLONING] Name: ${name}`);

      // Using global FormData (Node 18+)
      const elevenLabsFormData = new FormData();
      elevenLabsFormData.append('name', name);
      elevenLabsFormData.append('description', description || 'Cloned via VoxGen');
      
      const fileBuffer = fs.readFileSync(file.path);
      // We wrap the buffer in a Blob so fetch treats it as a file
      const blob = new Blob([fileBuffer], { type: file.mimetype });
      elevenLabsFormData.append('files', blob); // The filename is often inferred or required as a string

      // Actually, ElevenLabs expects 'files' to be the multipart key
      // If the above doesn't work, we'll try the append with name
      // elevenLabsFormData.append('files', blob, file.originalname);
      
      const response = await fetch('https://api.elevenlabs.io/v1/voices/add', {
        method: 'POST',
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY || '',
        },
        body: elevenLabsFormData,
      });

      let data;
      const textResponse = await response.text();
      try {
        data = JSON.parse(textResponse);
      } catch (e) {
        console.error('[VOICE CLONING] API returned non-JSON:', textResponse);
        data = { detail: 'Unexpected response from voice engine' };
      }

      // Clean up uploaded file immediately
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }

      if (!response.ok) {
        console.error('[VOICE CLONING] ElevenLabs Error:', data);
        return res.status(response.status).json({ 
          error: data.detail || 'Voice engine rejected the sample. Please ensure it is a clear MP3/WAV.' 
        });
      }

      console.log(`[VOICE CLONING] Success! Voice ID: ${data.voice_id}`);

      res.json({ 
        success: true, 
        voiceId: data.voice_id,
        name: name,
        message: 'Voice cloned successfully and added to your ElevenLabs library.' 
      });

    } catch (error) {
      console.error('[VOICE CLONING ERROR]', error);
      res.status(500).json({ error: 'Internal server error during voice cloning' });
    }
  });

  // Fetch cloned voices list
  app.get('/api/voices', async (req, res) => {
    try {
      if (!process.env.ELEVENLABS_API_KEY) {
        return res.json({ voices: [] });
      }

      const response = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY }
      });

      const data = await response.json();
      res.json({ voices: data.voices || [] });
    } catch (error) {
       res.status(500).json({ error: 'Failed to fetch voices' });
    }
  });

  // Proxy TTS for cloned voices (if using ElevenLabs)
  app.post('/api/tts-cloned', async (req, res) => {
    try {
      const { text, voiceId, settings } = req.body;

      if (!process.env.ELEVENLABS_API_KEY) {
        return res.status(500).json({ error: 'ELEVENLABS_API_KEY missing' });
      }

      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: settings || { stability: 0.5, similarity_boost: 0.75 }
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return res.status(response.status).json({ error: errorData.detail || 'TTS Failed' });
      }

      const audioBuffer = await response.arrayBuffer();
      res.set('Content-Type', 'audio/mpeg');
      res.send(Buffer.from(audioBuffer));

    } catch (error) {
      res.status(500).json({ error: 'Cloud synthesis failed' });
    }
  });

  // --- VITE MIDDLEWARE ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SERVER] VoxGen Neural Systems running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
