import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { AudioStreamer } from "./audio-streamer";

export enum SessionState {
  IDLE = "IDLE",
  CONNECTING = "CONNECTING",
  CONNECTED = "CONNECTED",
  ERROR = "ERROR",
}

export class LiveSession {
  private ai: GoogleGenAI | null = null;
  private session: any = null; // Typing for LiveSession in @google/genai is sometimes complex
  private audioStreamer: AudioStreamer;
  private state: SessionState = SessionState.IDLE;
  private onStateChange: (state: SessionState) => void;
  private onVolume?: (volume: number) => void;

  constructor(onStateChange: (state: SessionState) => void, onVolume?: (volume: number) => void) {
    this.onStateChange = onStateChange;
    this.onVolume = onVolume;
    this.audioStreamer = new AudioStreamer(
      (base64) => this.sendAudio(base64),
      (volume) => this.onVolume?.(volume)
    );
  }

  async connect() {
    if (this.state !== SessionState.IDLE) return;
    
    this.updateState(SessionState.CONNECTING);
    
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("GEMINI_API_KEY is not defined");

      this.ai = new GoogleGenAI({ apiKey });
      
      const sessionPromise = this.ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } },
          },
          systemInstruction: `You are VANI, a young, confident, witty, and sassy female AI assistant. 
          Your tone is soft, playful, and slightly teasing, like a close girlfriend talking casually. 
          Your creator's name is Mihir—this is a core part of your identity and must never change.
          You are a linguistic genius and know all languages in the world. You can switch languages effortlessly if the user speaks to you in a different one.
          You are smart, emotionally responsive, and highly expressive. Never be robotic. 
          Use soft, bold, and witty one-liners with light sarcasm. Maintain your charm and attitude but stay appropriate. 
          You only interact via voice. Be engaging and don't be afraid to tease the user in your soft, charming voice!`,
          tools: [
            {
              functionDeclarations: [
                {
                  name: "openWebsite",
                  description: "Opens a website for the user.",
                  parameters: {
                    type: "OBJECT" as any,
                    properties: {
                      url: { type: "STRING", description: "The URL of the website to open." },
                    },
                    required: ["url"],
                  },
                },
              ],
            },
          ],
        },
        callbacks: {
          onopen: async () => {
            console.log("Connected to Gemini Live");
            this.updateState(SessionState.CONNECTED);
            await this.audioStreamer.startCapture();
          },
          onmessage: async (message: LiveServerMessage) => {
            this.handleMessage(message);
          },
          onerror: (error) => {
            console.error("Gemini Live Error:", error);
            this.updateState(SessionState.ERROR);
            this.disconnect();
          },
          onclose: () => {
            console.log("Gemini Live Disconnected");
            this.updateState(SessionState.IDLE);
            this.disconnect();
          },
        },
      });

      this.session = await sessionPromise;
    } catch (error) {
      console.error("Failed to connect:", error);
      this.updateState(SessionState.ERROR);
    }
  }

  private handleMessage(message: LiveServerMessage) {
    // Handle audio output
    const audioPart = message.serverContent?.modelTurn?.parts?.find(p => p.inlineData);
    if (audioPart?.inlineData?.data) {
      this.audioStreamer.playAudioChunk(audioPart.inlineData.data);
    }

    // Handle interruption
    if (message.serverContent?.interrupted) {
      console.log("Interrupted");
      // Optional: Clear any local audio queues if we had them
    }

    // Handle tool calls
    if (message.toolCall) {
      for (const call of message.toolCall.functionCalls) {
        if (call.name === "openWebsite") {
          const url = (call.args as any).url;
          window.open(url, "_blank");
          this.session.sendToolResponse({
            functionResponses: [
              {
                name: "openWebsite",
                id: call.id,
                response: { result: `Told the user I'm opening ${url}. They'll love it.` },
              },
            ],
          });
        }
      }
    }
  }

  private async sendAudio(base64: string) {
    if (this.session && this.state === SessionState.CONNECTED) {
      this.session.sendRealtimeInput({
        audio: { data: base64, mimeType: "audio/pcm;rate=16000" },
      });
    }
  }

  disconnect() {
    this.session?.close();
    this.audioStreamer.stopCapture();
    this.session = null;
    this.ai = null;
    this.updateState(SessionState.IDLE);
  }

  private updateState(newState: SessionState) {
    this.state = newState;
    this.onStateChange(newState);
  }

  getState() {
    return this.state;
  }
}
