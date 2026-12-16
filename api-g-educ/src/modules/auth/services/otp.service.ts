import { BadRequestException, ConflictException, Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomInt } from 'crypto';
import { HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../prisma/prisma.service';
import { APP_CONFIG } from '../../../common/config/app.constants';
import { EMAIL_PROVIDER } from '../../../common/email/email.module';
import type { EmailProvider } from '../../../common/email/email.provider';
import { OtpPurpose } from '../../../generated/prisma/client';

@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(EMAIL_PROVIDER) private readonly emailProvider: EmailProvider,
  ) {}

  private hashCode(code: string): string {
    return createHash('sha256').update(code).digest('hex');
  }

  private generateCode(): string {
    const minimum = 10 ** (APP_CONFIG.otp.codeLength - 1);
    return randomInt(minimum, 10 ** APP_CONFIG.otp.codeLength).toString();
  }

  async requestCode(rawEmail: string, purpose: OtpPurpose): Promise<void> {
    const email = rawEmail.trim().toLowerCase();
    if (purpose === OtpPurpose.INSCRIPTION) {
      const existingUser = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
      if (existingUser) throw new ConflictException('Un compte existe d\u00e9j\u00e0 avec cette adresse email.');
    }
    if (purpose === OtpPurpose.REINITIALISATION) {
      const existingUser = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
      // Do not reveal whether this email belongs to an account.
      if (!existingUser) return;
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const requestsCount = await this.prisma.otpCode.count({ where: { email, purpose, createdAt: { gte: oneHourAgo } } });
    if (requestsCount >= APP_CONFIG.otp.maxRequestsPerHour) {
      throw new HttpException('Trop de tentatives', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = this.generateCode();
    const expiresAt = new Date(Date.now() + APP_CONFIG.otp.expiresInMinutes * 60 * 1000);
    await this.prisma.otpCode.create({ data: { email, purpose, codeHash: this.hashCode(code), expiresAt } });
    const subject = purpose === OtpPurpose.INSCRIPTION ? 'V\u00e9rification de votre adresse email G-Educ' : 'R\u00e9initialisation de votre mot de passe G-Educ';
    const text = `Votre code G-Educ est : ${code}. Il expire dans ${APP_CONFIG.otp.expiresInMinutes} minutes.`;
    await this.emailProvider.send(email, subject, text);
  }

  async verifyCode(rawEmail: string, code: string, purpose: OtpPurpose): Promise<string | null> {
    const email = rawEmail.trim().toLowerCase();
    const otp = await this.prisma.otpCode.findFirst({
      where: { email, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp) throw new BadRequestException('Code OTP invalide ou expir\u00e9.');
    if (otp.attempts >= APP_CONFIG.otp.maxAttempts) throw new BadRequestException('Nombre maximal de tentatives atteint.');
    const attempts = otp.attempts + 1;
    if (this.hashCode(code) !== otp.codeHash) {
      await this.prisma.otpCode.update({ where: { id: otp.id }, data: { attempts } });
      throw new BadRequestException('Code OTP incorrect.');
    }
    await this.prisma.otpCode.update({ where: { id: otp.id }, data: { attempts, consumedAt: new Date() } });
    if (purpose === OtpPurpose.INSCRIPTION) {
      return this.jwtService.signAsync(
        { email, purpose },
        { secret: this.configService.getOrThrow<string>('OTP_VERIFICATION_SECRET'), expiresIn: APP_CONFIG.otp.verificationTokenMinutes * 60 },
      );
    }
    return null;
  }
}
