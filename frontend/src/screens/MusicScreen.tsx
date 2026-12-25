import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav';
import { nativeBridge } from '../services/nativeBridge';

interface Track {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  src: string;
  liked?: boolean;
  playlists: string[];
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2] as const;

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function MusicScreen() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('ziv-playlists');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [showPlaylistInput, setShowPlaylistInput] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressSec, setProgressSec] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [speed, setSpeed] = useState<number>(1);
  const [activeFilter, setActiveFilter] = useState<string>('all');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = tracks[currentIndex] ?? null;

  useEffect(() => {
    try {
      window.localStorage.setItem('ziv-playlists', JSON.stringify(playlists));
    } catch {
      // ignore storage errors
    }
  }, [playlists]);

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    setProgressSec(0);
    if (nativeBridge.isAndroidApp()) nativeBridge.musicStop();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (nativeBridge.isAndroidApp()) nativeBridge.musicStop();
      audioRef.current?.pause();
    };
  }, []);

  const handleNext = useCallback(() => {
    if (!tracks.length) return;
    if (repeat) {
      setProgressSec(0);
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      } else if (nativeBridge.isAndroidApp() && currentTrack) {
        nativeBridge.musicStop();
        nativeBridge.musicPlay(currentTrack.src);
      }
      return;
    }
    const nextIdx =
      shuffle && tracks.length > 1
        ? (currentIndex + 1 + Math.floor(Math.random() * (tracks.length - 1))) % tracks.length
        : (currentIndex + 1) % tracks.length;
    setCurrentIndex(nextIdx);
    setProgressSec(0);
    setIsPlaying(true);
  }, [tracks.length, repeat, shuffle, currentIndex, currentTrack]);

  useEffect(() => {
    return nativeBridge.subscribe((event) => {
      if (event.type === 'audio_selected' && event.payload) {
        const name = typeof event.payload.name === 'string' ? event.payload.name : 'Phone Track';
        const uri = typeof event.payload.uri === 'string' ? event.payload.uri : '';
        if (!uri) return;
        const targetPlaylists =
          activeFilter !== 'all' && activeFilter !== 'liked' ? [activeFilter] : [];
        const newTrack: Track = {
          id: `ph-${Date.now()}`,
          title: name.replace(/\.[^/.]+$/, ''),
          artist: 'From your phone',
          durationSec: 0,
          src: uri,
          liked: false,
          playlists: targetPlaylists,
        };
        setTracks((prev) => {
          const next = [...prev, newTrack];
          setCurrentIndex(next.length - 1);
          return next;
        });
        setProgressSec(0);
        setIsPlaying(true);
      }
      if (event.type === 'music_ended') handleNext();
      if (event.type === 'music_state' && typeof event.payload?.playing === 'boolean') {
        setIsPlaying(event.payload.playing);
      }
    });
  }, [handleNext, activeFilter]);

  useEffect(() => {
    if (!currentTrack) {
      if (nativeBridge.isAndroidApp()) nativeBridge.musicStop();
      audioRef.current?.pause();
      return;
    }
    if (nativeBridge.isAndroidApp()) {
      nativeBridge.musicSetVolume(volume);
      nativeBridge.musicSetSpeed(speed);
      if (isPlaying) nativeBridge.musicPlay(currentTrack.src);
      else nativeBridge.musicPause();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.src !== currentTrack.src) audio.src = currentTrack.src;
    audio.volume = volume;
    audio.playbackRate = speed;
    if (isPlaying) audio.play().catch(() => setIsPlaying(false));
    else audio.pause();
  }, [currentTrack, isPlaying, volume, speed]);

  const handleTogglePlay = () => {
    if (!currentTrack) return;
    const next = !isPlaying;
    setIsPlaying(next);
    if (nativeBridge.isAndroidApp()) {
      if (next) nativeBridge.musicPlay(currentTrack.src);
      else nativeBridge.musicPause();
    } else if (audioRef.current) {
      if (next) audioRef.current.play().catch(() => setIsPlaying(false));
      else audioRef.current.pause();
    }
  };

  const handlePrev = () => {
    if (!tracks.length) return;
    if (progressSec > 4) {
      setProgressSec(0);
      if (audioRef.current) audioRef.current.currentTime = 0;
      return;
    }
    setCurrentIndex((i) => (i - 1 + tracks.length) % tracks.length);
    setProgressSec(0);
    setIsPlaying(true);
  };

  const handleAddSongs = () => {
    if (nativeBridge.isAndroidApp()) nativeBridge.pickAudio();
    else fileInputRef.current?.click();
  };

  const onFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const targetPlaylists =
      activeFilter !== 'all' && activeFilter !== 'liked' ? [activeFilter] : [];
    const added: Track[] = files.map((file, idx) => ({
      id: `local-${Date.now()}-${idx}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      artist: 'Local file',
      durationSec: 0,
      src: URL.createObjectURL(file),
      liked: false,
      playlists: targetPlaylists,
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

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(speed as (typeof SPEED_OPTIONS)[number]);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSpeed(next);
    if (nativeBridge.isAndroidApp()) nativeBridge.musicSetSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const createPlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPlaylistName.trim();
    if (!clean || playlists.includes(clean)) return;
    setPlaylists((prev) => [...prev, clean]);
    setActiveFilter(clean);
    setNewPlaylistName('');
    setShowPlaylistInput(false);
  };

  const toggleTrackInPlaylist = (trackId: string, playlistName: string) => {
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== trackId) return t;
        const exists = t.playlists.includes(playlistName);
        return {
          ...t,
          playlists: exists ? t.playlists.filter((p) => p !== playlistName) : [...t.playlists, playlistName],
        };
      })
    );
  };

  const removeTrack = (id: string) => {
    const idx = tracks.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const next = tracks.filter((t) => t.id !== id);
    if (idx === currentIndex) {
      stopPlayback();
      setCurrentIndex(0);
    } else if (idx < currentIndex) {
      setCurrentIndex((c) => Math.max(0, c - 1));
    }
    setTracks(next);
  };

  const duration = currentTrack?.durationSec || 0;
  const progressPct = duration > 0 ? Math.min(100, Math.round((progressSec / duration) * 100)) : 0;
  const visibleTracks =
    activeFilter === 'all'
      ? tracks
      : activeFilter === 'liked'
      ? tracks.filter((t) => t.liked)
      : tracks.filter((t) => t.playlists.includes(activeFilter));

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
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-title-md">arrow_back</span>
          </Link>
          <span className="font-headline text-headline-md text-on-surface">Music</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPlaylistInput((s) => !s)}
            className="inline-flex items-center gap-1 rounded-full bg-surface-container border border-outline-variant px-2.5 py-1.5 font-label text-[12px] text-on-surface"
          >
            <span className="material-symbols-outlined text-[15px] text-primary">playlist_add</span>
            <span>List</span>
          </button>
          <button
            type="button"
            onClick={handleAddSongs}
            className="inline-flex items-center gap-1 rounded-full bg-primary text-on-primary px-3 py-1.5 font-label text-[12px]"
          >
            <span className="material-symbols-outlined text-[15px]">add</span>
            <span>Songs</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-sm px-page-margin pb-gutter-md">
        {/* Create Playlist Drawer */}
        {showPlaylistInput && (
          <form onSubmit={createPlaylist} className="rounded-xl bg-surface-container border border-primary/50 p-1.5 flex items-center gap-1.5">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist name..."
              className="flex-1 min-w-0 bg-transparent border-0 px-2.5 py-1.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant focus:ring-0"
            />
            <button type="submit" className="rounded-lg bg-primary text-on-primary px-3 py-1.5 font-label text-label-sm">
              Create
            </button>
          </form>
        )}

        {/* Playlist Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={
              activeFilter === 'all'
                ? 'shrink-0 rounded-full bg-surface-container-highest border border-primary/60 text-primary px-3 py-1 font-label text-[11px]'
                : 'shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant px-3 py-1 font-label text-[11px]'
            }
          >
            All ({tracks.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('liked')}
            className={
              activeFilter === 'liked'
                ? 'shrink-0 rounded-full bg-surface-container-highest border border-primary/60 text-primary px-3 py-1 font-label text-[11px]'
                : 'shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant px-3 py-1 font-label text-[11px]'
            }
          >
            Liked ({tracks.filter((t) => t.liked).length})
          </button>
          {playlists.map((pl) => (
            <div key={pl} className="inline-flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setActiveFilter(pl)}
                className={
                  activeFilter === pl
                    ? 'rounded-full bg-surface-container-highest border border-primary/60 text-primary px-3 py-1 font-label text-[11px]'
                    : 'rounded-full bg-surface-container border border-outline-variant text-on-surface-variant px-3 py-1 font-label text-[11px]'
                }
              >
                {pl}
              </button>
            </div>
          ))}
        </div>

        {!currentTrack ? (
          <section className="flex-1 flex flex-col items-center justify-center gap-gutter-md text-center py-10">
            <div className="w-20 h-20 rounded-2xl bg-surface-container border border-outline-variant flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px] text-primary">library_music</span>
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-headline-md text-on-surface">No songs added yet</h1>
              <p className="font-body text-body-sm text-on-surface-variant">
                Add songs from your phone &amp; organize them into playlists.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddSongs}
              className="rounded-full bg-primary text-on-primary px-5 py-2.5 font-label text-label-sm"
            >
              Choose songs
            </button>
          </section>
        ) : (
          <>
            {/* Now Playing Card */}
            <section className="rounded-2xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm">
              <div className="flex items-center gap-gutter-md">
                <div className="relative w-20 h-20 rounded-xl shrink-0 bg-gradient-to-br from-primary/25 via-surface-container-high to-tertiary/20 border border-outline-variant flex items-end justify-center gap-1 pb-5 overflow-hidden">
                  {[18, 30, 22, 34, 16].map((h, i) => (
                    <span
                      key={i}
                      className={`w-1.5 rounded-full bg-primary transition-all duration-300 ${
                        isPlaying ? 'animate-pulse' : 'opacity-35'
                      }`}
                      style={{ height: isPlaying ? `${h}px` : '8px', animationDelay: `${i * 120}ms` }}
                    />
                  ))}
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="font-label text-[10px] tracking-wider text-primary">
                    {isPlaying ? 'PLAYING' : 'PAUSED'}
                  </span>
                  <h1 className="font-headline text-title-md text-on-surface truncate">{currentTrack.title}</h1>
                  <span className="font-body text-body-sm text-on-surface-variant truncate">{currentTrack.artist}</span>
                </div>

                <div className="flex flex-col items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Toggle favorite"
                    onClick={() =>
                      setTracks((prev) =>
                        prev.map((t) => (t.id === currentTrack.id ? { ...t, liked: !t.liked } : t))
                      )
                    }
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors ${
                      currentTrack.liked
                        ? 'text-primary bg-primary-container/60'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[19px]"
                      style={{ fontVariationSettings: currentTrack.liked ? "'FILL' 1" : "'FILL' 0" }}
                    >
                      favorite
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    aria-label="Change playback speed"
                    className="rounded-full bg-surface-container-high border border-outline-variant px-2 py-0.5 font-label text-[10px] text-primary tabular-nums"
                  >
                    {speed}x
                  </button>
                </div>
              </div>

              {!nativeBridge.isAndroidApp() && (
                <div className="flex flex-col gap-1 pt-1">
                  <div className="relative h-4 flex items-center">
                    <div className="w-full h-1.5 rounded-full bg-surface-container-highest overflow-hidden">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${progressPct}%` }} />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={duration || 1}
                      value={Math.min(progressSec, duration || 1)}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setProgressSec(val);
                        if (audioRef.current) audioRef.current.currentTime = val;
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
              )}

              {/* Transport Controls */}
              <div className="flex items-center justify-between px-1 pt-1">
                <button
                  type="button"
                  aria-label="Shuffle"
                  onClick={() => setShuffle((s) => !s)}
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-full ${
                    shuffle ? 'text-primary bg-surface-container-highest' : 'text-on-surface-variant'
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
                  onClick={handleTogglePlay}
                  className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary text-on-primary shadow-sm active:scale-95 transition-transform"
                >
                  <span className="material-symbols-outlined text-[30px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {isPlaying ? 'pause' : 'play_arrow'}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label="Stop"
                  onClick={stopPlayback}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:text-error hover:bg-surface-container-high"
                >
                  <span className="material-symbols-outlined text-[24px]">stop</span>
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
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-full ${
                    repeat ? 'text-primary bg-surface-container-highest' : 'text-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">repeat</span>
                </button>
              </div>

              {/* Volume */}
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

            {/* Queue */}
            <section className="flex flex-col gap-gutter-xs">
              {visibleTracks.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant text-center py-4">
                  No songs in this list yet.
                </p>
              ) : (
                visibleTracks.map((track) => {
                  const realIdx = tracks.findIndex((t) => t.id === track.id);
                  const active = realIdx === currentIndex;
                  const canAddToActivePlaylist = activeFilter !== 'all' && activeFilter !== 'liked';
                  return (
                    <div
                      key={track.id}
                      className={`rounded-xl border px-gutter-md py-2 flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-surface-container-high border-primary/60'
                          : 'bg-surface-container border-outline-variant'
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
                        <span className={`material-symbols-outlined text-[18px] shrink-0 ${active ? 'text-primary' : 'text-on-surface-variant'}`}>
                          {active && isPlaying ? 'equalizer' : 'music_note'}
                        </span>
                        <span className={`font-body text-body-sm truncate ${active ? 'text-primary font-medium' : 'text-on-surface'}`}>
                          {track.title}
                        </span>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        {playlists.length > 0 && !canAddToActivePlaylist && (
                          <button
                            type="button"
                            aria-label={`Add ${track.title} to playlist ${playlists[0]}`}
                            onClick={() => toggleTrackInPlaylist(track.id, playlists[0])}
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${
                              track.playlists.includes(playlists[0]) ? 'text-primary' : 'text-on-surface-variant'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[15px]">playlist_add_check</span>
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${track.title}`}
                          onClick={() => removeTrack(track.id)}
                          className="inline-flex items-center justify-center w-6 h-6 rounded-full text-on-surface-variant hover:text-error"
                        >
                          <span className="material-symbols-outlined text-[15px]">close</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
