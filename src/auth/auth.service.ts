import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaClient, User } from '@prisma/client';

const prisma = new PrismaClient();

@Injectable()
export class AuthService {
  constructor(private jwtService: JwtService) {}

  async validateUser(email: string, password: string): Promise<User> {
    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) throw new UnauthorizedException('Invalid credentials');

      if (user.role === 'HOSPITAL_ADMIN' && user.status === 'INACTIVE') {
        throw new UnauthorizedException('Hospital admin login is paused');
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) throw new UnauthorizedException('Invalid credentials');

      return user;
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid credentials');
    }
  }

  login(user: User) {
    const payload = {
      sub: user.id,
      role: user.role,
      hospitalId: user.hospitalId ?? undefined,
    };
    return { access_token: this.jwtService.sign(payload) };
  }

  async loginUser(email: string, password: string) {
    try {
      const user = await this.validateUser(email, password);
      return this.login(user);
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      console.error('Unexpected login error:', error);
      throw new UnauthorizedException('Login failed');
    }
  }
}
