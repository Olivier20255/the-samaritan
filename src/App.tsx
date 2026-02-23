import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  MessageSquare, 
  ThumbsUp, 
  Share2, 
  AlertTriangle, 
  User as UserIcon, 
  Clock, 
  Camera,
  Send,
  Filter,
  MoreHorizontal,
  Search,
  Settings,
  X,
  Edit2,
  AtSign,
  Trash2,
  Heart,
  Zap,
  Copy,
  Twitter,
  Facebook,
  Check,
  Sparkles,
  Bot,
  MessageCircle,
  Wand2,
  Bug,
  Bell,
  Mail,
  Users,
  Image as ImageIcon,
  Video,
  Smile,
  Paperclip,
  MoreVertical,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Post, Comment, CATEGORIES, User, Notification, Message, Community } from './types';
import { geminiService } from './services/geminiService';
import { io, Socket } from 'socket.io-client';

let socket: Socket;

// --- Helpers ---

function renderTextWithMentions(text: string) {
  const parts = text.split(/(@\w+)/g);
  return parts.map((part, i) => {
    if (part.startsWith('@')) {
      return (
        <span key={i} className="text-emerald-600 font-bold hover:underline cursor-pointer">
          {part}
        </span>
      );
    }
    return part;
  });
}

// --- Components ---

function Header({ currentUser, onOpenProfile, onOpenNotifications, onOpenMessages, unreadNotifications, unreadMessages }: any) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-200 bg-white/80 backdrop-blur-md">
    <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 bg-gradient-to-br from-emerald-600 to-gold-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-200">
          <Shield size={24} />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-900">THE <span className="text-gold-600">SAMARITAN</span></h1>
      </div>
      
      <div className="hidden md:flex items-center bg-zinc-100 rounded-full px-4 py-2 w-80">
        <Search size={18} className="text-zinc-400 mr-2" />
        <input 
          type="text" 
          placeholder="Search reports..." 
          className="bg-transparent border-none focus:outline-none text-sm w-full"
        />
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <div className="flex items-center gap-1">
          <button 
            onClick={onOpenMessages}
            className="p-2 text-zinc-500 hover:bg-zinc-100 rounded-full transition-colors relative"
          >
            <Mail size={20} />
            {unreadMessages > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-gold-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                {unreadMessages}
              </span>
            )}
          </button>
          <button 
            onClick={onOpenNotifications}
            className="p-2 text-zinc-500 hover:bg-zinc-100 rounded-full transition-colors relative"
          >
            <Bell size={20} />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                {unreadNotifications}
              </span>
            )}
          </button>
        </div>

        <button 
          onClick={onOpenProfile}
          className="flex items-center gap-2 p-1 pr-3 hover:bg-zinc-100 rounded-full transition-colors border border-transparent hover:border-zinc-200"
        >
          {currentUser?.avatar_url ? (
            <img src={currentUser.avatar_url} alt={currentUser.username} className="w-8 h-8 rounded-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-8 h-8 bg-zinc-200 rounded-full flex items-center justify-center text-zinc-600">
              <UserIcon size={18} />
            </div>
          )}
          <span className="text-sm font-medium text-zinc-700 hidden sm:inline">
            {currentUser ? currentUser.username : 'Set Profile'}
          </span>
        </button>
      </div>
    </div>
  </header>
  );
}

