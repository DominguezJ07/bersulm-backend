export class ApiResponse {
  /**
   * Genera una respuesta exitosa unificada.
   * @param {*} data - Datos a devolver en la respuesta.
   * @param {number|string} [statusCode=200] - Código HTTP o mensaje si se pasó como 2do argumento.
   * @param {string} [message] - Mensaje opcional para la respuesta.
   */
  static success(data, statusCode = 200, message) {
    let finalStatusCode = statusCode;
    let finalMessage = message;

    // Defensa: si el 2º argumento es string, se pasó como mensaje (ej: ApiResponse.success(data, 'msg'));
    // se trata como message y se usa 200 para evitar que Express 5 falle con "Status code must be an integer".
    if (typeof statusCode === 'string') {
      finalMessage = statusCode;
      finalStatusCode = 200;
    }

    return {
      statusCode: finalStatusCode,
      body: {
        success: true,
        data,
        ...(finalMessage ? { message: finalMessage } : {})
      }
    };
  }

  static created(data, message) {
    return ApiResponse.success(data, 201, message);
  }

  static noContent() {
    return { statusCode: 204, body: null };
  }

  static error(message, statusCode = 500) {
    return { statusCode, body: { success: false, message } };
  }

  static paginated(data, page, limit, total) {
    return {
      statusCode: 200,
      body: {
        success: true,
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    };
  }
}
