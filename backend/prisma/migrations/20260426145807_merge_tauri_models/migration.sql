-- CreateTable
CREATE TABLE "Subscription" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "plan" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "amount" REAL NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'CNY',
    "interval" TEXT NOT NULL DEFAULT 'month',
    "payment_method" TEXT,
    "last_payment_at" DATETIME,
    "next_billing_at" DATETIME,
    "cancelled_at" DATETIME,
    "cancel_reason" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "Subscription_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ApiUsage" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "model" TEXT,
    "tokens_used" INTEGER,
    "cost" REAL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ApiUsage_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EmailVerification" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "email" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expires_at" DATETIME NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Product" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "survey_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "price_range" TEXT,
    "target_audience" TEXT,
    "usp" TEXT,
    "competitors" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Product_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "Survey" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlatformData" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "survey_id" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "followers" INTEGER NOT NULL DEFAULT 0,
    "avg_views" INTEGER NOT NULL DEFAULT 0,
    "avg_engagement" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "PlatformData_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "Survey" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AnalysisReport" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "survey_id" INTEGER,
    "platform_scores" TEXT,
    "estimated_reach" TEXT,
    "suggestions" TEXT,
    "tokens_used" INTEGER,
    "api_cost" REAL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalysisReport_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "Survey" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "AnalysisReport_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MarketingPlan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "survey_id" INTEGER,
    "short_term" TEXT,
    "mid_term" TEXT,
    "long_term" TEXT,
    "tokens_used" INTEGER,
    "api_cost" REAL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MarketingPlan_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "Survey" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MarketingPlan_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ContentHistory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "platform" TEXT,
    "topic" TEXT,
    "style" TEXT,
    "content" TEXT,
    "image_url" TEXT,
    "tokens_used" INTEGER,
    "api_cost" REAL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContentHistory_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlatformAccount" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'active',
    "last_login_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "PlatformAccount_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PublishTask" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "tags" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "error_message" TEXT,
    "scheduled_time" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "platform_account_id" INTEGER,
    CONSTRAINT "PublishTask_platform_account_id_fkey" FOREIGN KEY ("platform_account_id") REFERENCES "PlatformAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PublishTask_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProductAsset" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "image_url" TEXT NOT NULL,
    "bg_removed_url" TEXT,
    "category" TEXT,
    "tags" TEXT,
    "status" TEXT NOT NULL DEFAULT 'processing',
    "metadata" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "ProductAsset_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PersonAsset" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "name" TEXT,
    "image_url" TEXT NOT NULL,
    "bg_removed_url" TEXT,
    "pose" TEXT,
    "style" TEXT,
    "tags" TEXT,
    "status" TEXT NOT NULL DEFAULT 'processing',
    "metadata" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "PersonAsset_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SceneAsset" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "image_url" TEXT NOT NULL,
    "style" TEXT,
    "tags" TEXT,
    "status" TEXT NOT NULL DEFAULT 'processing',
    "metadata" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "SceneAsset_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MarketingPoster" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "product_id" INTEGER,
    "person_id" INTEGER,
    "scene_id" INTEGER,
    "image_url" TEXT NOT NULL,
    "prompt" TEXT,
    "style" TEXT,
    "status" TEXT NOT NULL DEFAULT 'processing',
    "error_message" TEXT,
    "metadata" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "MarketingPoster_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MarketingPoster_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "ProductAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MarketingPoster_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "PersonAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MarketingPoster_scene_id_fkey" FOREIGN KEY ("scene_id") REFERENCES "SceneAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MarketingVideo" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "product_id" INTEGER,
    "person_id" INTEGER,
    "scene_id" INTEGER,
    "video_url" TEXT NOT NULL,
    "thumbnail_url" TEXT,
    "prompt" TEXT,
    "duration" INTEGER,
    "style" TEXT,
    "status" TEXT NOT NULL DEFAULT 'processing',
    "error_message" TEXT,
    "metadata" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "MarketingVideo_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MarketingVideo_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "ProductAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MarketingVideo_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "PersonAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MarketingVideo_scene_id_fkey" FOREIGN KEY ("scene_id") REFERENCES "SceneAsset" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AgentTask" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "workflow" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "trigger_type" TEXT NOT NULL,
    "result" TEXT,
    "audit_log" TEXT,
    "started_at" DATETIME,
    "completed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AgentTask_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AgentTask" ("audit_log", "completed_at", "created_at", "id", "result", "started_at", "status", "trigger_type", "user_id", "workflow") SELECT "audit_log", "completed_at", "created_at", "id", "result", "started_at", "status", "trigger_type", "user_id", "workflow" FROM "AgentTask";
