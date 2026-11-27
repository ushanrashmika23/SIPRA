/**
 * Standardized API response wrapper: { status, message, data }.
 */
class ResponseEntity {
  /**
   * @param {number} status - HTTP status code
   * @param {string} message - Human-readable response message
   * @param {any} [data=null] - Response payload
   */
  constructor(status, message, data = null) {
    this.status = status;
    this.message = message;
    this.data = data;
  }

  /**
   * Serializes and sends the response on an Express `res` object.
   * @param {import("express").Response} res
   */
  send(res) {
    return res.status(this.status).json({
      status: this.status,
      message: this.message,
      data: this.data,
    });
  }

  static send(res, status, message, data = null) {
    return new ResponseEntity(status, message, data).send(res);
  }

  static ok(res, message = "Success", data = null) {
    return ResponseEntity.send(res, 200, message, data);
  }

  static created(res, message = "Created", data = null) {
    return ResponseEntity.send(res, 201, message, data);
  }

  static badRequest(res, message = "Bad request", data = null) {
    return ResponseEntity.send(res, 400, message, data);
  }

  static unauthorized(res, message = "Unauthorized", data = null) {
    return ResponseEntity.send(res, 401, message, data);
  }

  static forbidden(res, message = "Forbidden", data = null) {
    return ResponseEntity.send(res, 403, message, data);
  }

  static notFound(res, message = "Not found", data = null) {
    return ResponseEntity.send(res, 404, message, data);
  }

  static conflict(res, message = "Conflict", data = null) {
    return ResponseEntity.send(res, 409, message, data);
  }

  static serverError(res, message = "Internal server error", data = null) {
    return ResponseEntity.send(res, 500, message, data);
  }
}

module.exports = ResponseEntity;
