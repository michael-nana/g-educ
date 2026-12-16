import { Role } from '../../../generated/prisma/client';
export declare class CreateStaffDto {
    email: string;
    role: Role;
    canPublish?: boolean;
    classSubjectIds?: string[];
}
