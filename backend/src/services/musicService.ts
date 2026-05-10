import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

export interface MusicGenerateRequest {
  prompt: string;
  isInstrumental?: boolean;
  lyrics?: string;
  model?: string;
  outputFormat?: 'url' | 'hex';
}

export interface MusicGenerateResult {
  success: boolean;
  audioUrl?: string;
  audioHex?: string;
  error?: string;
}

export class MusicService {
  private provider: string;
  private apiKey: string;
  private baseUrl: string;

  constructor(options?: { provider?: string; apiKey?: string; baseUrl?: string }) {
    this.provider = options?.provider || process.env.MUSIC_PROVIDER || 'minimax';
    this.apiKey = options?.apiKey || process.env.MUSIC_API_KEY || '';
    this.baseUrl = options?.baseUrl || this.getDefaultBaseUrl(this.provider);
  }

  private getDefaultBaseUrl(provider: string): string {
    const urls: Record<string, string> = {
      minimax: 'https://api.minimaxi.com/v1',
      dashscope: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      pollinations: 'https://audio.pollinations.ai',
    };
    return urls[provider] || urls['minimax'];
  }

  async generateMusic(request: MusicGenerateRequest): Promise<MusicGenerateResult> {
    const {
      prompt,
      isInstrumental = true,
      lyrics,
      model = 'music-2.6-free',
      outputFormat = 'url',
    } = request;

    // 优先使用 pollinations（免费，不需要 API Key）
    if (!this.apiKey || this.provider === 'pollinations') {
      return this.generateViaPollinations(prompt, isInstrumental);
    }

    switch (this.provider) {
      case 'minimax':
        return this.generateViaMinimax(prompt, isInstrumental, lyrics, model, outputFormat);
      case 'dashscope':
        return { success: false, error: '百炼平台暂未支持音乐生成模型，请使用 MiniMax 官方 API' };
      default:
        return { success: false, error: `不支持的提供商: ${this.provider}` };
    }
  }

  private async generateViaPollinations(prompt: string, isInstrumental: boolean): Promise<MusicGenerateResult> {
    try {
      const fullPrompt = prompt + (isInstrumental ? ' instrumental no vocals' : '');
      const encodedPrompt = encodeURIComponent(fullPrompt);
      const audioUrl = `https://audio.pollinations.ai/prompt/${encodedPrompt}?model=openai-audio`;
      return { success: true, audioUrl };
    } catch (error: any) {
      return { success: false, error: error.message || 'Pollinations 生成失败' };
    }
  }

  private async generateViaMinimax(
    prompt: string,
    isInstrumental: boolean,
    lyrics: string | undefined,
    model: string,
    outputFormat: string,
  ): Promise<MusicGenerateResult> {
    try {
      const payload: any = {
        model,
        prompt,
        is_instrumental: isInstrumental,
        output_format: outputFormat,
      };

      if (lyrics) {
        payload.lyrics = lyrics;
      }

      const response = await axios.post(
        `${this.baseUrl}/music_generation`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 120000,
        },
      );

      const result = response.data;

      if (result.data?.audio) {
        const audio = result.data.audio;
        if (audio.startsWith('http')) {
          return { success: true, audioUrl: audio };
        } else {
          return { success: true, audioHex: audio };
        }
      }

      const errorMsg = result.base_resp?.status_msg || result.message || '生成失败';
      // 如果是因为 token plan 不支持，fallback 到 Pollinations
      if (errorMsg.includes('not support model') || errorMsg.includes('token plan')) {
        console.log('[MusicService] MiniMax 不支持该模型，fallback 到 Pollinations');
        return this.generateViaPollinations(prompt, isInstrumental);
      }
      return { success: false, error: errorMsg };
    } catch (error: any) {
      return { success: false, error: error.message || '网络请求失败' };
    }
  }

  async downloadAudio(audioUrl: string, savePath: string): Promise<boolean> {
    try {
      const response = await axios.get(audioUrl, {
        responseType: 'arraybuffer',
        timeout: 60000,
      });
      fs.writeFileSync(savePath, Buffer.from(response.data));
      return true;
    } catch {
      return false;
    }
  }
}

// 单例工厂
let _instance: MusicService | null = null;

export function getMusicService(): MusicService {
  if (!_instance) {
    const envPath = path.join(__dirname, '..', '.env');
    let apiKey = '';
    let provider = 'minimax';
    let baseUrl: string | undefined;

    try {
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf-8');
        for (const line of content.split('\n')) {
          const trimmed = line.trim();
          if (trimmed.startsWith('MUSIC_API_KEY=')) {
            apiKey = trimmed.split('=', 2)[1]?.trim();
          } else if (trimmed.startsWith('MUSIC_PROVIDER=')) {
            provider = trimmed.split('=', 2)[1]?.trim();
          } else if (trimmed.startsWith('MUSIC_BASE_URL=')) {
            baseUrl = trimmed.split('=', 2)[1]?.trim();
          }
        }
      }
    } catch {
      // Ignore
    }

    _instance = new MusicService({ provider, apiKey, baseUrl });
  }
  return _instance;
}
