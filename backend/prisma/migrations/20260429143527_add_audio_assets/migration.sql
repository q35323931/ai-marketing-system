-- CreateTable
CREATE TABLE "AudioAsset" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "style" TEXT,
    "audio_url" TEXT,
    "audio_hex" TEXT,
    "local_path" TEXT,
    "duration" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'processing',
    "source" TEXT,
    "tags" TEXT,
    "metadata" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "AudioAsset_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AudioAsset_user_id_idx" ON "AudioAsset"("user_id");

-- CreateIndex
CREATE INDEX "AudioAsset_status_idx" ON "AudioAsset"("status");

-- CreateIndex
CREATE INDEX "AudioAsset_style_idx" ON "AudioAsset"("style");
