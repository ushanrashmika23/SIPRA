const nodemailer = require("nodemailer");
const NotificationStrategy = require("./NotificationStrategy");

/**
 * Concrete notification strategy for sending emails via Google SMTP (Gmail).
 */
class EmailNotificationStrategy extends NotificationStrategy {
  constructor() {
    super();
    this.user = process.env.SMTP_USER;
    this.pass = process.env.SMTP_PASS;
    this.from = process.env.SMTP_FROM || this.user || "no-reply@sipra.local";

    if (this.user && this.pass) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT || 465),
        secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : true,
        auth: {
          user: this.user,
          pass: this.pass,
        },
      });
    } else {
      this.transporter = null;
    }
  }

  async send({ to, subject = "SIPRA Notification", message, html, otp }) {
    if (!to) {
      throw new Error("Recipient email address is required");
    }

    const htmlBody =
      html ||
      `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #111827; margin-top: 0;">${subject}</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.5;">${message}</p>
        ${
          otp
            ? `<div style="margin: 20px 0; padding: 14px; background: #f3f4f6; border-radius: 6px; text-align: center; font-size: 26px; font-weight: bold; letter-spacing: 6px; color: #1f2937;">${otp}</div>`
            : ""
        }
        <p style="color: #6b7280; font-size: 12px; margin-bottom: 0;">If you did not request this, please ignore this email.</p>
      </div>
    `;

    // Fallback in local development when Google SMTP credentials are not configured
    if (!this.transporter) {
      console.warn(
        `[EmailNotificationStrategy] SMTP_USER/SMTP_PASS not set. Simulated email to ${to}: ${message}`
      );
      return {
        success: true,
        channel: "email",
        simulated: true,
      };
    }

    const info = await this.transporter.sendMail({
      from: this.from,
      to,
      subject,
      text: message,
      html: htmlBody,
    });

    return {
      success: true,
      channel: "email",
      messageId: info.messageId,
    };
  }
}

module.exports = EmailNotificationStrategy;
