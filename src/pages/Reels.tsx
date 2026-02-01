import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Heart, MessageCircle, Send, MoreHorizontal, Music2, Camera } from 'lucide-react';
import type { Post } from '../types';
import { useNavigate } from 'react-router-dom';

const Reels: React.FC = () => {
  const [reels, setReels] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setCurrentUser(user));
    fetchReels();
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const current = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        const next = current?.closest('.reel-container')?.nextElementSibling;
        next?.scrollIntoView({ behavior: 'smooth' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const current = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        const prev = current?.closest('.reel-container')?.previousElementSibling;
        prev?.scrollIntoView({ behavior: 'smooth' });
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchReels = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          profiles:user_id (username, avatar_url),
          likes (user_id)
        `)
        .eq('media_type', 'video')
        .order('created_at', { ascending: false }) // Show newest first
        .limit(20);

      if (error) throw error;
      
      const shuffled = (data || []).sort(() => Math.random() - 0.5);
      setReels(shuffled);
    } catch (err) {
      console.error('Error fetching reels:', err);
    } finally {
      setLoading(false);
    }
  };

  const ReelItem = ({ reel }: { reel: Post }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isLiked, setIsLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(reel.likes?.length || 0);
    const [isFollowing, setIsFollowing] = useState(false);
    const [showShare, setShowShare] = useState(false);
    const [recentUsers, setRecentUsers] = useState<any[]>([]);
    const navigate = useNavigate();

    // Check initial like status
    useEffect(() => {
        if (currentUser && reel.likes) {
            setIsLiked(reel.likes.some(l => l.user_id === currentUser.id));
        }
    }, [reel.likes]);

    // Fetch recent contacts for sharing
    useEffect(() => {
        if (showShare && currentUser) {
            // Mock recent contacts or fetch real ones
            supabase.from('profiles').select('*').neq('id', currentUser.id).limit(5).then(({ data }) => {
                setRecentUsers(data || []);
            });
        }
    }, [showShare]);

    // Auto-play logic
    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    videoRef.current?.play().catch(() => {});
                } else {
                    videoRef.current?.pause();
                    if (videoRef.current) videoRef.current.currentTime = 0;
                    setShowShare(false); // Close share on scroll
                }
            });
        }, { threshold: 0.6 });

        if (videoRef.current) observer.observe(videoRef.current);

        return () => observer.disconnect();
    }, []);

    const toggleLike = async () => {
        if (!currentUser) return;
        
        try {
            if (isLiked) {
                await supabase.from('likes').delete().eq('post_id', reel.id).eq('user_id', currentUser.id);
                setLikesCount(prev => prev - 1);
            } else {
                await supabase.from('likes').insert({ post_id: reel.id, user_id: currentUser.id });
                setLikesCount(prev => prev + 1);
                
                if (reel.user_id !== currentUser.id) {
                    await supabase.from('notifications').insert({
                        user_id: reel.user_id,
                        actor_id: currentUser.id,
                        type: 'like',
                        post_id: reel.id
                    });
                }
            }
            setIsLiked(!isLiked);
        } catch (err) {
            console.error('Error toggling like:', err);
        }
    };

    const handleFollow = async () => {
        if (!currentUser) return;
        setIsFollowing(true); // Optimistic UI
        try {
            await supabase.from('followers').insert({
                follower_id: currentUser.id,
                following_id: reel.user_id
            });
        } catch (err) {
            console.error(err);
        }
    };

    const [toast, setToast] = useState<string | null>(null);

    const handleSendToUser = async (targetUser: any) => {
        if (!currentUser) return;
        try {
            await supabase.from('messages').insert({
                sender_id: currentUser.id,
                receiver_id: targetUser.id,
                content: `Check out this reel! 🎥 ${window.location.origin}/profile/${reel.profiles?.username}`
            });
            setShowShare(false);
            setToast(`Sent to ${targetUser.username}!`);
            setTimeout(() => setToast(null), 3000);
        } catch (err) {
            console.error('Error sending message:', err);
        }
    };

    return (
        <div className="reel-container">
            {toast && <div className="toast-notification">{toast}</div>}
            <video  
                ref={videoRef}
                src={reel.media_urls[0]}
                className="reel-video"
                loop
                muted={muted}
                playsInline
                onClick={() => setMuted(!muted)}
            />
            
            <div className="reel-overlay">
                <div className="reel-main-info">
                    <div className="user-row" onClick={() => navigate(`/profile/${reel.profiles?.username}`)} style={{cursor: 'pointer'}}>
                        <img 
                            src={reel.profiles?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${reel.profiles?.username}`} 
                            className="reel-avatar" 
                            alt="avatar"
                        />
                        <span className="username">{reel.profiles?.username}</span>
                        {!isFollowing && currentUser?.id !== reel.user_id && (
                            <button 
                                className="follow-btn-small"
                                onClick={(e) => { e.stopPropagation(); handleFollow(); }}
                            >• Follow</button>
                        )}
                    </div>
                    <p className="caption">{reel.caption}</p>
                    <div className="audio-tag">
                        <Music2 size={14} /> 
                        <span>Original Audio - {reel.profiles?.username}</span>
                    </div>
                </div>

                <div className="reel-actions">
                    <button className="action-btn" onClick={toggleLike}>
                        <Heart size={28} fill={isLiked ? '#ff3040' : 'none'} stroke={isLiked ? '#ff3040' : 'white'} />
                        <span>{likesCount}</span>
                    </button>
                    <button className="action-btn">
                        <MessageCircle size={28} />
                        <span>Share</span>
                    </button>
                    
                    <div className="share-wrapper" style={{ position: 'relative' }}>
                        <button className="action-btn" onClick={() => setShowShare(!showShare)}>
                            <Send size={28} />
                        </button>
                        {showShare && (
                            <div className="share-popup">
                                <div className="share-header">Send to...</div>
                                <div className="share-list">
                                    {recentUsers.map(u => (
                                        <div key={u.id} className="share-user" onClick={() => handleSendToUser(u)}>
                                            <img src={u.avatar_url} className="share-avatar" />
                                            <span>{u.username}</span>
                                            <Send size={14} className="send-icon-small" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <button className="action-btn">
                        <MoreHorizontal size={28} />
                    </button>
                    <div className="music-cover">
                        <img src={reel.profiles?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${reel.profiles?.username}`} alt="cover" />
                    </div>
                </div>
            </div>
        </div>
    );
  };

  return (
    <div className="reels-page">
        {loading ? (
             <div className="flex-center" style={{height: '100vh'}}><div className="loader"></div></div>
        ) : reels.length > 0 ? (
            reels.map(reel => <ReelItem key={reel.id} reel={reel} />)
        ) : (
            <div className="no-reels flex-center">
                <Camera size={48} />
                <h2>No Reels Yet</h2>
                <p>Create the first reel!</p>
            </div>
        )}

      <style>{`
        .reels-page {
            position: fixed;
            top: 0;
            right: 0;
            bottom: 0;
            left: 245px; /* Default sidebar width */
            background: black;
            overflow-y: scroll;
            scroll-snap-type: y mandatory;
            z-index: 5;
        }

        .reels-page::-webkit-scrollbar { display: none; }
        
        .reel-container {
            height: 100%;
            width: 100%;
            scroll-snap-align: start; /* Snap to start of container */
            scroll-snap-stop: always; /* Force stop on each item */
            position: relative;
            display: flex;
            justify-content: center;
            background: #121212;
        }

        .reel-video {
            height: 100%;
            width: 100%;
            max-width: 450px; /* Constrain video width for desktop */
            object-fit: cover;
            cursor: pointer;
        }

        .reel-overlay {
            position: absolute;
            bottom: 0;
            left: 50%;
            transform: translateX(-50%);
            width: 100%;
            max-width: 450px;
            padding: 20px;
            display: flex;
            align-items: flex-end;
            justify-content: space-between;
            background: linear-gradient(to top, rgba(0,0,0,0.8), transparent);
            pointer-events: none; /* Let clicks pass through to video/actions */
        }
        .reel-overlay > * { pointer-events: auto; } /* Re-enable pointer events for children */

        .reel-main-info {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-bottom: 20px;
            color: white;
            text-shadow: 0 1px 2px rgba(0,0,0,0.5);
            max-width: 80%;
        }

        .user-row { display: flex; align-items: center; gap: 10px; }
        .reel-avatar { width: 32px; height: 32px; border-radius: 50%; border: 1px solid white; }
        .username { font-weight: 600; font-size: 15px; }
        .follow-btn-small { background: transparent; border: 1px solid white; color: white; border-radius: 4px; padding: 2px 8px; font-size: 12px; font-weight: 600; cursor: pointer; }

        .caption { font-size: 14px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        
        .audio-tag { display: flex; align-items: center; gap: 6px; font-size: 13px; margin-top: 4px; }

        .reel-actions {
            display: flex;
            flex-direction: column;
            gap: 20px;
            align-items: center;
            padding-bottom: 20px;
        }

        .action-btn { display: flex; flex-direction: column; align-items: center; gap: 6px; background: transparent; border: none; color: white; cursor: pointer; }
        .action-btn span { font-size: 12px; font-weight: 600; }
        
        .music-cover { 
            width: 30px; height: 30px; border-radius: 6px; border: 2px solid white; overflow: hidden; margin-top: 10px; 
            animation: spin 4s linear infinite;
        }
        .music-cover img { width: 100%; height: 100%; object-fit: cover; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

        .no-reels { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; color: var(--text-muted); }
        .loader { width: 30px; height: 30px; border: 3px solid #333; border-top-color: white; border-radius: 50%; animation: spin 1s linear infinite; }

        /* Tablet Sidebar */
        @media (max-width: 1263px) {
            .reels-page { left: 72px; }
        }

        /* Mobile */
        @media (max-width: 768px) {
            .reels-page { left: 0; bottom: 50px; }
            .reel-video, .reel-overlay { max-width: 100%; }
            .share-popup { right: 50px; bottom: 0; }
        }

        .share-popup {
            position: absolute;
            right: 100%;
            bottom: -20px;
            margin-right: 10px;
            background: #262626;
            border-radius: 12px;
            width: 220px;
            padding: 10px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.5);
            z-index: 20;
            animation: fadeIn 0.2s ease;
        }
        .share-header { border-bottom: 1px solid #363636; padding-bottom: 8px; margin-bottom: 8px; font-weight: 600; font-size: 14px; text-align: center; color: white; }
        .share-list { display: flex; flex-direction: column; gap: 8px; max-height: 200px; overflow-y: auto; }
        .share-user { display: flex; align-items: center; gap: 10px; padding: 6px; border-radius: 8px; cursor: pointer; transition: background 0.2s; color: white; }
        .share-user:hover { background: #363636; }
        .share-avatar { width: 30px; height: 30px; border-radius: 50%; }
        .send-icon-small { margin-left: auto; color: var(--accent); }

        .toast-notification {
            position: absolute;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0,0,0,0.8);
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 14px;
            font-weight: 600;
            z-index: 100;
            animation: slideDown 0.3s ease;
            white-space: nowrap;
            border: 1px solid #333;
        }
        @keyframes slideDown { from { transform: translate(-50%, -20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
      `}</style>
    </div>
  );
};

export default Reels;
