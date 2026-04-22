/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { 
  Play, 
  Square, 
  Download, 
  History as HistoryIcon, 
  Settings2, 
  Volume2, 
  Mic2,
  Trash2,
  Loader2,
  Waves,
  Upload,
  UserPlus,
  RefreshCcw,
  AudioLines
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Toaster } from "@/components/ui/sonner";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { toast } from "sonner";

// --- Types ---

interface SpeechClip {
  id: string;
  text: string;
  voice: string;
  speed: number;
  pitch: string;
  emotion: string;
  language: string;
  celebrity: string;
  timestamp: number;
  audioData: string; // base64 PCM
}

interface VoicePreset {
  id: string;
  name: string;
  voice: string;
  speed: number;
  pitch: string;
  emotion: string;
  language: string;
  celebrity: string;
}

const VOICES = [
  { id: 'Kore', name: 'Kore (Female - Balanced)', description: 'Clear and professional' },
  { id: 'Zephyr', name: 'Zephyr (Female - Soft)', description: 'Gentle and calm' },
  { id: 'Puck', name: 'Puck (Male - Youthful)', description: 'Energetic and bright' },
  { id: 'Charon', name: 'Charon (Male - Deep)', description: 'Authoritative and warm' },
  { id: 'Fenrir', name: 'Fenrir (Male - Rugged)', description: 'Strong and textured' },
  { id: 'Aoede', name: 'Shorts Pro (Male)', description: 'Clear, soft, and trendy male voice' },
  { id: 'Kore_Shorts', name: 'Shorts Pro (Female)', description: 'Soft, clear, and engaging female voice' },
  { id: 'Icarus', name: 'Studio Mic (Male - Pro)', description: 'Thick, intimate voice optimized for high-end mics' },
];

const EMOTIONS = [
  { id: 'neutral', name: 'Standard Narrator', description: 'Clear, balanced, and professional for tutorials' },
  { id: 'storytelling', name: 'YouTube Storyteller', description: 'Dynamic pace, rhythmic pauses, engaging and warm modulations' },
  { id: 'video_essay', name: 'Video Essayist', description: 'Intellectual, steady, clear articulation with thoughtful pauses' },
  { id: 'news_anchor', name: 'Breaking News', description: 'Fast-paced, authoritative, high energy, professional urgency' },
  { id: 'cinema_trailer', name: 'Deep Cinema Trailer', description: 'Extremely deep, slow, resonant, epic and dramatic with heavy pauses' },
  { id: 'happy', name: 'Energetic/Upbeat', description: 'Bright tone, higher pitch, high pitch variance, smiling voice' },
  { id: 'sad', name: 'Deeply Emotional', description: 'Soft, slow, slight tremble, melancholic and vulnerable' },
  { id: 'angry', name: 'Aggressive Rant', description: 'Sharp, loud, high intensity, fast pace, hard attack on syllables' },
  { id: 'whispering', name: 'ASMR/Intimate', description: 'Extremely breathy, low volume, whispered close to the mic' },
  { id: 'sarcastic', name: 'Savage Sarcasm', description: 'Exaggerated drawls, mocking pitch shifts, arrogant undertone' },
  { id: 'confident', name: 'Heroic Announcement', description: 'Bold resonance, firm endings, powerful and inspiring' },
  { id: 'scary', name: 'Horror/Dark', description: 'Husky, low pitch, slow and menacing, chilling texture' },
  { id: 'yt_shorts', name: 'Viral Shorts Creator', description: 'Punchy, high-energy, fast-paced with exciting inflections for Shorts/Reels' },
];

const LANGUAGES = [
  { id: 'English', name: 'English' },
  { id: 'Hindi', name: 'Hindi' },
  { id: 'Bengali', name: 'Bengali' },
  { id: 'Marathi', name: 'Marathi' },
  { id: 'Telugu', name: 'Telugu' },
  { id: 'Tamil', name: 'Tamil' },
  { id: 'Gujarati', name: 'Gujarati' },
  { id: 'Urdu', name: 'Urdu' },
  { id: 'Kannada', name: 'Kannada' },
  { id: 'Odia', name: 'Odia' },
  { id: 'Punjabi', name: 'Punjabi' },
  { id: 'Malayalam', name: 'Malayalam' },
  { id: 'Spanish', name: 'Spanish' },
  { id: 'French', name: 'French' },
];

