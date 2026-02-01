import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import { Feed, Profile, Messages, Create, Explore, Auth, Reels } from './pages';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import './App.css';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex-center" style={{ height: '100vh', background: 'black' }}>
        <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png" alt="Loading" style={{ width: 80, height: 80 }} />
      </div>
    );
  }

  return (
    <Router>
      <div className="app-container">
        {session && <Sidebar user={session.user} />}
        <main className={session ? 'main-content' : 'full-content'}>
          <Routes>
            <Route path="/" element={session ? <Feed /> : <Navigate to="/auth" />} />
            <Route path="/auth" element={!session ? <Auth /> : <Navigate to="/" />} />
            <Route path="/explore" element={session ? <Explore /> : <Navigate to="/auth" />} />
            <Route path="/reels" element={session ? <Reels /> : <Navigate to="/auth" />} />
            <Route path="/messages" element={session ? <Messages /> : <Navigate to="/auth" />} />
            <Route path="/create" element={session ? <Create /> : <Navigate to="/auth" />} />
            <Route path="/profile/:username" element={session ? <Profile /> : <Navigate to="/auth" />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
