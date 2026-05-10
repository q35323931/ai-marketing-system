-- CreateTable
CREATE TABLE "BrandVoice" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "tone" TEXT NOT NULL,
    "description" TEXT,
    "keywords" TEXT,
    "styleRules" TEXT,
    "examples" TEXT,
    "forbiddenWords" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "BrandVoice_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "BrandVoice_user_id_idx" ON "BrandVoice"("user_id");

-- CreateIndex
CREATE INDEX "BrandVoice_is_active_idx" ON "BrandVoice"("is_active");
