import jwt from 'jsonwebtoken';

/**
 * Resolve the JWT signing secret from environment variables.
 * Throws if missing so misconfigured environments fail fast.
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
}

/**
 * Express middleware that verifies the Authorization: Bearer <token> header
 * and attaches { id, email, name } to req.user.
 */
export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (!payload || typeof payload !== 'object' || !payload.id || !payload.email) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    req.user = {
      id: payload.id,
      email: payload.email,
      name: payload.name,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

export default authenticate;
