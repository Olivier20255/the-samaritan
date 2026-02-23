export interface User {
  id: number;
  username: string;
  bio: string;
  avatar_url: string;
  created_at: string;
}

export interface Post {
  id: number;
  user_id?: number;
  author: string;
  author_avatar?: string;
  content: string;
  category: string;
  evidence_url?: string;
  likes: number;
  comment_count: number;
  created_at: string;
}

export interface Comment {
  id: number;
  post_id: number;
  user_id?: number;
  author: string;
  author_avatar?: string;
  content: string;
  created_at: string;
}

export const CATEGORIES = [
  "Bribery",
  "Embezzlement",
  "Nepotism",
  "Police Misconduct",
  "Corporate Fraud",
  "Environmental Crime",
  "Other"
];

export interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  created_at: string;
}

export interface Notification {
  id: number;
  user_id: number;
  type: 'like' | 'comment' | 'mention' | 'message';
  from_user_id?: number;
  from_username?: string;
  from_avatar?: string;
  post_id?: number;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface Community {
  id: number;
  name: string;
  description: string;
  avatar_url?: string;
  created_at: string;
}
