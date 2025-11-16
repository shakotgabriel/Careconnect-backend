import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles) return true;

    const request = context.switchToHttp().getRequest<{
      user: {
        role: string;
        doctor?: object | null;
        pharmacist?: object | null;
        receptionist?: object | null;
      };
    }>();

    const { user } = request;

    if (!user) return false;

    if (requiredRoles.includes(user.role)) return true;

    if (user.doctor && requiredRoles.includes('DOCTOR')) return true;
    if (user.pharmacist && requiredRoles.includes('PHARMACIST')) return true;
    if (user.receptionist && requiredRoles.includes('RECEPTIONIST'))
      return true;

    return false;
  }
}
