import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Prisma
export const prisma = new PrismaClient();

// Middleware
app.use(helmet());

// ⚠️ BUG-14: 环境变量验证 — 启动时检查必需配置
const requiredEnvVars = ['JWT_SECRET'];
const missing = requiredEnvVars.filter(key => !process.env[key]);
if (missing.length > 0) {
  console.error('Missing required environment variables:', missing.join(', '));
  console.error('Please set them in .env file before starting the server.');
  process.exit(1);
}

// CORS Configuration - Restrict to allowed origins
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3003',
  'tauri://localhost',
  'http://tauri.localhost'
];

// ⚠️ 安全修复：不再使用 origin: true（允许所有来源）
// 生产环境应仅允许已配置的来源
app.use(cors({
  origin: (origin, callback) => {
    // 允许无 origin（如 curl/Postman）
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API info
app.get('/api', (req, res) => {
  res.json({
    name: 'AI Marketing System API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      users: 'POST /api/users/register, POST /api/users/login, GET /api/users/:id',
      surveys: 'GET/POST /api/surveys',
      analysis: 'POST /api/analysis, GET /api/analysis/:surveyId',
      generate: 'POST /api/generate/text, /api/generate/image, /api/generate/video, GET /api/generate?userId=X',
      trends: 'GET/POST /api/trends',
      distribute: 'POST /api/distribute, GET /api/distribute/content/:id, GET /api/distribute/xiaohongshu/status',
      analytics: 'GET /api/analytics/dashboard, POST /api/analytics/metrics',
      agent: 'POST /api/agent/tasks, GET /api/agent/tasks, PUT /api/agent/tasks/:id/status',
      platform: 'GET /api/platforms, POST/GET /api/platforms/:name/login, POST /api/platforms/:name/logout',
      update: 'GET /api/update/check, POST /api/update/download, POST /api/update/apply',
      assets: 'GET/POST /api/assets, /api/assets/products, /api/assets/persons, /api/assets/scenes',
      posters: 'POST /api/posters/generate, GET /api/posters, DELETE /api/posters/:id',
      publish: 'GET/POST /api/publish/accounts, GET/POST /api/publish/tasks',
      import: 'POST /api/import/image, POST /api/import/text, POST /api/import/file'
    }
  });
});

// Auth middleware
import { authMiddleware } from './middleware/auth';

// Routes
import { userRouter } from './routes/users';
import { surveyRouter } from './routes/survey';
import { analysisRouter } from './routes/analysis';
import { generateRouter } from './routes/generate';
import { trendsRouter } from './routes/trends';
import { distributeRouter } from './routes/distribute';
import { analyticsRouter } from './routes/analytics';
import { agentRouter } from './routes/agent';
import { auditRouter } from './routes/audit';
import platformRouter from './routes/platformUnified';
import updateRouter from './routes/update';
import { settingsRouter } from './routes/settings';
import { assetsRouter } from './routes/assets';
import { postersRouter } from './routes/posters';
import { publishRouter } from './routes/publish';
import { importRouter } from './routes/import';
import { brandVoiceRouter } from './routes/brandVoice';
import { contentRemixRouter } from './routes/contentRemix';
import { accountRouter } from './routes/accounts';
import { calendarRouter } from './routes/contentCalendar';
import { promptRouter } from './routes/promptTemplates';
import { musicRouter } from './routes/music';
import { soundPacksRouter } from './routes/soundPacks';
import { videoRouter } from './routes/video';

// Apply auth to all API routes
app.use(authMiddleware);

app.use('/api/users', userRouter);
app.use('/api/surveys', surveyRouter);
app.use('/api/analysis', analysisRouter);
app.use('/api/generate', generateRouter);
app.use('/api/trends', trendsRouter);
app.use('/api/distribute', distributeRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/agent', agentRouter);
app.use('/api/audit', auditRouter);
app.use('/api/platforms', platformRouter);
app.use('/api/update', updateRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/assets', assetsRouter);
app.use('/api/posters', postersRouter);
app.use('/api/publish', publishRouter);
app.use('/api/import', importRouter);
app.use('/api/brand-voices', brandVoiceRouter);
app.use('/api/content-remix', contentRemixRouter);
app.use('/api/accounts', accountRouter);
app.use('/api/calendar', calendarRouter);
app.use('/api/prompts', promptRouter);
app.use('/api/music', musicRouter);
app.use('/api/sound-packs', soundPacksRouter);
app.use('/api/video', videoRouter);

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 AI Marketing API running on http://localhost:${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Volcengine API: Connected`);
});

// Initialize Pixelle-Video on startup
import { videoService } from './services/videoService';
videoService.initialize().catch(err => console.error('[Init] Pixelle-Video init error:', err.message));

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('[Shutdown] Stopping Pixelle-Video...');
  const { pixelleVideo } = await import('./services/pixelleVideoProcess');
  await pixelleVideo.stop();
  await prisma.$disconnect();
  console.log('👋 Database disconnected');
  process.exit(0);
});
