import { api } from './api';

import type {
  AnnouncementResult,
  AnnouncementHistoryItem,
  CreateAnnouncementDto,
} from './announcements.types';

export const announcementsService = {
  async history(): Promise<AnnouncementHistoryItem[]> {
    const { data } = await api.get<AnnouncementHistoryItem[]>('/notifications/announcements/history');
    return data;
  },

  async create(payload: CreateAnnouncementDto): Promise<AnnouncementResult> {
    const { data } = await api.post<AnnouncementResult>(
      '/notifications/announcements',
      payload,
    );
    return data;
  },
};
