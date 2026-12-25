import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { type AgentStateId, ParticleBust } from '../components/ParticleBust';
import { nativeBridge } from '../services/nativeBridge';

type VoiceSubState = 'listening' | 'voice' | 'speaking' | 'asleep';

const VOICE_OPTIONS: { id: VoiceSubState; label: string }[] = [
  { id: 'listening', label: 'Listen' },
  { id: 'voice', label: 'Voice' },
  { id: 'speaking', label: 'Speak' },
  { id: 'asleep', label: 'Mute' },
];

export function VoiceModeScreen() {
  const [voiceState, setVoiceState] = useState<VoiceSubState>('voice');
  const [speakerOn, setSpeakerOn] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('Tap Listen or Speak to talk with ZIV Mini.');
  const [isResponding, setIsResponding] = useState(false);

  const askVoiceAssistant = async (spokenText: string) => {
    const clean = spokenText.trim();
    if (!clean || isResponding) return;
    setIsResponding(true);
    setVoiceState('voice');
    setTranscript(`"${clean}"`);

    const apiBase =
      (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
      'http://127.0.0.1:8000';

    try {
      const res = await fetch(`${apiBase}/api/v1/voice/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: clean, language: 'en-IN' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.reply) {
        throw new Error(data?.error?.message || 'Unable to reply right now.');
      }
      setTranscript(data.reply);
      setVoiceState('speaking');
      if (speakerOn) {
        nativeBridge.speak(data.reply, 'en-IN');
      }
    } catch {
      setTranscript('Voice assistant needs internet. Please try again.');
      setVoiceState('listening');
    } finally {
      setIsResponding(false);
    }
  };

  useEffect(() => {
    if (voiceState === 'asleep') return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [voiceState]);

  useEffect(() => {
    return nativeBridge.subscribe((event) => {
      if (event.type === 'stt_partial' && typeof event.payload?.text === 'string') {
        setTranscript(`"${event.payload.text}"`);
      }
      if (event.type === 'stt_result' && typeof event.payload?.text === 'string') {
        void askVoiceAssistant(event.payload.text);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speakerOn, isResponding]);

  const formattedTime = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  const handleStateChange = (next: VoiceSubState) => {
    setVoiceState(next);
    if (next === 'listening') {
      nativeBridge.startListening();
    } else {
      nativeBridge.stopListening();
    }
    if (next === 'speaking' && speakerOn) {
      void askVoiceAssistant('Vanakkam! Say a friendly greeting in one short sentence.');
    } else {
      nativeBridge.stopSpeaking();
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-sm bg-background/85 backdrop-blur-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-headline text-headline-md text-on-surface">ZIV Mini</span>
          <span className="inline-flex items-center rounded-full bg-surface-container border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-tertiary">
            {voiceState.toUpperCase()}
          </span>
        </div>
        <button
          type="button"
          aria-label="Toggle speaker"
          onClick={() => {
            setSpeakerOn((on) => {
              if (on) nativeBridge.stopSpeaking();
              return !on;
            });
          }}
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">{speakerOn ? 'volume_up' : 'volume_off'}</span>
        </button>
      </header>

      <main className="flex-1 flex flex-col justify-between px-page-margin pb-gutter-lg gap-gutter-md">
        <section className="relative flex-1 min-h-[280px] flex items-center justify-center rounded-xl bg-surface-container-lowest overflow-hidden">
          <ParticleBust state={voiceState as AgentStateId} slotClassName="relative w-full h-[270px] pointer-events-none" />
        </section>

        <section className="flex flex-col gap-gutter-sm">
          <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-label text-[11px] text-tertiary">LIVE</span>
              <span className="font-label text-[11px] text-on-surface-variant tabular-nums">{formattedTime}</span>
            </div>
            <p className="font-body text-body-sm text-on-surface text-pretty">{transcript}</p>
          </div>

          <div role="radiogroup" aria-label="Voice mode" className="grid grid-cols-4 gap-gutter-xs">
            {VOICE_OPTIONS.map((opt) => {
              const active = voiceState === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleStateChange(opt.id)}
                  className={
                    active
                      ? 'rounded-full bg-surface-container-highest border border-tertiary text-tertiary py-2 font-label text-label-sm'
                      : 'rounded-full bg-surface-container border border-outline-variant text-on-surface-variant py-2 font-label text-label-sm'
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-gutter-xl pt-gutter-xs">
            <Link
              to="/"
              aria-label="Back to home"
              className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-title-md">keyboard</span>
            </Link>

            <button
              type="button"
              aria-label="Toggle microphone"
              onClick={() => handleStateChange(voiceState === 'asleep' ? 'listening' : 'asleep')}
              className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary text-on-primary transition-transform active:scale-95"
            >
              <span className="material-symbols-outlined text-headline-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                {voiceState === 'asleep' ? 'mic_off' : 'mic'}
              </span>
            </button>

            <Link
              to="/tasks"
              aria-label="Open tasks"
              className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-title-md">checklist</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
