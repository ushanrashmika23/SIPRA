/**
 * Base Strategy interface for sending notifications (OTP, alerts, etc.).
 * Concrete strategies must implement `send(payload)`.
 */
class NotificationStrategy {
  /**
   * @param {object} payload
   * @param {string} payload.to - Recipient email or phone number
   * @param {string} [payload.subject] - Message subject (used by email)
   * @param {string} payload.message - Plain text message body
   * @param {string} [payload.html] - Optional HTML body
   * @param {string} [payload.otp] - Optional OTP code
   * @returns {Promise<{ success: boolean, channel: string, info?: any }>}
   */
  async send(_payload) {
    throw new Error("NotificationStrategy.send() must be implemented by subclass");
  }
}

module.exports = NotificationStrategy;
