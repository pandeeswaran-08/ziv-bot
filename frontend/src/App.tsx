import { lazy, Suspense, useState, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './components/ThemeContext';
import { AuthProvider, useAuth } from './components/AuthContext';
import { SplashScreen } from './components/SplashScreen';
import { LoginScreen } from './screens/LoginScreen';

const AgentHubScreen = lazy(() =>
  import('./screens/AgentHubScreen').then((m) => ({ default: m.AgentHubScreen }))
);
const ChatScreen = lazy(() => import('./screens/ChatScreen').then((m) => ({ default: m.ChatScreen })));
const TasksScreen = lazy(() => import('./screens/TasksScreen').then((m) => ({ default: m.TasksScreen })));
const NotesPdfsScreen = lazy(() =>
  import('./screens/NotesPdfsScreen').then((m) => ({ default: m.NotesPdfsScreen }))
);
const VoiceModeScreen = lazy(() =>
  import('./screens/VoiceModeScreen').then((m) => ({ default: m.VoiceModeScreen }))
);
const MusicScreen = lazy(() => import('./screens/MusicScreen').then((m) => ({ default: m.MusicScreen })));
const ProfileScreen = lazy(() => import('./screens/ProfileScreen').then((m) => ({ default: m.ProfileScreen })));

function RouteFallback() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[100dvh]">
      <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginScreen />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <AgentHubScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/chat"
          element={
            <RequireAuth>
              <ChatScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/tasks"
          element={
            <RequireAuth>
              <TasksScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/notes"
          element={
            <RequireAuth>
              <NotesPdfsScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/voice"
          element={
            <RequireAuth>
              <VoiceModeScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/music"
          element={
            <RequireAuth>
              <MusicScreen />
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfileScreen />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <ThemeProvider>
      <AuthProvider>
        {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
        <div className="min-h-[100dvh] w-full bg-background text-on-surface flex justify-center transition-colors duration-200">
          <div className="w-full max-w-[460px] min-h-[100dvh] flex flex-col sm:border-x sm:border-outline-variant/40 relative">
            <HashRouter>
              <AppRoutes />
            </HashRouter>
          </div>
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}
