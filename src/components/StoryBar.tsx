import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const StoryBar: React.FC = () => {
  const [stories, setStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStories();
  }, []);

  const fetchStories = async () => {
    try {
      // Fetch active stories (less than 24h old handled by RLS/query)
      const { data, error } = await supabase
        .from('stories')
        .select(`
          *,
          profiles:user_id (username, avatar_url)
        `)
        .gt('expires_at', new Date().toISOString());

      if (error) throw error;
      setStories(data || []);
    } catch (err) {
      console.error('Error fetching stories:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="story-bar-container">
      <div className="story-bar">
        {/* Your Story placeholder */}
        <div className="story-item">
            <div className="avatar-ring">
              <div className="avatar-large">
                <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=me" alt="me" />
              </div>
              <div className="add-story-plus">+</div>
            </div>
            <span className="story-username">Your Story</span>
        </div>

        {!loading && stories.map(story => (
          <div key={story.id} className="story-item">
            <div className="avatar-ring has-story">
              <div className="avatar-large">
                <img src={story.profiles?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${story.profiles?.username}`} alt={story.profiles?.username} />
              </div>
            </div>
            <span className="story-username">
              {story.profiles?.username}
            </span>
          </div>
        ))}
      </div>

      <style>{`
        .story-bar-container {
          padding: 16px 0;
          overflow-x: auto;
          scrollbar-width: none;
          border-bottom: 1px solid var(--border);
          margin-bottom: 8px;
        }
        .story-bar-container::-webkit-scrollbar { display: none; }
        
        .story-bar {
          display: flex;
          gap: 16px;
        }

        .story-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          min-width: 80px;
          cursor: pointer;
        }

        .avatar-ring {
          position: relative;
          padding: 3px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #262626;
        }

        .avatar-ring.has-story {
          background: var(--insta-gradient);
        }

        .avatar-large {
          width: 62px;
          height: 62px;
          border-radius: 50%;
          border: 2px solid black;
          overflow: hidden;
          background: var(--surface);
        }

        .avatar-large img { width: 100%; height: 100%; object-fit: cover; }

        .add-story-plus {
            position: absolute;
            bottom: 2px;
            right: 2px;
            background: var(--accent);
            color: white;
            width: 20px;
            height: 20px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            border: 2px solid black;
        }

        .story-username {
          font-size: 12px;
          color: var(--text-main);
          max-width: 74px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
      `}</style>
    </div>
  );
};

export default StoryBar;
