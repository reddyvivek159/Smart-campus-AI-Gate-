import http from 'http';
import app from './app';
import { config } from './config';
import connectDB from './config/database';
import { initSocket } from './sockets';
import { verifyGmailConnection } from './services/smtpService';

const startServer = async (): Promise<void> => {
  await connectDB();

  if (config.emailProvider === 'gmail') {
    const ok = await verifyGmailConnection();
    console.log(ok ? 'Gmail SMTP ready' : 'Gmail SMTP not configured or invalid credentials');
  }

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.listen(config.port, () => {
    console.log(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
    console.log(`Email provider: ${config.emailProvider}`);
    console.log(`Swagger docs available at ${config.backendUrl}/api/docs`);
  });
};

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
