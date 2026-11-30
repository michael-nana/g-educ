import { type AuthenticatedUser } from '../../auth/decorators/current-user.decorator';
import { CreateAnnouncementDto } from '../dto/create-announcement.dto';
import { AnnouncementsService } from '../services/announcements.service';
export declare class AnnouncementsController {
    private readonly announcementsService;
    constructor(announcementsService: AnnouncementsService);
    history(): Promise<{
        id: string;
        title: string;
        body: string;
        classId: string | null;
        audience: string;
        created: number;
        pushSent: number;
        sentAt: Date;
    }[]>;
    create(dto: CreateAnnouncementDto, user: AuthenticatedUser): Promise<{
        announcementId: `${string}-${string}-${string}-${string}-${string}`;
        sentAt: Date;
        created: number;
        pushSent: number;
        message: string;
    }>;
}
