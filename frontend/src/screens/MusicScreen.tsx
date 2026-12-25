import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { nativeBridge } from '../services/nativeBridge';

interface Track {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  src?: string;
  liked?: boolean;
}

const DEFAULT_PLAYLIST: Track[] = [
  { id: 'tr1', title: 'Midnight Focus', artist: 'Lo-Fi Radio', durationSec: 214, liked: true },
  { id: 'tr2', title: 'Morning Coffee', artist: 'Calm Beats', durationSec: 186, liked: false },
  { id: 'tr3', title: 'Evening Drive', artist: 'Synth Wave', durationSec: 242, liked: true },
  { id: 'tr4', title: 'Rain on Window', artist: 'Ambient Mix', durationSec: 198, liked: false },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function MusicScreen() {
  const [tracks, setTracks] = useState<Track[]>(() => {
    try {
      const saved = window.localStorage.getItem('ziv-liked-tracks');
      if (saved) {
        const likedIds = JSON.parse(saved) as string[];
        return DEFAULT_PLAYLIST.map((t) => ({ ...t, liked: likedIds.includes(t.id) }));
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PLAYLIST;
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressSec, setProgressSec] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [queueFilter, setQueueFilter] = useState<'all' | 'liked'>('all');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = tracks[currentIndex] ?? tracks[0];

  useEffect(() => {
    try {
      const likedIds = tracks.filter((t) => t.liked).map((t) => t.id);
      window.localStorage.setItem('ziv-liked-tracks', JSON.stringify(likedIds));
    } catch {
      // ignore storage errors
    }
  }, [tracks]);

  // Android SAF audio picker results
  useEffect(() => {
    return nativeBridge.subscribe((event) => {
      if (event.type === 'audio_selected' && event.payload) {
        const name = typeof event.payload.name === 'string' ? event.payload.name : 'Phone Track';
        const uri = typeof event.payload.uri === 'string' ? event.payload.uri : '';
        const newTrack: Track = {
          id: `ph-${Date.now()}`,
          title: name.replace(/\.[^/.]+$/, ''),
          artist: 'From your phone',
          durationSec: 180,
          src: uri,
          liked: false,
        };
        setTracks((prev) => {
          const next = [...prev, newTrack];
          setCurrentIndex(next.length - 1);
          return next;
        });
        setProgressSec(0);
        setIsPlaying(true);
      }
    });
  }, []);

  // Playback engine
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    if (currentTrack.src && !nativeBridge.isAndroidApp()) {
      if (audio.src !== currentTrack.src) audio.src = currentTrack.src;
      audio.volume = volume;
      if (isPlaying) {
        audio.play().catch(() => setIsPlaying(false));
      } else {
        audio.pause();
      }
      return;
    }

    if (currentTrack.src && nativeBridge.isAndroidApp()) {
      if (isPlaying) nativeBridge.previewAlarmSong(currentTrack.src);
      else nativeBridge.stopAlarmSong();
      return;
    }

    audio.pause();
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setProgressSec((prev) => {
        if (prev + 1 >= currentTrack.durationSec) {
          handleNext();
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, currentIndex, currentTrack?.src]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const handleNext = () => {
    if (!tracks.length) return;
    if (repeat) {
      setProgressSec(0);
      if (audioRef.current) audioRef.current.currentTime = 0;
      return;
    }
    if (shuffle && tracks.length > 1) {
      let nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * tracks.length);
      }
      setCurrentIndex(nextIdx);
    } else {
      setCurrentIndex((i) => (i + 1) % tracks.length);
    }
    setProgressSec(0);
  };

  const handlePrev = () => {
    if (progressSec > 4) {
      setProgressSec(0);
      if (audioRef.current) audioRef.current.currentTime = 0;
      return;
    }
    setCurrentIndex((i) => (i - 1 + tracks.length) % tracks.length);
    setProgressSec(0);
  };

  const handleAddSongs = () => {
    if (nativeBridge.isAndroidApp()) nativeBridge.pickAudio();
    else fileInputRef.current?.click();
  };

  const onFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const added: Track[] = files.map((file, idx) => ({
      id: `local-${Date.now()}-${idx}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      artist: 'Local file',
      durationSec: 180,
      src: URL.createObjectURL(file),
      liked: false,
    }));
    setTracks((prev) => {
      const next = [...prev, ...added];
      setCurrentIndex(prev.length);
      return next;
    });
    setProgressSec(0);
    setIsPlaying(true);
    e.target.value = '';
  };

  const removeTrack = (id: string) => {
    setTracks((prev) => {
      if (prev.length <= 1) return prev;
      const idx = prev.findIndex((t) => t.id === id);
      const next = prev.filter((t) => t.id !== id);
      if (idx === currentIndex) {
        setCurrentIndex(0);
        setProgressSec(0);
        setIsPlaying(false);
      } else if (idx < currentIndex) {
        setCurrentIndex((c) => Math.max(0, c - 1));
      }
      return next;
    });
  };

  const duration = currentTrack?.durationSec || 180;
  const progressPct = Math.min(100, Math.round((progressSec / duration) * 100));
  const visibleTracks = queueFilter === 'liked' ? tracks.filter((t) => t.liked) : tracks;

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setProgressSec(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0 && currentTrack) {
            setTracks((prev) =>
              prev.map((t) => (t.id === currentTrack.id ? { ...t, durationSec: Math.round(d) } : t))
            );
          }
        }}
        onEnded={handleNext}
      />
      <input ref={fileInputRef} type="file" accept="audio/*" multiple hidden onChange={onFilesSelected} />

      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-page-margin py-gutter-sm bg-background/90 backdrop-blur-md">
        <div className="flex items-center gap-gutter-sm">
          <Link
            to="/"
            aria-label="Back to home"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-title-md">arrow_back</span>
          </Link>
          <span className="font-headline text-headline-md text-on-surface">Music</span>
        </div>
        <button
          type="button"
          onClick={handleAddSongs}
          className="inline-flex items-center gap-1 rounded-full bg-surface-container border border-outline-variant px-3 py-1.5 font-label text-[12px] text-primary hover:border-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[15px]">add</span>
          <span>Add songs</span>
        </button>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-sm px-page-margin pb-gutter-md">
        {/* Compact Now Playing Card */}
        {currentTrack && (
          <section className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
            {/* Artwork + Track Info Row */}
            <div className="flex items-center gap-gutter-md">
              <div
                className={`relative w-20 h-20 rounded-xl shrink-0 bg-gradient-to-br from-primary/30 via-surface-container-high to-tertiary/20 border border-outline-variant flex items-end justify-center gap-1 pb-5 overflow-hidden transition-shadow ${
                  isPlaying ? 'shadow-[0_0_24px_rgba(255,184,112,0.22)]' : ''
                }`}
              >
                {[18, 30, 22, 34, 16].map((h, i) => (
                  <span
                    key={i}
                    className={`w-1.5 rounded-full bg-primary transition-all duration-300 ${
                      isPlaying ? 'animate-pulse' : 'opacity-45'
                    }`}
                    style={{
                      height: isPlaying ? `${h}px` : '8px',
                      animationDelay: `${i * 120}ms`,
                    }}
                  />
                ))}
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span className="font-label text-[10px] tracking-wider text-primary">
                  {isPlaying ? 'PLAYING NOW' : 'PAUSED'}
                </span>
                <h1 className="font-headline text-title-md text-on-surface truncate">
                  {currentTrack.title}
                </h1>
                <span className="font-body text-body-sm text-on-surface-variant truncate">
                  {currentTrack.artist}
                </span>
              </div>

              <button
                type="button"
                aria-label="Toggle favorite"
                onClick={() =>
                  setTracks((prev) =>
                    prev.map((t) => (t.id === currentTrack.id ? { ...t, liked: !t.liked } : t))
                  )
                }
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full shrink-0 transition-colors ${
                  currentTrack.liked
                    ? 'text-primary bg-primary-container/50'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={{ fontVariationSettings: currentTrack.liked ? "'FILL' 1" : "'FILL' 0" }}
                >
                  favorite
                </span>
              </button>
            </div>

            {/* Slim Custom Seek Bar */}
            <div className="flex flex-col gap-1 pt-1">
              <div className="relative h-4 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration}
                  value={Math.min(progressSec, duration)}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setProgressSec(val);
                    if (audioRef.current && currentTrack.src && !nativeBridge.isAndroidApp()) {
                      audioRef.current.currentTime = val;
                    }
                  }}
                  aria-label="Seek track"
                  className="absolute inset-0 w-full opacity-0 cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between font-label text-[11px] text-on-surface-variant tabular-nums">
                <span>{formatTime(progressSec)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Transport Controls */}
            <div className="flex items-center justify-between px-2">
              <button
                type="button"
                aria-label="Shuffle"
                onClick={() => setShuffle((s) => !s)}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors ${
                  shuffle ? 'text-primary bg-surface-container-highest' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">shuffle</span>
              </button>

              <button
                type="button"
                aria-label="Previous"
                onClick={handlePrev}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined text-[28px]">skip_previous</span>
              </button>

              <button
                type="button"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary text-on-primary shadow-[0_6px_20px_rgba(255,184,112,0.28)] transition-transform active:scale-95"
              >
                <span className="material-symbols-outlined text-[30px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  {isPlaying ? 'pause' : 'play_arrow'}
                </span>
              </button>

              <button
                type="button"
                aria-label="Next"
                onClick={handleNext}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined text-[28px]">skip_next</span>
              </button>

              <button
                type="button"
                aria-label="Repeat"
                onClick={() => setRepeat((r) => !r)}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors ${
                  repeat ? 'text-primary bg-surface-container-highest' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">repeat</span>
              </button>
            </div>

            {/* Slim Volume Bar */}
            <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/40">
              <button
                type="button"
                aria-label="Mute"
                onClick={() => setVolume((v) => (v > 0 ? 0 : 0.8))}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {volume === 0 ? 'volume_off' : 'volume_up'}
                </span>
              </button>
              <div className="relative flex-1 h-4 flex items-center">
                <div className="w-full h-1 rounded-full bg-surface-container-highest overflow-hidden">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(volume * 100)}%` }} />
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="Volume"
                  className="absolute inset-0 w-full opacity-0 cursor-pointer"
                />
              </div>
              <span className="font-label text-[11px] text-on-surface-variant tabular-nums w-8 text-right">
                {Math.round(volume * 100)}%
              </span>
            </div>
          </section>
        )}

        {/* Queue Filter & List */}
        <section className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1">
              {(['all', 'liked'] as const).map((tab) => {
                const active = queueFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setQueueFilter(tab)}
                    className={
                      active
                        ? 'rounded-full bg-surface-container-highest border border-primary/50 text-primary px-3 py-0.5 font-label text-[11px]'
                        : 'rounded-full text-on-surface-variant px-2.5 py-0.5 font-label text-[11px] hover:text-on-surface'
                    }
                  >
                    {tab === 'all' ? `All (${tracks.length})` : `Liked (${tracks.filter((t) => t.liked).length})`}
                  </button>
                );
              })}
            </div>
          </div>

          {visibleTracks.length === 0 ? (
            <p className="font-body text-body-sm text-on-surface-variant text-center py-4">
              No liked songs yet. Tap the heart icon on any track.
            </p>
          ) : (
            visibleTracks.map((track) => {
              const realIdx = tracks.findIndex((t) => t.id === track.id);
              const active = realIdx === currentIndex;
              return (
                <div
                  key={track.id}
                  className={`rounded-lg border px-gutter-md py-2 flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'bg-surface-container-high border-primary/60'
                      : 'bg-surface-container border-outline-variant hover:border-outline'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentIndex(realIdx);
                      setProgressSec(0);
                      setIsPlaying(true);
                    }}
                    className="flex-1 flex items-center gap-gutter-sm min-w-0 text-left"
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] shrink-0 ${
                        active ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      {active && isPlaying ? 'equalizer' : 'music_note'}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span
                        className={`font-body text-body-sm truncate ${
                          active ? 'text-primary font-medium' : 'text-on-surface'
                        }`}
                      >
                        {track.title}
                      </span>
                      <span className="font-label text-[11px] text-on-surface-variant truncate">{track.artist}</span>
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-label text-[11px] text-on-surface-variant tabular-nums">
                      {formatTime(track.durationSec)}
                    </span>
                    {tracks.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove ${track.title}`}
                        onClick={() => removeTrack(track.id)}
                        className="inline-flex items-center justify-center w-6 h-6 rounded-full text-on-surface-variant hover:text-error"
                      >
                        <span className="material-symbols-outlined text-[15px]">close</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