const CELEBRITY_BLUEPRINTS: Record<string, { voice: string, instructions: string }> = {
  "none": { voice: "Kore", instructions: "" },
  // ACTORS (MALE)
  "Amitabh Bachchan": { voice: "Charon", instructions: "extremely deep resonant baritone, slow and dramatic pace, heavy emphasis on syllables, poetic pauses." },
  "Shah Rukh Khan": { voice: "Puck", instructions: "raspy energetic tone, quick pace, occasional emotional cracks, romantic and intense delivery." },
  "Salman Khan": { voice: "Charon", instructions: "relaxed and casual tone, slightly nasal, confident and straightforward delivery." },
  "Aamir Khan": { voice: "Kore", instructions: "meticulous and clear diction, thoughtful pauses, moderate pace, intellectual tone." },
  "Akshay Kumar": { voice: "Fenrir", instructions: "high energy, rhythmic and quick delivery, slightly rugged and masculine texture." },
  "Hrithik Roshan": { voice: "Kore", instructions: "smooth and sophisticated tone, clear resonance, disciplined and polished delivery." },
  "Ranbir Kapoor": { voice: "Puck", instructions: "youthful and expressive tone, casual and conversational rhythm." },
  "Ranveer Singh": { voice: "Fenrir", instructions: "extremely high energy, expressive modulations, bouncy rhythm." },
  "Prabhas": { voice: "Charon", instructions: "deep and powerful voice, heavy resonance, calm but commanding pace." },
  "Allu Arjun": { voice: "Puck", instructions: "stylish and energetic tone, rhythmic delivery with flair." },
  "Rajinikanth": { voice: "Charon", instructions: "iconic fast-paced delivery, unique staccato rhythm, powerful and commanding." },
  "Kamal Haasan": { voice: "Kore", instructions: "deeply resonant and articulated, multi-tonal and theatrical delivery." },
  "Pankaj Tripathi": { voice: "Fenrir", instructions: "calm and slow delivery, earthy tone, unique conversational pauses." },
  "Nawazuddin Siddiqui": { voice: "Fenrir", instructions: "high-pitched intensity, unique nasal resonance, gritty and realistic texture." },
  "Manoj Bajpayee": { voice: "Fenrir", instructions: "intense and clear diction, dramatic emphasis on key words." },
  "Vicky Kaushal": { voice: "Charon", instructions: "deep and steady baritone, grounded and sincere tone." },
  "Ayushmann Khurrana": { voice: "Puck", instructions: "melodic and friendly tone, clear and rhythmic conversational style." },
  "Yash": { voice: "Charon", instructions: "heavy and growling baritone, slow and menacing pace, high authority." },
  "Vijay Thalapathy": { voice: "Kore", instructions: "cool and composed tone, moderate pace with slight rhythmic hits." },
  "Sanjay Dutt": { voice: "Charon", instructions: "relaxed and heavy baritone, slow and husky delivery, rugged texture." },
  
  // ACTORS (FEMALE)
  "Deepika Padukone": { voice: "Kore", instructions: "clear and sophisticated soprano, graceful and steady pace." },
  "Priyanka Chopra": { voice: "Zephyr", instructions: "confident and husky texture, expressive modulations, global accent." },
  "Alia Bhatt": { voice: "Kore", instructions: "youthful and bright tone, quick and chirpy pace, high clarity." },
  "Katrina Kaif": { voice: "Zephyr", instructions: "soft and gentle tone, unique breathy texture, slightly British-Indian accent." },
  "Kareena Kapoor": { voice: "Kore", instructions: "bold and expressive tone, conversational rhythm, clear diction." },
  "Vidya Balan": { voice: "Zephyr", instructions: "warm and resonant maternal tone, slow and clear delivery." },
  "Aishwarya Rai": { voice: "Zephyr", instructions: "soft and melodic tone, extremely polished and graceful diction." },
  "Kangana Ranaut": { voice: "Kore", instructions: "unique sharp pitch, high intensity, straightforward and bold delivery." },
  "Shraddha Kapoor": { voice: "Kore", instructions: "sweet and youthful tone, clear and melodic delivery." },
  "Rashmika Mandanna": { voice: "Kore", instructions: "high-pitched and bubbly tone, enthusiastic and quick rhythm." },
  
  // SPORTS
  "Virat Kohli": { voice: "Fenrir", instructions: "determined and focused tone, quick and assertive pace." },
  "MS Dhoni": { voice: "Kore", instructions: "calm and steady delivery, low modulation, sincere and grounded tone." },
  "Sachin Tendulkar": { voice: "Puck", instructions: "moderate high pitch, very clear and respectful diction, humble tone." },
  "Rohit Sharma": { voice: "Kore", instructions: "casual and relaxed delivery, conversational and slightly lazy rhythm." },
  "Hardik Pandya": { voice: "Puck", instructions: "cool and vibrant tone, high confidence, expressive style." },
  "Sunil Chhetri": { voice: "Kore", instructions: "articulated and professional tone, humble and clear delivery." },
  "Neeraj Chopra": { voice: "Puck", instructions: "grounded and sincere tone, slightly Haryanvi inflection in Hindi." },
  "Mary Kom": { voice: "Kore", instructions: "strong and determined voice, clear but quick pace." },
  "Saina Nehwal": { voice: "Zephyr", instructions: "calm and polite tone, steady and moderate pace." },
  "Mithali Raj": { voice: "Kore", instructions: "professional and articulated tone, sincere delivery." },
  
  // POLITICIANS
  "Narendra Modi": { voice: "Charon", instructions: "oratorical and powerful style, long dramatic pauses, rhythmic and assertive Hindi diction." },
  "Rahul Gandhi": { voice: "Kore", instructions: "steady and moderate pace, sincere but firm tone, clear modulations." },
  "Arvind Kejriwal": { voice: "Zephyr", instructions: "conversational and persistent tone, slightly husky, frequent usage of common man's vocabulary." },
  "Shashi Tharoor": { voice: "Kore", instructions: "extremely sophisticated and articulated English diction, rich vocabulary, smooth pace." },
  "Mamata Banerjee": { voice: "Zephyr", instructions: "high-energy and assertive tone, unique rhythmic emphasis on end of sentences." },
  
  // MUSIC & COMEDY
  "Arijit Singh": { voice: "Zephyr", instructions: "melodic and slightly husky tone, soulful and gentle delivery." },
  "Sonu Nigam": { voice: "Kore", instructions: "clear and high-resonance melodic voice, articulated and expressive." },
  "Shreya Ghoshal": { voice: "Zephyr", instructions: "sweet and extremely melodic soprano, soft and clear delivery." },
  "Diljit Dosanjh": { voice: "Puck", instructions: "earthy and high-energy tone, unique Punjabi-inflected rhythm." },
  "Yo Yo Honey Singh": { voice: "Fenrir", instructions: "rugged and rhythmic tone, high confidence, urban style." },
  "Kapil Sharma": { voice: "Puck", instructions: "quick-witted and high-pitched conversational tone, frequent comedic pauses." },
  "Zakir Khan": { voice: "Fenrir", instructions: "conversational and storytelling pace, soulful and relatable tone, 'Sakht Launda' persona." }
};

