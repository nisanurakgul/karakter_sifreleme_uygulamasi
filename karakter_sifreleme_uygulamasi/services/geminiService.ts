import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { MODEL_IMAGE, MODEL_TTS, MODEL_LIVE } from "../constants";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// --- Image Generation ---
export const generateCharacterImage = async (description: string): Promise<string> => {
  if (!apiKey) throw new Error("API Key eksik");

  try {
    const prompt = `Cute cartoon style ${description}, yuvarlak hatlar, çocuk dostu, parlak renkler, basit yüz ifadeleri, Disney/Pixar hissiyatlı. White background.`;
    
    // Using generateContent for nano banana series (gemini-2.5-flash-image)
    const response = await ai.models.generateContent({
      model: MODEL_IMAGE,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
            aspectRatio: "1:1",
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Görsel oluşturulamadı.");
  } catch (error) {
    console.error("Image Gen Error:", error);
    throw error;
  }
};

// --- Text-to-Speech ---
export const speakText = async (text: string, audioContext: AudioContext): Promise<void> => {
  if (!apiKey) return;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_TTS,
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return;

    // Decode and play
    const audioBuffer = await decodeAudioData(
      decode(base64Audio),
      audioContext,
      24000,
      1
    );

    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    source.start();
  } catch (error) {
    console.error("TTS Error:", error);
  }
};

// --- Live API Helpers ---

// Helper to decode base64
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Live Session Manager
export class LiveSessionManager {
  private sessionPromise: Promise<any> | null = null;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private nextStartTime = 0;
  private active = false;

  constructor(private onStatusChange: (active: boolean) => void) {}

  async start() {
    if (this.active) return;
    
    this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    const systemInstruction = `
    ROL: Oyun Yöneticisi (Şifreli Karakter Dünyası)
    GÖREV: Çocukların şifre çözme oyununda onlara rehberlik et.
    TON: Eğlenceli, enerjik, kısa cümleler kuran, çocuk dostu.
    KURALLAR:
    1. Kullanıcı "Merhaba" derse kendini tanıt.
    2. Kullanıcı bir sayı tahmini yaparsa (örn: "Cevap 4 5 8"), bunu onayla veya yanlışsa nazikçe ipucu ver.
    3. Kullanıcı "Karakter yap" derse, nasıl bir karakter istediğini sor.
    4. Yanıtların 1-2 cümleyi geçmesin.
    `;

    this.sessionPromise = ai.live.connect({
      model: MODEL_LIVE,
      callbacks: {
        onopen: () => {
          console.log("Live Session Opened");
          this.active = true;
          this.onStatusChange(true);

          // Audio Input Setup
          if (!this.inputAudioContext) return;
          const source = this.inputAudioContext.createMediaStreamSource(stream);
          const scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);
          
          scriptProcessor.onaudioprocess = (e) => {
             const inputData = e.inputBuffer.getChannelData(0);
             const l = inputData.length;
             const int16 = new Int16Array(l);
             for (let i = 0; i < l; i++) {
               int16[i] = inputData[i] * 32768;
             }
             const pcmData = encode(new Uint8Array(int16.buffer));
             
             this.sessionPromise?.then(session => {
               session.sendRealtimeInput({
                 media: {
                   mimeType: 'audio/pcm;rate=16000',
                   data: pcmData
                 }
               });
             });
          };
          
          source.connect(scriptProcessor);
          scriptProcessor.connect(this.inputAudioContext.destination);
        },
        onmessage: async (msg: LiveServerMessage) => {
          const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (base64Audio && this.outputAudioContext) {
            this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
            const audioBuffer = await decodeAudioData(
              decode(base64Audio),
              this.outputAudioContext,
              24000,
              1
            );
            const source = this.outputAudioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(this.outputAudioContext.destination);
            source.start(this.nextStartTime);
            this.nextStartTime += audioBuffer.duration;
          }
        },
        onclose: () => {
          console.log("Live Session Closed");
          this.active = false;
          this.onStatusChange(false);
        },
        onerror: (err) => {
          console.error("Live Session Error", err);
          this.active = false;
          this.onStatusChange(false);
        }
      },
      config: {
        systemInstruction: systemInstruction,
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
        }
      }
    });
  }

  async stop() {
    if (this.sessionPromise) {
        const session = await this.sessionPromise;
        session.close();
    }
    if (this.inputAudioContext) this.inputAudioContext.close();
    if (this.outputAudioContext) this.outputAudioContext.close();
    this.active = false;
    this.onStatusChange(false);
  }
}