export interface Profile {
    id: string;
    username: string;
    full_name: string;
    avatar_url: string;
    bio?: string;
    website?: string;
}

export interface Post {
    id: string;
    user_id: string;
    caption: string;
    media_urls: string[];
    media_type: 'image' | 'video';
    created_at: string;
    profiles?: Profile;
    likes?: { user_id: string }[];
    comments?: { 
        id: string;
        content: string;
        created_at: string;
        user_id: string;
        profiles: { username: string };
    }[];
}

export interface Story {
    id: string;
    user_id: string;
    media_url: string;
    profiles?: Profile;
}