function NotificationsModal({ isOpen, onClose, notifications, onMarkAsRead }: { isOpen: boolean, onClose: () => void, notifications: Notification[], onMarkAsRead: () => void }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-emerald-600" />
            <h2 className="text-xl font-bold text-zinc-900">Notifications</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
            <X size={20} className="text-zinc-400" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-12 text-center">
              <Bell size={48} className="mx-auto text-zinc-100 mb-3" />
              <p className="text-zinc-500 text-sm">No notifications yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-50">
              {notifications.map(n => (
                <div key={n.id} className={`p-4 flex gap-3 hover:bg-zinc-50 transition-colors ${!n.is_read ? 'bg-emerald-50/30' : ''}`}>
                  <div className="w-10 h-10 rounded-full bg-zinc-100 flex-shrink-0 overflow-hidden">
                    {n.from_avatar ? (
                      <img src={n.from_avatar} alt={n.from_username} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-400">
                        <UserIcon size={20} />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-zinc-800">
                      <span className="font-bold">{n.from_username || 'Someone'}</span> {n.content}
                    </p>
                    <span className="text-[10px] text-zinc-400">{new Date(n.created_at).toLocaleString()}</span>
                  </div>
                  {!n.is_read && <div className="w-2 h-2 bg-emerald-500 rounded-full mt-2" />}
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="p-4 border-t border-zinc-100">
          <button 
            onClick={onMarkAsRead}
            className="w-full py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors"
          >
            Mark all as read
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function MessagesModal({ isOpen, onClose, currentUser }: { isOpen: boolean, onClose: () => void, currentUser: User | null }) {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && currentUser) {
      fetchConversations();
    }
  }, [isOpen, currentUser]);

  useEffect(() => {
    if (activeChat && currentUser) {
      fetchMessages();
    }
  }, [activeChat, currentUser]);

  const fetchConversations = async () => {
    try {
      const res = await fetch(`/api/messages/conversations/${currentUser?.id}`);
      const data = await res.json();
      setConversations(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/messages/${currentUser?.id}/${activeChat.id}`);
      const data = await res.json();
      setMessages(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat || !currentUser) return;

    const msgData = {
      sender_id: currentUser.id,
      receiver_id: activeChat.id,
      content: newMessage
    };

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(msgData)
      });
      const data = await res.json();
      setMessages(prev => [...prev, data]);
      setNewMessage('');
    } catch (e) {
      console.error(e);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-4xl h-[80vh] overflow-hidden shadow-2xl flex"
      >
        {/* Sidebar */}
        <div className="w-1/3 border-r border-zinc-100 flex flex-col">
          <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
            <h2 className="text-xl font-bold text-zinc-900">Messages</h2>
            <button className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
              <Edit2 size={18} className="text-zinc-400" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-zinc-400 text-xs">No conversations yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-50">
                {conversations.map(c => (
                  <button 
                    key={c.id}
                    onClick={() => setActiveChat(c)}
                    className={`w-full p-4 flex gap-3 hover:bg-zinc-50 transition-colors text-left ${activeChat?.id === c.id ? 'bg-emerald-50/50 border-l-4 border-emerald-500' : ''}`}
                  >
                    <div className="w-12 h-12 rounded-full bg-zinc-100 flex-shrink-0 overflow-hidden">
                      {c.avatar_url ? (
                        <img src={c.avatar_url} alt={c.username} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-400">
                          <UserIcon size={24} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-sm text-zinc-900 truncate">{c.username}</span>
                        <span className="text-[10px] text-zinc-400">{c.last_message_at ? new Date(c.last_message_at).toLocaleDateString() : ''}</span>
                      </div>
                      <p className="text-xs text-zinc-500 truncate">{c.last_message}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col bg-zinc-50/30">
          {activeChat ? (
            <>
              <div className="p-4 border-b border-zinc-100 bg-white flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-zinc-100 overflow-hidden">
                    {activeChat.avatar_url ? (
                      <img src={activeChat.avatar_url} alt={activeChat.username} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-400">
                        <UserIcon size={20} />
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-zinc-900">{activeChat.username}</h3>
                    <p className="text-[10px] text-emerald-500 font-medium">Online</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 text-zinc-400 hover:bg-zinc-100 rounded-full transition-colors">
                    <Shield size={18} />
                  </button>
                  <button onClick={onClose} className="p-2 text-zinc-400 hover:bg-zinc-100 rounded-full transition-colors">
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map(m => (
                  <div key={m.id} className={`flex ${m.sender_id === currentUser?.id ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] p-3 rounded-2xl text-sm ${
                      m.sender_id === currentUser?.id 
                        ? 'bg-emerald-600 text-white rounded-tr-none shadow-lg shadow-emerald-600/20' 
                        : 'bg-white border border-zinc-200 text-zinc-800 rounded-tl-none shadow-sm'
                    }`}>
                      {m.content}
                      <div className={`text-[9px] mt-1 opacity-60 ${m.sender_id === currentUser?.id ? 'text-right' : 'text-left'}`}>
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-zinc-100 flex gap-3">
                <button type="button" className="p-2 text-zinc-400 hover:bg-zinc-100 rounded-full transition-colors">
                  <Paperclip size={20} />
                </button>
                <input 
                  type="text" 
                  placeholder="Type a message..."
                  className="flex-1 bg-zinc-100 border-none rounded-2xl px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                />
                <button 
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="w-10 h-10 bg-emerald-600 text-white rounded-full flex items-center justify-center hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                >
                  <Send size={18} />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
              <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                <Mail size={40} />
              </div>
              <h3 className="text-xl font-bold text-zinc-900 mb-2">Your Messages</h3>
              <p className="text-zinc-500 text-sm max-w-xs">Select a conversation to start chatting securely and anonymously.</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function CommunitiesModal({ isOpen, onClose, currentUser }: { isOpen: boolean, onClose: () => void, currentUser: User | null }) {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  useEffect(() => {
    if (isOpen) fetchCommunities();
  }, [isOpen]);

  const fetchCommunities = async () => {
    try {
      const res = await fetch('/api/communities');
      const data = await res.json();
      setCommunities(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !currentUser) return;

    try {
      const res = await fetch('/api/communities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          description: newDesc,
          creator_id: currentUser.id
        })
      });
      if (res.ok) {
        setIsCreating(false);
        setNewName('');
        setNewDesc('');
        fetchCommunities();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleJoin = async (communityId: number) => {
    if (!currentUser) return;
    try {
      await fetch(`/api/communities/${communityId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser.id })
      });
      alert('Joined community!');
    } catch (e) {
      console.error(e);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-emerald-600" />
            <h2 className="text-xl font-bold text-zinc-900">Communities</h2>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsCreating(!isCreating)}
              className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-colors"
            >
              {isCreating ? 'Cancel' : 'Create Community'}
            </button>
            <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
              <X size={20} className="text-zinc-400" />
            </button>
          </div>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {isCreating ? (
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Community Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. Environmental Watchdogs"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Description</label>
                <textarea 
                  placeholder="What is this community about?"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none h-24 resize-none"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </div>
              <button 
                type="submit"
                className="w-full bg-emerald-600 text-white font-bold py-3 rounded-2xl hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all"
              >
                Create Community
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {communities.map(c => (
                <div key={c.id} className="p-4 border border-zinc-100 rounded-2xl hover:border-emerald-200 transition-all group">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center text-zinc-400">
                      <Users size={24} />
                    </div>
                    <button 
                      onClick={() => handleJoin(c.id)}
                      className="px-3 py-1 bg-zinc-100 text-zinc-600 text-[10px] font-bold rounded-full hover:bg-emerald-600 hover:text-white transition-all"
                    >
                      Join
                    </button>
                  </div>
                  <h3 className="font-bold text-sm text-zinc-900 mb-1">{c.name}</h3>
                  <p className="text-[11px] text-zinc-500 line-clamp-2 mb-3">{c.description}</p>
                  <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                    <Users size={12} />
                    <span>Active Community</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function Stories({ currentUser }: { currentUser: User | null }) {
  const stories = [
    { id: 1, name: 'Your Story', avatar: currentUser?.avatar_url, plus: true },
    { id: 2, name: 'justice_seeker', avatar: 'https://picsum.photos/seed/justice/200' },
    { id: 3, name: 'insider_x', avatar: 'https://picsum.photos/seed/insider/200' },
    { id: 4, name: 'truth_teller', avatar: 'https://picsum.photos/seed/truth/200' },
    { id: 5, name: 'Anonymous', avatar: null },
    { id: 6, name: 'whistle_blower', avatar: 'https://picsum.photos/seed/whistle/200' },
  ];

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar mb-6">
      {stories.map(story => (
        <div key={story.id} className="flex flex-col items-center gap-1 flex-shrink-0 cursor-pointer group">
          <div className={`w-16 h-16 rounded-full p-1 border-2 ${story.plus ? 'border-zinc-200' : 'border-emerald-500'} group-hover:scale-105 transition-transform`}>
            <div className="w-full h-full rounded-full bg-zinc-100 flex items-center justify-center overflow-hidden relative">
              {story.avatar ? (
                <img src={story.avatar} alt={story.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <UserIcon size={24} className="text-zinc-400" />
              )}
              {story.plus && (
                <div className="absolute bottom-0 right-0 w-5 h-5 bg-emerald-600 rounded-full border-2 border-white flex items-center justify-center text-white text-xs font-bold">
                  +
                </div>
              )}
            </div>
          </div>
          <span className="text-[10px] font-medium text-zinc-500 truncate w-16 text-center">{story.name}</span>
        </div>
      ))}
    </div>
  );
}

function FeedbackModal({ isOpen, onClose, currentUser }: { isOpen: boolean, onClose: () => void, currentUser: User | null }) {
  const [type, setType] = useState('Bug Report');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: currentUser?.id,
          type,
          content
        }),
      });
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setContent('');
          onClose();
        }, 2000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-zinc-100 rounded-lg flex items-center justify-center text-zinc-600">
              <Bug size={18} />
            </div>
            <h2 className="text-xl font-bold text-zinc-900">App Feedback</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
            <X size={20} className="text-zinc-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {success ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <Check size={24} />
              </div>
              <h3 className="font-bold text-zinc-900">Feedback Sent!</h3>
              <p className="text-xs text-zinc-500">Thank you for helping us improve The Samaritan.</p>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Feedback Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Bug Report', 'Feature Request'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                        type === t 
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                          : 'bg-zinc-50 border-zinc-100 text-zinc-500 hover:bg-zinc-100'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Details</label>
                <textarea 
                  placeholder="Describe the issue or your suggestion..."
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all resize-none h-32"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                />
              </div>

              <button 
                type="submit"
                disabled={isSubmitting || !content.trim()}
                className="w-full bg-emerald-600 text-white font-bold py-3 rounded-2xl hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all disabled:opacity-50"
              >
                {isSubmitting ? 'Sending...' : 'Submit Feedback'}
              </button>
            </>
          )}
        </form>
      </motion.div>
    </div>
  );
}

