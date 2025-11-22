import {
  Controller,
  Post,
  Patch,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { Role } from '@prisma/client';
import { Request as ExpressRequest } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    return await this.authService.loginUser(body.email, body.password);
  }

  @Post('logout')
  logout() {
    return this.authService.logout();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN)
  @Patch('admin/deactivate')
  async deactivateAdmin(@Body() body: { userId?: string; email?: string }) {
    return await this.authService.deactivateAdmin(body.userId, body.email);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN)
  @Patch('admin/activate')
  async activateAdmin(@Body() body: { userId?: string; email?: string }) {
    return await this.authService.activateAdmin(body.userId, body.email);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.HOSPITAL_ADMIN)
  @Patch('staff/deactivate')
  async deactivateStaff(
    @Body() body: { userId?: string; email?: string },
    @Request() req: ExpressRequest & { user: { userId: string } },
  ) {
    return await this.authService.deactivateStaff(
      req.user.userId,
      body.userId,
      body.email,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.HOSPITAL_ADMIN)
  @Patch('staff/activate')
  async activateStaff(
    @Body() body: { userId?: string; email?: string },
    @Request() req: ExpressRequest & { user: { userId: string } },
  ) {
    return await this.authService.activateStaff(
      req.user.userId,
      body.userId,
      body.email,
    );
  }
}
