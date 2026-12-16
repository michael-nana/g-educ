import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../../../prisma/prisma.service';
import { APP_CONFIG } from '../../../common/config/app.constants';
import { OtpPurpose } from '../../../generated/prisma/client';

import { OtpService } from './otp.service';
import { RefreshTokenService } from './refresh-token.service';

import type { RegisterDto } from '../dto/register.dto';
import type { LoginDto } from '../dto/login.dto';
import type { ChangePasswordDto } from '../dto/change-password.dto';

interface RegistrationVerificationPayload {
  email: string;
  purpose: OtpPurpose;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly otpService: OtpService,
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async requestRegistrationOtp(email: string) {
    await this.otpService.requestCode(
      email,
      OtpPurpose.INSCRIPTION,
    );

    return {
      message: 'If this email address is available, a verification code was sent by email.',
    };
  }

  async verifyRegistrationOtp(email: string, code: string) {
    const verificationToken = await this.otpService.verifyCode(
      email,
      code,
      OtpPurpose.INSCRIPTION,
    );

    if (!verificationToken) {
      throw new BadRequestException('Unable to verify email address.');
    }

    return {
      message: 'Email address verified successfully.',
      verificationToken,
    };
  }

  async register(dto: RegisterDto) {
    let verification: RegistrationVerificationPayload;

    try {
      verification =
        await this.jwtService.verifyAsync<RegistrationVerificationPayload>(
          dto.verificationToken,
          {
            secret: this.configService.getOrThrow<string>(
              'OTP_VERIFICATION_SECRET',
            ),
          },
        );
    } catch {
      throw new UnauthorizedException(
        'Jeton de vérification invalide ou expiré',
      );
    }

    if (
      verification.email !== dto.email.trim().toLowerCase() ||
      verification.purpose !== OtpPurpose.INSCRIPTION
    ) {
      throw new UnauthorizedException(
        'Email verification is required.',
      );
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException(
        'An account already uses this email address.',
      );
    }

    const currentAcademicYear =
      await this.prisma.academicYear.findFirst({
        where: { isCurrent: true },
        select: { id: true },
      });

    if (!currentAcademicYear) {
      throw new BadRequestException(
        'Aucune année académique courante n’est configurée',
      );
    }

    const schoolClass = await this.prisma.class.findUnique({
      where: { id: dto.classId },
      select: { id: true },
    });

    if (!schoolClass) {
      throw new BadRequestException(
        'La classe sélectionnée n’existe pas',
      );
    }

    const passwordHash = await bcrypt.hash(
      dto.password,
      APP_CONFIG.password.bcryptRounds,
    );

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            email: dto.email.trim().toLowerCase(),
            passwordHash,
            role: 'ELEVE',
            emailVerifiedAt: new Date(),
          },
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
          },
        });

        const studentProfile = await tx.studentProfile.create({
          data: {
            userId: createdUser.id,
            displayName: dto.displayName,
            schoolName: dto.schoolName,
            classId: dto.classId,
            academicYearId: currentAcademicYear.id,
          },
          select: {
            id: true,
            displayName: true,
            classId: true,
            academicYearId: true,
          },
        });

        await tx.classEnrollment.create({
          data: {
            studentProfileId: studentProfile.id,
            academicYearId: currentAcademicYear.id,
            classId: dto.classId,
          },
        });

        await tx.userStreak.create({
          data: {
            userId: createdUser.id,
          },
        });

        return {
          ...createdUser,
          studentProfile,
        };
      });

      return {
        message: 'Compte élève créé avec succès',
        user,
      };
    } catch (error) {
      const prismaError = error as { code?: string };

      if (prismaError.code === 'P2002') {
        throw new ConflictException(
        'An account already uses this email address.',
        );
      }

      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
        status: true,
        canPublish: true,
        mustChangePassword: true,
        emailVerifiedAt: true,
        failedLoginCount: true,
        lockedUntil: true,
        anonymizedAt: true,
        studentProfile: {
          select: {
            displayName: true,
            classId: true,
          },
        },
      },
    });

    if (!user || user.anonymizedAt) {
      throw new UnauthorizedException(
        'Identifiants incorrects',
      );
    }

    if (user.status !== 'ACTIF') {
      throw new UnauthorizedException(
        'Ce compte est suspendu',
      );
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException(
        'Compte temporairement verrouillé. Réessayez plus tard.',
      );
    }

    if (user.role === 'ELEVE' && !user.emailVerifiedAt) {
      throw new UnauthorizedException(
        'Email verification is required.',
      );
    }

    const passwordIsValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!passwordIsValid) {
      const failedLoginCount = user.failedLoginCount + 1;

      const lockedUntil =
        failedLoginCount >= APP_CONFIG.login.maxFailedAttempts
          ? new Date(
              Date.now() +
                APP_CONFIG.login.lockMinutes * 60 * 1000,
            )
          : null;

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount,
          lockedUntil,
        },
      });

      throw new UnauthorizedException(
        lockedUntil
          ? 'Trop de tentatives. Votre compte est temporairement verrouillé.'
          : 'Identifiants incorrects',
      );
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    const tokens = await this.refreshTokenService.createSession(
      {
        id: user.id,
        role: user.role,
      },
      dto.deviceId,
      dto.deviceName,
    );

    return {
      message: 'Connexion réussie',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        canPublish: user.canPublish,
        mustChangePassword: user.mustChangePassword,
        studentProfile: user.studentProfile,
      },
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    return this.refreshTokenService.rotate(refreshToken);
  }

async logout(refreshToken: string, deviceToken?: string) {
  const userId = await this.refreshTokenService.revoke(refreshToken);

  if (userId && deviceToken) {
    await this.prisma.deviceToken.deleteMany({
      where: {
        userId,
        token: deviceToken,
      },
    });
  }

  return {
    message: 'Déconnexion effectuée',
  };
}

  async forgotPassword(email: string) {
    await this.otpService.requestCode(email, OtpPurpose.REINITIALISATION);
    return {
      message: 'If this email matches an account, a password reset code was sent by email.',
    };
  }

  async resetPassword(
    email: string,
    code: string,
    newPassword: string,
  ) {
    await this.otpService.verifyCode(
      email,
      code,
      OtpPurpose.REINITIALISATION,
    );

    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true },
    });

    if (!user) {
      throw new BadRequestException(
        'Impossible de réinitialiser ce compte',
      );
    }

    const passwordHash = await bcrypt.hash(
      newPassword,
      APP_CONFIG.password.bcryptRounds,
    );

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          failedLoginCount: 0,
          lockedUntil: null,
          mustChangePassword: false,
        },
      }),
      this.prisma.refreshToken.updateMany({
        where: {
          userId: user.id,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      }),
    ]);

    return {
      message: 'Mot de passe réinitialisé avec succès',
    };
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
  ) {
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'Le nouveau mot de passe doit être différent de l’ancien',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        passwordHash: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException(
        'Utilisateur introuvable',
      );
    }

    const passwordIsValid = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );

    if (!passwordIsValid) {
      throw new UnauthorizedException(
        'Mot de passe actuel incorrect',
      );
    }

    const passwordHash = await bcrypt.hash(
      dto.newPassword,
      APP_CONFIG.password.bcryptRounds,
    );

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          mustChangePassword: false,
        },
      }),
      this.prisma.refreshToken.updateMany({
        where: {
          userId: user.id,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      }),
    ]);

    return {
      message:
        'Mot de passe modifié. Reconnectez-vous avec votre nouveau mot de passe.',
    };
  }
}