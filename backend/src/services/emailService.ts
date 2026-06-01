import { Resend } from 'resend';
import { config } from '../config';
import { sendViaGmail } from './smtpService';

const resend = new Resend(config.resendApiKey);

export interface EmailResult {
  sent: boolean;
  error?: string;
}

const buildOtpHtml = (otp: string): string => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    <h2 style="color: #1e40af;">SMARTCAMPUS AI</h2>
    <p>Your verification OTP is:</p>
    <h1 style="color: #1e40af; letter-spacing: 8px;">${otp}</h1>
    <p>This OTP expires in 10 minutes.</p>
    <p style="color: #666; font-size: 12px;">If you didn't request this, please ignore this email.</p>
  </div>
`;

const sendEmail = async (to: string, subject: string, html: string): Promise<EmailResult> => {
  if (config.emailProvider === 'gmail') {
    return sendViaGmail(to, subject, html);
  }

  if (!config.resendApiKey) {
    return { sent: false, error: 'RESEND_API_KEY not configured' };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: config.resendFromEmail,
      to,
      subject,
      html,
    });

    if (error) {
      console.error('Resend API error:', error.message);
      return { sent: false, error: error.message };
    }

    console.log(`Resend email sent to ${to} (id: ${data?.id})`);
    return { sent: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown email error';
    console.error('Email send error:', message);
    return { sent: false, error: message };
  }
};

export const sendOTPEmail = async (email: string, otp: string, type: string): Promise<EmailResult> => {
  const subject =
    type === 'parent_email'
      ? 'Parent Email Verification - SMARTCAMPUS AI'
      : type === 'password_reset'
        ? 'Password Reset OTP - SMARTCAMPUS AI'
        : 'Email Verification - SMARTCAMPUS AI';

  const emailResult = await sendEmail(email, subject, buildOtpHtml(otp));

  if (!emailResult.sent && config.emailProvider === 'gmail' && config.resendApiKey) {
    console.log('Gmail failed, falling back to Resend...');
    return sendEmailViaResendOnly(email, subject, buildOtpHtml(otp));
  }

  if (config.nodeEnv === 'development' && !emailResult.sent) {
    console.log(`[DEV] OTP email failed for ${email} — check SMTP settings`);
  }

  return emailResult;
};

const sendEmailViaResendOnly = async (to: string, subject: string, html: string): Promise<EmailResult> => {
  if (!config.resendApiKey) return { sent: false, error: 'Resend not configured' };
  try {
    const { data, error } = await resend.emails.send({
      from: config.resendFromEmail,
      to,
      subject,
      html,
    });
    if (error) return { sent: false, error: error.message };
    console.log(`Resend fallback sent to ${to} (id: ${data?.id})`);
    return { sent: true };
  } catch (error) {
    return { sent: false, error: error instanceof Error ? error.message : 'Resend failed' };
  }
};

export const sendParentLeaveNotification = async (data: {
  parentEmail: string;
  studentName: string;
  registerNumber: string;
  reason: string;
  fromDate: string;
  toDate: string;
  status: string;
  qrReference?: string;
}): Promise<boolean> => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1e40af;">SMARTCAMPUS AI - Leave Notification</h2>
      <p>Dear Parent/Guardian,</p>
      <p>Your ward's leave request has been processed:</p>
      <table style="width: 100%; border-collapse: collapse;">
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Student</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${data.studentName}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Register No.</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${data.registerNumber}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Reason</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${data.reason}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>From</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${data.fromDate}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>To</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${data.toDate}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>Status</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${data.status}</td></tr>
        ${data.qrReference ? `<tr><td style="padding: 8px; border: 1px solid #ddd;"><strong>QR Pass</strong></td><td style="padding: 8px; border: 1px solid #ddd;">${data.qrReference}</td></tr>` : ''}
      </table>
      <p style="color: #666; font-size: 12px;">This is an automated notification from SMARTCAMPUS AI.</p>
    </div>
  `;
  const result = await sendEmail(data.parentEmail, `Leave Approved - ${data.studentName}`, html);
  return result.sent;
};

export const sendAttendanceAlert = async (data: {
  email: string;
  studentName: string;
  percentage: number;
  recipient: 'student' | 'parent' | 'mentor';
}): Promise<boolean> => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #dc2626;">Attendance Alert</h2>
      <p>Student <strong>${data.studentName}</strong> has attendance below threshold.</p>
      <p>Current Attendance: <strong style="color: #dc2626;">${data.percentage}%</strong></p>
      <p>Please take necessary action.</p>
    </div>
  `;
  const result = await sendEmail(data.email, `Attendance Alert - ${data.studentName}`, html);
  return result.sent;
};

export const sendLeaveApprovalEmail = async (email: string, studentName: string, status: string): Promise<boolean> => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #1e40af;">Leave Request Update</h2>
      <p>Dear ${studentName},</p>
      <p>Your leave request has been <strong>${status}</strong>.</p>
      <p>Login to SMARTCAMPUS AI portal for details.</p>
    </div>
  `;
  const result = await sendEmail(email, `Leave Request ${status} - SMARTCAMPUS AI`, html);
  return result.sent;
};
