import { API_URL, getAuthHeaders } from './config';

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...getAuthHeaders(), ...options?.headers }
  });
  return res.json();
}

// ========== 调研 ==========
export async function getSurveys(userId: number) {
  return apiFetch(`/api/surveys?userId=${userId}`);
}
export async function getSurvey(id: number) {
  return apiFetch(`/api/surveys/${id}`);
}
export async function createOrUpdateSurvey(data: any) {
  return apiFetch('/api/surveys', { method: 'POST', body: JSON.stringify(data) });
}

// ========== 分析 ==========
export async function createAnalysis(surveyId: number) {
  return apiFetch('/api/analysis', { method: 'POST', body: JSON.stringify({ surveyId }) });
}
export async function getAnalysis(surveyId: number) {
  return apiFetch(`/api/analysis/${surveyId}`);
}

// ========== 内容生成 ==========
export async function generateText(data: any) {
  return apiFetch('/api/generate/text', { method: 'POST', body: JSON.stringify(data) });
}
export async function generateImage(data: any) {
  return apiFetch('/api/generate/image', { method: 'POST', body: JSON.stringify(data) });
}
export async function generateVideo(data: any) {
  return apiFetch('/api/generate/video', { method: 'POST', body: JSON.stringify(data) });
}
export async function generateCopywriting(data: any) {
  return apiFetch('/api/generate/copywriting', { method: 'POST', body: JSON.stringify(data) });
}
export async function getContents(userId: number) {
  return apiFetch(`/api/generate?userId=${userId}`);
}
export async function getContent(id: number) {
  return apiFetch(`/api/generate/${id}`);
}

// ========== Content Remix ==========
export async function contentRemix(data: { sourceContent: string; platforms?: string[]; productName?: string; additionalInfo?: string }) {
  return apiFetch('/api/content-remix', { method: 'POST', body: JSON.stringify(data) });
}
export async function contentRemixPreview(data: { sourceContent: string; platform: string; productName?: string; additionalInfo?: string }) {
  return apiFetch('/api/content-remix/preview', { method: 'POST', body: JSON.stringify(data) });
}

// ========== 内容日历 ==========
export async function getCalendar(params?: { startDate?: string; endDate?: string; platform?: string; status?: string; page?: number; pageSize?: number }) {
  const qs = params ? '?' + new URLSearchParams(params as any).toString() : '';
  return apiFetch(`/api/calendar${qs}`);
}
export async function getCalendarStats() {
  return apiFetch('/api/calendar/stats');
}
export async function createCalendarItem(data: any) {
  return apiFetch('/api/calendar', { method: 'POST', body: JSON.stringify(data) });
}
export async function updateCalendarItem(id: number, data: any) {
  return apiFetch(`/api/calendar/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function deleteCalendarItem(id: number) {
  return apiFetch(`/api/calendar/${id}`, { method: 'DELETE' });
}
export async function calendarFromRemix(data: { sourceContent: string; platforms: string[]; scheduledTime?: string; productName?: string; title?: string }) {
  return apiFetch('/api/calendar/from-remix', { method: 'POST', body: JSON.stringify(data) });
}
export async function calendarSchedule(data: { ids: number[]; scheduledTime: string }) {
  return apiFetch('/api/calendar/schedule', { method: 'POST', body: JSON.stringify(data) });
}

// ========== 品牌语气 ==========
export async function getBrandVoices() {
  return apiFetch('/api/brand-voices');
}
export async function getActiveBrandVoice() {
  return apiFetch('/api/brand-voices/active');
}
export async function createBrandVoice(data: any) {
  return apiFetch('/api/brand-voices', { method: 'POST', body: JSON.stringify(data) });
}
export async function updateBrandVoice(id: number, data: any) {
  return apiFetch(`/api/brand-voices/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function deleteBrandVoice(id: number) {
  return apiFetch('/api/brand-voices/${id}', { method: 'DELETE' });
}

// ========== 账号管理 ==========
export async function getAccounts() {
  return apiFetch('/api/accounts');
}
export async function getAccountSummary() {
  return apiFetch('/api/accounts/summary');
}
export async function checkPlatformLogin(platform: string) {
  return apiFetch(`/api/accounts/${platform}/check`);
}
export async function savePlatformAuth(platform: string, data: { authType: string; authData: string; accountInfo?: any; expiresAt?: string }) {
  return apiFetch(`/api/accounts/${platform}/save-auth`, { method: 'POST', body: JSON.stringify(data) });
}
export async function deletePlatformAccount(platform: string) {
  return apiFetch(`/api/accounts/${platform}`, { method: 'DELETE' });
}

// ========== 分发 ==========
export async function publishContent(contentId: number, platforms: string[]) {
  return apiFetch('/api/distribute', { method: 'POST', body: JSON.stringify({ contentId, platforms, publishNow: true }) });
}
export async function getDistributionStatus(contentId: number) {
  return apiFetch(`/api/distribute/content/${contentId}`);
}
export async function getXiaohongshuStatus() {
  return apiFetch('/api/distribute/xiaohongshu/status');
}
