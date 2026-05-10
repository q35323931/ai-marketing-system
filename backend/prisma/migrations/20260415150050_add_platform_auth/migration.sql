-- CreateTable
CREATE TABLE "PlatformAuth" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "auth_type" TEXT NOT NULL,
    "auth_data" TEXT NOT NULL,
    "account_info" TEXT,
    "status" TEXT NOT NULL DEFAULT 'expired',
    "last_login_at" DATETIME,
    "expires_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "PlatformAuth_user_id_platform_key" ON "PlatformAuth"("user_id", "platform");
