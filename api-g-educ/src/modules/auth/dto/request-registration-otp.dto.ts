import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class RequestRegistrationOtpDto {
  @ApiProperty({ example: 'eleve@example.com' })
  @IsEmail()
  email!: string;
}