DROP TABLE "AgentTask";
ALTER TABLE "new_AgentTask" RENAME TO "AgentTask";
CREATE TABLE "new_Analysis" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "survey_id" INTEGER NOT NULL,
    "overall_score" INTEGER,
    "dimension_scores" TEXT NOT NULL,
    "gaps" TEXT NOT NULL,
    "recommendations" TEXT NOT NULL,
    "generated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Analysis_survey_id_fkey" FOREIGN KEY ("survey_id") REFERENCES "Survey" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Analysis" ("dimension_scores", "gaps", "generated_at", "id", "overall_score", "recommendations", "survey_id") SELECT "dimension_scores", "gaps", "generated_at", "id", "overall_score", "recommendations", "survey_id" FROM "Analysis";
DROP TABLE "Analysis";
ALTER TABLE "new_Analysis" RENAME TO "Analysis";
CREATE UNIQUE INDEX "Analysis_survey_id_key" ON "Analysis"("survey_id");
CREATE TABLE "new_AuditLog" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "resource" TEXT,
    "resource_id" INTEGER,
    "result" TEXT NOT NULL,
    "detail" TEXT,
    "ip_address" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_AuditLog" ("action", "created_at", "detail", "id", "ip_address", "resource", "resource_id", "result", "user_id") SELECT "action", "created_at", "detail", "id", "ip_address", "resource", "resource_id", "result", "user_id" FROM "AuditLog";
DROP TABLE "AuditLog";
ALTER TABLE "new_AuditLog" RENAME TO "AuditLog";
CREATE TABLE "new_Content" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "survey_id" INTEGER,
    "analysis_id" INTEGER,
    "title" TEXT,
    "type" TEXT NOT NULL,
    "platform" TEXT,
    "content_data" TEXT NOT NULL,
    "video_scheme" TEXT,
    "image_url" TEXT,
    "style" TEXT,
    "tokens_used" INTEGER,
    "api_cost" REAL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "Content_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Content" ("analysis_id", "content_data", "created_at", "id", "platform", "status", "survey_id", "title", "type", "updated_at", "user_id", "video_scheme") SELECT "analysis_id", "content_data", "created_at", "id", "platform", "status", "survey_id", "title", "type", "updated_at", "user_id", "video_scheme" FROM "Content";
DROP TABLE "Content";
ALTER TABLE "new_Content" RENAME TO "Content";
CREATE TABLE "new_Distribution" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "content_id" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "post_url" TEXT,
    "post_id" TEXT,
    "published_at" DATETIME,
    "error" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Distribution_content_id_fkey" FOREIGN KEY ("content_id") REFERENCES "Content" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Distribution" ("content_id", "created_at", "error", "id", "platform", "post_id", "post_url", "published_at", "retry_count", "status") SELECT "content_id", "created_at", "error", "id", "platform", "post_id", "post_url", "published_at", "retry_count", "status" FROM "Distribution";
DROP TABLE "Distribution";
ALTER TABLE "new_Distribution" RENAME TO "Distribution";
CREATE TABLE "new_Metric" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "distribution_id" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "comments" INTEGER NOT NULL DEFAULT 0,
    "shares" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "conversions" INTEGER NOT NULL DEFAULT 0,
    "want_count" INTEGER NOT NULL DEFAULT 0,
    "inquiries" INTEGER NOT NULL DEFAULT 0,
    "recorded_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Metric_distribution_id_fkey" FOREIGN KEY ("distribution_id") REFERENCES "Distribution" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Metric" ("clicks", "comments", "conversions", "distribution_id", "id", "inquiries", "likes", "platform", "recorded_at", "shares", "views", "want_count") SELECT "clicks", "comments", "conversions", "distribution_id", "id", "inquiries", "likes", "platform", "recorded_at", "shares", "views", "want_count" FROM "Metric";
