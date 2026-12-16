-- Pending SMS OTPs cannot be delivered or verified after the channel switch.
DELETE FROM "otp_codes";

ALTER TABLE "users"
  ADD COLUMN "email" TEXT,
  ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

DROP INDEX IF EXISTS "otp_codes_phone_purpose_createdAt_idx";
ALTER TABLE "otp_codes" DROP COLUMN "phone";
ALTER TABLE "otp_codes" ADD COLUMN "email" TEXT NOT NULL;
CREATE INDEX "otp_codes_email_purpose_createdAt_idx"
  ON "otp_codes"("email", "purpose", "createdAt");
