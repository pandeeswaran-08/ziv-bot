import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MiniParticleAvatar } from '../components/MiniParticleAvatar';
import { useTheme } from '../components/ThemeContext';
import { useAuth } from '../components/AuthContext';
import { API_BASE_URL } from '../services/apiConfig';

export function LoginScreen() {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { signIn } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
          // ignore if image exceeds quota
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (isSignUp && !cleanName) {
      setError('Enter your name.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email.');
      return;
    }
    if (password.length < 8 && isSignUp) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      if (isSignUp) {
        const regRes = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            password,
            display_name: cleanName,
          }),
        });
        const regData = await regRes.json().catch(() => ({}));
        if (!regRes.ok) {
          throw new Error(regData?.error?.message || 'Could not create account.');
        }
      }

      const loginRes = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const loginData = await loginRes.json().catch(() => ({}));
      if (!loginRes.ok || !loginData?.access_token) {
        throw new Error(loginData?.error?.message || 'Invalid email or password.');
      }

      signIn(
        {
          email: cleanEmail,
          name: cleanName || cleanEmail.split('@')[0],
        },
        loginData.access_token
      );
      navigate('/', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-between px-page-margin py-gutter-md relative overflow-x-hidden">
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
      <header className="flex items-center justify-between">
        <span className="font-headline text-title-md text-on-surface tracking-tight">ZIV Mini</span>
        <button
          type="button"
          aria-label={isDark ? 'Switch to day mode' : 'Switch to night mode'}
          onClick={toggleTheme}
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container border border-outline-variant text-primary hover:bg-surface-container-high transition-colors"
        >
          <span className="material-symbols-outlined text-title-md">
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center gap-gutter-md py-gutter-sm">
        {/* Banner + Overlapping Profile Photo */}
        <div className="flex flex-col items-center">
          <div className="relative w-full h-24 rounded-xl border border-outline-variant overflow-hidden bg-gradient-to-r from-primary/25 via-surface-container-high to-tertiary/20">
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
                className="inline-flex items-center gap-1 rounded-full bg-background/80 backdrop-blur-sm border border-outline-variant px-2.5 py-1 font-label text-[11px] text-on-surface hover:border-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[14px] text-primary">add_photo_alternate</span>
                <span>{bannerUrl ? 'Change' : 'Banner'}</span>
              </button>
            </div>
          </div>

          <div className="relative -mt-9">
            <div className="w-[72px] h-[72px] rounded-full bg-surface-container-lowest border-2 border-background ring-1 ring-primary/40 overflow-hidden flex items-center justify-center">
              {photoUrl ? (
                <img src={photoUrl} alt="Profile photo" className="w-full h-full object-cover" />
              ) : (
                <MiniParticleAvatar />
              )}
            </div>
            <button
              type="button"
              aria-label="Upload profile photo"
              onClick={() => photoInputRef.current?.click()}
              className="absolute bottom-0 right-0 inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary text-on-primary border-2 border-background"
            >
              <span className="material-symbols-outlined text-[13px]">photo_camera</span>
            </button>
          </div>

          <div className="text-center mt-2">
            <h1 className="font-headline text-headline-lg text-on-surface">
              {isSignUp ? 'Create account' : 'Welcome back'}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant">
              {isSignUp ? 'Create your ZIV Mini account to get started.' : 'Sign in to continue to ZIV Mini.'}
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-surface-container border border-outline-variant p-gutter-md flex flex-col gap-gutter-sm shadow-sm"
        >
          <div
            role="tablist"
            aria-label="Account mode"
            className="grid grid-cols-2 gap-1 rounded-full bg-surface-container-low p-1 border border-outline-variant/60 mb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isSignUp}
              onClick={() => {
                setIsSignUp(false);
                setError('');
              }}
              className={
                !isSignUp
                  ? 'rounded-full bg-surface-container-highest text-primary py-1.5 font-label text-label-sm transition-colors'
                  : 'rounded-full text-on-surface-variant py-1.5 font-label text-label-sm hover:text-on-surface transition-colors'
              }
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignUp}
              onClick={() => {
                setIsSignUp(true);
                setError('');
              }}
              className={
                isSignUp
                  ? 'rounded-full bg-surface-container-highest text-primary py-1.5 font-label text-label-sm transition-colors'
                  : 'rounded-full text-on-surface-variant py-1.5 font-label text-label-sm hover:text-on-surface transition-colors'
              }
            >
              Sign up
            </button>
          </div>

          {isSignUp && (
            <label className="relative flex items-center">
              <span className="sr-only">Name</span>
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 pointer-events-none">
                person
              </span>
              <input
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-lg bg-surface-container-low border border-outline-variant pl-10 pr-3 py-2.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-0"
              />
            </label>
          )}

          <label className="relative flex items-center">
            <span className="sr-only">Email</span>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 pointer-events-none">
              mail
            </span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full rounded-lg bg-surface-container-low border border-outline-variant pl-10 pr-3 py-2.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-0"
            />
          </label>

          <label className="relative flex items-center">
            <span className="sr-only">Password</span>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 pointer-events-none">
              lock
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignUp ? 'Password (min 8 chars)' : 'Password'}
              className="w-full rounded-lg bg-surface-container-low border border-outline-variant pl-10 pr-10 py-2.5 font-body text-body-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:ring-0"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-1.5 inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]">
                {showPassword ? 'visibility_off' : 'visibility'}
              </span>
            </button>
          </label>

          {error && (
            <p className="font-body text-[12px] text-error rounded-md bg-error-container/50 border border-error/30 px-3 py-1.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-primary text-on-primary py-2.5 mt-1 font-label text-label-lg hover:opacity-90 transition-opacity active:scale-[0.99] disabled:opacity-60"
          >
            {loading ? 'Please wait...' : isSignUp ? 'Create account' : 'Sign in'}
          </button>
        </form>
      </main>

      <footer className="text-center pb-1">
        <p className="font-label text-[11px] text-on-surface-variant">
          Private personal workspace · ZIV Mini
        </p>
      </footer>
    </div>
  );
}
