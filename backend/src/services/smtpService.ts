import nodemailer from 'nodemailer';
import { config } from '../config';

let transport: nodemailer.Transporter | null = null;

const getTransport = (): nodemailer.Transporter | null => {
  if (!config.smtp.user || !config.smtp.pass) {
    return null;
  }
  if (!transport) {
    transport = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return transport;
};

export const sendViaGmail = async (
  to: string,
  subject: string,
  html: string
): Promise<{ sent: boolean; error?: string }> => {
  const transporter = getTransport();
  if (!transporter) {
    return { sent: false, error: 'SMTP not configured (SMTP_USER / SMTP_PASS)' };
  }

  try {
    const info = await transporter.sendMail({
      from: config.smtp.from,
      to,
      subject,
      html,
    });
    console.log(`Gmail sent to ${to} (messageId: ${info.messageId})`);
    return { sent: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gmail send failed';
    console.error('Gmail SMTP error:', message);
    return { sent: false, error: message };
  }
};

export const verifyGmailConnection = async (): Promise<boolean> => {
  const transporter = getTransport();
  if (!transporter) return false;
  try {
    await transporter.verify();
    return true;
  } catch {
    return false;
  }
};
