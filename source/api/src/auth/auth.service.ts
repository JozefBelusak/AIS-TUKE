import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { verifyPassword, hashPassword } from '../common/password.util';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  private baseSelect = {
    id: true,
    email: true,
    role: true,
    firstName: true,
    lastName: true,
    status: true,
    twoFAEnabled: true,
    mustChangePassword: true,
    passwordHash: true,
  };

  private sanitizeUser(user: any) {
    const { passwordHash, ...rest } = user;
    return rest;
  }

  private async buildAuthResponse(user: any) {
    const payload = { sub: user.id, role: user.role };
    const accessToken = await this.jwt.signAsync(payload);
    return {
      accessToken,
      user: this.sanitizeUser(user),
    };
  }

  async login(email: string, password: string) {
    if (!email || !password) throw new UnauthorizedException('Bad credentials');
    const user = await this.prisma.user.findUnique({ where: { email }, select: this.baseSelect });
    if (!user) throw new UnauthorizedException('Bad credentials');

    // blokovaný používateľ
    if (user.status === 'BLOCKED') throw new UnauthorizedException('Account blocked');

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Bad credentials');

    // update lastLoginAt (best-effort)
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    return this.buildAuthResponse(user);
  }


  async me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, firstName: true, lastName: true, mustChangePassword: true },
    });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    if (!newPassword || newPassword.length < 8) {
      throw new BadRequestException('Nové heslo musí mať aspoň 8 znakov.');
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: this.baseSelect });
    if (!user) throw new UnauthorizedException('Bad credentials');

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Aktuálne heslo nesedí.');

    const hashed = await hashPassword(newPassword);
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hashed, mustChangePassword: false, passwordResetRequested: false },
      select: this.baseSelect,
    });

    return this.buildAuthResponse(updated);
  }

  async requestPasswordReset(email: string) {
    if (!email) return;
    const user = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) {
      return;
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordResetRequested: true },
    });
  }
}
