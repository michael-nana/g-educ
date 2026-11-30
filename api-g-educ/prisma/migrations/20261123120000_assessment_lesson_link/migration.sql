ALTER TABLE "assessments"
ADD COLUMN "lessonId" UUID;

ALTER TABLE "assessments"
ADD CONSTRAINT "assessments_lessonId_fkey"
FOREIGN KEY ("lessonId") REFERENCES "lessons"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "assessments_lessonId_kind_status_idx"
ON "assessments"("lessonId", "kind", "status");
