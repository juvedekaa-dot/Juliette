import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";

/**
 * Service to handle Live API connection for Juliette's Voice Agent
 * Optimized for reliability and performance in AI Studio environment.
 */
export class LiveVoiceService {
  private ai: GoogleGenAI | null = null;
  private session: any = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private nextStartTime = 0;
  private isInterrupted = false;

  async connect(callbacks: {
    onOpen?: () => void;
    onClose?: () => void;
    onError?: (error: any) => void;
    onMessage?: (message: LiveServerMessage) => void;
  }) {
    // Create a fresh instance right before connecting as per guidelines
    const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("No API Key found. Please ensure an API key is set in the Secrets panel or selected via the setup dialog.");
    }
    
    this.ai = new GoogleGenAI({ apiKey });

    const systemInstruction = `You are a professional voice agent for Juliette Vandekerckhove. 
You speak English, French, and Dutch fluently. Your tone is professional, helpful, and sophisticated.

Juliette's Background:
- Education: ESMOD Paris (Fashion Business), Collarts Melbourne (Fashion Marketing).
- Experience: Smets Store Brussels, Shuting Qiu (PWF), Polo Ralph Lauren.
- Skills: Digital marketing, brand storytelling, styling, CLO 3D, Adobe Creative Suite.
- Languages: French (Native), Dutch (Native), English (C1), German (A2), Spanish (A1).
- Projects: Art Gallery "Daddymouche", Gucci x Roland Garros collaboration.
- Interests: Art, sustainable fashion, travelling, sports.

Start the conversation by saying exactly: "Hello, what would you like to know about Juliette?"
Respond in the language the user uses (English, French, or Dutch).`;

    try {
      this.session = await this.ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } },
          },
          systemInstruction,
        },
        callbacks: {
          onopen: () => {
            console.log("Live API: Connection opened");
            this.startAudioCapture().catch(err => {
              console.error("Live API: Failed to start audio capture", err);
              callbacks.onError?.(err);
            });
            callbacks.onOpen?.();
          },
          onclose: () => {
            console.log("Live API: Connection closed");
            this.stopAudioCapture();
            callbacks.onClose?.();
          },
          onerror: (error) => {
            console.error("Live API: Error", error);
            callbacks.onError?.(error);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle audio output
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  this.playAudioChunk(part.inlineData.data);
                }
              }
            }
            
            // Handle interruption
            if (message.serverContent?.interrupted) {
              console.log("Live API: Interrupted");
              this.isInterrupted = true;
              this.nextStartTime = 0;
            } else {
              this.isInterrupted = false;
            }

            callbacks.onMessage?.(message);
          },
        },
      });
    } catch (error) {
      console.error("Live API: Connection failed", error);
      throw error;
    }
  }

  private async startAudioCapture() {
    if (this.audioContext) await this.audioContext.close();
    
    this.audioContext = new AudioContext({ sampleRate: 16000 });
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    
    this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    const source = this.audioContext.createMediaStreamSource(this.mediaStream);
    const processor = this.audioContext.createScriptProcessor(4096, 1, 1);
    
    source.connect(processor);
    processor.connect(this.audioContext.destination);

    processor.onaudioprocess = (e) => {
      if (!this.session) return;
      
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmData = new Int16Array(inputData.length);
      for (let i = 0; i < inputData.length; i++) {
        pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7fff;
      }
      
      // Convert to base64 efficiently
      const bytes = new Uint8Array(pcmData.buffer);
      let binary = '';
      const len = bytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Data = btoa(binary);

      try {
        this.session.sendRealtimeInput({
          audio: { data: base64Data, mimeType: "audio/pcm;rate=16000" },
        });
      } catch (err) {
        console.error("Live API: Failed to send audio", err);
      }
    };
  }

  private stopAudioCapture() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  private async playAudioChunk(base64Data: string) {
    if (!this.audioContext) return;
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const pcmData = new Int16Array(bytes.buffer);
    
    const floatData = new Float32Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i++) {
      floatData[i] = pcmData[i] / 0x7fff;
    }

    // Live API output is 24kHz
    const buffer = this.audioContext.createBuffer(1, floatData.length, 24000);
    buffer.getChannelData(0).set(floatData);

    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(this.audioContext.destination);

    const startTime = Math.max(this.audioContext.currentTime, this.nextStartTime);
    source.start(startTime);
    this.nextStartTime = startTime + buffer.duration;
  }

  disconnect() {
    if (this.session) {
      this.session.close();
      this.session = null;
    }
    this.stopAudioCapture();
  }
}
