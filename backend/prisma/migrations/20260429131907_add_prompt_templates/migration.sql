-- CreateTable
CREATE TABLE "PromptTemplate" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "variables" TEXT,
    "description" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "usage_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "PromptTemplate_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "PromptTemplate_user_id_idx" ON "PromptTemplate"("user_id");

-- CreateIndex
CREATE INDEX "PromptTemplate_platform_idx" ON "PromptTemplate"("platform");

-- CreateIndex
CREATE INDEX "PromptTemplate_content_type_idx" ON "PromptTemplate"("content_type");

-- CreateIndex
CREATE INDEX "PromptTemplate_is_default_idx" ON "PromptTemplate"("is_default");
