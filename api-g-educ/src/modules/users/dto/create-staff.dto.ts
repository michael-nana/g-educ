import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsEmail,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { Role } from '../../../generated/prisma/client';

export class CreateStaffDto {
  @IsEmail()
  email!: string;

  @IsEnum(Role)
  role!: Role;

  @IsOptional()
  @IsBoolean()
  canPublish?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  classSubjectIds?: string[];
}