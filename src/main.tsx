import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AppProvider } from './providers/AppProvider';
import { FirebaseStatusBadge } from './components/FirebaseStatusBadge';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
      <FirebaseStatusBadge />
    </AppProvider>
  </StrictMode>
);
