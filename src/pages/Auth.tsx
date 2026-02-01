import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error, data } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            data: {
              username: username,
              full_name: fullName
            }
          }
        });
        if (error) throw error;
        
        if (data?.user && data.session === null) {
          setError("Signup successful! But email confirmation is required. Check your inbox or disable email confirmation in Supabase Dashboard -> Auth -> Providers -> Email.");
        }
      }
    } catch (err: any) {
      if (err.message.includes('rate limit')) {
        setError("Rate limit exceeded. Please wait 1 hour or disable 'Confirm Email' in your Supabase Dashboard -> Auth -> Providers -> Email.");
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page flex-center">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="auth-card"
      >
        <h1 className="logo-text" style={{ fontSize: 50, marginBottom: 30, fontFamily: 'Lobster' }}>Instagram</h1>
        
        <form onSubmit={handleSubmit} className="auth-form">
          <input 
            type="email" 
            placeholder="Email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
          />
          {!isLogin && (
            <>
              <input 
                type="text" 
                placeholder="Full Name" 
                value={fullName} 
                onChange={(e) => setFullName(e.target.value)} 
                required 
              />
              <input 
                type="text" 
                placeholder="Username" 
                value={username} 
                onChange={(e) => setUsername(e.target.value)} 
                required 
              />
            </>
          )}
          <input 
            type="password" 
            placeholder="Password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
          />
          
          <button type="submit" className="primary-btn" disabled={loading}>
            {loading ? 'Processing...' : (isLogin ? 'Log in' : 'Sign up')}
          </button>
        </form>

        {error && <p className="error-msg">{error}</p>}

        <div className="divider">
          <span>OR</span>
        </div>

        <button className="fb-btn">Log in with Facebook</button>
      </motion.div>

      <div className="switch-card auth-card">
        <p>
          {isLogin ? "Don't have an account?" : "Have an account?"}{' '}
          <button onClick={() => setIsLogin(!isLogin)} style={{ color: 'var(--accent)', fontWeight: '600' }}>
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </div>

      <style>{`
        .auth-page {
          height: 100vh;
          flex-direction: column;
          gap: 12px;
          background: #000;
        }
        .auth-card {
          background: #000;
          border: 1px solid var(--border);
          padding: 40px;
          width: 350px;
          text-align: center;
        }
        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .auth-form input {
          background: #121212;
          border: 1px solid var(--border);
          padding: 12px;
          border-radius: 4px;
          font-size: 12px;
        }
        .primary-btn {
          background: var(--accent);
          color: white;
          padding: 10px;
          border-radius: 8px;
          font-weight: 600;
          margin-top: 10px;
        }
        .primary-btn:disabled {
          opacity: 0.5;
        }
        .error-msg {
          color: var(--error);
          font-size: 14px;
          margin-top: 20px;
        }
        .divider {
          margin: 20px 0;
          position: relative;
          border-bottom: 1px solid var(--border);
        }
        .divider span {
          position: absolute;
          top: -10px;
          left: 50%;
          transform: translateX(-50%);
          background: #000;
          padding: 0 10px;
          color: var(--text-muted);
          font-size: 12px;
        }
        .fb-btn {
          color: #385185;
          font-weight: 600;
          font-size: 14px;
          margin-top: 10px;
        }
        .switch-card {
          padding: 20px;
        }
      `}</style>
    </div>
  );
};

export default Auth;
