import { verifyAccessToken } from '../utils/jwt.js';
import { prisma } from '../config/prisma.js';
import { unauthorized, forbidden } from '../utils/httpError.js';

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return next(unauthorized('Missing access token'));

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true, email: true, fullName: true, role: true,
        businessId: true, branchId: true, isActive: true,
      },
    });
    if (!user) return next(unauthorized('User not found'));
    if (!user.isActive) return next(forbidden('Account disabled'));

    req.user = user;
    next();
  } catch (err) {
    next(unauthorized('Invalid or expired token'));
  }
}

export function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (roles.length && !roles.includes(req.user.role)) {
      return next(forbidden(`Requires role: ${roles.join(' or ')}`));
    }
    next();
  };
}