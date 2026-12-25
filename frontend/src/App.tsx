import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AgentHubScreen } from './screens/AgentHubScreen';
import { ChatScreen } from './screens/ChatScreen';
import { TasksScreen } from './screens/TasksScreen';
import { NotesPdfsScreen } from './screens/NotesPdfsScreen';
import { KnowledgeBaseScreen } from './screens/KnowledgeBaseScreen';
import { VoiceModeScreen } from './screens/VoiceModeScreen';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<AgentHubScreen />} />
        <Route path="/chat" element={<ChatScreen />} />
        <Route path="/tasks" element={<TasksScreen />} />
        <Route path="/notes" element={<NotesPdfsScreen />} />
        <Route path="/knowledge" element={<KnowledgeBaseScreen />} />
        <Route path="/voice" element={<VoiceModeScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
