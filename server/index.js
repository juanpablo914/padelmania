import express from 'express';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import path from 'path';
import cors from 'cors';
import { MongoClient } from 'mongodb';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(helmet());
app.use(express.json({ limit: '1mb' }));

// CORS: allow origins specified in ALLOWED_ORIGINS (comma-separated) or default to localhost and Vite defaults
const allowed = process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:3001';
const allowedOrigins = allowed.split(',').map(s => s.trim()).filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // allow requests with no origin (curl, server-to-server)
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS'));
  }
}));

// Connect to MongoDB if MONGODB_URI provided
let mongoClient = null;
async function connectMongo() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('No MONGODB_URI provided; skipping MongoDB connection');
    return;
  }
  try {
    mongoClient = new MongoClient(uri);
    await mongoClient.connect();
    console.log('Connected to MongoDB Atlas');
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err);
    mongoClient = null;
  }
}

connectMongo();

// Serve static files from build (for production), if present
const staticDir = path.resolve(process.cwd(), 'dist');
app.use(express.static(staticDir));

// Health
app.get('/healthz', (req, res) => res.json({ ok: true }));

// Server-side endpoint that calls Google Gemini (server holds the API key)
app.post('/api/genai', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server' });
    }

    const { data } = req.body;
    if (!data) return res.status(400).json({ error: 'Missing payload' });

    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-2.5-flash';
    const prompt = `
      Eres un analista de negocios experto para un club de pádel llamado "Padel Mania".
      Analiza los siguientes datos de rendimiento en formato JSON y proporciona insights y recomendaciones concisas y accionables en español.

      Datos:
      ${JSON.stringify(data, null, 2)}

      Responde en formato JSON con dos claves: "insights" y "recommendations".
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insights: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });

    const jsonText = response.text.trim();
    const parsed = JSON.parse(jsonText);
    return res.json(parsed);
  } catch (err) {
    console.error('Error in /api/genai', err);
    return res.status(500).json({ error: 'AI provider error' });
  }
});

// Fallback to index.html for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.resolve(staticDir, 'index.html'), err => {
    if (err) res.status(404).end();
  });
});

app.listen(port, () => {
  console.log(`Server started on port ${port}`);
});
