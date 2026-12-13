import type { HardwareCapabilities } from '../types/transcription';

export async function detectHardwareCapabilities(): Promise<HardwareCapabilities> {
  let webgpu = false;
  let webgpuInfo: string | undefined;

  try {
    const nav = navigator as Navigator & {
      gpu?: {
        requestAdapter: () => Promise<{
          info?: { vendor?: string; architecture?: string; description?: string };
        } | null>;
      };
      deviceMemory?: number;
    };

    if (nav.gpu && typeof nav.gpu.requestAdapter === 'function') {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) {
        webgpu = true;
        const info = adapter.info;
        if (info) {
          webgpuInfo = [info.description, info.vendor, info.architecture].filter(Boolean).join(' • ') || 'WebGPU';
        }
      }
    }
  } catch {
    webgpu = false;
  }

  const win = window as Window & {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  const webSpeechApi = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  const displayMedia = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
  const deviceMemoryGb = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;

  return {
    webgpu,
    webgpuInfo,
    webSpeechApi,
    displayMedia,
    deviceMemoryGb,
  };
}
