import { ApiResponse } from '../../../shared/domain/ApiResponse.js';
import { useCases } from '../../../shared/infrastructure/container.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';

export class NotificationController {
  async sendTestPush(req, res) {
    try {
      const summary = await useCases.notifications.sendTestPush().execute(req.user.id);
      const { statusCode, body } = ApiResponse.success(summary, 200);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }
}
