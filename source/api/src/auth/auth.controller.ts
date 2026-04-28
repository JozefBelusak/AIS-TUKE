import { Body, Controller, Get, Post, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt.guard';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('auth/login')
  @ApiOperation({ summary: 'Login (dev-only plaintext password)' })
  @ApiBody({ type: LoginDto })
  login(@Body() dto: LoginDto) {
    if (!dto?.email || !dto?.password) {
      throw new BadRequestException('Missing email/password');
    }
    return this.auth.login(dto.email, dto.password);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Profil prihláseného používateľa' })
  me(@Req() req: any) {
    return this.auth.me(req.user.userId); // pozor: jwt.strategy vracia { userId, role }
  }

  @Post('auth/change-password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Zmeniť heslo' })
  changePassword(@Req() req: any, @Body() body: ChangePasswordDto) {
    return this.auth.changePassword(req.user.userId, body.currentPassword, body.newPassword);
  }

  @Post('auth/forgot-password')
  @ApiOperation({ summary: 'Zabudnuté heslo – upozorni admina' })
  forgotPassword(@Body() body: { email: string }) {
    if (body?.email) {
      this.auth.requestPasswordReset(body.email);
    }
    return { ok: true };
  }
}
