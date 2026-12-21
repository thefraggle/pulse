const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const { generatePassphrase } = require('./utils/passphrase');
const { asString, asRoomCode, asId, asPositiveMinutes, asStarRating } = require('./utils/validation');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});
const prisma = new PrismaClient();

// Configure SQLite WAL (Write-Ahead Logging) mode for high-concurrency voting
const initDatabase = async () => {
  try {
    await prisma.$queryRawUnsafe('PRAGMA journal_mode = WAL;');
    await prisma.$queryRawUnsafe('PRAGMA synchronous = NORMAL;');
    console.log('SQLite WAL mode enabled.');
  } catch (err) {
    console.warn('Failed to configure SQLite WAL mode:', err?.message || err);
  }
};
initDatabase();

app.use(helmet());
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin'; // Change in production via .env
const JWT_SECRET = process.env.JWT_SECRET || 'pulse-super-secret-key-123'; // Change in production via .env

// Production Environment Security Warning
if (process.env.NODE_ENV === 'production') {
  if (ADMIN_PASSWORD === 'admin' || JWT_SECRET === 'pulse-super-secret-key-123') {
    console.warn('\x1b[33m[SECURITY WARNING] Running in production with default ADMIN_PASSWORD or JWT_SECRET. Please configure your .env file!\x1b[0m');
  }
}

// In-Memory Rate Limiting
const socketRateLimits = new Map();
const checkRateLimit = (key, maxRequests = 10, windowMs = 5000) => {
  const now = Date.now();
  const record = socketRateLimits.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > record.resetAt) {
    record.count = 1;
    record.resetAt = now + windowMs;
    socketRateLimits.set(key, record);
    return true;
  }
  if (record.count >= maxRequests) {
    return false;
  }
  record.count++;
  socketRateLimits.set(key, record);
  return true;
};

const loginAttempts = new Map();
const checkLoginRateLimit = (ip) => {
  const now = Date.now();
  const record = loginAttempts.get(ip) || { count: 0, resetAt: now + 15 * 60 * 1000 };
  if (now > record.resetAt) {
    record.count = 1;
    record.resetAt = now + 15 * 60 * 1000;
    loginAttempts.set(ip, record);
    return true;
  }
  if (record.count >= 10) {
    return false;
  }
  record.count++;
  loginAttempts.set(ip, record);
  return true;
};

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Socket.io connection middleware to verify host JWT token during handshake
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (token) {
    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (!err) {
        socket.user = user;
      }
      next();
    });
  } else {
    next();
  }
});

// Helper: Verify if socket or payload token is authorized to manage the room
const verifyHostAction = async (socket, code, payloadToken) => {
  const upperCode = asRoomCode(code);
  if (!upperCode) return null;
  const room = await prisma.room.findUnique({ where: { code: upperCode } });
  if (!room) return null;

  let user = socket.user;
  if (!user && typeof payloadToken === 'string' && payloadToken) {
    try {
      user = jwt.verify(payloadToken, JWT_SECRET);
    } catch (e) {
      // Ignore invalid payload token
    }
  }

  if (!user) return null;
  if (user.role === 'SUPERADMIN') return room;
  if (room.userId === user.id) return room;

  return null;
};


// Helper: Generate 6-char code (without ambiguous chars: O, 0, I, 1, L)
const generateCode = () => {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(crypto.randomInt(0, chars.length));
  }
  return result;
};

// Helper: Sanitize input (React handles XSS automatically, so we just trim. Encoding HTML entities causes double-escaping in React)
const sanitizeInput = (str) => {
  if (typeof str !== 'string') return str;
  return filterProfanity(str.trim());
};

