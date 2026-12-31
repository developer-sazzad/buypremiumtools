import { AppError } from './errorHandler.js';

export function requireAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }
  if (!req.user.isAdmin) {
    return next(new AppError('Forbidden. Administrator privileges required.', 403));
  }
  return next();
}

export function requirePermission(permissionCode) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!req.user.isAdmin) {
      return next(new AppError('Forbidden. Administrator privileges required.', 403));
    }
    if (
      req.user.roles.includes('super_admin') ||
      req.user.permissions.includes(permissionCode)
    ) {
      return next();
    }
    return next(
      new AppError(`Forbidden. Missing required permission: ${permissionCode}`, 403)
    );
  };
}
