import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Settings, Grid, Bookmark, UserSquare } from 'lucide-react';
import type { Profile as UserProfile, Post } from '../types';

const Profile: React.FC = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isMe, setIsMe] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ followers: 0, following: 0 });

  useEffect(() => {
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        navigate('/auth');
        return;
      }

      let profileData: UserProfile | null = null;

      if (!username || username === 'me') {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentUser.id)
          .single();
        if (error) throw error;
        profileData = data;
        setIsMe(true);
      } else {
        // Check if the param looks like a UUID
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(username);
        
        let query = supabase.from('profiles').select('*');
        
        if (isUUID) {
            query = query.or(`id.eq.${username},username.eq.${username}`);
        } else {
            query = query.eq('username', username);
        }

        const { data, error } = await query.single();
        
        if (error) throw error;
        profileData = data;
        setIsMe(data.id === currentUser.id);

        // Check if following
        const { count } = await supabase
          .from('followers')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', currentUser.id)
          .eq('following_id', data.id);
        
        setIsFollowing(!!count);
      }

      setProfile(profileData);

      if (profileData) {
        // Fetch posts
        const { data: postData } = await supabase
          .from('posts')
          .select('*')
          .eq('user_id', profileData.id)
          .order('created_at', { ascending: false });
        
        setPosts(postData || []);

        // Fetch stats
        const { count: followersCount } = await supabase
          .from('followers')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', profileData.id);
        
        const { count: followingCount } = await supabase
          .from('followers')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', profileData.id);

        setStats({
          followers: followersCount || 0,
          following: followingCount || 0
        });
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowAction = async () => {
    if (!profile || isMe) return;
    
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) return;

      if (isFollowing) {
        await supabase
          .from('followers')
          .delete()
          .eq('follower_id', currentUser.id)
          .eq('following_id', profile.id);
        setIsFollowing(false);
        setStats(prev => ({ ...prev, followers: prev.followers - 1 }));
      } else {
        await supabase
          .from('followers')
          .insert({
            follower_id: currentUser.id,
            following_id: profile.id
          });
        setIsFollowing(true);
        setStats(prev => ({ ...prev, followers: prev.followers + 1 }));

        // Notify
        await supabase.from('notifications').insert({
          user_id: profile.id,
          actor_id: currentUser.id,
          type: 'follow'
        });
      }
    } catch (err) {
      console.error('Error toggling follow:', err);
    }
  };

  if (loading) return (
    <div className="flex-center" style={{ height: '70vh' }}>
      <div className="profile-loading-spinner"></div>
    </div>
  );

  if (!profile) return (
    <div className="flex-center" style={{ height: '70vh', flexDirection: 'column', gap: '20px' }}>
      <h2>Sorry, this page isn't available.</h2>
      <p>The link you followed may be broken, or the page may have been removed.</p>
      <button className="primary-btn" onClick={() => navigate('/')}>Go back to Instagram</button>
    </div>
  );

  return (
    <div className="profile-page container">
      <header className="profile-header">
        <div className="profile-avatar-container">
          <div className="avatar-xl">
            <img src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.username}`} alt="avatar" />
          </div>
        </div>
        
        <div className="profile-details">
          <div className="profile-top-row">
            <h2 className="username">{profile.username}</h2>
            <div className="action-btns">
              {isMe ? (
                <>
                  <button className="secondary-btn">Edit Profile</button>
                  <button className="secondary-btn">View Archive</button>
                  <button className="icon-btn"><Settings size={20} /></button>
                </>
              ) : (
                <>
                  <button 
                    className={isFollowing ? 'secondary-btn' : 'primary-btn'}
                    onClick={handleFollowAction}
                    style={{ padding: '7px 24px' }}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>
                  <button className="secondary-btn">Message</button>
                </>
              )}
            </div>
          </div>

          <div className="profile-stats">
            <span><strong>{posts.length}</strong> posts</span>
            <span><strong>{stats.followers}</strong> followers</span>
            <span><strong>{stats.following}</strong> following</span>
          </div>

          <div className="profile-bio">
            <p className="full-name">{profile.full_name}</p>
            <p className="bio-text" style={{ whiteSpace: 'pre-wrap' }}>{profile.bio || 'No bio yet.'}</p>
            {profile.website && (
              <a href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`} 
                 target="_blank" 
                 rel="noreferrer" 
                 className="website-link"
              >
                {profile.website}
              </a>
            )}
          </div>
        </div>
      </header>

      <div className="profile-tabs">
        <button className="tab active"><Grid size={12} /> POSTS</button>
        <button className="tab"><Bookmark size={12} /> SAVED</button>
        <button className="tab"><UserSquare size={12} /> TAGGED</button>
      </div>

      <div className="posts-grid">
        {posts.map(post => (
          <div key={post.id} className="grid-item">
            {post.media_type === 'video' ? (
              <video src={post.media_urls[0]} />
            ) : (
              <img src={post.media_urls[0]} alt="post" />
            )}
            <div className="grid-overlay flex-center">
               <span>❤️ {post.likes?.length || 0}</span>
               <span>💬 {post.comments?.length || 0}</span>
            </div>
          </div>
        ))}
        {posts.length === 0 && (
          <div className="no-posts flex-center">
            <div className="camera-icon-ring">
               <Grid size={40} />
            </div>
            <h2>No Posts Yet</h2>
          </div>
        )}
      </div>

      <style>{`
        .profile-page { padding-top: 30px; margin-bottom: 50px; }
        .profile-header { display: flex; gap: 80px; margin-bottom: 44px; padding: 0 20px; }
        .profile-avatar-container { flex: 0 0 150px; }
        .avatar-xl { width: 150px; height: 150px; border-radius: 50%; overflow: hidden; background: var(--surface); }
        .avatar-xl img { width: 100%; height: 100%; object-fit: cover; }
        
        .profile-details { flex: 1; display: flex; flex-direction: column; gap: 20px; }
        .profile-top-row { display: flex; align-items: center; gap: 20px; }
        .username { font-size: 20px; font-weight: 400; color: var(--text-main); }
        .action-btns { display: flex; gap: 8px; align-items: center; }
        .secondary-btn { background: var(--surface-hover); color: white; padding: 7px 16px; border-radius: 8px; font-size: 14px; font-weight: 600; border: none; cursor: pointer; }
        .primary-btn { background: var(--accent); color: white; border-radius: 8px; font-size: 14px; font-weight: 600; border: none; cursor: pointer; }
        
        .profile-stats { display: flex; gap: 40px; font-size: 16px; color: var(--text-main); }
        .profile-bio { font-size: 14px; line-height: 1.4; color: var(--text-main); }
        .full-name { font-weight: 600; margin-bottom: 2px; }
        .website-link { color: #E0E0E0; font-weight: 600; text-decoration: none; display: block; margin-top: 5px; }
        .website-link:hover { text-decoration: underline; }

        .profile-tabs {
          border-top: 1px solid var(--border);
          display: flex;
          justify-content: center;
          gap: 60px;
        }
        .tab {
          padding: 15px 0;
          font-size: 12px;
          letter-spacing: 1px;
          color: var(--text-muted);
          display: flex;
          align-items: center;
          gap: 6px;
          border-top: 1px solid transparent;
          margin-top: -1px;
          background: none;
          border: none;
          cursor: pointer;
        }
        .tab.active { color: var(--text-main); border-top: 1px solid var(--text-main); }
        
        .posts-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 4px;
          margin-top: 20px;
        }
        .grid-item {
          aspect-ratio: 1 / 1;
          background: var(--surface);
          position: relative;
          cursor: pointer;
          overflow: hidden;
        }
        .grid-item img, .grid-item video { width: 100%; height: 100%; object-fit: cover; transition: filter 0.2s; }
        .grid-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0,0,0,0.3);
          opacity: 0;
          transition: opacity 0.2s;
          gap: 20px;
          color: white;
          font-weight: 600;
        }
        .grid-item:hover .grid-overlay { opacity: 1; }
        .grid-item:hover img, .grid-item:hover video { filter: brightness(0.8); }
        
        .no-posts { grid-column: 1 / -1; flex-direction: column; padding: 60px 0; gap: 15px; color: var(--text-muted); }
        .camera-icon-ring {
           width: 80px; height: 80px; border: 2px solid var(--text-main); border-radius: 50%; display: flex; align-items: center; justify-content: center;
        }

        .profile-loading-spinner {
          width: 40px;
          height: 40px;
          border: 3px solid var(--border);
          border-top: 3px solid var(--accent);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

        @media (max-width: 767px) {
          .profile-header { flex-direction: column; gap: 30px; align-items: center; text-align: center; }
          .profile-top-row { flex-direction: column; }
          .profile-stats { justify-content: space-around; width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default Profile;
