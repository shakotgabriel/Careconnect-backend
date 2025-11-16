import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UsePipes,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import * as authSchema from './dtos/auth.schema';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(authSchema.loginSchema))
  async login(@Body() loginDto: authSchema.LoginDto) {
    return this.authService.loginUser(loginDto.email, loginDto.password);
  }
}
