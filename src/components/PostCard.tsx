import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { supabase } from '../lib/supabase';
import type { Post } from '../types';

interface PostCardProps {
  post: Post;
  onUpdate?: () => void;
}

const PostCard: React.FC<PostCardProps> = ({ post, onUpdate }) => {
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likes?.length || 0);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [commentText, setCommentText] = useState('');
  const [localComments, setLocalComments] = useState(post.comments || []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUser(user);
      if (user && post.likes) {
        setLiked(post.likes.some(l => l.user_id === user.id));
      }
    });
  }, [post.likes]);

  const handleLike = async () => {
    if (!currentUser) return;

    try {
      if (liked) {
        await supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', currentUser.id);
        setLikesCount(prev => prev - 1);
      } else {
        await supabase.from('likes').insert({ post_id: post.id, user_id: currentUser.id });
        setLikesCount(prev => prev + 1);
        
        if (post.user_id !== currentUser.id) {
            await supabase.from('notifications').insert({
                user_id: post.user_id,
                actor_id: currentUser.id,
                type: 'like',
                post_id: post.id
            });
        }
      }
      setLiked(!liked);
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Error liking post:', err);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !currentUser) return;

    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          post_id: post.id,
          user_id: currentUser.id,
          content: commentText
        })
        .select(`
            id,
            content,
            created_at,
            user_id,
            profiles:user_id (username)
        `)
        .single();
        
      if (error) throw error;
      
      // Update local state without waiting for full refetch
      // @ts-ignore - Supabase type inference glitch on join
      setLocalComments(prev => [...prev, data]);
      setCommentText('');

      if (post.user_id !== currentUser.id) {
        await supabase.from('notifications').insert({
            user_id: post.user_id,
            actor_id: currentUser.id,
            type: 'comment',
            post_id: post.id,
            content: commentText
        });
      }
    } catch (err) {
      console.error('Error commenting:', err);
    }
  };

  return (
    <div className="post-card fade-in">
      <div className="post-header">
        <div 
            className="post-user" 
            onClick={() => navigate(`/profile/${post.profiles?.username}`)}
            style={{ cursor: 'pointer' }}
        >
          <div className="avatar-small">
            <img src={post.profiles?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.profiles?.username}`} alt="avatar" />
          </div>
          <span className="post-username">{post.profiles?.username}</span>
          <span className="post-time">• {formatDistanceToNow(new Date(post.created_at))} ago</span>
        </div>
        <button className="icon-btn"><MoreHorizontal size={20} /></button>
      </div>

      <div className="post-content" onDoubleClick={handleLike}>
        {post.media_type === 'video' ? (
          <video src={post.media_urls[0]} controls className="post-media" />
        ) : (
          <img src={post.media_urls[0]} alt="post" className="post-media" />
        )}
      </div>

      <div className="post-actions">
        <div className="left-actions">
          <button onClick={handleLike} className={`icon-btn ${liked ? 'liked' : ''}`}>
            <Heart size={24} fill={liked ? 'var(--error)' : 'none'} stroke={liked ? 'var(--error)' : 'currentColor'} />
          </button>
          <button className="icon-btn"><MessageCircle size={24} /></button>
          <button className="icon-btn"><Send size={24} /></button>
        </div>
        <button className="icon-btn"><Bookmark size={24} /></button>
      </div>

      <div className="post-info">
        <p className="likes-count"><strong>{likesCount} likes</strong></p>
        
        <div className="post-caption-section">
            <p>
              <strong>{post.profiles?.username}</strong> {post.caption}
            </p>
        </div>

        {localComments.length > 0 && (
            <div className="comments-section">
                {localComments.length > 2 && (
                    <button className="view-all-comments">View all {localComments.length} comments</button>
                )}
                {localComments.slice(-2).map((comment) => (
                    <div key={comment.id} className="comment-row">
                        <span className="comment-user">{comment.profiles?.username}</span>
                        <span className="comment-text">{comment.content}</span>
                    </div>
                ))}
            </div>
        )}

        <form className="add-comment-form" onSubmit={handleComment}>
            <input 
                type="text" 
                placeholder="Add a comment..." 
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
            />
            {commentText && <button type="submit">Post</button>}
        </form>
      </div>

      <style>{`
        .post-card {
          border-bottom: 1px solid var(--border);
          padding-bottom: 16px;
          margin-bottom: 16px;
          background: black;
        }
        .post-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 4px;
        }
        .post-user {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .avatar-small {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          overflow: hidden;
          background: var(--insta-gradient);
          padding: 2px;
        }
        .avatar-small img { 
            width: 100%; 
            height: 100%; 
            object-fit: cover; 
            border-radius: 50%;
            border: 2px solid black;
        }
        .post-username { font-weight: 600; font-size: 14px; }
        .post-time { color: var(--text-muted); font-size: 14px; }
        .post-media {
          width: 100%;
          border-radius: 4px;
          border: 1px solid var(--border);
          max-height: 800px;
          object-fit: contain;
        }
        .post-actions {
          display: flex;
          justify-content: space-between;
          padding: 12px 0 8px 0;
        }
        .left-actions { display: flex; gap: 16px; }
        .liked { color: var(--error); animation: heartBeat 0.3s ease-in-out; }
        @keyframes heartBeat {
            0% { transform: scale(1); }
            50% { transform: scale(1.3); }
            100% { transform: scale(1); }
        }
        .post-info {
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 14px;
          padding: 0 4px;
        }
        .post-caption-section { margin-bottom: 4px; }
        .comments-section { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; }
        .view-all-comments { color: var(--text-muted); font-size: 14px; cursor: pointer; text-align: left; }
        .comment-row { font-size: 14px; }
        .comment-user { font-weight: 600; margin-right: 6px; }
        
        .add-comment-form { display: flex; align-items: center; margin-top: 4px; }
        .add-comment-form input { 
            flex: 1; 
            background: transparent; 
            border: none; 
            padding: 0; 
            font-size: 14px; 
            color: white; 
            outline: none;
        }
        .add-comment-form button { 
            color: var(--accent); 
            font-weight: 600; 
            font-size: 14px;
            cursor: pointer;
        }
      `}</style>
    </div>
  );
};

export default PostCard;
