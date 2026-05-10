-- CreateTable
CREATE TABLE "ContentCalendar" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "platform" TEXT NOT NULL,
    "scheduled_time" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "tags" TEXT,
    "image_url" TEXT,
    "video_url" TEXT,
    "voice_id" TEXT,
    "source_content" TEXT,
    "publish_url" TEXT,
    "publish_task_id" INTEGER,
    "notes" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "ContentCalendar_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ContentCalendar_user_id_idx" ON "ContentCalendar"("user_id");

-- CreateIndex
CREATE INDEX "ContentCalendar_status_idx" ON "ContentCalendar"("status");

-- CreateIndex
CREATE INDEX "ContentCalendar_scheduled_time_idx" ON "ContentCalendar"("scheduled_time");

-- CreateIndex
CREATE INDEX "ContentCalendar_platform_idx" ON "ContentCalendar"("platform");
