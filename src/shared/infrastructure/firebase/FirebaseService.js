import pino from 'pino';

const logger = pino({ name: 'firebase' });

const MAX_MULTICAST_TOKENS = 500;
const INVALID_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-argument',
  'invalid-argument'
]);

function errorCode(error, fallback = 'messaging/unknown-error') {
  return typeof error?.code === 'string' ? error.code : fallback;
}

async function initializeFirebase() {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();
  if (!projectId || !clientEmail || !privateKey) {
    logger.warn('Push: faltan credenciales FIREBASE_*');
    return { admin: null, code: 'app/no-app' };
  }

  try {
    const { default: admin } = await import('firebase-admin');
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, '\n')
      })
    });

    logger.info('Push: Firebase configurado');
    return { admin, code: null };
  } catch (error) {
    const code = errorCode(error, 'app/invalid-credential');
    logger.error({ code }, 'Push: no se pudo inicializar Firebase');
    return { admin: null, code };
  }
}

export class FirebaseService {
  initialize() {
    this.initialization ??= initializeFirebase();
    return this.initialization;
  }

  /**
   * @param {string[]} tokens - Array of FCM device tokens
   * @param {{ title: string, body: string, data?: Object }} notification
   */
  async sendMulticast(tokens, { title, body, data = {} }) {
    const validTokens = [...new Set(tokens.filter((token) => typeof token === 'string' && token.trim()))];
    const results = { success: 0, failure: 0, total: validTokens.length, errors: [], invalidTokens: [] };
    if (validTokens.length === 0) return results;

    const { admin, code } = await this.initialize();
    if (!admin) return { ...results, failure: results.total, errors: [code] };

    const message = {
      notification: { title, body },
      data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]))
    };
    for (let offset = 0; offset < validTokens.length; offset += MAX_MULTICAST_TOKENS) {
      const batch = validTokens.slice(offset, offset + MAX_MULTICAST_TOKENS);
      try {
        const response = await admin.messaging().sendEachForMulticast({ tokens: batch, ...message });
        results.success += response.successCount;
        results.failure += response.failureCount;
        response.responses.forEach((resp, i) => {
          if (resp.success) return;
          const code = errorCode(resp.error);
          results.errors.push(code);
          if (INVALID_TOKEN_CODES.has(code)) results.invalidTokens.push(batch[i]);
          logger.warn({ code }, 'Push: Firebase rechazó el envío al dispositivo');
        });
      } catch (error) {
        const code = errorCode(error);
        results.failure += batch.length;
        results.errors.push(code);
        logger.error({ code }, 'Push: Firebase rechazó el envío del lote');
      }
    }
    return results;
  }

  /**
   * @param {string} token
   * @param {{ title: string, body: string, data?: Object }} notification
   */
  async sendToDevice(token, { title, body, data = {} }) {
    try {
      const { admin } = await this.initialize();
      if (!admin || !token) return { success: false };

      await admin.messaging().send({
        token,
        notification: { title, body },
        data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]))
      });

      return { success: true };
    } catch (error) {
      logger.warn({ code: errorCode(error) }, 'Push: no se pudo enviar al dispositivo');
      return { success: false, error: error.message };
    }
  }
}

export default new FirebaseService();
