import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, Matches } from 'class-validator';

export class VerifyOtpDto {
  @ApiProperty({ example: 'eleve@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '123456', description: 'Code OTP ? six chiffres' })
  @Matches(/^\d{6}$/, { message: 'Le code OTP doit contenir exactement 6 chiffres' })
  code!: string;
}
