import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { Role } from '../../../generated/prisma/client';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { CurrentUser, type AuthenticatedUser } from '../../auth/decorators/current-user.decorator';

import { CreateAnnouncementDto } from '../dto/create-announcement.dto';
import { AnnouncementsService } from '../services/announcements.service';

@ApiTags('Notifications - Annonces')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMINISTRATEUR)
@Controller('notifications/announcements')
export class AnnouncementsController {
  constructor(
    private readonly announcementsService: AnnouncementsService,
  ) {}

  @Get('history')
  @ApiOperation({ summary: 'Consulter les dernières annonces envoyées' })
  history() {
    return this.announcementsService.history();
  }

  @Post()
  @ApiOperation({ summary: 'Envoyer une annonce à une classe ou à tous les élèves' })
  create(@Body() dto: CreateAnnouncementDto, @CurrentUser() user: AuthenticatedUser) {
    return this.announcementsService.create(dto, user);
  }
}