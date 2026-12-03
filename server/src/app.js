
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { cacheHeaders } from './middleware/cacheHeaders.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: false,
    })
  );

  app.use(compression());
  app.use(cacheHeaders);
  app.use(express.json({ limit: '1mb' }));

  // Root API health checka
  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'MotoBond API is running successfully!',
    });
  });

  // API routes
  app.use('/api', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
