/**
 * Google Cloud Text-to-Speech integration for Malayalam
 *
 * Converts AI response text to natural-sounding Malayalam audio
 * using Google's WaveNet voices for phone playback via Exotel.
 */

import { TextToSpeechClient } from "@google-cloud/text-to-speech";

interface TTSConfig {
  languageCode: string;
  voiceName: string;
  audioEncoding: number; // MULAW = 3
  sampleRateHertz: number;
}

const MALAYALAM_TTS_CONFIG: TTSConfig = {
  languageCode: "ml-IN",
  voiceName: "ml-IN-Wavenet-A", // Female WaveNet voice
  audioEncoding: 3, // MULAW encoding — match Exotel's expected format
  sampleRateHertz: 8000,
};

let client: TextToSpeechClient | null = null;

function getClient(): TextToSpeechClient {
  if (!client) {
    client = new TextToSpeechClient();
  }
  return client;
}

/**
 * Convert text to Malayalam speech audio.
 * Returns MULAW 8kHz audio buffer ready for Exotel playback.
 */
export async function synthesizeSpeech(text: string): Promise<Buffer> {
  if (!text) {
    return Buffer.alloc(0);
  }

  const ttsClient = getClient();

  const [response] = await ttsClient.synthesizeSpeech({
    input: { text },
    voice: {
      languageCode: MALAYALAM_TTS_CONFIG.languageCode,
      name: MALAYALAM_TTS_CONFIG.voiceName,
    },
    audioConfig: {
      audioEncoding: MALAYALAM_TTS_CONFIG.audioEncoding,
      sampleRateHertz: MALAYALAM_TTS_CONFIG.sampleRateHertz,
      speakingRate: 0.95, // Slightly slower for phone clarity
      pitch: 0,
    },
  });

  if (!response.audioContent) {
    return Buffer.alloc(0);
  }

  // audioContent can be Uint8Array or string
  if (typeof response.audioContent === "string") {
    return Buffer.from(response.audioContent, "base64");
  }
  return Buffer.from(response.audioContent);
}

/**
 * Synthesize with SSML for more control over pronunciation.
 * Useful for reading back order numbers, prices, etc.
 */
export async function synthesizeSpeechSSML(ssml: string): Promise<Buffer> {
  if (!ssml) {
    return Buffer.alloc(0);
  }

  const ttsClient = getClient();

  const [response] = await ttsClient.synthesizeSpeech({
    input: { ssml },
    voice: {
      languageCode: MALAYALAM_TTS_CONFIG.languageCode,
      name: MALAYALAM_TTS_CONFIG.voiceName,
    },
    audioConfig: {
      audioEncoding: MALAYALAM_TTS_CONFIG.audioEncoding,
      sampleRateHertz: MALAYALAM_TTS_CONFIG.sampleRateHertz,
      speakingRate: 0.95,
      pitch: 0,
    },
  });

  if (!response.audioContent) {
    return Buffer.alloc(0);
  }

  if (typeof response.audioContent === "string") {
    return Buffer.from(response.audioContent, "base64");
  }
  return Buffer.from(response.audioContent);
}

export { MALAYALAM_TTS_CONFIG };
