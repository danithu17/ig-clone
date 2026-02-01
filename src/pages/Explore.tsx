import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Post } from '../types';
import { Play } from 'lucide-react';

const Explore: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExplorePosts();
  }, []);

  const fetchExplorePosts = async () => {
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          profiles:user_id (username)
        `)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      if (error) throw error;
      // Shuffle posts for random explore feel
      const shuffled = (data || []).sort(() => Math.random() - 0.5);
      setPosts(shuffled);
    } catch (err) {
      console.error('Error fetching explore posts:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="explore-page container">
      {loading ? (
        <div className="flex-center" style={{ height: '50vh' }}>
          <div className="loading-dots">
            <span></span><span></span><span></span>
          </div>
        </div>
      ) : (
        <div className="explore-grid">
          {posts.map((post, index) => (
            <div 
              key={post.id} 
              className={`explore-item ${index % 10 === 0 || index % 10 === 6 ? 'featured' : ''}`}
            >
              {post.media_type === 'video' ? (
                <>
                  <video src={post.media_urls[0]} muted loop onMouseOver={(e) => e.currentTarget.play()} onMouseOut={(e) => e.currentTarget.pause()} />
                  <div className="video-badge"><Play size={16} fill="white" /></div>
                </>
              ) : (
                <img src={post.media_urls[0]} alt={post.caption} />
              )}
              <div className="explore-overlay flex-center" style={{ flexDirection: 'column', gap: '5px' }}>
                 <span>❤️ {Math.floor(Math.random() * 500) + 120}</span>
                 <span style={{ fontSize: '12px' }}>{post.caption?.substring(0, 15)}...</span>
              </div>
            </div>
          ))}
          {posts.length === 0 && (
            <div className="flex-center" style={{ gridColumn: '1/-1', height: '50vh', flexDirection: 'column' }}>
                <p style={{ color: 'var(--text-muted)' }}>No exploration data yet.</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>Follow users to see more here!</p>
            </div>
          )}
        </div>
      )}

      <style>{`
        .explore-page {
          padding-top: 30px;
          padding-bottom: 50px;
        }
        .explore-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          grid-auto-rows: 300px;
          gap: 4px;
        }
        .explore-item {
          position: relative;
          background: var(--surface);
          cursor: pointer;
          overflow: hidden;
        }
        .explore-item img, .explore-item video {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }
        .explore-item:hover img, .explore-item:hover video {
          transform: scale(1.05);
        }
        .explore-item.featured {
          grid-row: span 2;
          grid-column: span 1;
        }
        .explore-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0,0,0,0.3);
          opacity: 0;
          transition: opacity 0.2s;
          color: white;
          font-weight: 600;
        }
        .explore-item:hover .explore-overlay {
          opacity: 1;
        }
        .video-badge {
          position: absolute;
          top: 10px;
          right: 10px;
          color: white;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
        }
        
        .loading-dots { display: flex; gap: 4px; }
        .loading-dots span { width: 8px; height: 8px; background: var(--text-muted); border-radius: 50%; animation: dots 1.4s infinite; }
        .loading-dots span:nth-child(2) { animation-delay: 0.2s; }
        .loading-dots span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes dots { 0%, 80%, 100% { opacity: 0; } 40% { opacity: 1; } }

        @media (max-width: 768px) {
          .explore-grid { grid-template-columns: repeat(3, 1fr); grid-auto-rows: 150px; gap: 2px; }
          .explore-item.featured { grid-row: span 1; grid-column: span 1; }
        }
      `}</style>
    </div>
  );
};

export default Explore;