// Helper: Profanity Filter
const loadBadWords = () => {
  try {
    const data = fs.readFileSync(path.join(__dirname, 'badwords.json'), 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    console.warn('Could not load badwords.json, profanity filter disabled.');
    return [];
  }
};
const BAD_WORDS = loadBadWords();

const filterProfanity = (text) => {
  if (!text || BAD_WORDS.length === 0) return text;
  let filtered = text;
  BAD_WORDS.forEach(word => {
    // Case-insensitive replace whole words
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    filtered = filtered.replace(regex, '***');
  });
  return filtered;
};

// --- REST API ---

app.post('/api/auth/login', async (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkLoginRateLimit(clientIp)) {
    return res.status(429).json({ error: 'Too many login attempts. Please try again in a few minutes.' });
  }

  const { username, password } = req.body || {};
  const validUsername = asString(username, 100);
  const validPassword = typeof password === 'string' ? password : null;
  if (!validUsername || !validPassword) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  try {
    if (validUsername === 'admin' && validPassword === ADMIN_PASSWORD) {
      const token = jwt.sign({ username: 'admin', role: 'SUPERADMIN' }, JWT_SECRET, { expiresIn: '24h' });
      return res.json({ success: true, token, role: 'SUPERADMIN', username: 'admin' });
    }

    const user = await prisma.user.findUnique({ where: { username: validUsername } });
    if (user && await bcrypt.compare(validPassword, user.passwordHash)) {
      const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
      return res.json({ success: true, token, role: user.role, username: user.username });
    }

    res.status(401).json({ error: 'Unauthorized' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Short-lived single-use ticket for QR remote control login (avoids leaking long-lived JWT in QR/URL)
const remoteTickets = new Map();

app.post('/api/auth/remote-ticket', authenticateToken, (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);

  const ticket = crypto.randomBytes(24).toString('hex');
  const expiresAt = Date.now() + 2 * 60 * 1000; // 2 minutes
  remoteTickets.set(ticket, {
    token,
    role: req.user.role,
    username: req.user.username,
    expiresAt
  });

  // Clean up expired tickets opportunistically
  for (const [k, v] of remoteTickets.entries()) {
    if (Date.now() > v.expiresAt) remoteTickets.delete(k);
  }

  res.json({ ticket });
});

app.post('/api/auth/exchange-ticket', (req, res) => {
  const validTicket = asString(req.body?.ticket, 128);
  if (!validTicket || !remoteTickets.has(validTicket)) {
    return res.status(401).json({ error: 'Invalid or expired ticket' });
  }

  const data = remoteTickets.get(validTicket);
  remoteTickets.delete(validTicket);

  if (Date.now() > data.expiresAt) {
    return res.status(401).json({ error: 'Invalid or expired ticket' });
  }

  res.json({ token: data.token, role: data.role, username: data.username });
});

const ALLOWED_ROOM_TYPES = new Set(['WORDCLOUD', 'POLL', 'QNA', 'OPEN_ENDED', 'RANKING', 'RATING']);

app.post('/api/admin/rooms', authenticateToken, async (req, res) => {
  const { type, options, question, wordLimit, userId } = req.body || {};
  if (!ALLOWED_ROOM_TYPES.has(type)) {
    return res.status(400).json({ error: 'Invalid room type' });
  }
  if (options !== undefined && !Array.isArray(options)) {
    return res.status(400).json({ error: 'Invalid options' });
  }
  try {
    let finalOptions = (options || []).map(opt => asString(opt, 300)).filter(Boolean);
    if (type === 'RATING' && finalOptions.length === 0) {
      finalOptions = ['Overall Rating'];
    }

    let code = generateCode();
    while (await prisma.room.findUnique({ where: { code } })) {
      code = generateCode();
    }

    const validQuestion = question ? asString(question, 500) : null;
    const validUserId = asId(userId);
    const parsedWordLimit = parseInt(wordLimit, 10);

    const room = await prisma.room.create({
      data: {
        code,
        type,
        userId: req.user.role === 'SUPERADMIN' ? (validUserId || null) : req.user.id,
        question: validQuestion ? sanitizeInput(validQuestion) : null,
        wordLimit: Number.isFinite(parsedWordLimit) && parsedWordLimit > 0 ? Math.min(parsedWordLimit, 20) : 4,
        options: (type === 'POLL' || type === 'RANKING' || type === 'RATING') ? {
          create: finalOptions.map(opt => ({ text: sanitizeInput(opt) }))
        } : undefined
      },
      include: { options: true, words: true, qnaMessages: true, openAnswers: true }
    });
    res.json(room);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/admin/rooms', authenticateToken, async (req, res) => {
  try {
    const where = req.user.role === 'SUPERADMIN' ? {} : { userId: req.user.id };
    const rooms = await prisma.room.findMany({
      where,
      include: { 
        options: true, 
        words: true, 
        qnaMessages: { orderBy: { upvotes: 'desc' } }, 
        openAnswers: { orderBy: { createdAt: 'desc' } },
        user: true
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(rooms);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/rooms/:id', authenticateToken, async (req, res) => {
  const roomId = asId(req.params.id);
  if (!roomId) return res.status(404).json({ error: 'Not found' });
  try {
    const room = await prisma.room.findUnique({ where: { id: roomId } });
    if (!room) return res.status(404).json({ error: 'Not found' });
    
    if (req.user.role !== 'SUPERADMIN' && room.userId !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    io.to(room.code).emit('roomDeleted');
    await prisma.room.delete({ where: { id: roomId } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// User Management (Admin only)
app.get('/api/users', authenticateToken, async (req, res) => {
  if (req.user.role !== 'SUPERADMIN') return res.status(403).json({ error: 'Forbidden' });
  try {
    const users = await prisma.user.findMany({
      select: { id: true, username: true, role: true, createdAt: true, _count: { select: { rooms: true } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/users', authenticateToken, async (req, res) => {
  if (req.user.role !== 'SUPERADMIN') return res.status(403).json({ error: 'Forbidden' });
  const validUsername = asString(req.body?.username, 100);
  if (!validUsername) return res.status(400).json({ error: 'Username required' });

  try {
    const password = generatePassphrase();
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { username: validUsername, passwordHash },
      select: { id: true, username: true, role: true, createdAt: true }
    });
    res.json({ ...user, clearTextPassword: password });
  } catch (error) {
    if (error.code === 'P2002') return res.status(400).json({ error: 'Username taken' });
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/users/password', authenticateToken, async (req, res) => {
  if (req.user.role === 'SUPERADMIN') return res.status(400).json({ error: 'Superadmin password must be managed via .env' });
  
  const { oldPassword, newPassword } = req.body || {};
  if (typeof oldPassword !== 'string' || typeof newPassword !== 'string' || !oldPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'Invalid input' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user || !(await bcrypt.compare(oldPassword, user.passwordHash))) {
      return res.status(401).json({ error: 'Incorrect old password' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash }
    });
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/users/:id', authenticateToken, async (req, res) => {
  if (req.user.role !== 'SUPERADMIN') return res.status(403).json({ error: 'Forbidden' });
  const targetUserId = asId(req.params.id);
  if (!targetUserId) return res.status(400).json({ error: 'Invalid user ID' });
  try {
    const rooms = await prisma.room.findMany({ where: { userId: targetUserId } });
    for (const r of rooms) {
      io.to(r.code).emit('roomDeleted');
    }
    await prisma.user.delete({ where: { id: targetUserId } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/rooms/:code', async (req, res) => {
  const upperCode = asRoomCode(req.params.code);
  if (!upperCode) return res.status(404).json({ error: 'Room not found' });
  try {
    const room = await prisma.room.findUnique({
      where: { code: upperCode },
      include: { 
        options: true, 
        words: true, 
        qnaMessages: { orderBy: { upvotes: 'desc' } }, 
        openAnswers: { orderBy: { createdAt: 'desc' } } 
      }
    });
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json(room);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Timer Check Helper
const checkTimer = (room) => {
  if (room.timerEndsAt && new Date() > new Date(room.timerEndsAt)) {
    return true; // Timer is expired
  }
  return false;
};

// --- SOCKET.IO ---

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('joinRoom', async (code) => {
    const validCode = asRoomCode(code);
    if (!validCode) return;
    socket.join(validCode);
    console.log(`Socket ${socket.id} joined room ${validCode}`);
  });

  const getFullRoom = async (code) => {
    const validCode = asRoomCode(code);
    if (!validCode) return null;
    return await prisma.room.findUnique({
      where: { code: validCode },
      include: { 
        options: true, 
        words: true, 
        qnaMessages: { orderBy: { upvotes: 'desc' } }, 
        openAnswers: { orderBy: { createdAt: 'desc' } } 
      }
    });
  };

  socket.on('toggleRoomLock', async ({ code, token } = {}) => {
    try {
      const current = await verifyHostAction(socket, code, token);
      if (!current) return;
      await prisma.room.update({
        where: { code: current.code },
        data: { isLocked: !current.isLocked }
      });
      const room = await getFullRoom(current.code);
      if (room) io.to(current.code).emit('roomUpdated', room);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('toggleRoomVisibility', async ({ code, token } = {}) => {
    try {
      const current = await verifyHostAction(socket, code, token);
      if (!current) return;
      await prisma.room.update({
        where: { code: current.code },
        data: { isHidden: !current.isHidden }
      });
      const room = await getFullRoom(current.code);
      if (room) io.to(current.code).emit('roomUpdated', room);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('toggleReactions', async ({ code, token } = {}) => {
    try {
      const current = await verifyHostAction(socket, code, token);
      if (!current) return;
      await prisma.room.update({
        where: { code: current.code },
        data: { reactionsEnabled: !current.reactionsEnabled }
      });
      const room = await getFullRoom(current.code);
      if (room) io.to(current.code).emit('roomUpdated', room);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('toggleJoinInfo', async ({ code, token } = {}) => {
    try {
      const current = await verifyHostAction(socket, code, token);
      if (!current) return;
      io.to(current.code).emit('joinInfoToggled');
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('sendReaction', ({ code, emoji } = {}) => {
    const validCode = asRoomCode(code);
    const validEmoji = asString(emoji, 16);
    if (!validCode || !validEmoji) return;
    if (!checkRateLimit(`react_${socket.id}`, 20, 3000)) return;
    const reactionId = crypto.randomBytes(4).toString('hex');
    io.to(validCode).emit('reactionReceived', { emoji: validEmoji, id: reactionId });
  });

  socket.on('startTimer', async ({ code, minutes, token } = {}) => {
    try {
      const validMinutes = asPositiveMinutes(minutes);
      if (!validMinutes) return;
      const room = await verifyHostAction(socket, code, token);
      if (!room) return;
      const endsAt = new Date(Date.now() + validMinutes * 60000);
      await prisma.room.update({
        where: { code: room.code },
        data: { timerEndsAt: endsAt }
      });
      const updatedRoom = await getFullRoom(room.code);
      if (updatedRoom) io.to(room.code).emit('roomUpdated', updatedRoom);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('clearTimer', async ({ code, token } = {}) => {
    try {
      const room = await verifyHostAction(socket, code, token);
      if (!room) return;
      await prisma.room.update({
        where: { code: room.code },
        data: { timerEndsAt: null, isLocked: false }
      });
      const updatedRoom = await getFullRoom(room.code);
      if (updatedRoom) io.to(room.code).emit('roomUpdated', updatedRoom);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('resetRoom', async ({ code, token } = {}) => {
    try {
      const room = await verifyHostAction(socket, code, token);
      if (!room) return;
      const targetRoomId = asId(room.id);
      if (!targetRoomId) return;

      await prisma.word.deleteMany({ where: { roomId: { equals: targetRoomId } } });
      await prisma.qnaMessage.deleteMany({ where: { roomId: { equals: targetRoomId } } });
      await prisma.openAnswer.deleteMany({ where: { roomId: { equals: targetRoomId } } });
      
      await prisma.pollOption.updateMany({
        where: { roomId: { equals: targetRoomId } },
        data: { votes: 0, ratingTotal: 0, ratingCount: 0 }
      });

      const updatedRoom = await getFullRoom(room.code);
      if (updatedRoom) io.to(room.code).emit('roomUpdated', updatedRoom);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('submitVote', async ({ code, optionId } = {}) => {
    try {
      const validCode = asRoomCode(code);
      const validOptionId = asId(optionId);
      if (!validCode || !validOptionId) return;
      if (!checkRateLimit(`sub_${socket.id}`, 10, 3000)) return;
      const currentRoom = await prisma.room.findUnique({ where: { code: validCode } });
      if (!currentRoom || checkTimer(currentRoom)) return;

      await prisma.pollOption.update({
        where: { id: validOptionId },
        data: { votes: { increment: 1 } }
      });
      const room = await getFullRoom(validCode);
      if (room) io.to(validCode).emit('roomUpdated', room);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('submitWord', async ({ code, text } = {}) => {
    try {
      const validCode = asRoomCode(code);
      const rawText = asString(text, 200);
      if (!validCode || !rawText) return;
      if (!checkRateLimit(`sub_${socket.id}`, 10, 3000)) return;
      const currentRoom = await prisma.room.findUnique({ where: { code: validCode } });
      if (!currentRoom || checkTimer(currentRoom)) return;

      const sanitizedText = sanitizeInput(rawText);
      if (!sanitizedText) return;

      const STOP_WORDS = new Set([
        'der', 'die', 'das', 'und', 'oder', 'mit', 'in', 'an', 'auf', 'für', 'von', 'zu', 'im', 'am', 'um', 'ein', 'eine', 'einer', 'eines', 'einem', 'einen', 'ist', 'sind', 'wie', 'als', 'auch', 'dass', 'ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr',
        'the', 'and', 'or', 'with', 'in', 'on', 'at', 'for', 'of', 'to', 'a', 'an', 'is', 'are', 'bei', 'aus', 'nach', 'vor', 'über', 'unter'
      ]);

      const wordsArray = sanitizedText.split(/\s+/);
      let addedCount = 0;

      for (let w of wordsArray) {
        let cleanWord = w.replace(/^[.,;:!?()"'<>-]+|[.,;:!?()"'<>-]+$/g, '');
        if (cleanWord.length > 1 && !STOP_WORDS.has(cleanWord.toLowerCase())) {
          // Capitalize first letter, lowercase the rest for unified matching (case-insensitive deduplication)
          cleanWord = cleanWord.charAt(0).toUpperCase() + cleanWord.slice(1).toLowerCase();

          const existing = await prisma.word.findFirst({
            where: { roomId: currentRoom.id, text: cleanWord }
          });
          
          if (existing) {
            await prisma.word.update({
              where: { id: existing.id },
              data: { count: { increment: 1 } }
            });
          } else {
            await prisma.word.create({
              data: { text: cleanWord, roomId: currentRoom.id }
            });
          }
          addedCount++;
        }
      }

      if (addedCount > 0) {
        const room = await getFullRoom(validCode);
        if (room) io.to(validCode).emit('roomUpdated', room);
      }
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('deleteWord', async ({ code, wordId, token } = {}) => {
    try {
      const validWordId = asId(wordId);
      if (!validWordId) return;
      const room = await verifyHostAction(socket, code, token);
      if (!room) return;
      await prisma.word.delete({
        where: { id: validWordId }
      });
      const updatedRoom = await getFullRoom(room.code);
      if (updatedRoom) io.to(room.code).emit('roomUpdated', updatedRoom);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('submitQna', async ({ code, text } = {}) => {
    try {
      const validCode = asRoomCode(code);
      const rawText = asString(text, 500);
      if (!validCode || !rawText) return;
      if (!checkRateLimit(`sub_${socket.id}`, 10, 3000)) return;
      const currentRoom = await prisma.room.findUnique({ where: { code: validCode } });
      if (!currentRoom || checkTimer(currentRoom)) return;

      const sanitizedText = sanitizeInput(rawText);
      if (!sanitizedText) return;
      await prisma.qnaMessage.create({ data: { text: sanitizedText, roomId: currentRoom.id } });
      const room = await getFullRoom(validCode);
      if (room) io.to(validCode).emit('roomUpdated', room);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('upvoteQna', async ({ code, messageId } = {}) => {
    try {
      const validCode = asRoomCode(code);
      const validMessageId = asId(messageId);
      if (!validCode || !validMessageId) return;
      if (!checkRateLimit(`sub_${socket.id}`, 15, 3000)) return;
      await prisma.qnaMessage.update({
        where: { id: validMessageId },
        data: { upvotes: { increment: 1 } }
      });
      const room = await getFullRoom(validCode);
      if (room) io.to(validCode).emit('roomUpdated', room);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('deleteQna', async ({ code, messageId, token } = {}) => {
    try {
      const validMessageId = asId(messageId);
      if (!validMessageId) return;
      const room = await verifyHostAction(socket, code, token);
      if (!room) return;
      await prisma.qnaMessage.delete({
        where: { id: validMessageId }
      });
      const updatedRoom = await getFullRoom(room.code);
      if (updatedRoom) io.to(room.code).emit('roomUpdated', updatedRoom);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('submitOpenAnswer', async ({ code, text } = {}) => {
    try {
      const validCode = asRoomCode(code);
      const rawText = asString(text, 500);
      if (!validCode || !rawText) return;
      if (!checkRateLimit(`sub_${socket.id}`, 10, 3000)) return;
      const currentRoom = await prisma.room.findUnique({ where: { code: validCode } });
      if (!currentRoom || checkTimer(currentRoom)) return;

      const sanitizedText = sanitizeInput(rawText);
      if (!sanitizedText) return;
      await prisma.openAnswer.create({ data: { text: sanitizedText, roomId: currentRoom.id } });
      const room = await getFullRoom(validCode);
      if (room) io.to(validCode).emit('roomUpdated', room);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('deleteOpenAnswer', async ({ code, answerId, token } = {}) => {
    try {
      const validAnswerId = asId(answerId);
      if (!validAnswerId) return;
      const room = await verifyHostAction(socket, code, token);
      if (!room) return;
      await prisma.openAnswer.delete({
        where: { id: validAnswerId }
      });
      const updatedRoom = await getFullRoom(room.code);
      if (updatedRoom) io.to(room.code).emit('roomUpdated', updatedRoom);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('submitRanking', async ({ code, optionIds } = {}) => {
    try {
      const validCode = asRoomCode(code);
      if (!validCode || !Array.isArray(optionIds) || optionIds.length === 0) return;
      const validOptionIds = optionIds.map(asId);
      if (validOptionIds.some(id => !id)) return;
      if (!checkRateLimit(`sub_${socket.id}`, 10, 3000)) return;
      const currentRoom = await prisma.room.findUnique({ where: { code: validCode } });
      if (!currentRoom || checkTimer(currentRoom)) return;

      // optionIds is an array of IDs ordered from 1st to last.
      // points = N for 1st, N-1 for 2nd, etc.
      const N = validOptionIds.length;
      for (let i = 0; i < N; i++) {
        await prisma.pollOption.update({
          where: { id: validOptionIds[i] },
          data: { votes: { increment: N - i } }
        });
      }
      const room = await getFullRoom(validCode);
      if (room) io.to(validCode).emit('roomUpdated', room);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('submitRating', async ({ code, ratings } = {}) => {
    try {
      const validCode = asRoomCode(code);
      if (!validCode || !ratings || typeof ratings !== 'object' || Array.isArray(ratings)) return;
      if (!checkRateLimit(`sub_${socket.id}`, 10, 3000)) return;
      const currentRoom = await prisma.room.findUnique({ where: { code: validCode } });
      if (!currentRoom || checkTimer(currentRoom)) return;

      // ratings is an object: { [optionId]: starValue }
      for (const [rawOptionId, starValue] of Object.entries(ratings)) {
        const optionId = asId(rawOptionId);
        const validStar = asStarRating(starValue);
        if (!optionId || !validStar) continue;
        await prisma.pollOption.update({
          where: { id: optionId },
          data: { 
            ratingTotal: { increment: validStar },
            ratingCount: { increment: 1 }
          }
        });
      }
      const room = await getFullRoom(validCode);
      if (room) io.to(validCode).emit('roomUpdated', room);
    } catch (e) {
      console.error(e);
    }
  });

  socket.on('disconnect', () => {
    socketRateLimits.delete(`react_${socket.id}`);
    socketRateLimits.delete(`sub_${socket.id}`);
    console.log('Client disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
