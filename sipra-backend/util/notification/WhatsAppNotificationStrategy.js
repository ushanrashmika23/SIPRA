const NotificationStrategy = require("./NotificationStrategy");

/**
 * Concrete notification strategy for sending WhatsApp messages via Meta WhatsApp Cloud API.
 */
class WhatsAppNotificationStrategy extends NotificationStrategy {
  constructor() {
    super();
    this.apiUrl = process.env.WHATSAPP_API_URL || "https://graph.facebook.com/v21.0";
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.token = process.env.WHATSAPP_TOKEN;
  }

  /**
   * Normalizes phone number to digits-only format expected by WhatsApp Cloud API.
   * @param {string} phone
   * @returns {string}
   */
  normalizePhone(phone) {
    return String(phone).replace(/[^\d]/g, "");
  }

  async send({ to, message, otp }) {
    if (!to) {
      throw new Error("Recipient phone number is required for WhatsApp");
    }

    const formattedPhone = this.normalizePhone(to);
    const textBody = otp ? `${message} (Code: ${otp})` : message;

    // Fallback in local development when WhatsApp Cloud API credentials are not configured
    if (!this.phoneNumberId || !this.token) {
      console.warn(
        `[WhatsAppNotificationStrategy] WHATSAPP_PHONE_NUMBER_ID/WHATSAPP_TOKEN not set. Simulated WhatsApp to ${formattedPhone}: ${textBody}`
      );
      return {
        success: true,
        channel: "whatsapp",
        simulated: true,
      };
    }

    const endpoint = `${this.apiUrl}/${this.phoneNumberId}/messages`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: formattedPhone,
        type: "text",
        text: { body: textBody },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(
        `WhatsApp API error (${response.status}): ${data?.error?.message || "Unknown error"}`
      );
    }

    return {
      success: true,
      channel: "whatsapp",
      messageId: data?.messages?.[0]?.id,
    };
  }
}

module.exports = WhatsAppNotificationStrategy;
