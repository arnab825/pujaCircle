import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import { env } from '@/config/env.js';
import { db } from '@/db/index.js';
import { users } from '@/models/user.model.js';
import { sendError } from '@/views/response.view.js';
import { AuthUserContext } from '@/types/express.js';

/**
 * [MIDDLEWARE] Clean Authentication Guard
 * 1. Extracts token from Authorization header or HTTP-only cookies.
 * 2. Validates token directly with JWT_SECRET (fast, local, zero network latency).
 * 3. Fetches the active user profile from PostgreSQL.
 * 4. Checks account moderation status and attaches req.user context.
 */
async function resolveUserFromRequest(req: Request): Promise<AuthUserContext | null> {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies && (req.cookies.access_token || req.cookies.token || req.cookies.pc_token)) {
    token = req.cookies.access_token || req.cookies.token || req.cookies.pc_token;
  }

  if (!token) return null;

  const decoded = jwt.verify(token, env.JWT_SECRET) as any;
  const resolvedUserId: string | null = decoded?.userId || decoded?.id || decoded?.sub || null;
  if (!resolvedUserId) return null;

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, resolvedUserId))
    .limit(1);

  if (!existingUser || existingUser.accountStatus === 'BANNED') {
    return null;
  }

  return {
    id: existingUser.id,
    email: existingUser.email || undefined,
    phoneNumber: existingUser.phoneNumber,
    name: existingUser.name,
    role: existingUser.role,
    accountStatus: existingUser.accountStatus,
    avatarUrl: existingUser.avatarUrl,
  };
}

/**
 * [MIDDLEWARE] Optional Authentication
 * Attaches req.user when a valid session token is present; proceeds anonymously otherwise.
 */
export const optionalAuth = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  try {
    const userContext = await resolveUserFromRequest(req);
    if (userContext) {
      req.user = userContext;
    }
  } catch {
    // Ignore invalid/expired tokens on public routes
  }
  next();
};

export const requireAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    let token: string | undefined;

    // 1. Check Authorization header or HTTP-only / session cookies
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && (req.cookies.access_token || req.cookies.token || req.cookies.pc_token)) {
      token = req.cookies.access_token || req.cookies.token || req.cookies.pc_token;
    }

    if (!token) {
      sendError(res, 'Authentication required. Please sign in to continue.', 401);
      return;
    }

    // 2. Verify token with internal App JWT_SECRET
    let resolvedUserId: string | null = null;
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as any;
      resolvedUserId = decoded?.userId || decoded?.id || decoded?.sub || null;
    } catch {
      sendError(res, 'Invalid or expired session. Please sign in again.', 401);
      return;
    }

    if (!resolvedUserId) {
      sendError(res, 'Invalid session token payload.', 401);
      return;
    }

    // 3. Retrieve active user record from PostgreSQL
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, resolvedUserId))
      .limit(1);

    if (!existingUser) {
      sendError(res, 'User record not found in system.', 401);
      return;
    }

    // 4. Account moderation check
    if (existingUser.accountStatus === 'BANNED') {
      sendError(
        res,
        `Account suspended: ${existingUser.banReason || 'Administrative restriction'}. Please contact support.`,
        403
      );
      return;
    }

    // 5. Inject user context into request
    const userContext: AuthUserContext = {
      id: existingUser.id,
      email: existingUser.email || undefined,
      phoneNumber: existingUser.phoneNumber,
      name: existingUser.name,
      role: existingUser.role,
      accountStatus: existingUser.accountStatus,
      avatarUrl: existingUser.avatarUrl,
    };

    req.user = userContext;
    next();
  } catch (error: any) {
    console.error('Auth middleware error:', error);
    sendError(res, 'Authentication failed due to an unexpected error.', 500);
  }
};
