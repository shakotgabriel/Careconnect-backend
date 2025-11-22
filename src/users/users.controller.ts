import { Request } from 'express';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { Role, User } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

interface AuthenticatedRequest extends Request {
  user: User;
}

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'HOSPITAL_ADMIN')
  @Post()
  async createUser(
    @Req() req: AuthenticatedRequest,
    @Body()
    body: {
      name: string;
      email: string;
      password: string;
      roles: Role[];
      hospitalId?: string;
    },
  ) {
    const creator = req.user;
    return this.usersService.createUser(creator, body);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getAllUsers(
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const skipNum = skip ? parseInt(skip) : undefined;
    const takeNum = take ? parseInt(take) : undefined;
    return this.usersService.getAllUsers(skipNum, takeNum);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getUser(@Param('id') id: string) {
    return this.usersService.getUserById(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @Get('hospital-admins/list')
  async listHospitalAdmins(
    @Req() req: AuthenticatedRequest,
    @Query('skip') skip?: string,
    @Query('take') take?: string,
  ) {
    const superAdmin = req.user;
    const skipNum = skip ? parseInt(skip) : undefined;
    const takeNum = take ? parseInt(take) : undefined;
    return this.usersService.getHospitalAdmins(superAdmin, skipNum, takeNum);
  }
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN')
  @Patch(':id/status')
  async changeUserStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: { status: 'ACTIVE' | 'INACTIVE' },
  ) {
    const superAdmin = req.user;
    return this.usersService.updateUserStatus(superAdmin, id, body.status);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('HOSPITAL_ADMIN')
  @Patch(':id/roles')
  async addRolesToUser(
    @Param('id') id: string,
    @Body() body: { roles: Role[] },
  ) {
    return this.usersService.addRoles(id, body.roles);
  }
}