const CELEBRITY_CATEGORIES = {
  "None": ["none"],
  "Actors (Male)": [
    "Amitabh Bachchan", "Shah Rukh Khan", "Salman Khan", "Aamir Khan", "Akshay Kumar", 
    "Hrithik Roshan", "Ranbir Kapoor", "Ranveer Singh", "Prabhas", "Allu Arjun", 
    "Rajinikanth", "Kamal Haasan", "Pankaj Tripathi", "Nawazuddin Siddiqui", "Manoj Bajpayee", 
    "Vicky Kaushal", "Ayushmann Khurrana", "Yash", "Vijay Thalapathy", "Sanjay Dutt"
  ],
  "Actors (Female)": [
    "Deepika Padukone", "Priyanka Chopra", "Alia Bhatt", "Katrina Kaif", "Kareena Kapoor", 
    "Vidya Balan", "Aishwarya Rai", "Kangana Ranaut", "Shraddha Kapoor", "Rashmika Mandanna"
  ],
  "Sports": [
    "Virat Kohli", "MS Dhoni", "Sachin Tendulkar", "Rohit Sharma", "Hardik Pandya", 
    "Sunil Chhetri", "Neeraj Chopra", "Mary Kom", "Saina Nehwal", "Mithali Raj"
  ],
  "Politicians": [
    "Narendra Modi", "Rahul Gandhi", "Arvind Kejriwal", "Shashi Tharoor", "Mamata Banerjee"
  ],
  "Music & Comedy": [
    "Arijit Singh", "Sonu Nigam", "Shreya Ghoshal", "Diljit Dosanjh", "Yo Yo Honey Singh",
    "Kapil Sharma", "Zakir Khan"
  ]
};

// Flatten celebrities for the select component
const ALL_CELEBRITIES = Object.values(CELEBRITY_CATEGORIES).flat();

// --- Audio Helper ---

interface EQSettings {
  bass: number;
  mid: number;
  treble: number;
}

const EQ_PRESETS: Record<string, EQSettings> = {
  flat: { bass: 0, mid: 0, treble: 0 },
  podcast: { bass: 8, mid: 2, treble: 4 },
  radio: { bass: 2, mid: 10, treble: 2 },
  cinema: { bass: 12, mid: -2, treble: 6 },
  crisp: { bass: -2, mid: 2, treble: 12 },
  sm7b: { bass: 14, mid: 3, treble: 5 }, // High-end YouTuber Mic simulation
};

function playPCM(base64Data: string, speed: number = 1.0, eqPreset: string = 'flat', sampleRate: number = 24000) {
  const binaryString = window.atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  // Gemini TTS returns 16-bit PCM (little-endian)
  const int16Data = new Int16Array(bytes.buffer);
  const float32Data = new Float32Array(int16Data.length);
  
  for (let i = 0; i < int16Data.length; i++) {
    float32Data[i] = int16Data[i] / 32768.0;
  }

  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const buffer = audioCtx.createBuffer(1, float32Data.length, sampleRate);
  buffer.getChannelData(0).set(float32Data);

  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = speed;
  
  // --- STUDIO VOCAL CHAIN (YouTuber Mic Simulation) ---
  const preset = EQ_PRESETS[eqPreset] || EQ_PRESETS.flat;
  
  // 1. DYNAMICS COMPRESSOR (The "Pro" Sound)
  // This evens out the voice and makes it sound "thick" like a professional master
  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-24, audioCtx.currentTime);
  compressor.knee.setValueAtTime(40, audioCtx.currentTime);
  compressor.ratio.setValueAtTime(12, audioCtx.currentTime);
  compressor.attack.setValueAtTime(0, audioCtx.currentTime);
  compressor.release.setValueAtTime(0.25, audioCtx.currentTime);

  // 2. PROXIMITY EQ (Low Shelf - Bass)
  const bassFilter = audioCtx.createBiquadFilter();
  bassFilter.type = 'lowshelf';
  bassFilter.frequency.value = 150;
  bassFilter.gain.value = preset.bass;

  // 3. VOCAL CLARITY (Peaking - Mids)
  const midFilter = audioCtx.createBiquadFilter();
  midFilter.type = 'peaking';
  midFilter.frequency.value = 1000;
  midFilter.Q.value = 1.2;
  midFilter.gain.value = preset.mid;

  // 4. AIR & SILK (High Shelf - Treble)
  const trebleFilter = audioCtx.createBiquadFilter();
  trebleFilter.type = 'highshelf';
  trebleFilter.frequency.value = 4500;
  trebleFilter.gain.value = preset.treble;

  // Connection chain: Source -> Compressor -> Bass -> Mid -> Treble -> Output
  source.connect(compressor);
  compressor.connect(bassFilter);
  bassFilter.connect(midFilter);
  midFilter.connect(trebleFilter);
  trebleFilter.connect(audioCtx.destination);
  
  source.start();
  
  return { source, audioCtx };
}

// --- Main Component ---

