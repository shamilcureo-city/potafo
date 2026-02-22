/**
 * Google Cloud Speech-to-Text integration for Malayalam
 *
 * Handles both batch and streaming STT for phone conversations.
 * Audio from Exotel (MULAW 8kHz) is transcribed to text via Google Cloud.
 */

import { SpeechClient } from "@google-cloud/speech";
import { EventEmitter } from "events";

interface STTConfig {
  languageCode: string;
  alternativeLanguageCodes: string[];
  sampleRateHertz: number;
  encoding: number; // google.cloud.speech.v1.RecognitionConfig.AudioEncoding.MULAW = 7
  model: string;
}

const MALAYALAM_CONFIG: STTConfig = {
  languageCode: "ml-IN",
  alternativeLanguageCodes: ["en-IN"], // Handle Malayalam-English code-switching
  sampleRateHertz: 8000, // Phone audio is 8kHz
  encoding: 7, // MULAW encoding (Exotel format)
  model: "latest_long",
};

let client: SpeechClient | null = null;

function getClient(): SpeechClient {
  if (!client) {
    client = new SpeechClient();
  }
  return client;
}

/**
 * Transcribe a complete audio buffer (batch mode).
 * Used for post-call transcription or short utterances.
 */
export async function transcribeAudio(audioBuffer: Buffer): Promise<{
  text: string;
  confidence: number;
}> {
  if (audioBuffer.length === 0) {
    return { text: "", confidence: 0 };
  }

  const speechClient = getClient();

  const request = {
    audio: { content: audioBuffer.toString("base64") },
    config: {
      encoding: MALAYALAM_CONFIG.encoding,
      sampleRateHertz: MALAYALAM_CONFIG.sampleRateHertz,
      languageCode: MALAYALAM_CONFIG.languageCode,
      alternativeLanguageCodes: MALAYALAM_CONFIG.alternativeLanguageCodes,
      model: MALAYALAM_CONFIG.model,
      enableAutomaticPunctuation: true,
      enableWordTimeOffsets: false,
    },
  };

  const [response] = await speechClient.recognize(request);
  const result = response.results?.[0]?.alternatives?.[0];

  if (!result) {
    return { text: "", confidence: 0 };
  }

  return {
    text: result.transcript ?? "",
    confidence: result.confidence ?? 0,
  };
}

/**
 * Streaming STT session for real-time phone audio.
 * Returns an EventEmitter-based interface that accepts audio chunks
 * and emits transcription results as they arrive.
 */
export interface StreamingSTTSession {
  /** Write audio chunks to the stream */
  write(chunk: Buffer): void;
  /** Register callback for transcription results */
  onResult(
    callback: (text: string, confidence: number, isFinal: boolean) => void
  ): void;
  /** Register callback for errors */
  onError(callback: (error: Error) => void): void;
  /** End the streaming session */
  end(): void;
}

export function createStreamingSession(): StreamingSTTSession {
  const speechClient = getClient();
  const emitter = new EventEmitter();

  const streamingConfig = {
    config: {
      encoding: MALAYALAM_CONFIG.encoding,
      sampleRateHertz: MALAYALAM_CONFIG.sampleRateHertz,
      languageCode: MALAYALAM_CONFIG.languageCode,
      alternativeLanguageCodes: MALAYALAM_CONFIG.alternativeLanguageCodes,
      model: MALAYALAM_CONFIG.model,
      enableAutomaticPunctuation: true,
    },
    interimResults: true, // Get partial results for faster UX
    singleUtterance: true, // Stop after one utterance (customer's turn)
  };

  const recognizeStream = speechClient.streamingRecognize(streamingConfig);

  recognizeStream.on("data", (data: any) => {
    const result = data.results?.[0];
    if (!result) return;

    const alternative = result.alternatives?.[0];
    if (!alternative) return;

    emitter.emit(
      "result",
      alternative.transcript ?? "",
      alternative.confidence ?? 0,
      result.isFinal ?? false
    );
  });

  recognizeStream.on("error", (err: Error) => {
    emitter.emit("error", err);
  });

  recognizeStream.on("end", () => {
    emitter.emit("end");
  });

  return {
    write(chunk: Buffer) {
      if (!recognizeStream.destroyed) {
        recognizeStream.write({ audioContent: chunk });
      }
    },
    onResult(
      callback: (text: string, confidence: number, isFinal: boolean) => void
    ) {
      emitter.on("result", callback);
    },
    onError(callback: (error: Error) => void) {
      emitter.on("error", callback);
    },
    end() {
      if (!recognizeStream.destroyed) {
        recognizeStream.end();
      }
    },
  };
}

export { MALAYALAM_CONFIG };
