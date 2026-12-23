-- Mengganti nama tabel menjadi "tasks" dan "users" (@@map) tanpa menghapus data.

-- Task -> tasks
ALTER TABLE "Task" RENAME TO "tasks";
ALTER TABLE "tasks" RENAME CONSTRAINT "Task_pkey" TO "tasks_pkey";
ALTER INDEX "Task_done_idx" RENAME TO "tasks_done_idx";
ALTER INDEX "Task_createdAt_idx" RENAME TO "tasks_createdAt_idx";

-- User -> users
ALTER TABLE "User" RENAME TO "users";
ALTER TABLE "users" RENAME CONSTRAINT "User_pkey" TO "users_pkey";
ALTER INDEX "User_email_key" RENAME TO "users_email_key";
