import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MiniParticleAvatar } from '../components/MiniParticleAvatar';
import { BottomNav } from '../components/BottomNav';
import { useAuth } from '../components/AuthContext';
import { useTheme } from '../components/ThemeContext';

function countSaved(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export function ProfileScreen() {
  const { user, signIn, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name ?? '');

  const [bannerUrl, setBannerUrl] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('ziv-profile-banner');
    } catch {
      return null;
    }
  });
  const [photoUrl, setPhotoUrl] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('ziv-profile-photo');
    } catch {
      return null;
    }
  });

  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const handleImagePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string | null) => void,
    storageKey: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      setter(dataUrl);
      if (dataUrl) {
        try {
          window.localStorage.setItem(storageKey, dataUrl);
        } catch {
          // ignore quota errors
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const routinesCount = countSaved('ziv-routines-v2');
  const tasksCount = countSaved('ziv-tasks-v2');
  const notesCount = countSaved('ziv-notes');
  const alarmsCount = countSaved('ziv-alarms-v2');

  const saveName = () => {
    const clean = nameInput.trim();
    if (!clean || !user) {
      setEditingName(false);
      return;
    }
    signIn({ ...user, name: clean });
    setEditingName(false);
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between relative overflow-x-hidden">
      <input
        ref={bannerInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => handleImagePick(e, setBannerUrl, 'ziv-profile-banner')}
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => handleImagePick(e, setPhotoUrl, 'ziv-profile-photo')}
      />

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
          <span className="font-headline text-headline-md text-on-surface">Profile</span>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-gutter-md px-page-margin pb-gutter-md">
        {/* Banner & Avatar Card */}
        <section className="rounded-xl bg-surface-container border border-outline-variant overflow-hidden shadow-sm">
          <div className="relative w-full h-28 bg-gradient-to-r from-primary/25 via-surface-container-high to-tertiary/20">
            {bannerUrl && (
              <img src={bannerUrl} alt="Profile banner" className="w-full h-full object-cover" />
            )}
            <div className="absolute bottom-2 right-2 flex items-center gap-1">
              {bannerUrl && (
                <button
                  type="button"
                  aria-label="Remove banner"
                  onClick={() => {
                    setBannerUrl(null);
                    try {
                      window.localStorage.removeItem('ziv-profile-banner');
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm border border-outline-variant text-on-surface-variant hover:text-error"
                >
                  <span className="material-symbols-outlined text-[15px]">close</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => bannerInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-full bg-background/80 backdrop-blur-sm border border-outline-variant px-2.5 py-1 font-label text-[11px] text-on-surface"
              >
                <span className="material-symbols-outlined text-[14px] text-primary">add_photo_alternate</span>
                <span>{bannerUrl ? 'Change' : 'Banner'}</span>
              </button>
            </div>
          </div>

          <div className="px-gutter-md pb-gutter-md flex flex-col items-center text-center">
            <div className="relative -mt-10 mb-2">
              <div className="w-20 h-20 rounded-full bg-surface-container-lowest border-4 border-surface-container ring-1 ring-primary/40 overflow-hidden flex items-center justify-center">
                {photoUrl ? (
                  <img src={photoUrl} alt="Profile photo" className="w-full h-full object-cover" />
                ) : (
                  <MiniParticleAvatar />
                )}
              </div>
              <button
                type="button"
                aria-label="Change profile photo"
                onClick={() => photoInputRef.current?.click()}
                className="absolute bottom-0 right-0 inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary text-on-primary border-2 border-surface-container"
              >
                <span className="material-symbols-outlined text-[14px]">photo_camera</span>
              </button>
            </div>

            {editingName ? (
              <div className="flex items-center gap-1.5 mt-1">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="rounded-lg bg-surface-container-low border border-outline-variant px-2.5 py-1 font-body text-body-sm text-on-surface focus:border-primary focus:ring-0"
                />
                <button
                  type="button"
                  onClick={saveName}
                  className="rounded-full bg-primary text-on-primary px-3 py-1 font-label text-[12px]"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <h1 className="font-headline text-headline-md text-on-surface">
                  {user?.name || 'ZIV User'}
                </h1>
                <button
                  type="button"
                  aria-label="Edit name"
                  onClick={() => {
                    setNameInput(user?.name ?? '');
                    setEditingName(true);
                  }}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-full text-on-surface-variant hover:text-primary"
                >
                  <span className="material-symbols-outlined text-[16px]">edit</span>
                </button>
              </div>
            )}

            <p className="font-body text-body-sm text-on-surface-variant">{user?.email}</p>
          </div>
        </section>

        {/* Real Activity Counts */}
        <section className="grid grid-cols-4 gap-2">
          {[
            { label: 'Routines', value: routinesCount, color: 'text-primary' },
            { label: 'Tasks', value: tasksCount, color: 'text-tertiary' },
            { label: 'Notes', value: notesCount, color: 'text-success' },
            { label: 'Alarms', value: alarmsCount, color: 'text-secondary' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-surface-container border border-outline-variant py-3 px-2 flex flex-col items-center gap-0.5 shadow-sm"
            >
              <span className={`font-headline text-title-md tabular-nums ${stat.color}`}>
                {stat.value}
              </span>
              <span className="font-label text-[10px] text-on-surface-variant">{stat.label}</span>
            </div>
          ))}
        </section>

        {/* Preferences */}
        <section className="rounded-xl bg-surface-container border border-outline-variant divide-y divide-outline-variant/50 shadow-sm">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full px-gutter-md py-3 flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-primary">
                {isDark ? 'dark_mode' : 'light_mode'}
              </span>
              <div className="flex flex-col">
                <span className="font-body text-body-sm text-on-surface">Appearance</span>
                <span className="font-label text-[11px] text-on-surface-variant">
                  {isDark ? 'Night Mode' : 'Day Mode'}
                </span>
              </div>
            </div>
            <span className="rounded-full bg-surface-container-high border border-outline-variant px-2.5 py-0.5 font-label text-[11px] text-primary">
              Switch
            </span>
          </button>

          <Link to="/music" className="w-full px-gutter-md py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-secondary">music_note</span>
              <div className="flex flex-col">
                <span className="font-body text-body-sm text-on-surface">Music Player</span>
                <span className="font-label text-[11px] text-on-surface-variant">Play songs from your phone</span>
              </div>
            </div>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">chevron_right</span>
          </Link>

          <div className="w-full px-gutter-md py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[20px] text-success">wifi</span>
              <span className="font-body text-body-sm text-on-surface">Connection</span>
            </div>
            <span className="font-label text-[11px] text-success">
              {navigator.onLine ? 'Online' : 'Offline'}
            </span>
          </div>
        </section>

        {/* Sign Out */}
        <button
          type="button"
          onClick={signOut}
          className="w-full rounded-full bg-surface-container border border-error/40 text-error py-2.5 font-label text-label-sm flex items-center justify-center gap-1.5 hover:bg-error-container/30 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">logout</span>
          <span>Sign out</span>
        </button>
      </main>

      <BottomNav />
    </div>
  );
}
