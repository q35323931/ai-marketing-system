import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { pixelleVideo, PixelleVideoProcess } from './pixelleVideoProcess';

export interface VideoGenerateRequest {
  topic: string;
  theme?: string;
  duration?: number;
  aspectRatio?: '9:16' | '16:9' | '1:1';
  voice?: string;
  bgm?: string;
}

export interface VideoGenerateResult {
  success: boolean;
  videoUrl?: string;
  videoPath?: string;
  taskId?: string;
  error?: string;
}

export interface VideoStatusResult {
  success: boolean;
  status?: 'pending' | 'processing' | 'completed' | 'failed';
  progress?: number;
  videoUrl?: string;
  error?: string;
}

export class VideoService {
  private pixelleProcess: PixelleVideoProcess;

  constructor() {
    this.pixelleProcess = pixelleVideo;
  }

  /**
   * Check if Pixelle-Video service is running
   */
  async checkHealth(): Promise<boolean> {
    return this.pixelleProcess.isRunning();
  }

  /**
   * Ensure Pixelle-Video service is started (auto-start if enabled)
   */
  async ensureRunning(): Promise<boolean> {
    if (await this.checkHealth()) return true;
    return this.pixelleProcess.start();
  }

  /**
   * Generate video from topic/theme
   */
  async generateVideo(request: VideoGenerateRequest): Promise<VideoGenerateResult> {
    const { topic, theme, aspectRatio = '9:16', voice, bgm } = request;

    // Ensure service is running
    const running = await this.ensureRunning();
    if (!running) {
      return {
        success: false,
        error: '无法启动 Pixelle-Video 服务，请检查安装路径是否正确',
      };
    }

    const baseUrl = this.pixelleProcess.getBaseUrl();

    try {
      // Build the request to Pixelle-Video
      const payload: Record<string, unknown> = {
        topic,
        theme: theme || 'general',
        aspect_ratio: aspectRatio,
      };

      if (voice) payload.voice = voice;
      if (bgm) payload.bgm = bgm;

      // Call Pixelle-Video API
      const response = await axios.post(`${baseUrl}/api/video/generate`, payload, {
        timeout: 600000, // 10 min timeout for video generation
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.data?.task_id) {
        return {
          success: true,
          taskId: response.data.task_id,
          videoUrl: response.data?.video_url,
        };
      }

      // Direct response with video
      if (response.data?.video_url || response.data?.output_path) {
        return {
          success: true,
          videoUrl: response.data.video_url,
          videoPath: response.data.output_path,
        };
      }

      return {
        success: false,
        error: '视频生成响应格式未知',
      };

    } catch (error: unknown) {
      const err = error as { response?: { data?: unknown }; message?: string };
      console.error('Video generation error:', err.response?.data || err.message);
      return {
        success: false,
        error: err.response?.data ? JSON.stringify(err.response.data) : (err.message || '视频生成失败'),
      };
    }
  }

  /**
   * Get video generation task status
   */
  async getTaskStatus(taskId: string): Promise<VideoStatusResult> {
    const baseUrl = this.pixelleProcess.getBaseUrl();
    try {
      const response = await axios.get(`${baseUrl}/api/tasks/${taskId}`, {
        timeout: 10000,
      });

      const data = response.data;
      return {
        success: true,
        status: data.status,
        progress: data.progress,
        videoUrl: data.video_url,
      };
    } catch (error: unknown) {
      const err = error as { message?: string };
      return {
        success: false,
        status: 'failed',
        error: err.message || '获取任务状态失败',
      };
    }
  }

  /**
   * Generate video content (script + images + TTS) without final composition
   */
  async generateContent(topic: string, nScenes: number = 5): Promise<{
    success: boolean;
    script?: string;
    imagePrompts?: string[];
    title?: string;
    error?: string;
  }> {
    const baseUrl = this.pixelleProcess.getBaseUrl();

    // Ensure service is running
    const running = await this.ensureRunning();
    if (!running) {
      return { success: false, error: '无法启动 Pixelle-Video 服务' };
    }

    try {
      // Generate narration/script
      const narrationRes = await axios.post(
        `${baseUrl}/api/content/narration`,
        { text: topic, n_scenes: nScenes },
        { timeout: 60000 }
      );

      // Generate image prompts
      const imageRes = await axios.post(
        `${baseUrl}/api/content/image-prompt`,
        { topic, n_images: nScenes },
        { timeout: 60000 }
      );

      // Generate title
      const titleRes = await axios.post(
        `${baseUrl}/api/content/title`,
        { topic },
        { timeout: 30000 }
      );

      return {
        success: true,
        script: narrationRes.data?.narrations,
        imagePrompts: imageRes.data?.prompts,
        title: titleRes.data?.title,
      };
    } catch (error: unknown) {
      const err = error as { response?: { data?: unknown }; message?: string };
      return {
        success: false,
        error: err.response?.data ? JSON.stringify(err.response.data) : (err.message || '内容生成失败'),
      };
    }
  }

  /**
   * Get output directory path
   */
  getOutputPath(): string {
    return path.join(process.cwd(), 'output');
  }

  /**
   * List generated videos
   */
  async listVideos(): Promise<{ success: boolean; videos?: Array<{ name: string; path: string; size: number; created: Date }>; error?: string }> {
    try {
      const outputPath = this.getOutputPath();
      if (!fs.existsSync(outputPath)) {
        return { success: true, videos: [] };
      }

      const files = fs.readdirSync(outputPath);
      const videos = files
        .filter(f => f.endsWith('.mp4'))
        .map(f => {
          const filePath = path.join(outputPath, f);
          const stats = fs.statSync(filePath);
          return {
            name: f,
            path: filePath,
            size: stats.size,
            created: stats.birthtime,
          };
        })
        .sort((a, b) => b.created.getTime() - a.created.getTime());

      return { success: true, videos };
    } catch (error: unknown) {
      const err = error as { message?: string };
      return { success: false, error: err.message || '列出视频失败' };
    }
  }

  /**
   * Initialize Pixelle-Video process (call on backend startup)
   */
  async initialize(): Promise<void> {
    console.log('[VideoService] Initializing Pixelle-Video process...');
    await this.pixelleProcess.initialize();
  }
}

export const videoService = new VideoService();