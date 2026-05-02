/**
 * AudioStreamer handles microphone capture (16kHz PCM16) and audio playback (24kHz PCM16).
 */
export class AudioStreamer {
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private playbackContext: AudioContext | null = null;
  private nextStartTime: number = 0;
  private analyser: AnalyserNode | null = null;
  private onVolume: ((volume: number) => void) | null = null;

  constructor(private onAudioData: (base64Data: string) => void, onVolume?: (volume: number) => void) {
    if (onVolume) this.onVolume = onVolume;
  }

  async startCapture() {
    try {
      this.audioContext = new AudioContext({ sampleRate: 16000 });
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Add Analyser for volume feedback
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      const updateVolume = () => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        if (this.onVolume) this.onVolume(average / 128); // 0 to ~2
        requestAnimationFrame(updateVolume);
      };
      updateVolume();

      // Add AudioWorklet processor for capturing audio
      await this.audioContext.audioWorklet.addModule(captureWorkletUrl);
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.workletNode = new AudioWorkletNode(this.audioContext, 'capture-processor');

      this.workletNode.port.onmessage = (event) => {
        const pcm16 = this.float32ToInt16(event.data);
        const base64 = this.arrayBufferToBase64(pcm16.buffer);
        this.onAudioData(base64);
      };

      source.connect(this.analyser);
      this.analyser.connect(this.workletNode);
      this.workletNode.connect(this.audioContext.destination);

      // Setup playback context (24kHz)
      this.playbackContext = new AudioContext({ sampleRate: 24000 });
      this.nextStartTime = this.playbackContext.currentTime;
    } catch (error) {
      console.error('Failed to start audio capture:', error);
      throw error;
    }
  }

  stopCapture() {
    this.mediaStream?.getTracks().forEach((track) => track.stop());
    this.audioContext?.close();
    this.playbackContext?.close();
    this.audioContext = null;
    this.mediaStream = null;
    this.playbackContext = null;
  }

  playAudioChunk(base64Data: string) {
    if (!this.playbackContext) return;
    if (this.playbackContext.state === 'suspended') {
      this.playbackContext.resume();
    }

    const arrayBuffer = this.base64ToArrayBuffer(base64Data);
    const pcm16 = new Int16Array(arrayBuffer);
    const float32 = this.int16ToFloat32(pcm16);

    const buffer = this.playbackContext.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = this.playbackContext.createBufferSource();
    source.buffer = buffer;
    source.connect(this.playbackContext.destination);

    const startTime = Math.max(this.playbackContext.currentTime, this.nextStartTime);
    source.start(startTime);
    this.nextStartTime = startTime + buffer.duration;
  }

  private float32ToInt16(buffer: Float32Array): Int16Array {
    const l = buffer.length;
    const res = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        res[i] = Math.max(-1, Math.min(1, buffer[i])) * 0x7fff;
    }
    return res;
  }

  private int16ToFloat32(buffer: Int16Array): Float32Array {
    const l = buffer.length;
    const res = new Float32Array(l);
    for (let i = 0; i < l; i++) {
        res[i] = buffer[i] / 0x7fff;
    }
    return res;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = window.atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

const captureWorkletCode = `
class CaptureProcessor extends AudioWorkletProcessor {
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    if (input.length > 0) {
      const channelData = input[0];
      this.port.postMessage(channelData);
    }
    return true;
  }
}
registerProcessor('capture-processor', CaptureProcessor);
`;

const captureWorkletUrl = URL.createObjectURL(
  new Blob([captureWorkletCode], { type: 'application/javascript' })
);
