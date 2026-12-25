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
  const [seconds, setSeconds] = useState(18);
  const [transcript, setTranscript] = useState(
    '"Move my 3 PM design sync to tomorrow morning and summarize the Q4 notes."'
  );

  useEffect(() => {
    if (voiceState === 'asleep') return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [voiceState]);

  useEffect(() => {
    return nativeBridge.subscribe((event) => {
      if (
        (event.type === 'stt_result' || event.type === 'stt_partial') &&
        typeof event.payload?.text === 'string'
      ) {
        setTranscript(`"${event.payload.text}"`);
      }
    });
  }, []);

  const formattedTime = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  const handleStateChange = (next: VoiceSubState) => {
    setVoiceState(next);
    if (next === 'listening') {
      nativeBridge.startListening();
    } else {
      nativeBridge.stopListening();
    }
    if (next === 'speaking' && speakerOn) {
      nativeBridge.speak('Your 3 PM design sync has been moved to tomorrow morning.');
    } else {
      nativeBridge.stopSpeaking();
    }
  };

  return (
    <div className="min-h-screen w-full bg-background text-on-surface flex flex-col justify-between relative overflow-x-hidden">
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-md bg-background/80 backdrop-blur-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-headline text-headline-md text-on-surface">Aether</span>
          <span className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container border border-outline-variant px-gutter-sm py-gutter-xs font-label text-label-sm text-tertiary">
            {voiceState.toUpperCase()}
          </span>
        </div>
        <button
          type="button"
          aria-label="Toggle speaker output"
          onClick={() => {
            setSpeakerOn((on) => {
              if (on) nativeBridge.stopSpeaking();
              return !on;
            });
          }}
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-on-surface border border-outline-variant transition-colors duration-state-change ease-state-change hover:bg-surface-container-high"
        >
          <span className="material-symbols-outlined text-title-md">{speakerOn ? 'volume_up' : 'volume_off'}</span>
        </button>
      </header>

      <main className="flex-1 flex flex-col justify-between px-page-margin pb-gutter-lg gap-gutter-lg">
        <section aria-label="Voice particle figure" className="relative flex-1 min-h-[360px] flex items-center justify-center rounded-xl bg-surface-container-lowest overflow-hidden">
          <ParticleBust state={voiceState as AgentStateId} slotClassName="relative w-full h-[320px] pointer-events-none" />
        </section>

        <section aria-label="Live transcript" className="flex flex-col gap-gutter-md">
          <div className="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-tertiary">LIVE TRANSCRIPT</span>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">{formattedTime}</span>
            </div>
            <p className="font-body text-body-md text-on-surface text-pretty">{transcript}</p>
          </div>

          <div role="radiogroup" aria-label="Voice mode state" className="grid grid-cols-4 gap-gutter-sm">
            {VOICE_OPTIONS.map((opt) => {
              const active = voiceState === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleStateChange(opt.id)}
                  className={
                    active
                      ? 'rounded-full bg-surface-container-highest border border-tertiary text-tertiary py-gutter-sm font-label text-label-sm transition-colors duration-state-change'
                      : 'rounded-full bg-surface-container border border-outline-variant text-on-surface-variant py-gutter-sm font-label text-label-sm transition-colors duration-state-change'
                  }
                >
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-gutter-xl pt-gutter-xs">
            <Link
              to="/"
              aria-label="Return to text hub"
              className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md">keyboard</span>
            </Link>

            <button
              type="button"
              aria-label="Toggle active microphone"
              onClick={() => handleStateChange(voiceState === 'asleep' ? 'listening' : 'asleep')}
              className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary text-on-primary transition-transform duration-state-change active:scale-95"
            >
              <span className="material-symbols-outlined text-headline-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                {voiceState === 'asleep' ? 'mic_off' : 'mic'}
              </span>
            </button>

            <Link
              to="/tasks"
              aria-label="Open task feed"
              className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md">checklist</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
