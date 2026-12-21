import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || '',
  jwt: {
    secret: process.env.JWT_SECRET || 'default_secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'default_refresh_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  qrTokenSecret: process.env.QR_TOKEN_SECRET || 'qr_default_secret',
  resendApiKey: process.env.RESEND_API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  backendUrl: process.env.BACKEND_URL || 'http://localhost:5000',
  emailProvider: (process.env.EMAIL_PROVIDER || 'gmail') as 'gmail' | 'resend',
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  },
  resendFromEmail: process.env.RESEND_FROM_EMAIL || 'SMARTCAMPUS AI <onboarding@resend.dev>',
  logging: {
    provider:  (process.env.LOGGING_PROVIDER || 'local') as 'datadog' | 'loggly' | 'local',
    endpoint:  process.env.LOGGING_ENDPOINT  || '',
    datadogKey: process.env.DATADOG_API_KEY  || '',
    logglyToken: process.env.LOGGLY_TOKEN    || '',
    level:     process.env.LOG_LEVEL         || 'info',
  },
  redis: {
    host:           process.env.REDIS_HOST            || '',
    port:           parseInt(process.env.REDIS_PORT   || '6379', 10),
    password:       process.env.REDIS_PASSWORD        || '',
    db:             parseInt(process.env.REDIS_DB      || '0', 10),
    tls:            process.env.REDIS_TLS             === 'true',
    connectTimeout: parseInt(process.env.REDIS_CONNECT_TIMEOUT || '3000', 10),
    commandTimeout: parseInt(process.env.REDIS_COMMAND_TIMEOUT || '2000', 10),
  },
};