DROP TABLE "Metric";
ALTER TABLE "new_Metric" RENAME TO "Metric";
CREATE TABLE "new_PlatformAuth" (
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
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "PlatformAuth_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PlatformAuth" ("account_info", "auth_data", "auth_type", "created_at", "expires_at", "id", "last_login_at", "platform", "status", "updated_at", "user_id") SELECT "account_info", "auth_data", "auth_type", "created_at", "expires_at", "id", "last_login_at", "platform", "status", "updated_at", "user_id" FROM "PlatformAuth";
DROP TABLE "PlatformAuth";
ALTER TABLE "new_PlatformAuth" RENAME TO "PlatformAuth";
CREATE UNIQUE INDEX "PlatformAuth_user_id_platform_key" ON "PlatformAuth"("user_id", "platform");
CREATE TABLE "new_PlatformConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "api_key" TEXT,
    "config" TEXT,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "last_sync_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "PlatformConfig_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PlatformConfig" ("api_key", "config", "created_at", "id", "last_sync_at", "platform", "status", "updated_at", "user_id") SELECT "api_key", "config", "created_at", "id", "last_sync_at", "platform", "status", "updated_at", "user_id" FROM "PlatformConfig";
DROP TABLE "PlatformConfig";
ALTER TABLE "new_PlatformConfig" RENAME TO "PlatformConfig";
CREATE TABLE "new_Survey" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "industry" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "marketing" TEXT NOT NULL,
    "data" TEXT,
    "assets" TEXT,
    "completed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "Survey_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Survey" ("assets", "audience", "completed_at", "created_at", "data", "id", "industry", "marketing", "updated_at", "user_id") SELECT "assets", "audience", "completed_at", "created_at", "data", "id", "industry", "marketing", "updated_at", "user_id" FROM "Survey";
DROP TABLE "Survey";
ALTER TABLE "new_Survey" RENAME TO "Survey";
CREATE TABLE "new_User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "nickname" TEXT,
    "avatar_url" TEXT,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "email_verified_at" DATETIME,
    "phone_verified" BOOLEAN NOT NULL DEFAULT false,
    "phone_verified_at" DATETIME,
    "subscription_plan" TEXT NOT NULL DEFAULT 'free',
    "subscription_status" TEXT NOT NULL DEFAULT 'inactive',
    "subscription_expires_at" DATETIME,
    "last_login_at" DATETIME,
    "last_login_ip" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
INSERT INTO "new_User" ("created_at", "email", "id", "password_hash", "phone", "updated_at", "username") SELECT "created_at", "email", "id", "password_hash", "phone", "updated_at", "username" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Subscription_user_id_idx" ON "Subscription"("user_id");

-- CreateIndex
CREATE INDEX "ApiUsage_user_id_idx" ON "ApiUsage"("user_id");

-- CreateIndex
CREATE INDEX "ApiUsage_created_at_idx" ON "ApiUsage"("created_at");

-- CreateIndex
CREATE INDEX "EmailVerification_email_idx" ON "EmailVerification"("email");

-- CreateIndex
CREATE INDEX "Product_survey_id_idx" ON "Product"("survey_id");

-- CreateIndex
CREATE INDEX "PlatformData_survey_id_idx" ON "PlatformData"("survey_id");

-- CreateIndex
CREATE INDEX "AnalysisReport_user_id_idx" ON "AnalysisReport"("user_id");

-- CreateIndex
CREATE INDEX "ContentHistory_user_id_idx" ON "ContentHistory"("user_id");

-- CreateIndex
CREATE INDEX "ContentHistory_type_idx" ON "ContentHistory"("type");

-- CreateIndex
CREATE INDEX "PlatformAccount_user_id_idx" ON "PlatformAccount"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "PlatformAccount_user_id_platform_key" ON "PlatformAccount"("user_id", "platform");

-- CreateIndex
CREATE INDEX "PublishTask_user_id_idx" ON "PublishTask"("user_id");

-- CreateIndex
CREATE INDEX "PublishTask_status_idx" ON "PublishTask"("status");

-- CreateIndex
CREATE INDEX "ProductAsset_user_id_idx" ON "ProductAsset"("user_id");

-- CreateIndex
CREATE INDEX "ProductAsset_status_idx" ON "ProductAsset"("status");

-- CreateIndex
CREATE INDEX "PersonAsset_user_id_idx" ON "PersonAsset"("user_id");

-- CreateIndex
CREATE INDEX "PersonAsset_status_idx" ON "PersonAsset"("status");

-- CreateIndex
CREATE INDEX "SceneAsset_user_id_idx" ON "SceneAsset"("user_id");

-- CreateIndex
CREATE INDEX "SceneAsset_status_idx" ON "SceneAsset"("status");

-- CreateIndex
CREATE INDEX "MarketingPoster_user_id_idx" ON "MarketingPoster"("user_id");

-- CreateIndex
CREATE INDEX "MarketingPoster_status_idx" ON "MarketingPoster"("status");

-- CreateIndex
CREATE INDEX "MarketingVideo_user_id_idx" ON "MarketingVideo"("user_id");

-- CreateIndex
CREATE INDEX "MarketingVideo_status_idx" ON "MarketingVideo"("status");
