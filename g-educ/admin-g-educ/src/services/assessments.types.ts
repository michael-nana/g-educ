export type AssessmentKind = 'EXERCICE' | 'QUIZ';
export type ExerciseFormat = 'TEXTE' | 'PDF';
export type AssessmentStatus = 'BROUILLON' | 'PUBLIE' | 'ARCHIVE';
export type QuestionType = 'QCM_UNIQUE' | 'QCM_MULTIPLE' | 'VRAI_FAUX';

export interface QuestionOption {
  id: string;
  label: string;
  isCorrect: boolean;
  position: number;
}

export interface AssessmentQuestion {
  id: string;
  type: QuestionType;
  statement: string;
  explanation: string | null;
  imageKey: string | null;
  points: number;
  position: number;
  options: QuestionOption[];
}

export interface Assessment {
  id: string;
  chapterId: string;
  lessonId: string | null;
  classId: string;
  kind: AssessmentKind;
  exerciseFormat: ExerciseFormat;
  exercisePdfName: string | null;
  correctionPdfName: string | null;
  title: string;
  instructions: string | null;
  durationSeconds: number | null;
  passingPercent: number | null;
  position: number;
  status: AssessmentStatus;
  version: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  questions: AssessmentQuestion[];
  _count?: {
    attempts: number;
  };
}

export interface CreateAssessmentOptionDto {
  label: string;
  isCorrect: boolean;
  position?: number;
}

export interface CreateAssessmentQuestionDto {
  type: QuestionType;
  statement: string;
  explanation?: string;
  imageKey?: string;
  points?: number;
  position?: number;
  options: CreateAssessmentOptionDto[];
}

export interface CreateAssessmentDto {
  lessonId?: string;
  exerciseFormat?: ExerciseFormat;
  title: string;
  instructions?: string;
  durationSeconds?: number;
  passingPercent?: number;
  position?: number;
  questions?: CreateAssessmentQuestionDto[];
}

export interface UpdateAssessmentDto {
  lessonId?: string | null;
  exerciseFormat?: ExerciseFormat;
  title?: string;
  instructions?: string;
  durationSeconds?: number | null;
  passingPercent?: number | null;
  position?: number;
  questions?: CreateAssessmentQuestionDto[];
}
