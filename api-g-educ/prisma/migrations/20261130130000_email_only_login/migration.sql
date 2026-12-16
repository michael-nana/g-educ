-- Email is now the only login identifier. Phone remains nullable for legacy records.
ALTER TABLE "users" ALTER COLUMN "phone" DROP NOT NULL;
