import React, { useState } from 'react';
import { X, Film, Image as ImageIcon, Wand2, Type, Music, Volume2, Scissors, Sparkles, Smile } from 'lucide-react';
import { supabase } from '../lib/supabase';

const Create: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [isReel, setIsReel] = useState(false);

  // Mocks for edit features
  const [activeFilter, setActiveFilter] = useState('none');
  const [hasMusic, setHasMusic] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setIsReel(selectedFile.type.startsWith('video/'));
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      const filePath = fileName;

      // 1. Storage Upload
      const { error: uploadError } = await supabase.storage
        .from('posts')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // 2. Get Public URL
      const { data: { publicUrl } } = supabase.storage
        .from('posts')
        .getPublicUrl(filePath);

      // 3. Database Insert
      const { error: dbError } = await supabase
        .from('posts')
        .insert([{
          user_id: user.id,
          caption,
          media_urls: [publicUrl],
          media_type: isReel ? 'video' : 'image',
          is_carousel: false
        }]);

      if (dbError) throw dbError;

      alert('Successfully shared!');
      setFile(null);
      setPreview(null);
      setCaption('');
    } catch (err: any) {
      console.error(err);
      alert(`Error sharing: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-page flex-center fade-in">
      <div className={`create-container ${preview ? 'has-media' : ''}`}>
        <div className="create-header">
          {preview ? (
            <button className="icon-btn" onClick={() => { setFile(null); setPreview(null); }}>
              <X size={24} />
            </button>
          ) : <div style={{width: 40}}></div>}
          
          <h2>{preview ? (isReel ? 'New Reel' : 'New Post') : 'Create'}</h2>
          
          {preview ? (
            <button onClick={handleUpload} className="share-btn" disabled={loading}>
              {loading ? 'Posting...' : 'Share'}
            </button>
          ) : <div style={{width: 40}}></div>}
        </div>

        <div className="create-body">
          {!preview ? (
            <div className="upload-screen">
              <div className="media-icons">
                <div className="icon-circle photo"><ImageIcon size={40} /></div>
                <div className="icon-circle reel"><Film size={40} /></div>
              </div>
              <h3>Share your moments</h3>
              <p>Phonks, Reels, and High-Res Photos</p>
              <label className="primary-btn pulse-btn">
                Select Media
                <input type="file" hidden onChange={handleFileChange} accept="image/*,video/*" />
              </label>
            </div>
          ) : (
            <div className="editor-layout">
              {/* Vertical Mobile-Style Preview */}
              <div className="preview-section">
                <div className={`media-frame ${isReel ? 'vertical-reel' : 'square-post'} filter-${activeFilter}`}>
                  {isReel ? (
                    <video src={preview} autoPlay loop muted playsInline className="media-content" />
                  ) : (
                    <img src={preview} alt="preview" className="media-content" />
                  )}
                  {hasMusic && <div className="music-overlay">🎵 Now playing: Trending Phonk</div>}
                </div>
              </div>

              {/* Editing Controls */}
              <div className="controls-section">
                <div className="user-info-row">
                   <div className="avatar-small">
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=me`} alt="me" />
                   </div>
                   <span className="info-username">danithu17</span>
                </div>

                <textarea 
                  placeholder="What's on your mind?..." 
                  value={caption}
                  className="caption-area"
                  onChange={(e) => setCaption(e.target.value)}
                />

                <div className="divider" />

                <div className="creative-tools">
                   <h4>Creative Tools</h4>
                   <div className="tools-grid">
                      <button className={`tool-btn ${activeFilter !== 'none' ? 'active' : ''}`} onClick={() => setActiveFilter(activeFilter === 'none' ? 'sepia' : 'none')}>
                        <Sparkles size={18} /> Filters
                      </button>
                      <button className={`tool-btn ${hasMusic ? 'active' : ''}`} onClick={() => setHasMusic(!hasMusic)}>
                        <Music size={18} /> Music
                      </button>
                      <button className="tool-btn">
                        <Smile size={18} /> Stickers
                      </button>
                      <button className="tool-btn">
                        <Type size={18} /> Text
                      </button>
                   </div>
                </div>

                <div className="advanced-settings">
                   <div className="setting-item">
                      <div className="setting-label">
                         <Volume2 size={16} />
                         <span>Audio Enhance (AI)</span>
                      </div>
                      <div className="toggle active"></div>
                   </div>
                   <div className="setting-item">
                      <div className="setting-label">
                         <Scissors size={16} />
                         <span>Auto-Cut Reel</span>
                      </div>
                      <div className="toggle"></div>
                   </div>
                   <div className="setting-item">
                      <div className="setting-label">
                         <Wand2 size={16} />
                         <span>Smart Brightness</span>
                      </div>
                      <div className="toggle active"></div>
                   </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .create-page { height: 100vh; background: var(--background); }
        .create-container {
          background: var(--surface);
          width: 90%;
          max-width: 500px;
          height: 650px;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          transition: max-width 0.4s ease;
          border: 1px solid var(--border);
        }
        .create-container.has-media { max-width: 950px; }

        .create-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 16px;
          border-bottom: 1px solid var(--border);
          min-height: 50px;
        }
        .create-header h2 { font-size: 16px; font-weight: 700; flex: 1; text-align: center; }
        .share-btn { color: var(--accent); font-weight: 700; font-size: 14px; }
        
        .create-body { flex: 1; overflow: hidden; }
        
        /* Upload Screen */
        .upload-screen {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 20px;
          text-align: center;
        }
        .media-icons { display: flex; gap: -20px; }
        .icon-circle {
          width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
          background: #262626; color: white; border: 4px solid var(--surface);
        }
        .photo { transform: translateX(15px); z-index: 1; }
        .reel { transform: translateX(-15px); background: var(--insta-gradient); }
        .pulse-btn { 
          animation: pulse 2s infinite; 
          padding: 12px 30px !important; 
          font-size: 16px !important;
        }
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(0, 149, 246, 0.4); }
          70% { box-shadow: 0 0 0 15px rgba(0, 149, 246, 0); }
          100% { box-shadow: 0 0 0 0 rgba(0, 149, 246, 0); }
        }

        /* Editor Layout */
        .editor-layout { display: flex; height: 100%; }
        .preview-section { 
          flex: 1.2; background: #000; display: flex; align-items: center; justify-content: center; 
          padding: 20px; border-right: 1px solid var(--border);
        }
        .media-frame { 
          background: #1a1a1a; border-radius: 12px; overflow: hidden; position: relative;
          box-shadow: 0 20px 40px rgba(0,0,0,0.5);
        }
        .vertical-reel { width: 300px; height: 533px; } /* 9:16 ratio */
        .square-post { width: 450px; height: 450px; } /* 1:1 ratio */
        .media-content { width: 100%; height: 100%; object-fit: cover; }
        
        .filter-sepia img, .filter-sepia video { filter: sepia(0.6) brightness(1.1); }
        .music-overlay {
          position: absolute; bottom: 20px; left: 20px; background: rgba(0,0,0,0.6);
          padding: 6px 12px; border-radius: 20px; font-size: 12px; color: white;
          backdrop-filter: blur(5px); display: flex; align-items: center; gap: 8px;
        }

        .controls-section { flex: 1; padding: 24px; overflow-y: auto; display: flex; flex-direction: column; gap: 20px; }
        .user-info-row { display: flex; align-items: center; gap: 12px; }
        .avatar-small { width: 32px; height: 32px; border-radius: 50%; overflow: hidden; }
        .avatar-small img { width: 100%; height: 100%; object-fit: cover; }
        .info-username { font-weight: 600; font-size: 14px; }
        
        .caption-area {
          width: 100%; height: 120px; background: transparent; border: none; outline: none;
          color: white; font-size: 15px; resize: none; line-height: 1.5;
        }
        .divider { height: 1px; background: var(--border); }

        .creative-tools h4, .advanced-settings h4 { font-size: 13px; color: var(--text-muted); margin-bottom: 12px; }
        .tools-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .tool-btn {
          background: #1a1a1a; color: white; padding: 10px; border-radius: 10px; font-size: 13px;
          display: flex; align-items: center; gap: 10px; border: 1px solid transparent;
        }
        .tool-btn:hover { background: #262626; }
        .tool-btn.active { border-color: var(--accent); color: var(--accent); }

        .setting-item { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
        .setting-label { display: flex; align-items: center; gap: 10px; font-size: 13px; color: #e0e0e0; }
        .toggle { width: 36px; height: 20px; background: #333; border-radius: 10px; position: relative; cursor: pointer; }
        .toggle::after { content: ''; position: absolute; left: 2px; top: 2px; width:16px; height:16px; background:white; border-radius:50%; transition: 0.3s; }
        .toggle.active { background: var(--accent); }
        .toggle.active::after { left: 18px; }

        @media (max-width: 900px) {
          .editor-layout { flex-direction: column; }
          .preview-section { height: 400px; flex: none; }
          .vertical-reel { width: 180px; height: 320px; }
          .square-post { width: 300px; height: 300px; }
        }
      `}</style>
    </div>
  );
};

export default Create;
