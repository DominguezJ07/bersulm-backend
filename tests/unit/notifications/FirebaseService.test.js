import { jest } from '@jest/globals';
import { FirebaseService } from '../../../src/shared/infrastructure/firebase/FirebaseService.js';

const cert = jest.fn().mockReturnValue('credencial simulada');
const initializeApp = jest.fn();
const sdk = { credential: { cert }, initializeApp };
jest.unstable_mockModule('firebase-admin', () => ({ default: sdk }));

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

it('detecta credenciales faltantes sin inicializar el SDK', async () => {
  jest.replaceProperty(process, 'env', { ...process.env, FIREBASE_PROJECT_ID: '' });
  const service = new FirebaseService();

  await expect(service.initialize()).resolves.toEqual({ admin: null, code: 'app/no-app' });
  expect(initializeApp).not.toHaveBeenCalled();
});

it('inicializa Firebase una sola vez y normaliza los saltos de la clave', async () => {
  jest.replaceProperty(process, 'env', {
    ...process.env,
    FIREBASE_PROJECT_ID: 'proyecto-prueba',
    FIREBASE_CLIENT_EMAIL: 'firebase@example.test',
    FIREBASE_PRIVATE_KEY: 'inicio\\nfin'
  });
  const service = new FirebaseService();

  await expect(Promise.all([service.initialize(), service.initialize()])).resolves.toEqual([
    { admin: sdk, code: null },
    { admin: sdk, code: null }
  ]);
  expect(cert).toHaveBeenCalledWith({
    projectId: 'proyecto-prueba',
    clientEmail: 'firebase@example.test',
    privateKey: 'inicio\nfin'
  });
  expect(initializeApp).toHaveBeenCalledTimes(1);
});
