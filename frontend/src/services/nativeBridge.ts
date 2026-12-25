export interface PlatformInfo {
  platform: 'android' | 'web';
  sdkInt?: number;
  release?: string;
  manufacturer?: string;
  model?: string;
  userAgent?: string;
}

export interface AppVersionInfo {
  versionName: string;
  versionCode: number;
}

export interface NetworkStatusInfo {
  connected: boolean;
  transport: string;
}

export interface ZivNativeEvent {
  type: string;
  requestId?: string;
  payload?: Record<string, unknown>;
}

export interface ZivNativeBridge {
  isAndroidApp(): boolean;
  getAppVersion(): string;
  getPlatformInfo(): string;
  getNetworkStatus(): string;
  startListening?(requestId: string, languageTag: string): void;
  stopListening?(requestId: string): void;
  speak?(requestId: string, text: string, languageTag: string): void;
  stopSpeaking?(requestId: string): void;
  pickPdf?(requestId: string): void;
  saveToken?(requestId: string, key: string, value: string): void;
  readToken?(requestId: string, key: string): void;
  clearToken?(requestId: string, key: string): void;
  showTestNotification?(requestId: string, title: string, body: string): void;
  getScreenTime?(requestId: string): void;
  openUsageAccessSettings?(requestId: string): void;
  pickAudio?(requestId: string): void;
  scheduleAlarm?(
    requestId: string,
    alarmId: number,
    hour: number,
    minute: number,
    label: string,
    songUri: string
  ): void;
  cancelAlarm?(requestId: string, alarmId: number): void;
  previewAlarmSong?(requestId: string, songUri: string): void;
  stopAlarmSong?(requestId: string): void;
  musicPlay?(uri: string): void;
  musicPause?(): void;
  musicStop?(): void;
  musicSetVolume?(volume: number): void;
  musicSetSpeed?(speed: number): void;
  setTheme?(isDark: boolean): void;
}

declare global {
  interface Window {
    ZivNative?: ZivNativeBridge;
    onZivNativeEvent?: (event: ZivNativeEvent) => void;
  }
}

type EventListener = (event: ZivNativeEvent) => void;
const listeners = new Set<EventListener>();

if (typeof window !== 'undefined') {
  window.onZivNativeEvent = (event: ZivNativeEvent) => {
    listeners.forEach((fn) => fn(event));
  };
}

let reqSeq = 0;
function nextRequestId(prefix = 'ziv'): string {
  reqSeq += 1;
  return `${prefix}-${Date.now()}-${reqSeq}`;
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const nativeBridge = {
  subscribe(listener: EventListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  isAndroidApp(): boolean {
    return Boolean(window.ZivNative?.isAndroidApp?.());
  },

  getAppVersion(): AppVersionInfo {
    if (this.isAndroidApp() && window.ZivNative?.getAppVersion) {
      return safeJsonParse<AppVersionInfo>(window.ZivNative.getAppVersion(), {
        versionName: '0.2.0-phase2',
        versionCode: 1,
      });
    }
    return { versionName: 'web-preview', versionCode: 0 };
  },

  getPlatformInfo(): PlatformInfo {
    if (this.isAndroidApp() && window.ZivNative?.getPlatformInfo) {
      return safeJsonParse<PlatformInfo>(window.ZivNative.getPlatformInfo(), {
        platform: 'android',
      });
    }
    return {
      platform: 'web',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
    };
  },

  getNetworkStatus(): NetworkStatusInfo {
    if (this.isAndroidApp() && window.ZivNative?.getNetworkStatus) {
      return safeJsonParse<NetworkStatusInfo>(window.ZivNative.getNetworkStatus(), {
        connected: navigator.onLine,
        transport: 'unknown',
      });
    }
    return {
      connected: typeof navigator !== 'undefined' ? navigator.onLine : true,
      transport: 'browser',
    };
  },

  startListening(languageTag = 'en-IN'): string {
    const requestId = nextRequestId('stt');
    window.ZivNative?.startListening?.(requestId, languageTag);
    return requestId;
  },

  stopListening(): string {
    const requestId = nextRequestId('stt-stop');
    window.ZivNative?.stopListening?.(requestId);
    return requestId;
  },

  speak(text: string, languageTag = 'en-IN'): string {
    const requestId = nextRequestId('tts');
    if (this.isAndroidApp() && window.ZivNative?.speak) {
      window.ZivNative.speak(requestId, text, languageTag);
    } else if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = languageTag;
      window.speechSynthesis.speak(utter);
    }
    return requestId;
  },

  stopSpeaking(): string {
    const requestId = nextRequestId('tts-stop');
    if (this.isAndroidApp() && window.ZivNative?.stopSpeaking) {
      window.ZivNative.stopSpeaking(requestId);
    } else if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return requestId;
  },

  pickPdf(): string {
    const requestId = nextRequestId('pdf');
    window.ZivNative?.pickPdf?.(requestId);
    return requestId;
  },

  saveToken(key: string, value: string): string {
    const requestId = nextRequestId('tok-save');
    window.ZivNative?.saveToken?.(requestId, key, value);
    return requestId;
  },

  readToken(key: string): string {
    const requestId = nextRequestId('tok-read');
    window.ZivNative?.readToken?.(requestId, key);
    return requestId;
  },

  clearToken(key: string): string {
    const requestId = nextRequestId('tok-clear');
    window.ZivNative?.clearToken?.(requestId, key);
    return requestId;
  },

  showTestNotification(title = 'ZIV Mini', body = 'Local notification test'): string {
    const requestId = nextRequestId('notif');
    window.ZivNative?.showTestNotification?.(requestId, title, body);
    return requestId;
  },

  getScreenTime(): string {
    const requestId = nextRequestId('screentime');
    window.ZivNative?.getScreenTime?.(requestId);
    return requestId;
  },

  openUsageAccessSettings(): string {
    const requestId = nextRequestId('usage-settings');
    window.ZivNative?.openUsageAccessSettings?.(requestId);
    return requestId;
  },

  pickAudio(): string {
    const requestId = nextRequestId('audio');
    window.ZivNative?.pickAudio?.(requestId);
    return requestId;
  },

  scheduleAlarm(alarmId: number, hour: number, minute: number, label: string, songUri = ''): string {
    const requestId = nextRequestId('alarm-set');
    window.ZivNative?.scheduleAlarm?.(requestId, alarmId, hour, minute, label, songUri);
    return requestId;
  },

  cancelAlarm(alarmId: number): string {
    const requestId = nextRequestId('alarm-cancel');
    window.ZivNative?.cancelAlarm?.(requestId, alarmId);
    return requestId;
  },

  previewAlarmSong(songUri = ''): string {
    const requestId = nextRequestId('alarm-play');
    window.ZivNative?.previewAlarmSong?.(requestId, songUri);
    return requestId;
  },

  stopAlarmSong(): string {
    const requestId = nextRequestId('alarm-stop');
    window.ZivNative?.stopAlarmSong?.(requestId);
    return requestId;
  },

  musicPlay(uri: string): void {
    window.ZivNative?.musicPlay?.(uri);
  },

  musicPause(): void {
    window.ZivNative?.musicPause?.();
  },

  musicStop(): void {
    window.ZivNative?.musicStop?.();
  },

  musicSetVolume(volume: number): void {
    window.ZivNative?.musicSetVolume?.(volume);
  },

  musicSetSpeed(speed: number): void {
    window.ZivNative?.musicSetSpeed?.(speed);
  },

  setTheme(isDark: boolean): void {
    window.ZivNative?.setTheme?.(isDark);
  },
};
