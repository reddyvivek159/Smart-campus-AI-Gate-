import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { config } from './config';
import { swaggerSpec } from './config/swagger';
import routes from './routes';
import healthRoutes from './routes/healthRoutes';
import { errorHandler, notFound } from './middlewares/validate';
import { logger } from './services/logger';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like native mobile apps, Postman, curl, Capacitor)
      // or any origin during development / local testing
      callback(null, true);
    },
    credentials: true,
  })
);
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: config.nodeEnv === 'development' ? 2000 : 500,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.path.startsWith('/health'),
    message: { success: false, message: 'Too many requests, please try again later' },
  })
);

// Use Winston-based HTTP logging in production
if (config.nodeEnv !== 'production') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    stream: { write: (msg: string) => logger.http(msg.trim()) },
  }));
}

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Health endpoints (no auth, no rate limit) ─────────────────────
app.get('/health', (_req, res) => {
  res.json({ success: true, message: 'SMARTCAMPUS API is running', timestamp: new Date().toISOString() });
});
app.use('/api/health', healthRoutes);

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
