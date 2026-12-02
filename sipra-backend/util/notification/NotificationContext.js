const EmailNotificationStrategy = require("./EmailNotificationStrategy");
const WhatsAppNotificationStrategy = require("./WhatsAppNotificationStrategy");

const STRATEGIES = {
  email: () => new EmailNotificationStrategy(),
  whatsapp: () => new WhatsAppNotificationStrategy(),
};

/**
 * Context class for the Notification Strategy pattern.
 * Allows runtime switching between notification channels (email, whatsapp).
 */
class NotificationContext {
  /**
   * @param {import("./NotificationStrategy")} strategy
   */
  constructor(strategy) {
    this.strategy = strategy;
  }

  /**
   * Switches the active notification strategy at runtime.
   * @param {import("./NotificationStrategy")} strategy
   */
  setStrategy(strategy) {
    this.strategy = strategy;
  }

  /**
   * Factory helper to create a NotificationContext for a named channel.
   * @param {"email" | "whatsapp"} channel
   * @returns {NotificationContext}
   */
  static forChannel(channel) {
    const normalized = String(channel || "whatsapp").toLowerCase();
    const factory = STRATEGIES[normalized];
    if (!factory) {
      throw new Error(`Unsupported notification channel: ${channel}. Use "email" or "whatsapp".`);
    }
    return new NotificationContext(factory());
  }

  /**
   * Delegates notification delivery to the active strategy, with optional fallback channel on error.
   * @param {object} payload
   * @param {{ channel: "email" | "whatsapp", to?: string }} [payload.fallback]
   */
  async send(payload) {
    if (!this.strategy) {
      throw new Error("No notification strategy has been set");
    }

    const { fallback, ...messagePayload } = payload;

    try {
      return await this.strategy.send(messagePayload);
    } catch (primaryErr) {
      if (fallback?.channel && fallback?.to) {
        console.warn(
          `[NotificationContext] Primary notification failed (${primaryErr.message}). Falling back to ${fallback.channel}.`
        );
        const fallbackNotifier = NotificationContext.forChannel(fallback.channel);
        const fallbackResult = await fallbackNotifier.send({
          ...messagePayload,
          to: fallback.to,
        });
        return {
          ...fallbackResult,
          fallback: true,
          primaryError: primaryErr.message,
        };
      }
      throw primaryErr;
    }
  }
}

module.exports = NotificationContext;
