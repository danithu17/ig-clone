import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Search, Compass, Tv2, MessageCircle, Heart, PlusSquare, User, LogOut } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface SidebarProps {
  user: any;
}

const Sidebar: React.FC<SidebarProps> = ({ user }) => {
  const navItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: Search, label: 'Search', path: '/search' },
    { icon: Compass, label: 'Explore', path: '/explore' },
    { icon: Tv2, label: 'Reels', path: '/reels' },
    { icon: MessageCircle, label: 'Messages', path: '/messages' },
    { icon: Heart, label: 'Notifications', path: '/notifications' },
    { icon: PlusSquare, label: 'Create', path: '/create' },
    { icon: User, label: 'Profile', path: `/profile/me` },
  ];

  return (
    <div className="sidebar">
      <div className="logo-container">
        <h1 className="logo-text">Instagram</h1>
        <div className="logo-icon">
           <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png" width="24" height="24" />
        </div>
      </div>

      <nav className="nav-links">
        {navItems.map((item) => (
          <NavLink 
            key={item.label} 
            to={item.path === '/profile/me' ? `/profile/${user?.user_metadata?.username || 'me'}` : item.path} 
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            {({ isActive }) => (
              <>
                <item.icon size={26} strokeWidth={isActive ? 3 : 2} />
                <span className="nav-text">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="nav-item" onClick={() => supabase.auth.signOut()}>
          <LogOut size={26} />
          <span className="nav-text">Logout</span>
        </button>
      </div>

      <style>{`
        .sidebar {
          width: 245px;
          height: 100vh;
          position: fixed;
          left: 0;
          top: 0;
          border-right: 1px solid var(--border);
          padding: 8px 12px 20px 12px;
          display: flex;
          flex-direction: column;
          z-index: 100;
          background: black;
          transition: width 0.3s ease;
        }

        .logo-container {
          padding: 25px 12px 35px 12px;
        }

        .logo-text {
          font-family: 'Lobster', cursive;
          font-size: 32px;
          font-weight: 400;
        }

        .logo-icon {
          display: none;
        }

        .nav-links {
          flex: 1;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 12px;
          margin: 4px 0;
          border-radius: 8px;
          text-decoration: none;
          color: var(--text-main);
          transition: background 0.2s ease;
        }

        .nav-item:hover {
          background: var(--surface-hover);
        }

        .nav-item.active {
          font-weight: bold;
        }

        .nav-text {
          font-size: 16px;
        }

        @media (max-width: 1263px) {
          .sidebar { width: 72px; padding: 12px 0; align-items: center; }
          .nav-text, .logo-text { display: none; }
          .logo-icon { display: block; }
          .nav-item { justify-content: center; padding: 12px; width: 50px; height: 50px; }
          .logo-container { padding: 20px 0; }
        }

        @media (max-width: 767px) {
          .sidebar {
            width: 100%;
            height: 50px;
            bottom: 0;
            top: auto;
            flex-direction: row;
            padding: 0;
            border-right: none;
            border-top: 1px solid var(--border);
            justify-content: space-around;
          }
          .logo-container, .sidebar-footer, .nav-text { display: none; }
          .nav-links { display: flex; width: 100%; justify-content: space-around; }
          .nav-item { margin: 0; }
        }
      `}</style>
    </div>
  );
};

export default Sidebar;
