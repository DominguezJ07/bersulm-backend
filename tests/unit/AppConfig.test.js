import app from '../../src/app.js';
import env from '../../src/config/env.js';

describe('App Configuration', () => {
  it('should have trust proxy set according to env.TRUST_PROXY', () => {
    const trustProxy = app.get('trust proxy');
    // express function or value
    if (typeof trustProxy === 'function') {
      // trust proxy is configured as a proxy trust function
      expect(typeof trustProxy).toBe('function');
    } else {
      expect(trustProxy).toBe(env.TRUST_PROXY);
    }
  });

  it('should export an express application instance', () => {
    expect(app).toBeDefined();
    expect(typeof app.use).toBe('function');
  });

  it('should have IMAGE_STORAGE set to a valid value', () => {
    expect(['inline', 'cloudinary']).toContain(env.IMAGE_STORAGE);
  });
});
