import React, { useState, useEffect, useRef } from 'react';
import { Send, Image as ImageIcon, Heart, Info, Phone, Video, Calendar, ShieldCheck, X, Camera } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Profile } from '../types';

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  is_encrypted: boolean;
  scheduled_at: string | null;
}

const Messages: React.FC = () => {
  const [users, setUsers] = useState<Profile[]>([]);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [isScheduling, setIsScheduling] = useState(false);
  const [scheduleTime, setScheduleTime] = useState('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initMessages();
  }, []);

  useEffect(() => {
    if (selectedUser && currentUser) {
      fetchMessages();
      
      // Realtime subscription for this specific conversation
      const channel = supabase
        .channel(`chat:${selectedUser.id}`)
        .on('postgres_changes', { 
            event: 'INSERT', 
            schema: 'public', 
            table: 'messages'
        }, (payload) => {
            const newMsg = payload.new as Message;
            // Only add if it belongs to this conversation
            if ((newMsg.sender_id === selectedUser.id && newMsg.receiver_id === currentUser.id) ||
                (newMsg.sender_id === currentUser.id && newMsg.receiver_id === selectedUser.id)) {
                setMessages(prev => {
                  if (prev.find(m => m.id === newMsg.id)) return prev;
                  return [...prev, newMsg];
                });
            }
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUser, currentUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const initMessages = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setCurrentUser(user);

      const { data: otherUsers } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', user.id)
        .limit(50);
      
      setUsers(otherUsers || []);
      setLoading(false);
    } catch (err) {
      console.error('Error init messages:', err);
    }
  };

  const fetchMessages = async () => {
    if (!selectedUser || !currentUser) return;
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${selectedUser.id}),and(sender_id.eq.${selectedUser.id},receiver_id.eq.${currentUser.id})`)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !selectedUser || !currentUser) return;

    const tempId = Math.random().toString();
    const newMessage = {
      sender_id: currentUser.id,
      receiver_id: selectedUser.id,
      content: message,
      is_encrypted: true,
      scheduled_at: isScheduling ? scheduleTime : null,
    };

    // Optimistic update
    const optimisticMsg: Message = {
        ...newMessage,
        id: tempId,
        created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticMsg]);
    setMessage('');
    setIsScheduling(false);

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert([newMessage])
        .select()
        .single();

      if (error) throw error;
      
      // Update the optimistic message with real ID
      setMessages(prev => prev.map(m => m.id === tempId ? data : m));
    } catch (err) {
      console.error('Error sending message:', err);
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== tempId));
    }
  };

  if (loading) return null;

  return (
    <div className="messages-page-wrapper">
      <div className="messages-sidebar">
        <div className="sidebar-header">
          <div className="user-selector">
             <h3>{currentUser?.user_metadata?.username || 'Messages'}</h3>
             <button className="icon-btn"><ImageIcon size={20} /></button>
          </div>
          <p className="request-text">Messages requests (2)</p>
        </div>
        <div className="chats-list">
          {users.map(user => (
            <div 
              key={user.id} 
              className={`chat-item ${selectedUser?.id === user.id ? 'active' : ''}`}
              onClick={() => setSelectedUser(user)}
            >
              <div className="avatar-med">
                <img src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} alt={user.username} />
              </div>
              <div className="chat-info">
                <span className="chat-name">{user.username}</span>
                <span className="chat-subtitle">Active 2h ago</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="chat-view">
        {selectedUser ? (
          <>
            <div className="chat-header">
              <div className="chat-user-info" onClick={() => (window.location.href = `/profile/${selectedUser.username}`)}>
                <div className="avatar-small">
                  <img src={selectedUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedUser.username}`} alt={selectedUser.username} />
                </div>
                <div className="text-info">
                   <span className="chat-name">{selectedUser.username}</span>
                   <p className="online-status">Active now</p>
                </div>
              </div>
              <div className="chat-actions">
                <button className="icon-btn"><Phone size={24} /></button>
                <button className="icon-btn"><Video size={24} /></button>
                <button className="icon-btn"><Info size={24} /></button>
              </div>
            </div>

            <div className="chat-messages">
              <div className="chat-profile-summary">
                 <div className="avatar-huge">
                   <img src={selectedUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedUser.username}`} alt={selectedUser.username} />
                 </div>
                 <h3>{selectedUser.username}</h3>
                 <p>{selectedUser.full_name} • Instagram</p>
                 <button className="profile-btn" onClick={() => (window.location.href = `/profile/${selectedUser.username}`)}>View Profile</button>
              </div>

              <div className="msg-info-badge">
                 <ShieldCheck size={14} /> End-to-end encrypted
              </div>
              
              <div className="messages-container">
                {messages.map((msg, idx) => {
                  const isSent = msg.sender_id === currentUser?.id;
                  const showAvatar = idx === 0 || messages[idx-1]?.sender_id !== msg.sender_id;
                  
                  return (
                    <div key={msg.id} className={`message-row ${isSent ? 'sent' : 'received'} ${showAvatar ? 'first-in-group' : ''}`}>
                        {!isSent && showAvatar && (
                          <div className="mini-avatar">
                             <img src={selectedUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedUser.username}`} alt="avatar" />
                          </div>
                        )}
                        <div className="bubble-box">
                            <div className="message-bubble" title={new Date(msg.created_at).toLocaleTimeString()}>
                                {msg.content}
                            </div>
                            {msg.scheduled_at && <span className="scheduled-badge"><Calendar size={10} /> Scheduled</span>}
                        </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            </div>

            <div className="chat-input-area">
              <div className="input-wrapper">
                <button className="icon-btn"><Camera size={24}/></button>
                <div className="composed-input">
                   {isScheduling && (
                    <div className="scheduling-overlay">
                       <input 
                        type="datetime-local" 
                        value={scheduleTime}
                        onChange={(e) => setScheduleTime(e.target.value)}
                       />
                       <button onClick={() => setIsScheduling(false)}><X size={14}/></button>
                    </div>
                   )}
                   <input 
                    type="text" 
                    placeholder="Message..." 
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                   />
                </div>
                {message.trim() ? (
                  <button className="send-action-btn" onClick={handleSendMessage}>Send</button>
                ) : (
                  <div className="input-right-actions">
                     <button className="icon-btn" onClick={() => setIsScheduling(!isScheduling)} title="Schedule">
                        <Calendar size={24} color={isScheduling ? 'var(--accent)' : 'currentColor'} />
                     </button>
                     <button className="icon-btn"><Heart size={24}/></button>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="chat-empty flex-center">
             <div className="empty-icon-ring">
                <Send size={48} strokeWidth={1} />
             </div>
             <h2>Your Messages</h2>
             <p>Send private photos and messages to a friend or group</p>
             <button className="primary-btn">Send Message</button>
          </div>
        )}
      </div>

      <style>{`
        .messages-page-wrapper { display: flex; height: 100vh; background: black; border-left: 1px solid var(--border); }
        .messages-sidebar { width: 350px; border-right: 1px solid var(--border); display: flex; flex-direction: column; }
        .sidebar-header { padding: 36px 20px 12px; }
        .user-selector { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .user-selector h3 { font-size: 20px; font-weight: 700; }
        .request-text { font-size: 14px; font-weight: 600; color: white; margin-bottom: 20px; }
        
        .chats-list { overflow-y: auto; flex: 1; }
        .chat-item { display: flex; padding: 8px 20px; gap: 12px; align-items: center; cursor: pointer; }
        .chat-item:hover, .chat-item.active { background: #121212; }
        .avatar-med { width: 56px; height: 56px; border-radius: 50%; overflow: hidden; background: #262626; flex-shrink: 0; }
        .avatar-med img { width: 100%; height: 100%; object-fit: cover; }
        .chat-info { display: flex; flex-direction: column; overflow: hidden; }
        .chat-name { font-size: 14px; font-weight: 500; }
        .chat-subtitle { font-size: 12px; color: var(--text-muted); }
        
        .chat-view { flex: 1; display: flex; flex-direction: column; position: relative; }
        .chat-header { height: 75px; padding: 0 20px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
        .chat-user-info { display: flex; align-items: center; gap: 12px; cursor: pointer; }
        .avatar-small { width: 44px; height: 44px; border-radius: 50%; overflow: hidden; background: #262626; }
        .avatar-small img { width: 100%; height: 100%; object-fit: cover; }
        .online-status { font-size: 12px; color: var(--text-muted); }
        .chat-actions { display: flex; gap: 15px; }
        
        .chat-messages { flex: 1; padding: 20px; overflow-y: auto; display: flex; flex-direction: column; }
        .chat-profile-summary { display: flex; flex-direction: column; align-items: center; padding: 40px 0; gap: 12px; }
        .avatar-huge { width: 96px; height: 96px; border-radius: 50%; overflow: hidden; background: #262626; }
        .avatar-huge img { width: 100%; height: 100%; object-fit: cover; }
        .profile-btn { background: #262626; color: white; font-weight: 600; padding: 6px 16px; border-radius: 8px; font-size: 14px; margin-top: 8px; }
        
        .msg-info-badge { align-self: center; font-size: 11px; color: var(--text-muted); padding: 20px 0; display: flex; align-items: center; gap: 6px; }
        
        .messages-container { display: flex; flex-direction: column; gap: 4px; }
        .message-row { display: flex; width: 100%; margin-bottom: 2px; position: relative; }
        .message-row.sent { justify-content: flex-end; }
        .message-row.received { justify-content: flex-start; padding-left: 36px; }
        .message-row.received.first-in-group { padding-left: 0; }
        
        .mini-avatar { width: 28px; height: 28px; border-radius: 50%; overflow: hidden; margin-right: 8px; align-self: flex-end; }
        .mini-avatar img { width: 100%; height: 100%; object-fit: cover; }
        
        .bubble-box { max-width: 70%; display: flex; flex-direction: column; }
        .message-bubble { 
            padding: 8px 16px; 
            border-radius: 18px; 
            font-size: 15px; 
            line-height: 1.4;
            word-wrap: break-word;
        }
        .sent .message-bubble { background: var(--accent); color: white; border-bottom-right-radius: 4px; }
        .received .message-bubble { background: #262626; color: white; border-bottom-left-radius: 4px; }
        .message-row:not(.first-in-group) .message-bubble { border-radius: 18px !important; }
        
        .scheduled-badge { font-size: 10px; color: var(--text-muted); display: flex; align-items: center; gap: 4px; padding: 2px 4px; }
        
        .chat-input-area { padding: 20px; }
        .input-wrapper { border: 1px solid var(--border); border-radius: 24px; padding: 4px 12px; display: flex; align-items: center; gap: 12px; }
        .composed-input { flex: 1; position: relative; }
        .composed-input input { width: 100%; background: transparent; border: none; padding: 10px; color: white; outline: none; }
        .input-right-actions { display: flex; gap: 10px; }
        .send-action-btn { color: var(--accent); font-weight: 700; font-size: 14px; padding: 0 12px; }
        
        .scheduling-overlay { 
            position: absolute; bottom: 100%; left: 0; background: #1a1a1a; padding: 8px; border-radius: 8px; 
            display: flex; gap: 8px; border: 1px solid var(--border); margin-bottom: 10px;
        }
        .scheduling-overlay input { background: black; border: 1px solid #444; border-radius: 4px; font-size: 12px; }
        
        .chat-empty { flex-direction: column; gap: 15px; height: 100%; text-align: center; }
        .empty-icon-ring { width: 96px; height: 96px; border: 2px solid white; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
      `}</style>
    </div>
  );
};

export default Messages;