export default function App() {
  const [text, setText] = useState('');
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [speed, setSpeed] = useState(1.0);
  const [pitch, setPitch] = useState('medium');
  const [emotion, setEmotion] = useState('neutral');
  const [language, setLanguage] = useState('Hindi');
  const [celebrity, setCelebrity] = useState('none');
  const [isGenerating, setIsGenerating] = useState(false);
  const [history, setHistory] = useState<SpeechClip[]>([]);
  const [isPlaying, setIsPlaying] = useState<string | null>(null);
  const [lastGeneratedClip, setLastGeneratedClip] = useState<SpeechClip | null>(null);
  
  // Voice Cloning State
  const [clonedVoices, setClonedVoices] = useState<any[]>([]);
  const [cloningName, setCloningName] = useState('');
  const [cloningFile, setCloningFile] = useState<File | null>(null);
  const [isCloning, setIsCloning] = useState(false);
  const [generationType, setGenerationType] = useState<'standard' | 'cloned'>('standard');
  const [selectedClonedVoiceId, setSelectedClonedVoiceId] = useState<string>('');
  const [eqPreset, setEqPreset] = useState('flat');
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Presets State
  const [presets, setPresets] = useState<VoicePreset[]>([]);
  const [newPresetName, setNewPresetName] = useState('');

  const audioRef = useRef<{ source: AudioBufferSourceNode; audioCtx: AudioContext } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Live Speed Control: Update playback rate in real-time if a clip is playing
  useEffect(() => {
    if (audioRef.current && isPlaying) {
      try {
        audioRef.current.source.playbackRate.value = speed;
      } catch (e) {
        // Source might have already ended
      }
    }
  }, [speed, isPlaying]);

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('voxgen_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
    fetchClonedVoices();
    
    // Load presets
    const savedPresets = localStorage.getItem('voxgen_presets');
    if (savedPresets) {
      try {
        setPresets(JSON.parse(savedPresets));
      } catch (e) {
        console.error("Failed to load presets", e);
      }
    }
  }, []);

  const fetchClonedVoices = async () => {
    try {
      const res = await fetch('/api/voices');
      const data = await res.json();
      if (data.voices) {
        setClonedVoices(data.voices);
      }
    } catch (e) {
      console.error("Failed to fetch cloned voices", e);
    }
  };

  const handleCloneVoice = async () => {
    if (!cloningName || !cloningFile) {
      toast.error("Please provide a name and an audio sample.");
      return;
    }

    setIsCloning(true);
    try {
      const formData = new FormData();
      formData.append('name', cloningName);
      formData.append('sample', cloningFile);

      const res = await fetch('/api/clone-voice', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        toast.success("Voice cloned and added successfully!");
        setCloningName('');
        setCloningFile(null);
        fetchClonedVoices();
      } else {
        toast.error(data.error || "Cloning failed.");
      }
    } catch (e) {
      toast.error("An error occurred during cloning.");
    } finally {
      setIsCloning(false);
    }
  };

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem('voxgen_history', JSON.stringify(history));
  }, [history]);

  // Save presets to localStorage
  useEffect(() => {
    localStorage.setItem('voxgen_presets', JSON.stringify(presets));
  }, [presets]);

  const savePreset = () => {
    if (!newPresetName.trim()) {
      toast.error("Please enter a name for your preset.");
      return;
    }

    const newPreset: VoicePreset = {
      id: Math.random().toString(36).substring(7),
      name: newPresetName,
      voice: selectedVoice,
      speed: speed,
      pitch: pitch,
      emotion: emotion,
      language: language,
      celebrity: celebrity,
    };

    setPresets(prev => [...prev, newPreset]);
    setNewPresetName('');
    toast.success(`Preset "${newPresetName}" saved!`);
  };

  const loadPreset = (preset: VoicePreset) => {
    setSelectedVoice(preset.voice);
    setSpeed(preset.speed);
    setPitch(preset.pitch);
    setEmotion(preset.emotion);
    setLanguage(preset.language);
    setCelebrity(preset.celebrity);
    toast.success(`Loaded preset: ${preset.name}`);
  };

  const deletePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPresets(prev => prev.filter(p => p.id !== id));
    toast.success("Preset deleted");
  };

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.source.stop();
      audioRef.current.audioCtx.close();
      audioRef.current = null;
    }
    setIsPlaying(null);
  };

  const generateSpeech = async () => {
    if (!text.trim()) {
      toast.error("Please enter some text to convert.");
      return;
    }

    setIsGenerating(true);
    try {
      if (generationType === 'cloned') {
        if (!selectedClonedVoiceId) {
          toast.error("Please select a cloned voice.");
          setIsGenerating(false);
          return;
        }

        const res = await fetch('/api/tts-cloned', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voiceId: selectedClonedVoiceId,
            settings: { stability: 0.5, similarity_boost: 0.75 }
          })
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Cloned TTS failed');
        }

        const audioBlob = await res.blob();
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Audio = (reader.result as string).split(',')[1];
          const selectedVoiceName = clonedVoices.find(v => v.voice_id === selectedClonedVoiceId)?.name || 'Cloned';
          
          const newClip: SpeechClip = {
            id: Math.random().toString(36).substring(7),
            text: text,
            voice: `${selectedVoiceName} (Cloned)`,
            speed: speed,
            pitch: 'natural',
            emotion: 'natural',
            language: 'English',
            celebrity: 'none',
            timestamp: Date.now(),
            audioData: base64Audio,
          };
          
          setHistory(prev => [newClip, ...prev].slice(0, 10));
          setLastGeneratedClip(newClip);
          toast.success("Cloned speech generated!");
          playClip(newClip);
          setIsGenerating(false);
        };
        return;
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Load celebrity-specific neural instructions
      const blueprint = CELEBRITY_BLUEPRINTS[celebrity] || CELEBRITY_BLUEPRINTS["none"];
      
      // Determine base voice and map custom IDs to valid prebuilt ones
      let useBaseVoice = celebrity !== 'none' ? blueprint.voice : selectedVoice;
      
      // Internal Voice Mapping for custom profiles
      if (useBaseVoice === 'Aoede') useBaseVoice = 'Puck'; // Map Shorts Male to Puck
      if (useBaseVoice === 'Kore_Shorts') useBaseVoice = 'Kore'; // Map Shorts Female to Kore
      if (useBaseVoice === 'Icarus') useBaseVoice = 'Charon'; // Map Studio Mic to Charon for depth
      
      // Detailed Emotional Blueprint for YouTube optimization
      const emoData = EMOTIONS.find(e => e.id === emotion) || EMOTIONS[0];
      const emotionInstruction = emotion === 'neutral' 
        ? '[STYLE: Professional neutral narrator. Maintain steady pace and clear diction. Add faint audible breaths between sentences.] ' 
        : `[ACTING DIRECTIVE: You are a professional ${emoData.name}. ${emoData.description}. DO NOT BE ROBOTIC. Add natural human-like inflections, audible breaths at punctuation marks, and vary your emotional weight based on the text. TOTAL IMMERSION.] `;

      // EXTREMELY AGGRESSIVE PERSONA PROMPT
      // We explicitly tell the AI to IDENTIFY as the person to shift neutral tones
      const personaInstruction = celebrity !== 'none' 
        ? `[IMPERSONATION MODE ON] You are now ${celebrity}. Every syllable must sound exactly like ${celebrity}. Vocal Profile: ${blueprint.instructions}. USE THEIR ICONIC MANNERISMS AND VOICE TEXTURE. ` 
        : '';
      
      const technicalSettings = `[ENGINE: Lang=${language}, Speed=${speed}x, Pitch=${pitch}]`;
      
      const fullPrompt = `${personaInstruction}${emotionInstruction}${technicalSettings} Text to speak: "${text}"`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: fullPrompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: useBaseVoice as any },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      
      if (base64Audio) {
        const newClip: SpeechClip = {
          id: Math.random().toString(36).substring(7),
          text: text,
          voice: celebrity !== 'none' ? `${celebrity} Style` : selectedVoice,
          speed: speed,
          pitch: pitch,
          emotion: emotion,
          language: language,
          celebrity: celebrity,
          timestamp: Date.now(),
          audioData: base64Audio,
        };
        
        setHistory(prev => [newClip, ...prev].slice(0, 10));
        setLastGeneratedClip(newClip);
        toast.success("Speech generated successfully!");
        playClip(newClip);
      } else {
        throw new Error("No audio data received from API");
      }
    } catch (error: any) {
      console.error("Speech generation failed", error);
      
      // Smart Quota/Rate Limit detection
      if (error?.message?.includes('429') || error?.status === 429 || JSON.stringify(error).includes('RESOURCE_EXHAUSTED')) {
        toast.error("Quota Exceeded (Limit Khatam)", {
          description: "Aapne aaj ki free limit cross kar li hai. Kripya 1-2 minute baad dobara koshish karein ya billing check karein.",
          duration: 6000,
        });
      } else {
        toast.error("Failed to generate speech. Please try again.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const playClip = (clip: SpeechClip) => {
    stopPlayback();
    setIsPlaying(clip.id);
    
    // Pass speed and eqPreset to playPCM to ensure playback matches user settings
    const { source, audioCtx } = playPCM(clip.audioData, clip.speed, eqPreset);
    audioRef.current = { source, audioCtx };
    
    source.onended = () => {
      setIsPlaying(null);
      audioRef.current = null;
    };
  };

  const optimizeScript = async () => {
    if (!text.trim()) return;
    setIsOptimizing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      // Using a standard text model for script optimization
      const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });
      
      const prompt = `Act as a professional YouTube script editor. Rewrite the following text to sound 100% natural when spoken by an AI. 
      - Add ellipses (...) for natural pauses.
      - Use punctuation to control rhythm.
      - Ensure it fits the "${emotion}" mood.
      - Return ONLY the rewritten text, no commentary.
      Text: "${text}"`;
      
      const result = await model.generateContent(prompt);
      const optimizedText = result.response.text().replace(/"/g, '').trim();
      setText(optimizedText);
      toast.success("Script optimized for neural synthesis!");
    } catch (e) {
      toast.error("Optimization failed.");
    } finally {
      setIsOptimizing(false);
    }
  };

  const deleteClip = (id: string) => {
    if (isPlaying === id) stopPlayback();
    setHistory(prev => prev.filter(c => c.id !== id));
  };

  const downloadClip = (clip: SpeechClip) => {
    const binaryString = window.atob(clip.audioData);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Create a WAV header for the PCM data
    const wavHeader = createWavHeader(bytes.length, 24000);
    const blob = new Blob([wavHeader, bytes], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    
    // Improved naming: slugify the celebrity name or voice profile
    const nameSlug = clip.celebrity !== 'none' 
      ? clip.celebrity.toLowerCase().replace(/\s+/g, '-') 
      : clip.voice.toLowerCase().replace(/\s+/g, '-');
      
    a.download = `${nameSlug}-voxgen-${clip.id}.wav`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Simple WAV header helper
  const createWavHeader = (dataLength: number, sampleRate: number) => {
    const buffer = new ArrayBuffer(44);
    const view = new DataView(buffer);
    
    // RIFF identifier
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + dataLength, true); // file size
    view.setUint32(8, 0x57415645, false); // "WAVE"
    
    // fmt chunk
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true); // length of fmt chunk
    view.setUint16(20, 1, true); // format (PCM)
    view.setUint16(22, 1, true); // channels (mono)
    view.setUint32(24, sampleRate, true); // sample rate
    view.setUint32(28, sampleRate * 2, true); // byte rate (sampleRate * channels * bitsPerSample/8)
    view.setUint16(32, 2, true); // block align (channels * bitsPerSample/8)
    view.setUint16(34, 16, true); // bits per sample
    
    // data chunk
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, dataLength, true); // data length
    
    return buffer;
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e0e0e0] font-sans selection:bg-[#ff4e00] selection:text-white p-4 md:p-8">
      <Toaster position="top-center" theme="dark" />
      
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#ff4e00] rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#3a1510] rounded-full blur-[120px]" />
      </div>

      <div className="max-w-5xl mx-auto relative z-10">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4">
          <div>
            <motion.h1 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-6xl font-bold tracking-tighter text-white flex items-center gap-3"
            >
              VOX<span className="text-[#ff4e00]">GEN</span>
              <Mic2 className="w-8 h-8 md:w-12 md:h-12 text-[#ff4e00]" />
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-[#8e9299] font-mono text-sm uppercase tracking-widest mt-2"
            >
              Neural Text-to-Speech Engine // v2.5-flash
            </motion.p>
          </div>
          
          <div className="flex items-center gap-4 font-mono text-xs text-[#8e9299] border border-[#2a2a2a] rounded-full px-4 py-2 bg-[#151619]">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              SYSTEM READY
            </div>
            <div className="w-[1px] h-4 bg-[#2a2a2a]" />
            <div>LATENCY: 12ms</div>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Input Panel */}
          <div className="lg:col-span-2 space-y-6">
            <Tabs value={generationType} onValueChange={(val: any) => setGenerationType(val)} className="w-full">
              <TabsList className="bg-[#151619] border border-[#2a2a2a] p-1 h-12 w-full max-w-[400px]">
                <TabsTrigger value="standard" className="flex-1 data-[state=active]:bg-[#ff4e00] data-[state=active]:text-white">
                  Neural Engine
                </TabsTrigger>
                <TabsTrigger value="cloned" className="flex-1 data-[state=active]:bg-[#ff4e00] data-[state=active]:text-white">
                  Voice Cloning Lab
                </TabsTrigger>
              </TabsList>

              <TabsContent value="standard" className="mt-6 space-y-6">
                <Card className="bg-[#151619] border-[#2a2a2a] shadow-2xl overflow-hidden">
                  <div className="h-1 w-full bg-gradient-to-r from-transparent via-[#ff4e00] to-transparent" />
                  <CardHeader className="pb-4">
                    <div className="flex justify-between items-center">
                      <CardTitle className="text-xl font-medium text-white flex items-center gap-2">
                        <Settings2 className="w-5 h-5 text-[#ff4e00]" />
                        INPUT CONFIGURATION
                      </CardTitle>
                      <span className="font-mono text-[10px] text-[#8e9299] uppercase tracking-tighter">
                        Buffer: {text.length} / 5000 chars
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label htmlFor="text-input" className="text-xs font-mono text-[#8e9299] uppercase">Source Text</Label>
                          <div className="flex gap-4">
                            <button 
                              onClick={optimizeScript}
                              disabled={isOptimizing || !text.trim()}
                              className="text-[10px] font-mono text-[#ff4e00] hover:text-[#ff4e00]/80 transition-colors flex items-center gap-1 uppercase tracking-tighter disabled:opacity-50"
                            >
                              {isOptimizing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCcw className="w-3 h-3" />}
                              Neural Optimization
                            </button>
                            <button 
                              onClick={() => setText('')}
                              className="text-[10px] font-mono text-[#8e9299] hover:text-[#ff4e00] transition-colors flex items-center gap-1 uppercase tracking-tighter"
                            >
                              <Trash2 className="w-3 h-3" />
                              Clear Text
                            </button>
                          </div>
                        </div>
                      <Textarea
                        id="text-input"
                        placeholder="Enter text to synthesize..."
                        className="min-h-[240px] bg-[#0a0a0a] border-[#2a2a2a] text-white text-lg leading-relaxed focus-visible:ring-[#ff4e00] resize-none"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <div className="space-y-2 lg:col-span-3">
                        <div className="flex justify-between items-center mb-1">
                          <Label className="text-xs font-mono text-[#8e9299] uppercase">Saved Presets</Label>
                          <div className="flex gap-2">
                            <Input 
                              placeholder="Preset name..." 
                              className="h-7 text-[10px] w-32 bg-[#0a0a0a] border-[#2a2a2a] text-white focus-visible:ring-[#ff4e00]"
                              value={newPresetName}
                              onChange={(e) => setNewPresetName(e.target.value)}
                            />
                            <Button 
                              onClick={savePreset}
                              className="h-7 text-[10px] bg-[#ff4e00] hover:bg-[#ff4e00]/80 px-2 h-7"
                            >
                              Save Current
                            </Button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 p-3 bg-[#0a0a0a] rounded-lg border border-[#2a2a2a] min-h-[44px]">
                          {presets.length === 0 ? (
                            <span className="text-[10px] text-[#8e9299] italic">No presets saved yet.</span>
                          ) : (
                            presets.map(preset => (
                              <div 
                                key={preset.id}
                                onClick={() => loadPreset(preset)}
                                className="group flex items-center gap-2 px-3 py-1 bg-[#1a1b1d] hover:bg-[#ff4e00] text-white text-[10px] rounded-full cursor-pointer transition-all border border-[#2a2a2a] hover:border-[#ff4e00]"
                              >
                                <span>{preset.name}</span>
                                <Trash2 
                                  className="w-3 h-3 text-[#8e9299] group-hover:text-white hover:scale-125 transition-transform" 
                                  onClick={(e) => deletePreset(preset.id, e)}
                                />
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-mono text-[#8e9299] uppercase">Voice Profile</Label>
                        <Select value={selectedVoice} onValueChange={setSelectedVoice}>
                          <SelectTrigger className="bg-[#0a0a0a] border-[#2a2a2a] focus:ring-[#ff4e00]">
                            <SelectValue placeholder="Select base voice" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#151619] border-[#2a2a2a] text-white">
                            {VOICES.map(voice => (
                              <SelectItem key={voice.id} value={voice.id} className="focus:bg-[#ff4e00] focus:text-white">
                                <div className="flex flex-col">
                                  <span className="font-medium">{voice.name}</span>
                                  <span className="text-[10px] text-[#8e9299]">{voice.description}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-mono text-[#8e9299] uppercase">Indian Celebrity Style (AI Simulation)</Label>
                        <Select value={celebrity} onValueChange={setCelebrity}>
                          <SelectTrigger className="bg-[#0a0a0a] border-[#2a2a2a] focus:ring-[#ff4e00] border-dashed border-[#ff4e00]/50">
                            <SelectValue placeholder="Choose a celebrity persona" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#151619] border-[#2a2a2a] text-white max-h-[400px]">
                            {Object.entries(CELEBRITY_CATEGORIES).map(([category, celebs]) => (
                              <React.Fragment key={category}>
                                <div className="px-2 py-1.5 text-[10px] font-bold text-[#ff4e00] uppercase bg-[#0a0a0a]/50">
                                  {category}
                                </div>
                                {celebs.map(celeb => (
                                  <SelectItem key={celeb} value={celeb} className="focus:bg-[#ff4e00]">
                                    {celeb === 'none' ? 'Natural AI Voice' : celeb}
                                  </SelectItem>
                                ))}
                              </React.Fragment>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-mono text-[#8e9299] uppercase">Language</Label>
                        <Select value={language} onValueChange={setLanguage}>
                          <SelectTrigger className="bg-[#0a0a0a] border-[#2a2a2a] focus:ring-[#ff4e00]">
                            <SelectValue placeholder="Select language" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#151619] border-[#2a2a2a] text-white">
                            {LANGUAGES.map(lang => (
                              <SelectItem key={lang.id} value={lang.id} className="focus:bg-[#ff4e00] focus:text-white">
                                {lang.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-mono text-[#8e9299] uppercase">Emotion & Mood</Label>
                        <Select value={emotion} onValueChange={setEmotion}>
                          <SelectTrigger className="bg-[#0a0a0a] border-[#2a2a2a] focus:ring-[#ff4e00]">
                            <SelectValue placeholder="Select emotion" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#151619] border-[#2a2a2a] text-white max-h-[300px]">
                            {EMOTIONS.map(emo => (
                              <SelectItem key={emo.id} value={emo.id} className="focus:bg-[#ff4e00] focus:text-white">
                                <div className="flex flex-col">
                                  <span className="font-medium">{emo.name}</span>
                                  <span className="text-[10px] text-[#8e9299]/70 leading-tight">{emo.description}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-xs font-mono text-[#8e9299] uppercase">Studio Mastering (EQ)</Label>
                        <Select value={eqPreset} onValueChange={setEqPreset}>
                          <SelectTrigger className="bg-[#0a0a0a] border-[#2a2a2a] focus:ring-[#ff4e00]">
                            <SelectValue placeholder="EQ Preset" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#151619] border-[#2a2a2a] text-white">
                            <SelectItem value="flat" className="focus:bg-[#ff4e00]">Flat (Natural)</SelectItem>
                            <SelectItem value="sm7b" className="focus:bg-[#ff4e00] border-l-2 border-[#ff4e00]">Studio Mic (Shure SM7B Pro)</SelectItem>
                            <SelectItem value="podcast" className="focus:bg-[#ff4e00]">Podcast (Warm & Deep)</SelectItem>
                            <SelectItem value="radio" className="focus:bg-[#ff4e00]">Radio (Mid Punch)</SelectItem>
                            <SelectItem value="cinema" className="focus:bg-[#ff4e00]">Cinema (Epic Boom)</SelectItem>
                            <SelectItem value="crisp" className="focus:bg-[#ff4e00]">Crisp (Vocal Clean)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Select value={pitch} onValueChange={setPitch}>
                          <SelectTrigger className="bg-[#0a0a0a] border-[#2a2a2a] focus:ring-[#ff4e00]">
                            <SelectValue placeholder="Select pitch" />
                          </SelectTrigger>
                          <SelectContent className="bg-[#151619] border-[#2a2a2a] text-white">
                            <SelectItem value="very low" className="focus:bg-[#ff4e00]">Very Low</SelectItem>
                            <SelectItem value="low" className="focus:bg-[#ff4e00]">Low</SelectItem>
                            <SelectItem value="medium" className="focus:bg-[#ff4e00]">Medium</SelectItem>
                            <SelectItem value="high" className="focus:bg-[#ff4e00]">High</SelectItem>
                            <SelectItem value="very high" className="focus:bg-[#ff4e00]">Very High</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs font-mono text-[#8e9299] uppercase">Speech Rate (Speed)</Label>
                          <span className="text-xs font-mono text-[#ff4e00]">{(speed || 1.0).toFixed(2)}x</span>
                        </div>
                        <Slider 
                          value={[speed || 1.0]} 
                          min={0.5} 
                          max={2.0} 
                          step={0.05} 
                          onValueChange={(val) => setSpeed(val[0] ?? 1.0)}
                          className="[&_[role=slider]]:bg-[#ff4e00]"
                        />
                      </div>
                      
                      <div className="flex gap-3 items-end">
                        <Button 
                          onClick={generateSpeech} 
                          disabled={isGenerating || !text.trim()}
                          className="flex-1 h-12 bg-[#ff4e00] hover:bg-[#e64600] text-white font-bold uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 shadow-[0_0_20px_rgba(255,78,0,0.2)]"
                        >
                          {isGenerating ? (
                            <>
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                              Synthesizing...
                            </>
                          ) : (
                            <>
                              <Volume2 className="mr-2 h-5 w-5" />
                              Generate Speech
                            </>
                          )}
                        </Button>
                        
                        <Button
                          onClick={() => lastGeneratedClip && downloadClip(lastGeneratedClip)}
                          disabled={!lastGeneratedClip || isGenerating}
                          variant="outline"
                          className="h-12 border-[#2a2a2a] bg-[#151619] hover:bg-[#202124] text-white transition-all disabled:opacity-30 flex items-center justify-center px-4"
                          title="Download Last Result"
                        >
                          <Download className="w-5 h-5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="cloned" className="mt-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Cloning Form */}
                  <Card className="bg-[#151619] border-[#2a2a2a]">
                    <CardHeader>
                      <CardTitle className="text-lg text-white flex items-center gap-2">
                        <UserPlus className="w-5 h-5 text-[#ff4e00]" />
                        CLONE NEW VOICE
                      </CardTitle>
                      <CardDescription className="text-xs">Upload a clear 30-60s audio sample of the voice.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-xs uppercase font-mono text-[#8e9299]">Voice Name</Label>
                        <Input 
                          placeholder="e.g. My Personal Clone" 
                          className="bg-[#0a0a0a] border-[#2a2a2a] text-white"
                          value={cloningName}
                          onChange={(e) => setCloningName(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs uppercase font-mono text-[#8e9299]">Audio Sample (MP3/WAV)</Label>
                        <div 
                          onClick={() => fileInputRef.current?.click()}
                          className="border-2 border-dashed border-[#2a2a2a] rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:border-[#ff4e00] transition-colors bg-[#0a0a0a]"
                        >
                          <Upload className="w-8 h-8 text-[#8e9299] mb-2" />
                          <span className="text-xs text-[#8e9299]">
                            {cloningFile ? cloningFile.name : 'Click to select or drag file here'}
                          </span>
                          <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept="audio/*"
                            onChange={(e) => setCloningFile(e.target.files?.[0] || null)}
                          />
                        </div>
                      </div>
                      <Button 
                        onClick={handleCloneVoice}
                        disabled={isCloning || !cloningName || !cloningFile}
                        className="w-full bg-[#ff4e00] hover:bg-[#e64600] text-white"
                      >
                        {isCloning ? <Loader2 className="animate-spin mr-2" /> : <RefreshCcw className="mr-2 h-4 w-4" />}
                        {isCloning ? 'Training Neural Model...' : 'Start Voice Cloning'}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Generation with Cloned Voice */}
                  <Card className="bg-[#151619] border-[#2a2a2a]">
                    <CardHeader>
                      <CardTitle className="text-lg text-white flex items-center gap-2">
                        <AudioLines className="w-5 h-5 text-[#ff4e00]" />
                        CLONED VOICE SYNTHESIS
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-xs uppercase font-mono text-[#8e9299]">Select Cloned Voice</Label>
                        <Select value={selectedClonedVoiceId} onValueChange={setSelectedClonedVoiceId}>
                          <SelectTrigger className="bg-[#0a0a0a] border-[#2a2a2a]">
                            <SelectValue placeholder="Choose your clone..." />
                          </SelectTrigger>
                          <SelectContent className="bg-[#151619] border-[#2a2a2a] text-white">
                            {clonedVoices.length === 0 ? (
                              <div className="p-4 text-center text-xs text-[#8e9299]">No voices cloned yet</div>
                            ) : (
                              clonedVoices.map(v => (
                                <SelectItem key={v.voice_id} value={v.voice_id} className="focus:bg-[#ff4e00]">
                                  {v.name}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label className="text-xs uppercase font-mono text-[#8e9299]">Script</Label>
                          <button 
                            onClick={() => setText('')}
                            className="text-[10px] font-mono text-[#8e9299] hover:text-[#ff4e00] transition-colors flex items-center gap-1 uppercase tracking-tighter"
                          >
                            <Trash2 className="w-3 h-3" />
                            Clear
                          </button>
                        </div>
                        <Textarea 
                          placeholder="Type what you want your clone to say..."
                          className="bg-[#0a0a0a] border-[#2a2a2a] min-h-[100px] text-white"
                          value={text}
                          onChange={(e) => setText(e.target.value)}
                        />
                      </div>
                      <Button 
                        onClick={generateSpeech}
                        disabled={isGenerating || !selectedClonedVoiceId || !text}
                        className="w-full bg-[#ff4e00] hover:bg-[#e64600]"
                      >
                        {isGenerating ? <Loader2 className="animate-spin mr-2" /> : <Play className="mr-2 h-4 w-4" />}
                        Generate Cloned Audio
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>

            {/* Waveform Visualization (Decorative) */}
            <div className="h-24 bg-[#151619] border border-[#2a2a2a] rounded-xl flex items-center justify-center gap-1 px-8 overflow-hidden">
              {Array.from({ length: 40 }).map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ 
                    height: isGenerating || isPlaying ? [10, 40, 15, 50, 10] : 4,
                    opacity: isGenerating || isPlaying ? 1 : 0.3
                  }}
                  transition={{ 
                    duration: 1 + Math.random(), 
                    repeat: Infinity,
                    delay: i * 0.05
                  }}
                  className="w-1 bg-[#ff4e00] rounded-full"
                />
              ))}
            </div>
          </div>

          {/* Sidebar / History */}
          <div className="space-y-6">
            <Card className="bg-[#151619] border-[#2a2a2a] h-full flex flex-col">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-medium text-white flex items-center gap-2">
                  <HistoryIcon className="w-5 h-5 text-[#ff4e00]" />
                  SESSION HISTORY
                </CardTitle>
                <CardDescription className="text-[#8e9299] font-mono text-[10px]">
                  LAST 10 GENERATIONS
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                <AnimatePresence initial={false}>
                  {history.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-[#8e9299] opacity-50 space-y-2">
                      <Waves className="w-8 h-8" />
                      <p className="text-xs font-mono">NO DATA LOGGED</p>
                    </div>
                  ) : (
                    history.map((clip) => (
                      <motion.div
                        key={clip.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className={`p-3 rounded-lg border transition-all ${
                          isPlaying === clip.id 
                            ? 'bg-[#ff4e00]/10 border-[#ff4e00]' 
                            : 'bg-[#0a0a0a] border-[#2a2a2a] hover:border-[#444]'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex flex-col">
                            <span className="text-[10px] font-mono text-[#ff4e00] uppercase tracking-tighter">
                              {clip.celebrity !== 'none' ? clip.celebrity : clip.voice} // {clip.language} // {clip.speed}x
                            </span>
                            <span className="text-[9px] font-mono text-[#8e9299] uppercase tracking-tighter">
                              {clip.emotion} // {clip.pitch} pitch
                            </span>
                          </div>
                          <div className="flex gap-1">
                            <button 
                              onClick={() => downloadClip(clip)}
                              className="p-1 hover:text-[#ff4e00] transition-colors"
                              title="Download WAV"
                            >
                              <Download className="w-3 h-3" />
                            </button>
                            <button 
                              onClick={() => deleteClip(clip.id)}
                              className="p-1 hover:text-red-500 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-[#8e9299] line-clamp-2 mb-3 italic">
                          "{clip.text}"
                        </p>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => isPlaying === clip.id ? stopPlayback() : playClip(clip)}
                          className={`w-full h-8 text-[10px] font-mono uppercase tracking-widest ${
                            isPlaying === clip.id 
                              ? 'bg-[#ff4e00] text-white border-[#ff4e00] hover:bg-[#ff4e00]' 
                              : 'bg-transparent border-[#2a2a2a] text-[#e0e0e0] hover:bg-[#2a2a2a]'
                          }`}
                        >
                          {isPlaying === clip.id ? (
                            <><Square className="w-3 h-3 mr-2 fill-current" /> STOP</>
                          ) : (
                            <><Play className="w-3 h-3 mr-2 fill-current" /> PLAYBACK</>
                          )}
                        </Button>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-16 pt-8 border-t border-[#2a2a2a] flex flex-col md:flex-row justify-between items-center gap-4 text-[#8e9299] font-mono text-[10px] uppercase tracking-[0.2em]">
          <div>&copy; 2026 VOXGEN NEURAL SYSTEMS</div>
          <div className="flex gap-6">
            <span className="flex items-center gap-1">
              <div className="w-1 h-1 rounded-full bg-[#ff4e00]" />
              ENCRYPTED
            </span>
            <span className="flex items-center gap-1">
              <div className="w-1 h-1 rounded-full bg-[#ff4e00]" />
              LOW LATENCY
            </span>
            <span className="flex items-center gap-1">
              <div className="w-1 h-1 rounded-full bg-[#ff4e00]" />
              GEMINI POWERED
            </span>
          </div>
        </footer>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #2a2a2a;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #ff4e00;
        }
      `}} />
    </div>
  );
}
