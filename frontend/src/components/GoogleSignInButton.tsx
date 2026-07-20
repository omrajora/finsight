import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';

// Real Google Sign-In using Google Identity Services (GIS).
// Requires a VITE_GOOGLE_CLIENT_ID env var pointing at a real OAuth Client ID
// (see backend/.env.example for setup steps). Renders nothing if not configured.
declare global {
  interface Window {
    google?: any;
  }
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

export default function GoogleSignInButton({ onError }: { onError?: (msg: string) => void }) {
  const { loginWithGoogle } = useAuth();
  const divRef = useRef<HTMLDivElement>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID) return;
    if (window.google) { setScriptLoaded(true); return; }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => setScriptLoaded(true);
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    if (!scriptLoaded || !CLIENT_ID || !window.google || !divRef.current) return;
    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: async (response: { credential: string }) => {
        try {
          await loginWithGoogle(response.credential);
          window.location.href = '/';
        } catch (err) {
          onError?.(err instanceof Error ? err.message : 'Google sign-in failed.');
        }
      },
    });
    window.google.accounts.id.renderButton(divRef.current, {
      theme: 'filled_black', size: 'large', width: 320, shape: 'rectangular',
    });
  }, [scriptLoaded]);

  if (!CLIENT_ID) {
    return (
      <div className="text-xs text-paper-dim border border-dashed border-line rounded-md px-3 py-2 text-center">
        Google sign-in isn't configured yet. Set <code>VITE_GOOGLE_CLIENT_ID</code> in{' '}
        <code>frontend/.env</code> and <code>GOOGLE_CLIENT_ID</code> in <code>backend/.env</code>.
      </div>
    );
  }

  return <div ref={divRef} className="flex justify-center" />;
}