function ProfileModal({ isOpen, onClose, user, onSave }: { isOpen: boolean, onClose: () => void, user: User | null, onSave: (user: User) => void }) {
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setBio(user.bio);
      setAvatarUrl(user.avatar_url);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!username.trim()) {
      setError('Username is required');
      return;
    }

    try {
      const method = user ? 'PUT' : 'POST';
      const url = user ? `/api/users/${user.id}` : '/api/users';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, bio, avatar_url: avatarUrl }),
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save profile');
      }
      
      const savedUser = await res.json();
      onSave(savedUser);
      onClose();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
          <h2 className="text-xl font-bold text-zinc-900">{user ? 'Edit Profile' : 'Create Profile'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
            <X size={20} className="text-zinc-400" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-xl border border-red-100">
              {error}
            </div>
          )}
          
          <div className="flex justify-center mb-6">
            <div className="relative group">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Preview" className="w-24 h-24 rounded-full object-cover border-4 border-emerald-50" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-24 h-24 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-400 border-4 border-zinc-50">
                  <UserIcon size={40} />
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 rounded-full transition-opacity cursor-pointer">
                <Camera size={24} className="text-white" />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Username</label>
            <input 
              type="text" 
              placeholder="e.g. whistleblower_01"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Avatar URL</label>
            <input 
              type="url" 
              placeholder="https://picsum.photos/200"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Bio</label>
            <textarea 
              placeholder="Tell the community about your mission..."
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all resize-none h-24"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <button 
            type="submit"
            className="w-full bg-emerald-600 text-white font-bold py-3 rounded-2xl hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all mt-4"
          >
            {user ? 'Update Profile' : 'Create Profile'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

function EditPostModal({ isOpen, onClose, post, onSave }: { isOpen: boolean, onClose: () => void, post: Post | null, onSave: (post: Post) => void }) {
  const [content, setContent] = useState(post?.content || '');
  const [category, setCategory] = useState(post?.category || CATEGORIES[0]);
  const [evidenceUrl, setEvidenceUrl] = useState(post?.evidence_url || '');
  const [error, setError] = useState('');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isCheckingSafety, setIsCheckingSafety] = useState(false);
  const [safetyTip, setSafetyTip] = useState<string | null>(null);

  useEffect(() => {
    if (post) {
      setContent(post.content);
      setCategory(post.category);
      setEvidenceUrl(post.evidence_url || '');
    }
  }, [post]);

  const handleSuggestCategory = async () => {
    if (!content.trim()) return;
    setIsSuggesting(true);
    const suggested = await geminiService.suggestCategory(content);
    if (suggested) setCategory(suggested);
    setIsSuggesting(false);
  };

  const handleSafetyCheck = async () => {
    if (!content.trim()) return;
    setIsCheckingSafety(true);
    const result = await geminiService.safetyCheck(content);
    if (result.safetyTip) setSafetyTip(result.safetyTip);
    setIsCheckingSafety(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    try {
      const response = await fetch(`/api/posts/${post?.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, category, evidence_url: evidenceUrl }),
      });
      const updatedPost = await response.json();
      onSave(updatedPost);
      onClose();
    } catch (error) {
      console.error('Failed to update post:', error);
      setError('Failed to update post');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
          <h2 className="text-xl font-bold text-zinc-900">Edit Report</h2>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
            <X size={20} className="text-zinc-400" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-xs rounded-xl border border-red-100">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <div className="flex items-center justify-between px-1">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Category</label>
              <button 
                type="button"
                onClick={handleSuggestCategory}
                disabled={isSuggesting || !content}
                className="flex items-center gap-1 text-[10px] font-bold text-gold-600 hover:text-gold-700 disabled:opacity-50"
              >
                <Wand2 size={12} className={isSuggesting ? 'animate-spin' : ''} />
                AI Suggest
              </button>
            </div>
            <select 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between px-1">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Report Content</label>
              <button 
                type="button"
                onClick={handleSafetyCheck}
                disabled={isCheckingSafety || !content}
                className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
              >
                <Shield size={12} className={isCheckingSafety ? 'animate-pulse' : ''} />
                {isCheckingSafety ? 'Checking...' : 'Safety Check'}
              </button>
            </div>
            <textarea 
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all resize-none h-40"
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (safetyTip) setSafetyTip(null);
              }}
            />
            <AnimatePresence>
              {safetyTip && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mt-2 p-3 bg-red-50 border border-red-100 rounded-xl text-[11px] text-red-700 flex gap-2 items-start"
                >
                  <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">AI Safety Tip:</span> {safetyTip}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">Evidence URL</label>
            <div className="flex items-center gap-2 bg-zinc-50 p-2 rounded-xl border border-zinc-200">
              <Camera size={16} className="text-zinc-400" />
              <input 
                type="url" 
                placeholder="Evidence URL (optional)..." 
                className="bg-transparent border-none text-sm w-full focus:outline-none"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 bg-zinc-100 text-zinc-600 font-bold py-3 rounded-2xl hover:bg-zinc-200 transition-all"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="flex-1 bg-emerald-600 text-white font-bold py-3 rounded-2xl hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all"
            >
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function CreatePost({ onPostCreated, currentUser }: any) {
  const [content, setContent] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isCheckingSafety, setIsCheckingSafety] = useState(false);
  const [safetyTip, setSafetyTip] = useState<string | null>(null);

  const handleSafetyCheck = async () => {
    if (!content.trim()) return;
    setIsCheckingSafety(true);
    const result = await geminiService.safetyCheck(content);
    if (result.safetyTip) setSafetyTip(result.safetyTip);
    setIsCheckingSafety(false);
  };

  const handleSuggestCategory = async () => {
    if (!content.trim()) return;
    setIsSuggesting(true);
    const suggested = await geminiService.suggestCategory(content);
    if (suggested) setCategory(suggested);
    setIsSuggesting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    try {
      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content, 
          category, 
          evidence_url: evidenceUrl,
          user_id: currentUser?.id,
          author: currentUser?.username || 'Anonymous'
        }),
      });
      const newPost = await response.json();
      onPostCreated(newPost);
      setContent('');
      setEvidenceUrl('');
      setIsExpanded(false);
    } catch (error) {
      console.error('Failed to create post:', error);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 p-4 mb-6 shadow-sm">
      <div className="flex gap-3">
        <div className="w-10 h-10 bg-zinc-100 rounded-full flex-shrink-0 flex items-center justify-center text-zinc-500 overflow-hidden">
          {currentUser?.avatar_url ? (
            <img src={currentUser.avatar_url} alt="Me" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <UserIcon size={20} />
          )}
        </div>
        <div className="flex-1">
          <textarea
            placeholder={currentUser ? `What's on your mind, ${currentUser.username}?` : "What corruption have you witnessed? Report it anonymously..."}
            className="w-full bg-zinc-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all resize-none min-h-[44px]"
            rows={isExpanded ? 4 : 1}
            value={content}
            onFocus={() => setIsExpanded(true)}
            onChange={(e) => {
              setContent(e.target.value);
              if (safetyTip) setSafetyTip(null);
            }}
          />
          
          <AnimatePresence>
            {safetyTip && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mt-2 p-3 bg-red-50 border border-red-100 rounded-xl text-[11px] text-red-700 flex gap-2 items-start"
              >
                <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">AI Safety Tip:</span> {safetyTip}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <AnimatePresence>
            {isExpanded && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 space-y-3"
              >
                <div className="flex items-center gap-2 bg-zinc-50 p-2 rounded-xl border border-zinc-100">
                  <Camera size={16} className="text-zinc-400" />
                  <input 
                    type="url" 
                    placeholder="Evidence URL (optional)..." 
                    className="bg-transparent border-none text-xs w-full focus:outline-none"
                    value={evidenceUrl}
                    onChange={(e) => setEvidenceUrl(e.target.value)}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2 items-center">
                    <select 
                      className="text-xs bg-zinc-100 border-none rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-emerald-500/20"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                    <button 
                      type="button"
                      onClick={handleSuggestCategory}
                      disabled={isSuggesting || !content}
                      className="flex items-center gap-1 text-[10px] font-bold text-gold-600 hover:text-gold-700 disabled:opacity-50"
                    >
                      <Wand2 size={12} className={isSuggesting ? 'animate-spin' : ''} />
                      AI Suggest
                    </button>
                    <button 
                      type="button"
                      onClick={handleSafetyCheck}
                      disabled={isCheckingSafety || !content}
                      className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                    >
                      <Shield size={12} className={isCheckingSafety ? 'animate-pulse' : ''} />
                      {isCheckingSafety ? 'Checking...' : 'Safety Check'}
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        setIsExpanded(false);
                        setContent('');
                        setEvidenceUrl('');
                      }}
                      className="text-xs font-medium text-zinc-500 px-4 py-2 hover:bg-zinc-100 rounded-xl transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleSubmit}
                      disabled={!content.trim()}
                      className="bg-emerald-600 text-white text-xs font-bold px-6 py-2 rounded-xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-200 transition-all"
                    >
                      Post Report
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function PostCard({ post, currentUser, onEdit, onDelete, onBlock, blockedUserIds }: any) {
  const [likes, setLikes] = useState(post.likes);
  const [commentCount, setCommentCount] = useState(post.comment_count);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [showOptions, setShowOptions] = useState(false);

  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionSuggestions, setMentionSuggestions] = useState<User[]>([]);
  const [showMentions, setShowMentions] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  const isAuthor = currentUser && post.user_id === currentUser.id;

  const handleSummarize = async () => {
    if (summary) {
      setSummary(null);
      return;
    }
    setIsSummarizing(true);
    const res = await geminiService.summarizePost(post.content);
    setSummary(res || "No summary available.");
    setIsSummarizing(false);
  };

  const handleLike = async () => {
    try {
      const res = await fetch(`/api/posts/${post.id}/like`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from_user_id: currentUser?.id })
      });
      const updatedPost = await res.json();
      setLikes(updatedPost.likes);
    } catch (e) { console.error(e); }
  };

  const handleShare = (platform: string) => {
    const url = window.location.origin + `?post=${post.id}`;
    const text = `Check out this report on The Samaritan: ${post.content.substring(0, 50)}...`;
    
    if (platform === 'copy') {
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank');
    } else if (platform === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
    }
    setShowShareMenu(false);
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this report?')) return;
    try {
      const res = await fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
      if (res.ok) {
        onDelete(post.id);
      }
    } catch (e) { console.error(e); }
  };

  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`);
      const data = await res.json();
      // Filter out comments from blocked users
      const filteredComments = data.filter((c: Comment) => !c.user_id || !blockedUserIds.includes(c.user_id));
      setComments(filteredComments);
      setCommentCount(filteredComments.length);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (showComments) fetchComments();
  }, [showComments]);

  const handleCommentChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setNewComment(value);

    // Detect mention trigger
    const cursorPosition = e.target.selectionStart || 0;
    const textBeforeCursor = value.substring(0, cursorPosition);
    const lastAt = textBeforeCursor.lastIndexOf('@');

    if (lastAt !== -1 && !textBeforeCursor.substring(lastAt).includes(' ')) {
      const query = textBeforeCursor.substring(lastAt + 1);
      setMentionQuery(query);
      setShowMentions(true);
      
      if (query.length > 0) {
        const res = await fetch(`/api/users/search?q=${query}`);
        const data = await res.json();
        setMentionSuggestions(data);
      } else {
        setMentionSuggestions([]);
      }
    } else {
      setShowMentions(false);
    }
  };

  const selectMention = (username: string) => {
    const lastAt = newComment.lastIndexOf('@');
    const newValue = newComment.substring(0, lastAt) + '@' + username + ' ';
    setNewComment(newValue);
    setShowMentions(false);
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content: newComment,
          user_id: currentUser?.id,
          author: currentUser?.username || 'Anonymous'
        }),
      });
      const comment = await res.json();
      setComments([...comments, comment]);
      setCommentCount(prev => prev + 1);
      setNewComment('');
      setShowMentions(false);
    } catch (e) { console.error(e); }
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-zinc-200 mb-4 shadow-sm overflow-hidden"
    >
      <div className="p-4">
        <div className="flex justify-between items-start mb-3">
          <div className="flex gap-3">
            <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-400 overflow-hidden">
              {post.author_avatar ? (
                <img src={post.author_avatar} alt={post.author} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <UserIcon size={20} />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-zinc-900">{post.author}</span>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full uppercase tracking-wider">
                  {post.category}
                </span>
              </div>
              <div className="flex items-center gap-1 text-zinc-400 text-[10px]">
                <Clock size={10} />
                {new Date(post.created_at).toLocaleDateString()} • {new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
          <div className="relative">
            <button 
              onClick={() => setShowOptions(!showOptions)}
              className="text-zinc-400 hover:text-zinc-600 p-1 rounded-full hover:bg-zinc-100 transition-colors"
            >
              <MoreHorizontal size={18} />
            </button>
            <AnimatePresence>
              {showOptions && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  className="absolute right-0 mt-2 w-40 bg-white rounded-xl shadow-xl border border-zinc-100 py-1 z-10"
                >
                  {isAuthor && (
                    <>
                      <button 
                        onClick={() => { onEdit(post); setShowOptions(false); }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-xs font-bold text-gold-700 hover:bg-gold-50 transition-colors"
                      >
                        <Edit2 size={14} />
                        Edit Report
                      </button>
                      <button 
                        onClick={() => { handleDelete(); setShowOptions(false); }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={14} />
                        Delete Report
                      </button>
                    </>
                  )}
                  {!isAuthor && post.user_id && (
                    <button 
                      onClick={() => { onBlock(post.user_id); setShowOptions(false); }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors"
                    >
                      <AlertTriangle size={14} className="text-red-500" />
                      Block User
                    </button>
                  )}
                  <button className="w-full flex items-center gap-2 px-4 py-2 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors">
                    <AlertTriangle size={14} />
                    Report Post
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <p className="text-sm text-zinc-800 leading-relaxed mb-4 whitespace-pre-wrap">
          {renderTextWithMentions(post.content)}
        </p>

        <AnimatePresence>
          {summary && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 p-3 bg-gold-50/50 border border-gold-200 rounded-xl text-xs text-gold-900 italic"
            >
              <div className="flex items-center gap-1 mb-1 font-bold text-[10px] uppercase tracking-wider text-gold-700">
                <Sparkles size={10} />
                AI Summary
              </div>
              {summary}
            </motion.div>
          )}
        </AnimatePresence>

        {post.evidence_url && (
          <div className="mb-4 rounded-xl overflow-hidden border border-zinc-100 bg-zinc-50">
            <div className="p-2 flex items-center gap-2 text-[10px] text-zinc-500 border-b border-zinc-100">
              <Camera size={12} />
              Evidence Attachment
            </div>
            <div className="p-3">
              <a 
                href={post.evidence_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs text-emerald-600 hover:underline break-all flex items-center gap-2"
              >
                <Share2 size={12} />
                {post.evidence_url}
              </a>
            </div>
          </div>
        )}

        <div className="flex items-center gap-6 pt-3 border-t border-zinc-50">
          <div className="relative group">
            <button 
              onClick={handleLike}
              className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-emerald-600 transition-colors py-1"
            >
              <ThumbsUp size={16} className={likes > post.likes ? 'fill-emerald-600 text-emerald-600' : ''} />
              {likes}
            </button>
            
            {/* Reaction Popover */}
            <div className="absolute bottom-full left-0 mb-2 hidden group-hover:flex items-center gap-2 bg-white rounded-full shadow-xl border border-zinc-100 p-1.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <button onClick={handleLike} className="w-8 h-8 flex items-center justify-center hover:scale-125 transition-transform bg-blue-50 rounded-full text-blue-600">
                <ThumbsUp size={16} className="fill-current" />
              </button>
              <button onClick={handleLike} className="w-8 h-8 flex items-center justify-center hover:scale-125 transition-transform bg-red-50 rounded-full text-red-600">
                <Heart size={16} className="fill-current" />
              </button>
              <button onClick={handleLike} className="w-8 h-8 flex items-center justify-center hover:scale-125 transition-transform bg-yellow-50 rounded-full text-yellow-600">
                <Zap size={16} className="fill-current" />
              </button>
            </div>
          </div>
          <button 
            onClick={() => setShowComments(!showComments)}
            className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${showComments ? 'text-blue-600' : 'text-zinc-500 hover:text-blue-600'}`}
          >
            <MessageSquare size={16} />
            {commentCount > 0 ? `${commentCount} Comments` : 'Comment'}
          </button>
          
          <div className="relative">
            <button 
              onClick={() => setShowShareMenu(!showShareMenu)}
              className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${showShareMenu ? 'text-emerald-600' : 'text-zinc-500 hover:text-zinc-900'}`}
            >
              <Share2 size={16} />
              Share
            </button>
            
            <AnimatePresence>
              {showShareMenu && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-white rounded-2xl shadow-2xl border border-zinc-100 py-2 z-20"
                >
                  <div className="px-4 py-2 border-b border-zinc-50 mb-1">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Share Report</span>
                  </div>
                  <button 
                    onClick={() => handleShare('copy')}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    {copied ? 'Link Copied!' : 'Copy Link'}
                  </button>
                  <button 
                    onClick={() => handleShare('twitter')}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    <Twitter size={14} className="text-sky-500" />
                    Share to X
                  </button>
                  <button 
                    onClick={() => handleShare('facebook')}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-xs text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    <Facebook size={14} className="text-blue-600" />
                    Share to Facebook
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {isAuthor && (
            <button 
              onClick={() => onEdit(post)}
              className="flex items-center gap-1.5 text-xs font-bold text-gold-600 hover:text-gold-700 transition-colors bg-gold-50 px-3 py-1 rounded-full shadow-sm shadow-gold-100"
            >
              <Edit2 size={14} />
              Edit Report
            </button>
          )}

          <button 
            onClick={handleSummarize}
            disabled={isSummarizing}
            className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${summary ? 'text-gold-600' : 'text-zinc-500 hover:text-gold-600'}`}
          >
            <Sparkles size={16} className={isSummarizing ? 'animate-pulse' : ''} />
            {isSummarizing ? 'Summarizing...' : summary ? 'Hide Summary' : 'AI Summarize'}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showComments && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-zinc-50 border-t border-zinc-100 p-4"
          >
            <div className="space-y-4 mb-4">
              {comments.map(comment => (
                <div key={comment.id} className="flex gap-3">
                  <div className="w-7 h-7 bg-zinc-200 rounded-full flex-shrink-0 flex items-center justify-center text-zinc-500 overflow-hidden">
                    {comment.author_avatar ? (
                      <img src={comment.author_avatar} alt={comment.author} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <UserIcon size={14} />
                    )}
                  </div>
                  <div className="bg-white rounded-2xl p-3 border border-zinc-200 flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-[11px] text-zinc-900">{comment.author}</span>
                      <span className="text-[9px] text-zinc-400">{new Date(comment.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-zinc-700">{renderTextWithMentions(comment.content)}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="relative">
              {showMentions && mentionSuggestions.length > 0 && (
                <div className="absolute bottom-full left-0 w-full mb-2 bg-white rounded-xl shadow-xl border border-zinc-200 overflow-hidden z-20">
                  {mentionSuggestions.map(user => (
                    <button 
                      key={user.id}
                      onClick={() => selectMention(user.username)}
                      className="w-full flex items-center gap-3 px-4 py-2 hover:bg-zinc-50 transition-colors text-left"
                    >
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt={user.username} className="w-6 h-6 rounded-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-6 h-6 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-400">
                          <UserIcon size={12} />
                        </div>
                      )}
                      <span className="text-xs font-bold text-zinc-900">@{user.username}</span>
                    </button>
                  ))}
                </div>
              )}
              <form onSubmit={handleComment} className="flex gap-2">
                <div className="flex-1 relative">
                  <input 
                    type="text" 
                    placeholder="Write a comment... (use @ to mention)"
                    className="w-full bg-white border border-zinc-200 rounded-full px-4 py-2 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
                    value={newComment}
                    onChange={handleCommentChange}
                  />
                  <AtSign size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-300" />
                </div>
                <button 
                  type="submit"
                  className="w-8 h-8 bg-emerald-600 text-white rounded-full flex items-center justify-center hover:bg-emerald-700 transition-colors"
                >
                  <Send size={14} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: string, text: string}[]>([
    { role: 'model', text: 'Hello! I am The Samaritan AI. How can I help you report misconduct safely today?' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const response = await geminiService.chatWithAssistant(input, []);
    setMessages(prev => [...prev, { role: 'model', text: response || "I'm sorry, I couldn't process that." }]);
    setIsTyping(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 flex items-center justify-between hover:bg-zinc-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gold-100 text-gold-600 rounded-full flex items-center justify-center">
            <Bot size={18} />
          </div>
          <div className="text-left">
            <h3 className="font-bold text-sm text-zinc-900">AI Assistant</h3>
            <p className="text-[10px] text-zinc-400">Secure & Anonymous Support</p>
          </div>
        </div>
        <motion.div animate={{ rotate: isOpen ? 180 : 0 }}>
          <Settings size={16} className="text-zinc-300" />
        </motion.div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="border-t border-zinc-100"
          >
            <div className="h-64 overflow-y-auto p-4 space-y-3 bg-zinc-50/30">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl text-xs ${
                    msg.role === 'user' 
                      ? 'bg-emerald-600 text-white rounded-tr-none' 
                      : 'bg-white border border-zinc-200 text-zinc-800 rounded-tl-none shadow-sm'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white border border-zinc-200 p-3 rounded-2xl rounded-tl-none shadow-sm">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce" />
                      <div className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <div className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                </div>
              )}
            </div>
            <form onSubmit={handleSend} className="p-3 border-t border-zinc-100 flex gap-2">
              <input 
                type="text" 
                placeholder="Ask me anything..."
                className="flex-1 bg-zinc-100 border-none rounded-full px-4 py-2 text-xs focus:ring-2 focus:ring-gold-500/20 focus:outline-none"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button 
                type="submit"
                className="w-8 h-8 bg-gold-500 text-white rounded-full flex items-center justify-center hover:bg-gold-600 transition-colors"
              >
                <Send size={14} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [trending, setTrending] = useState<{label: string, count: number}[]>([]);
  const [totalReports, setTotalReports] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [blockedUserIds, setBlockedUserIds] = useState<number[]>([]);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState(false);
  const [isMessagesModalOpen, setIsMessagesModalOpen] = useState(false);
  const [isCommunitiesModalOpen, setIsCommunitiesModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const fetchPosts = async () => {
    try {
      const res = await fetch('/api/posts');
      const data = await res.json();
      setPosts(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrending = async () => {
    try {
      const res = await fetch('/api/trending');
      const data = await res.json();
      setTrending(data.trending);
      setTotalReports(data.total);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotifications = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/notifications/${currentUser.id}`);
      const data = await res.json();
      setNotifications(data);
      setUnreadNotifications(data.filter((n: Notification) => !n.is_read).length);
    } catch (e) {
      console.error(e);
    }
  };

  const markNotificationsRead = async () => {
    if (!currentUser) return;
    try {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      setUnreadNotifications(0);
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const initUser = async () => {
    const savedUserId = localStorage.getItem('samaritan_user_id');
    if (savedUserId) {
      try {
        const res = await fetch(`/api/users/${savedUserId}`);
        if (res.ok) {
          const user = await res.json();
          setCurrentUser(user);
          
          // Fetch blocks
          const blocksRes = await fetch(`/api/users/${user.id}/blocks`);
          if (blocksRes.ok) {
            const blocks = await blocksRes.json();
            setBlockedUserIds(blocks);
          }
        } else {
          localStorage.removeItem('samaritan_user_id');
          setShowWelcome(true);
          setTimeout(() => setShowWelcome(false), 5000);
        }
      } catch (e) {
        console.error(e);
      }
    } else {
      setShowWelcome(true);
      setTimeout(() => setShowWelcome(false), 5000);
    }
  };

  useEffect(() => {
    fetchPosts();
    fetchTrending();
    initUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchNotifications();
      
      // Initialize Socket
      socket = io();
      socket.emit('register', currentUser.id);

      socket.on('notification', (n: Notification) => {
        setNotifications(prev => [n, ...prev]);
        setUnreadNotifications(prev => prev + 1);
      });

      socket.on('message', (m: Message) => {
        setUnreadMessages(prev => prev + 1);
        // If messages modal is open, it will fetch new messages via its own effects
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [currentUser]);

  const handlePostCreated = (newPost: Post) => {
    setPosts([newPost, ...posts]);
    fetchTrending();
  };

  const handlePostUpdated = (updatedPost: Post) => {
    setPosts(posts.map(p => p.id === updatedPost.id ? updatedPost : p));
    fetchTrending();
  };

  const handlePostDeleted = (postId: number) => {
    setPosts(posts.filter(p => p.id !== postId));
    fetchTrending();
  };

  const handleSaveProfile = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('samaritan_user_id', user.id.toString());
    // Refresh blocks for new user
    fetch(`/api/users/${user.id}/blocks`)
      .then(res => res.json())
      .then(blocks => setBlockedUserIds(blocks))
      .catch(console.error);
    // Refresh posts to show new avatar/username if they were changed
    fetchPosts();
  };

  const handleBlockUser = async (blockedId: number) => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/users/block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blocker_id: currentUser.id, blocked_id: blockedId }),
      });
      if (res.ok) {
        setBlockedUserIds([...blockedUserIds, blockedId]);
      }
    } catch (e) { console.error(e); }
  };

  const filteredPosts = posts.filter(post => {
    // Hide posts from blocked users
    if (post.user_id && blockedUserIds.includes(post.user_id)) return false;

    const matchesSearch = post.content.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         post.author.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-zinc-50">
      <Header 
        currentUser={currentUser} 
        onOpenProfile={() => setIsProfileModalOpen(true)} 
        onOpenNotifications={() => { setIsNotificationsModalOpen(true); markNotificationsRead(); }}
        onOpenMessages={() => { setIsMessagesModalOpen(true); setUnreadMessages(0); }}
        unreadNotifications={unreadNotifications}
        unreadMessages={unreadMessages}
      />

      <AnimatePresence>
        {showWelcome && (
          <motion.div 
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 20 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] bg-emerald-600 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-500"
          >
            <Sparkles size={20} className="text-gold-400" />
            <div>
              <p className="font-bold text-sm">Welcome to The Samaritan</p>
              <p className="text-[10px] opacity-80">Your secure space for accountability.</p>
            </div>
            <button onClick={() => setShowWelcome(false)} className="ml-4 hover:opacity-70">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      
      <main className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 md:grid-cols-[240px_1fr_300px] gap-6">
        {/* Left Sidebar */}
        <aside className="hidden md:block space-y-2">
          {currentUser && (
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 mb-4 shadow-sm">
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-3">
                  {currentUser.avatar_url ? (
                    <img src={currentUser.avatar_url} alt={currentUser.username} className="w-16 h-16 rounded-full object-cover border-2 border-emerald-100" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center text-zinc-400">
                      <UserIcon size={32} />
                    </div>
                  )}
                  <button 
                    onClick={() => setIsProfileModalOpen(true)}
                    className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-emerald-600 shadow-sm transition-colors"
                  >
                    <Edit2 size={12} />
                  </button>
                </div>
                <h2 className="font-bold text-sm text-zinc-900">{currentUser.username}</h2>
                <p className="text-[10px] text-zinc-500 mt-1 line-clamp-2">{currentUser.bio || 'No bio yet'}</p>
              </div>
            </div>
          )}

          <nav className="space-y-1">
            <button 
              onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }}
              className={`w-full flex items-center gap-3 px-4 py-2 text-sm font-medium rounded-xl transition-colors ${selectedCategory === 'All' ? 'text-emerald-700 bg-emerald-50' : 'text-zinc-600 hover:bg-zinc-100'}`}
            >
              <Shield size={18} />
              Global Feed
            </button>
            <button className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-gold-50 hover:text-gold-700 rounded-xl transition-colors group">
              <AlertTriangle size={18} className="group-hover:text-gold-500" />
              Urgent Reports
            </button>
            <button 
              onClick={() => setIsCommunitiesModalOpen(true)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 rounded-xl transition-colors"
            >
              <Users size={18} />
              Communities
            </button>
            <div className="pt-2">
              <h3 className="px-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Categories</h3>
              {CATEGORIES.map(cat => (
                <button 
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm font-medium rounded-xl transition-colors ${selectedCategory === cat ? 'text-emerald-700 bg-emerald-50' : 'text-zinc-600 hover:bg-zinc-100'}`}
                >
                  <Filter size={14} />
                  {cat}
                </button>
              ))}
            </div>
          </nav>
          
          <div className="pt-4 border-t border-zinc-200">
            <h3 className="px-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Support</h3>
            <button 
              onClick={() => setIsFeedbackModalOpen(true)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 rounded-xl transition-colors"
            >
              <Bug size={18} />
              Report App Issue
            </button>
            <button className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 rounded-xl transition-colors">
              <MessageSquare size={18} />
              My Reports
            </button>
          </div>
        </aside>

        {/* Main Feed */}
        <section className="space-y-4">
          <Stories currentUser={currentUser} />
          
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input 
                type="text" 
                placeholder="Search reports..." 
                className="w-full bg-white border border-zinc-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all shadow-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <select 
              className="bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500/20 focus:outline-none shadow-sm"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>

          <CreatePost onPostCreated={handlePostCreated} currentUser={currentUser} />
          
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPosts.map(post => (
                <PostCard 
                  key={post.id} 
                  post={post} 
                  currentUser={currentUser} 
                  onEdit={(p: Post) => setEditingPost(p)}
                  onDelete={handlePostDeleted}
                  onBlock={handleBlockUser}
                  blockedUserIds={blockedUserIds}
                />
              ))}
              {filteredPosts.length === 0 && (
                <div className="text-center py-12 bg-white rounded-2xl border border-zinc-200 border-dashed">
                  <Shield size={48} className="mx-auto text-zinc-200 mb-3" />
                  <p className="text-zinc-500 font-medium">No reports found matching your criteria.</p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Sidebar */}
        <aside className="hidden lg:block space-y-6">
          <AIAssistant />

          <div className="bg-white rounded-2xl border border-zinc-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-zinc-900">Trending Issues</h3>
              <div className="px-2 py-0.5 bg-zinc-100 rounded text-[10px] font-bold text-zinc-500">
                {totalReports} Total
              </div>
            </div>
            <div className="space-y-4">
              {trending.length > 0 ? (
                trending.map((item, idx) => (
                  <div 
                    key={item.label} 
                    className="group cursor-pointer"
                    onClick={() => setSelectedCategory(item.label)}
                  >
                    <div className="flex justify-between items-end mb-1">
                      <div className="text-xs font-bold text-zinc-800 group-hover:text-emerald-600 transition-colors">
                        #{item.label.replace(/\s+/g, '')}
                      </div>
                      <div className="text-[10px] font-medium text-zinc-400">
                        {Math.round((item.count / totalReports) * 100)}%
                      </div>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${(item.count / totalReports) * 100}%` }}
                        className={`h-full rounded-full ${idx === 0 ? 'bg-gold-500' : idx === 1 ? 'bg-emerald-500' : 'bg-zinc-300 group-hover:bg-emerald-400'} transition-colors`}
                      />
                    </div>
                    <div className="text-[9px] text-zinc-400 mt-1.5 flex items-center gap-1">
                      <AlertTriangle size={10} />
                      {item.count} {item.count === 1 ? 'report' : 'reports'} documented
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-[10px] text-zinc-400 italic">No trending data yet.</p>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-900 to-emerald-950 rounded-2xl p-5 text-white shadow-lg shadow-emerald-900/20 border border-gold-500/20">
            <h3 className="font-bold text-sm mb-2 flex items-center gap-2">
              <Shield size={16} className="text-gold-400" />
              Why The Samaritan?
            </h3>
            <p className="text-xs text-emerald-100 leading-relaxed opacity-80">
              Corruption thrives in silence. We provide a secure, anonymous space to expose misconduct and demand accountability. Your voice is your power.
            </p>
            <button className="mt-4 w-full bg-gold-500 text-emerald-950 text-xs font-bold py-2 rounded-xl hover:bg-gold-400 transition-colors shadow-lg shadow-gold-500/20">
              Learn More
            </button>
          </div>
          
          <footer className="px-4 text-[10px] text-zinc-400 space-y-1">
            <p>© 2026 The Samaritan Project</p>
            <div className="flex gap-2">
              <a href="#" className="hover:underline">Privacy</a>
              <a href="#" className="hover:underline">Terms</a>
              <a href="#" className="hover:underline">Safety</a>
            </div>
          </footer>
        </aside>
      </main>

      <ProfileModal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)} 
        user={currentUser}
        onSave={handleSaveProfile}
      />

      <FeedbackModal 
        isOpen={isFeedbackModalOpen} 
        onClose={() => setIsFeedbackModalOpen(false)} 
        currentUser={currentUser} 
      />

      <NotificationsModal 
        isOpen={isNotificationsModalOpen}
        onClose={() => setIsNotificationsModalOpen(false)}
        notifications={notifications}
        onMarkAsRead={markNotificationsRead}
      />

      <MessagesModal 
        isOpen={isMessagesModalOpen}
        onClose={() => setIsMessagesModalOpen(false)}
        currentUser={currentUser}
      />

      <CommunitiesModal 
        isOpen={isCommunitiesModalOpen}
        onClose={() => setIsCommunitiesModalOpen(false)}
        currentUser={currentUser}
      />

      <EditPostModal 
        isOpen={!!editingPost}
        onClose={() => setEditingPost(null)}
        post={editingPost}
        onSave={handlePostUpdated}
      />
    </div>
  );
}
