import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';

const SuggestionSidebar: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [suggestions, setSuggestions] = useState<Profile[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get current user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      setCurrentUser(profile);

      // Get users I am already following
      const { data: followingData } = await supabase
        .from('followers')
        .select('following_id')
        .eq('follower_id', user.id);
      
      const ids = new Set(followingData?.map(f => f.following_id) || []);
      setFollowingIds(ids);

      // Get suggestions (other users I don't follow yet)
      const { data: otherUsers } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user.id)
        .limit(10);
      
      // Filter out those already followed
      const filtered = (otherUsers || []).filter(u => !ids.has(u.id)).slice(0, 5);
      setSuggestions(filtered);
    } catch (err) {
      console.error('Error loading suggestions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async (targetId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (followingIds.has(targetId)) {
        // Unfollow
        await supabase
          .from('followers')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', targetId);
        
        const newIds = new Set(followingIds);
        newIds.delete(targetId);
        setFollowingIds(newIds);
      } else {
        // Follow
        await supabase
          .from('followers')
          .insert({
            follower_id: user.id,
            following_id: targetId
          });
        
        const newIds = new Set(followingIds);
        newIds.add(targetId);
        setFollowingIds(newIds);

        // Notify (simplified)
        await supabase.from('notifications').insert({
          user_id: targetId,
          actor_id: user.id,
          type: 'follow'
        });
      }
    } catch (err) {
      console.error('Error following/unfollowing:', err);
    }
  };

  if (loading) return null;

  return (
    <div className="sidebar-right">
      {currentUser && (
        <div className="user-profile-summary">
          <div className="avatar-med">
             <img src={currentUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.username}`} alt="my profile" />
          </div>
          <div className="user-info">
            <span className="info-username">{currentUser.username}</span>
            <span className="info-name">{currentUser.full_name}</span>
          </div>
          <button className="text-btn">Switch</button>
        </div>
      )}

      {suggestions.length > 0 && (
        <>
          <div className="suggestions-header">
            <span>Suggested for you</span>
            <button className="see-all">See All</button>
          </div>

          <div className="suggestions-list">
            {suggestions.map(user => (
              <div key={user.id} className="suggestion-item">
                <div className="avatar-small">
                  <img src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} alt={user.username} />
                </div>
                <div className="user-info">
                  <span className="info-username">{user.username}</span>
                  <span className="info-reason">Suggested for you</span>
                </div>
                <button 
                  className={`text-btn ${followingIds.has(user.id) ? 'followed' : ''}`}
                  onClick={() => handleFollow(user.id)}
                >
                  {followingIds.has(user.id) ? 'Following' : 'Follow'}
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="sidebar-footer-links">
        <p>About • Help • Press • API • Jobs • Privacy • Terms • Locations • Language • Meta Verified</p>
        <p className="copyright">© 2026 INSTAGRAM FROM META</p>
      </div>

      <style>{`
        .sidebar-right {
          padding: 20px 0;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .user-profile-summary {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 12px;
        }
        .avatar-med {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          overflow: hidden;
          background: var(--surface);
        }
        .avatar-med img { width: 100%; height: 100%; object-fit: cover; }
        .user-info { flex: 1; display: flex; flex-direction: column; }
        .info-username { font-weight: 600; font-size: 14px; color: var(--text-main); }
        .info-name, .info-reason { color: var(--text-muted); font-size: 14px; }
        .info-reason { font-size: 12px; }
        .text-btn { color: var(--accent); font-size: 12px; font-weight: 600; border: none; background: none; cursor: pointer; }
        .text-btn:hover { color: white; }
        .text-btn.followed { color: var(--text-muted); }
        
        .suggestions-header {
          display: flex;
          justify-content: space-between;
          font-size: 14px;
          font-weight: 600;
          color: var(--text-muted);
          margin-bottom: 12px;
        }
        .see-all { color: var(--text-main); font-size: 12px; cursor: pointer; border: none; background: none; font-weight: 600; }
        
        .suggestion-item {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 16px;
        }
        .avatar-small { width: 32px; height: 32px; border-radius: 50%; overflow: hidden; background: var(--surface); }
        .avatar-small img { width: 100%; height: 100%; object-fit: cover; }
        
        .sidebar-footer-links {
          color: #737373;
          font-size: 12px;
          line-height: 1.5;
        }
        .copyright { margin-top: 20px; text-transform: uppercase; font-size: 12px; }
      `}</style>
    </div>
  );
};

export default SuggestionSidebar;
