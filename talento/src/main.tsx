import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './css/index.css';
import { router } from './router/router';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider router={router} />
        <FloatingWhatsApp />
        <Toaster
          position="top-center"
          toastOptions={{
            style: { background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: '14px', fontWeight: 600, fontFamily: 'var(--font-body)' },
            success: { iconTheme: { primary: 'var(--forest)', secondary: '#fff' } },
          }}
        />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
