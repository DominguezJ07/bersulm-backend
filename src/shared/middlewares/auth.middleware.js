import JwtService from '../infrastructure/jwt/JwtService.js';
import { repos } from '../infrastructure/container.js';

export const MAX_CACHE_ENTRIES = 5000;
export const userStatusCache = new Map(); // userId -> { isActive: boolean, expiresAt: number }

function setCacheEntry(key, value) {
  if (userStatusCache.size >= MAX_CACHE_ENTRIES && !userStatusCache.has(key)) {
    const oldestKey = userStatusCache.keys().next().value;
    if (oldestKey !== undefined) {
      userStatusCache.delete(oldestKey);
    }
  }
  userStatusCache.set(key, value);
}

export function invalidateUserStatusCache(userId) {
  if (userId) userStatusCache.delete(String(userId));
}

export function setUserStatusCache(userId, isActive) {
  if (userId) {
    setCacheEntry(String(userId), {
      isActive: Boolean(isActive),
      expiresAt: Date.now() + 60000
    });
  }
}

export const authMiddleware = async (req, res, next) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authorization token required' });
  }

  let decoded;
  try {
    decoded = JwtService.verifyAccessToken(token);
    if (!decoded || !decoded.role) {
      return res.status(401).json({ success: false, message: 'Invalid token payload' });
    }
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }

  const userId = decoded.id || decoded._id || decoded.sub;
  const cacheKey = String(userId);
  const cached = userStatusCache.get(cacheKey);

  let isActive;
  if (cached && Date.now() < cached.expiresAt) {
    isActive = cached.isActive;
  } else {
    let user;
    try {
      user = await repos.user().findById(userId);
    } catch {
      return res.status(503).json({
        success: false,
        message: 'Servicio no disponible, intenta de nuevo'
      });
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    isActive = user.isActive !== false;
    setCacheEntry(cacheKey, {
      isActive,
      expiresAt: Date.now() + 60000
    });
  }

  if (!isActive) {
    return res.status(403).json({
      success: false,
      code: 'ACCOUNT_BLOCKED',
      message: 'Tu cuenta está bloqueada. Contacta a la barbería.'
    });
  }

  req.user = {
    id: userId,
    email: decoded.email,
    role: decoded.role,
    name: decoded.name
  };
  next();
};

export const optionalAuthMiddleware = (req, res, next) => {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (token) {
      const decoded = JwtService.verifyAccessToken(token);
      if (decoded && decoded.role) {
        req.user = {
          id: decoded.id || decoded._id || decoded.sub,
          email: decoded.email,
          role: decoded.role,
          name: decoded.name
        };
      }
    }
  } catch {
    // token invalid, proceed without user
  }
  next();
};
