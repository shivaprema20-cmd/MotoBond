import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  try {
    await connectDB(env.mongodbUri);
    console.log('Connected to MongoDB for Motobond Industries');

    const app = createApp();
    app.listen(env.port, () => {
      console.log(
        `Motobond Industries API server listening on http://localhost:${env.port}`
      );
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
