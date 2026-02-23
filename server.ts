import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import { Server } from "socket.io";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("samaritan.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    bio TEXT,
    avatar_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    author TEXT DEFAULT 'Anonymous',
    content TEXT NOT NULL,
    category TEXT DEFAULT 'General',
    evidence_url TEXT,
    likes INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER,
    user_id INTEGER,
    author TEXT DEFAULT 'Anonymous',
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(post_id) REFERENCES posts(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    blocker_id INTEGER NOT NULL,
    blocked_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(blocker_id, blocked_id),
    FOREIGN KEY(blocker_id) REFERENCES users(id),
    FOREIGN KEY(blocked_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    type TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(sender_id) REFERENCES users(id),
    FOREIGN KEY(receiver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    from_user_id INTEGER,
    post_id INTEGER,
    content TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(from_user_id) REFERENCES users(id),
    FOREIGN KEY(post_id) REFERENCES posts(id)
  );

  CREATE TABLE IF NOT EXISTS communities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    avatar_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS community_members (
    community_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    PRIMARY KEY(community_id, user_id),
    FOREIGN KEY(community_id) REFERENCES communities(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Migrations for existing tables
try {
  db.prepare("ALTER TABLE posts ADD COLUMN user_id INTEGER REFERENCES users(id)").run();
} catch (e) { /* Column already exists */ }

try {
  db.prepare("ALTER TABLE comments ADD COLUMN user_id INTEGER REFERENCES users(id)").run();
} catch (e) { /* Column already exists */ }

// Seed Data
const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get().count;
if (userCount === 0) {
  const insertUser = db.prepare("INSERT INTO users (username, bio, avatar_url) VALUES (?, ?, ?)");
  const insertPost = db.prepare("INSERT INTO posts (user_id, author, content, category, evidence_url, likes) VALUES (?, ?, ?, ?, ?, ?)");
  const insertComment = db.prepare("INSERT INTO comments (post_id, user_id, author, content) VALUES (?, ?, ?, ?)");

  const u1 = insertUser.run("justice_seeker", "Dedicated to exposing environmental crimes.", "https://picsum.photos/seed/justice/200").lastInsertRowid;
  const u2 = insertUser.run("insider_x", "I see what happens behind closed doors.", "https://picsum.photos/seed/insider/200").lastInsertRowid;
  const u3 = insertUser.run("truth_teller", "Accountability is the only way forward.", "https://picsum.photos/seed/truth/200").lastInsertRowid;

  const p1 = insertPost.run(u1, "justice_seeker", "Illegal chemical dumping detected in the North River. Local authorities have been ignoring reports for months. The water quality has dropped significantly, affecting local wildlife and residents.", "Environmental", "https://picsum.photos/seed/river/800/400", 24).lastInsertRowid;
  const p2 = insertPost.run(u2, "insider_x", "Major tech firm falsifying quarterly earnings to mislead investors. I have the spreadsheets showing the discrepancy between actual revenue and reported figures. This is a multi-million dollar fraud.", "Corporate Fraud", "https://picsum.photos/seed/fraud/800/400", 42).lastInsertRowid;
  const p3 = insertPost.run(u3, "truth_teller", "City bridge structural integrity compromised. Maintenance funds were diverted to a private development project. The central support beams are showing signs of severe fatigue that were covered up during the last inspection.", "Public Safety", "https://picsum.photos/seed/bridge/800/400", 15).lastInsertRowid;
  const p4 = insertPost.run(null, "Anonymous", "Unfair labor practices at the regional textile factory. Workers are being forced into 16-hour shifts without overtime pay. Safety equipment is outdated and often malfunctioning.", "Human Rights", null, 8).lastInsertRowid;

  const insertCommunity = db.prepare("INSERT INTO communities (name, description, avatar_url) VALUES (?, ?, ?)");
  insertCommunity.run("Environmental Watch", "Tracking pollution and illegal dumping globally.", "https://picsum.photos/seed/env/200");
  insertCommunity.run("Corporate Ethics", "Discussing and exposing corporate misconduct.", "https://picsum.photos/seed/corp/200");
  insertCommunity.run("Public Safety First", "Ensuring our infrastructure and services are safe.", "https://picsum.photos/seed/safe/200");

  insertComment.run(p1, u2, "insider_x", "I've seen similar reports from the South River as well. It seems to be a systemic issue.");
  insertComment.run(p1, u3, "truth_teller", "We need to organize a community testing event. I have access to water testing kits.");
  insertComment.run(p2, u1, "justice_seeker", "This is huge. Have you contacted any investigative journalists yet?");
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer);
  const PORT = 3000;

  app.use(express.json());

  // Socket.io Logic
  const userSockets = new Map<number, string>();

  io.on("connection", (socket) => {
    socket.on("register", (userId: number) => {
      userSockets.set(userId, socket.id);
      console.log(`User ${userId} registered with socket ${socket.id}`);
    });

    socket.on("disconnect", () => {
      for (const [userId, socketId] of userSockets.entries()) {
        if (socketId === socket.id) {
          userSockets.delete(userId);
          break;
        }
      }
    });
  });

  // Helper to send notification
  const sendNotification = (userId: number, notification: any) => {
    const socketId = userSockets.get(userId);
    if (socketId) {
      io.to(socketId).emit("notification", notification);
    }
  };

  // API Routes
  app.get("/api/users/:id", (req, res) => {
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
    if (user) res.json(user);
    else res.status(404).json({ error: "User not found" });
  });

  app.get("/api/users/:id/blocks", (req, res) => {
    const blocks = db.prepare("SELECT blocked_id FROM blocks WHERE blocker_id = ?").all(req.params.id);
    res.json(blocks.map((b: any) => b.blocked_id));
  });

  app.post("/api/users/block", (req, res) => {
    const { blocker_id, blocked_id } = req.body;
    if (blocker_id === blocked_id) return res.status(400).json({ error: "Cannot block yourself" });
    try {
      db.prepare("INSERT INTO blocks (blocker_id, blocked_id) VALUES (?, ?)").run(blocker_id, blocked_id);
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: "Already blocked" });
    }
  });

  app.delete("/api/users/block", (req, res) => {
    const { blocker_id, blocked_id } = req.body;
    db.prepare("DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?").run(blocker_id, blocked_id);
    res.json({ success: true });
  });

  app.get("/api/users/search", (req, res) => {
    const query = req.query.q as string;
    if (!query) return res.json([]);
    const users = db.prepare("SELECT id, username, avatar_url FROM users WHERE username LIKE ? LIMIT 5").all(`%${query}%`);
    res.json(users);
  });

  app.post("/api/users", (req, res) => {
    const { username, bio, avatar_url } = req.body;
    try {
      const info = db.prepare(
        "INSERT INTO users (username, bio, avatar_url) VALUES (?, ?, ?)"
      ).run(username, bio || '', avatar_url || '');
      const newUser = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
      res.json(newUser);
    } catch (e) {
      res.status(400).json({ error: "Username already exists" });
    }
  });

  app.put("/api/users/:id", (req, res) => {
    const { username, bio, avatar_url } = req.body;
    db.prepare(
      "UPDATE users SET username = ?, bio = ?, avatar_url = ? WHERE id = ?"
    ).run(username, bio, avatar_url, req.params.id);
    const updatedUser = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
    res.json(updatedUser);
  });

  app.get("/api/posts", (req, res) => {
    const posts = db.prepare(`
      SELECT p.*, u.avatar_url as author_avatar,
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
      FROM posts p 
      LEFT JOIN users u ON p.user_id = u.id 
      ORDER BY p.created_at DESC
    `).all();
    res.json(posts);
  });

  app.post("/api/posts", (req, res) => {
    const { content, category, author, evidence_url, user_id } = req.body;
    const info = db.prepare(
      "INSERT INTO posts (content, category, author, evidence_url, user_id) VALUES (?, ?, ?, ?, ?)"
    ).run(content, category || 'General', author || 'Anonymous', evidence_url || null, user_id || null);
    
    const newPost = db.prepare(`
      SELECT p.*, u.avatar_url as author_avatar,
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
      FROM posts p 
      LEFT JOIN users u ON p.user_id = u.id 
      WHERE p.id = ?
    `).get(info.lastInsertRowid);
    res.json(newPost);
  });

  app.post("/api/posts/:id/like", (req, res) => {
    const { from_user_id } = req.body;
    db.prepare("UPDATE posts SET likes = likes + 1 WHERE id = ?").run(req.params.id);
    const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(req.params.id);
    
    if (post.user_id && from_user_id && post.user_id !== from_user_id) {
      const info = db.prepare(
        "INSERT INTO notifications (user_id, type, from_user_id, post_id, content) VALUES (?, ?, ?, ?, ?)"
      ).run(post.user_id, 'like', from_user_id, post.id, "liked your report");
      
      const notification = db.prepare(`
        SELECT n.*, u.username as from_username, u.avatar_url as from_avatar
        FROM notifications n
        LEFT JOIN users u ON n.from_user_id = u.id
        WHERE n.id = ?
      `).get(info.lastInsertRowid);
      
      sendNotification(post.user_id, notification);
    }
    
    res.json(post);
  });

  app.put("/api/posts/:id", (req, res) => {
    const { content, category, evidence_url } = req.body;
    db.prepare(
      "UPDATE posts SET content = ?, category = ?, evidence_url = ? WHERE id = ?"
    ).run(content, category, evidence_url, req.params.id);
    const updatedPost = db.prepare(`
      SELECT p.*, u.avatar_url as author_avatar,
      (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
      FROM posts p 
      LEFT JOIN users u ON p.user_id = u.id 
      WHERE p.id = ?
    `).get(req.params.id);
    res.json(updatedPost);
  });

  app.delete("/api/posts/:id", (req, res) => {
    // Delete comments first due to foreign key constraints if not ON DELETE CASCADE
    db.prepare("DELETE FROM comments WHERE post_id = ?").run(req.params.id);
    db.prepare("DELETE FROM posts WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/posts/:id/comments", (req, res) => {
    const comments = db.prepare(`
      SELECT c.*, u.avatar_url as author_avatar 
      FROM comments c 
      LEFT JOIN users u ON c.user_id = u.id 
      WHERE c.post_id = ? 
      ORDER BY c.created_at ASC
    `).all(req.params.id);
    res.json(comments);
  });

  app.post("/api/posts/:id/comments", (req, res) => {
    const { content, author, user_id } = req.body;
    const info = db.prepare(
      "INSERT INTO comments (post_id, content, author, user_id) VALUES (?, ?, ?, ?)"
    ).run(req.params.id, content, author || 'Anonymous', user_id || null);
    
    const newComment = db.prepare(`
      SELECT c.*, u.avatar_url as author_avatar 
      FROM comments c 
      LEFT JOIN users u ON c.user_id = u.id 
      WHERE c.id = ?
    `).get(info.lastInsertRowid);

    // Notify post author
    const post = db.prepare("SELECT user_id FROM posts WHERE id = ?").get(req.params.id);
    if (post.user_id && user_id && post.user_id !== user_id) {
      const nInfo = db.prepare(
        "INSERT INTO notifications (user_id, type, from_user_id, post_id, content) VALUES (?, ?, ?, ?, ?)"
      ).run(post.user_id, 'comment', user_id, req.params.id, "commented on your report");
      
      const notification = db.prepare(`
        SELECT n.*, u.username as from_username, u.avatar_url as from_avatar
        FROM notifications n
        LEFT JOIN users u ON n.from_user_id = u.id
        WHERE n.id = ?
      `).get(nInfo.lastInsertRowid);
      
      sendNotification(post.user_id, notification);
    }

    res.json(newComment);
  });

  app.get("/api/trending", (req, res) => {
    const trending = db.prepare(`
      SELECT category as label, COUNT(*) as count 
      FROM posts 
      GROUP BY category 
      ORDER BY count DESC 
      LIMIT 5
    `).all();
    const total = db.prepare("SELECT COUNT(*) as total FROM posts").get();
    res.json({ trending, total: total.total });
  });

  app.post("/api/feedback", (req, res) => {
    const { user_id, type, content } = req.body;
    if (!type || !content) return res.status(400).json({ error: "Type and content are required" });
    
    db.prepare(
      "INSERT INTO feedback (user_id, type, content) VALUES (?, ?, ?)"
    ).run(user_id || null, type, content);
    
    res.json({ success: true });
  });

  // Messaging Routes
  app.get("/api/messages/:userId/:otherId", (req, res) => {
    const messages = db.prepare(`
      SELECT * FROM messages 
      WHERE (sender_id = ? AND receiver_id = ?) 
      OR (sender_id = ? AND receiver_id = ?)
      ORDER BY created_at ASC
    `).all(req.params.userId, req.params.otherId, req.params.otherId, req.params.userId);
    res.json(messages);
  });

  app.post("/api/messages", (req, res) => {
    const { sender_id, receiver_id, content } = req.body;
    const info = db.prepare(
      "INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)"
    ).run(sender_id, receiver_id, content);
    
    const newMessage = db.prepare("SELECT * FROM messages WHERE id = ?").get(info.lastInsertRowid);
    
    // Notify receiver
    const socketId = userSockets.get(receiver_id);
    if (socketId) {
      io.to(socketId).emit("message", newMessage);
    }
    
    res.json(newMessage);
  });

  app.get("/api/messages/conversations/:userId", (req, res) => {
    const conversations = db.prepare(`
      SELECT DISTINCT u.id, u.username, u.avatar_url,
      (SELECT content FROM messages WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id) ORDER BY created_at DESC LIMIT 1) as last_message,
      (SELECT created_at FROM messages WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id) ORDER BY created_at DESC LIMIT 1) as last_message_at
      FROM users u
      JOIN messages m ON (m.sender_id = u.id AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = u.id)
      WHERE u.id != ?
      ORDER BY last_message_at DESC
    `).all(req.params.userId, req.params.userId, req.params.userId, req.params.userId, req.params.userId, req.params.userId, req.params.userId);
    res.json(conversations);
  });

  // Notification Routes
  app.get("/api/notifications/:userId", (req, res) => {
    const notifications = db.prepare(`
      SELECT n.*, u.username as from_username, u.avatar_url as from_avatar
      FROM notifications n
      LEFT JOIN users u ON n.from_user_id = u.id
      WHERE n.user_id = ?
      ORDER BY n.created_at DESC
    `).all(req.params.userId);
    res.json(notifications);
  });

  app.post("/api/notifications/read", (req, res) => {
    const { userId } = req.body;
    db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(userId);
    res.json({ success: true });
  });

  // Community Routes
  app.get("/api/communities", (req, res) => {
    const communities = db.prepare("SELECT * FROM communities").all();
    res.json(communities);
  });

  app.post("/api/communities", (req, res) => {
    const { name, description, avatar_url, creator_id } = req.body;
    try {
      const info = db.prepare(
        "INSERT INTO communities (name, description, avatar_url) VALUES (?, ?, ?)"
      ).run(name, description, avatar_url);
      const communityId = info.lastInsertRowid;
      db.prepare("INSERT INTO community_members (community_id, user_id) VALUES (?, ?)").run(communityId, creator_id);
      res.json({ id: communityId, name, description, avatar_url });
    } catch (e) {
      res.status(400).json({ error: "Community name already exists" });
    }
  });

  app.post("/api/communities/:id/join", (req, res) => {
    const { user_id } = req.body;
    try {
      db.prepare("INSERT INTO community_members (community_id, user_id) VALUES (?, ?)").run(req.params.id, user_id);
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: "Already a member" });
    }
  });

  app.get("/api/communities/:id/members", (req, res) => {
    const members = db.prepare(`
      SELECT u.id, u.username, u.avatar_url 
      FROM users u
      JOIN community_members cm ON u.id = cm.user_id
      WHERE cm.community_id = ?
    `).all(req.params.id);
    res.json(members);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`The Samaritan server running on http://localhost:${PORT}`);
  });
}

startServer();
