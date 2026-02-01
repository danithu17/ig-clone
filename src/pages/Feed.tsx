import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Post } from '../types';
import PostCard from '../components/PostCard';
import StoryBar from '../components/StoryBar';
import SuggestionSidebar from '../components/SuggestionSidebar';

const Feed: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPosts();

    // Set up Realtime subscription for new posts
    const channel = supabase
      .channel('feed_realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, () => {
        fetchPosts(); // Refresh on new post
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          profiles:user_id (
            username,
            avatar_url,
            full_name
          ),
          likes (user_id),
          comments (
            id,
            content,
            created_at,
            user_id,
            profiles (username)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPosts(data || []);
    } catch (err) {
      console.error('Error fetching posts:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="feed-layout">
      <div className="feed-container">
        <StoryBar />
        
        <div className="posts-list">
          {loading ? (
            <div className="loading-spinner">
                <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png" className="pulse" />
            </div>
          ) : posts.length > 0 ? (
            posts.map((post, index) => <PostCard key={`${post.id}-${index}`} post={post} onUpdate={fetchPosts} />)
          ) : (
            <div className="empty-feed">
              <div className="empty-icon">📸</div>
              <h2>No posts yet</h2>
              <p>Follow others or create your first post!</p>
            </div>
          )}
        </div>
      </div>
      
      <div className="suggestion-sidebar-container">
        <SuggestionSidebar />
      </div>

      <style>{`
        .feed-layout {
          display: flex;
          justify-content: center;
          padding-top: 30px;
          gap: 60px;
          min-height: 100vh;
        }
        .feed-container {
          width: 100%;
          max-width: 630px;
        }
        .posts-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-top: 24px;
        }
        .suggestion-sidebar-container {
          width: 320px;
        }
        .loading-spinner {
            display: flex;
            justify-content: center;
            padding: 100px 0;
        }
        .pulse {
            width: 40px;
            animation: pulse-animation 1.5s infinite;
        }
        @keyframes pulse-animation {
            0% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.1); opacity: 0.7; }
            100% { transform: scale(1); opacity: 1; }
        }
        @media (max-width: 1160px) {
          .suggestion-sidebar-container { display: none; }
        }
        .empty-feed {
          text-align: center;
          padding: 80px 20px;
          color: var(--text-muted);
          background: var(--surface);
          border-radius: 12px;
          border: 1px solid var(--border);
        }
        .empty-icon { font-size: 48px; margin-bottom: 20px; }
      `}</style>
    </div>
  );
};

export default Feed;
