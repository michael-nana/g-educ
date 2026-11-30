export interface CreateAnnouncementDto {
  classId?: string;
  title: string;
  body: string;
}

export interface AnnouncementResult {
  message: string;
  created: number;
  pushSent: number;
}

export interface AnnouncementHistoryItem {
  id: string;
  title: string;
  body: string;
  classId: string | null;
  audience: string;
  created: number;
  pushSent: number;
  sentAt: string;
}