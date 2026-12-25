import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AgentHubScreen } from './screens/AgentHubScreen';
import { ThemeProvider } from './components/ThemeContext';

const ChatScreen = lazy(() => import('./screens/ChatScreen').then((m) => ({ default: m.ChatScreen })));
const TasksScreen = lazy(() => import('./screens/TasksScreen').then((m) => ({ default: m.TasksScreen })));
const NotesPdfsScreen = lazy(() =>
  import('./screens/NotesPdfsScreen').then((m) => ({ default: m.NotesPdfsScreen }))
);
const KnowledgeBaseScreen = lazy(() =>
  import('./screens/KnowledgeBaseScreen').then((m) => ({ default: m.KnowledgeBaseScreen }))
);
const VoiceModeScreen = lazy(() =>
  import('./screens/VoiceModeScreen').then((m) => ({ default: m.VoiceModeScreen }))
);
const LoginScreen = lazy(() => import('./screens/LoginScreen').then((m) => ({ default: m.LoginScreen })));
const MusicScreen = lazy(() => import('./screens/MusicScreen').then((m) => ({ default: m.MusicScreen })));

function RouteFallback() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[100dvh]">
      <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <div className="min-h-[100dvh] w-full bg-background text-on-surface flex justify-center transition-colors duration-200">
        <div className="w-full max-w-[460px] min-h-[100dvh] flex flex-col sm:border-x sm:border-outline-variant/40 relative">
          <HashRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<AgentHubScreen />} />
                <Route path="/chat" element={<ChatScreen />} />
                <Route path="/tasks" element={<TasksScreen />} />
                <Route path="/notes" element={<NotesPdfsScreen />} />
                <Route path="/knowledge" element={<KnowledgeBaseScreen />} />
                <Route path="/voice" element={<VoiceModeScreen />} />
                <Route path="/login" element={<LoginScreen />} />
                <Route path="/music" element={<MusicScreen />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </HashRouter>
        </div>
      </div>
    </ThemeProvider>
  );
}
