'use strict';

require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const Anthropic = require('@anthropic-ai/sdk');
const { buildSystemPrompt } = require('./systemPrompt');

const PORT = process.env.PORT || 3000;
const MODEL = process.env.ANTHROPIC_MODEL;
const MAX_HISTORY_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 4000;

const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// --- Very small in-memory rate limiter (per IP) to keep the demo agent from being hammered. ---
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const requestLog = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const timestamps = (requestLog.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  timestamps.push(now);
  requestLog.set(ip, timestamps);
  return timestamps.length > RATE_LIMIT_MAX_REQUESTS;
}

function sanitizeHistory(rawMessages) {
  if (!Array.isArray(rawMessages)) return [];
  return rawMessages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE_LENGTH) }));
}

app.post('/api/chat', async (req, res) => {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  if (isRateLimited(ip)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
  }

  if (!anthropic || !MODEL) {
    return res.status(503).json({
      error:
        'LISA is not configured yet. Set ANTHROPIC_API_KEY and ANTHROPIC_MODEL in the server environment.',
    });
  }

  const { message, history, language, zip } = req.body || {};

  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'A non-empty "message" string is required.' });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ error: 'Message is too long.' });
  }
  const lang = language === 'es' ? 'es' : 'en';
  const safeZip = typeof zip === 'string' && /^\d{5}$/.test(zip) ? zip : undefined;

  const messages = [...sanitizeHistory(history), { role: 'user', content: message.slice(0, MAX_MESSAGE_LENGTH) }];

  try {
    const completion = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 800,
      system: buildSystemPrompt({ language: lang, zip: safeZip }),
      messages,
    });

    const reply = completion.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n')
      .trim();

    return res.json({ reply });
  } catch (err) {
    console.error('LISA agent error:', err);
    const fallback =
      lang === 'es'
        ? 'Lo siento, tuve un problema para responder en este momento. Por favor intenta de nuevo, o llama al 24/7 para hablar con alguien.'
        : "Sorry, I had trouble responding just now. Please try again, or call our 24/7 line to talk with someone.";
    return res.status(502).json({ error: fallback });
  }
});

app.get('/healthz', (req, res) => {
  res.json({ ok: true, configured: Boolean(anthropic && MODEL) });
});

app.listen(PORT, () => {
  console.log(`LISA agent server listening on port ${PORT}`);
  if (!anthropic || !MODEL) {
    console.warn(
      'Warning: ANTHROPIC_API_KEY and/or ANTHROPIC_MODEL are not set. /api/chat will return 503 until configured.'
    );
  }
});
