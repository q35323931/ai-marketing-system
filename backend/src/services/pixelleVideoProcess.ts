import { spawn, ChildProcess } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import axios from 'axios';

export interface PixelleVideoOptions {
  /** Path to Pixelle-Video installation */
  pixellePath?: string;
  /** Port for Pixelle-Video service (default: 8000) */
  port?: number;
  /** Auto-start on backend startup (default: true) */
  autoStart?: boolean;
  /** Check health interval in ms (default: 30000) */
  healthCheckInterval?: number;
}

export class PixelleVideoProcess {
  private process: ChildProcess | null = null;
  private pixellePath: string;
  private port: number;
  private autoStart: boolean;
  private healthCheckInterval: number;
  private healthCheckTimer: NodeJS.Timeout | null = null;
  private baseUrl: string;
  private started = false;

  constructor(options: PixelleVideoOptions = {}) {
    this.pixellePath = options.pixellePath || process.env.PIXELLE_VIDEO_PATH || path.join(process.cwd(), '..', 'Pixelle-Video');
    this.port = options.port || parseInt(process.env.PIXELLE_VIDEO_PORT || '8000', 10);
    this.autoStart = options.autoStart !== false;
    this.healthCheckInterval = options.healthCheckInterval || 30000;
    this.baseUrl = `http://127.0.0.1:${this.port}`;
  }

  /**
   * Get the startup command based on OS
   */
  private getStartupCommand(): { cmd: string; args: string[]; cwd: string } {
    const pixellePath = this.pixellePath;

    // Check if Windows bat file exists
    const batPath = path.join(pixellePath, 'start_web.bat');
    const shPath = path.join(pixellePath, 'start_web.sh');

    if (fs.existsSync(batPath)) {
      return { cmd: 'cmd.exe', args: ['/c', 'start_web.bat'], cwd: pixellePath };
    }

    // Fallback to uv run streamlit
    if (fs.existsSync(shPath)) {
      return { cmd: 'bash', args: ['start_web.sh'], cwd: pixellePath };
    }

    // Direct uv command
    return { cmd: 'uv', args: ['run', 'streamlit', 'run', 'web/app.py', '--server.port', this.port.toString(), '--server.headless', 'true'], cwd: pixellePath };
  }

  /**
   * Check if Pixelle-Video is running
   */
  async isRunning(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/api/health`, { timeout: 3000 });
      return response.data?.status === 'ok';
    } catch {
      return false;
    }
  }

  /**
   * Start Pixelle-Video service
   */
  async start(): Promise<boolean> {
    if (this.started && this.process) {
      const running = await this.isRunning();
      if (running) {
        console.log('[PixelleVideo] Already running');
        return true;
      }
    }

    // Check if already running by another instance
    if (await this.isRunning()) {
      console.log('[PixelleVideo] Service already running on port', this.port);
      this.started = true;
      return true;
    }

    console.log('[PixelleVideo] Starting service...');
    console.log('[PixelleVideo] Path:', this.pixellePath);

    const { cmd, args, cwd } = this.getStartupCommand();
    console.log('[PixelleVideo] Command:', cmd, args.join(' '));

    try {
      this.process = spawn(cmd, args, {
        cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
        detached: false,
        shell: true,
        env: { ...process.env },
      });

      this.process.stdout?.on('data', (data: Buffer) => {
        const lines = data.toString().trim().split('\n');
        for (const line of lines) {
          if (line) console.log('[PixelleVideo]', line.substring(0, 200));
        }
      });

      this.process.stderr?.on('data', (data: Buffer) => {
        const lines = data.toString().trim().split('\n');
        for (const line of lines) {
          if (line) console.warn('[PixelleVideo ERR]', line.substring(0, 200));
        }
      });

      this.process.on('error', (err) => {
        console.error('[PixelleVideo] Process error:', err.message);
      });

      this.process.on('exit', (code, signal) => {
        console.log('[PixelleVideo] Process exited. Code:', code, 'Signal:', signal);
        this.process = null;
        this.started = false;
      });

      // Wait for service to be ready
      console.log('[PixelleVideo] Waiting for service to start...');
      const maxWait = 60; // 60 seconds max
      let waited = 0;
      while (waited < maxWait) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        waited += 2;
        if (await this.isRunning()) {
          console.log('[PixelleVideo] Service started successfully!');
          this.started = true;
          return true;
        }
      }

      console.warn('[PixelleVideo] Service may not be fully ready yet, but starting in background');
      this.started = true;
      return true;

    } catch (err) {
      console.error('[PixelleVideo] Failed to start:', (err as Error).message);
      return false;
    }
  }

  /**
   * Stop Pixelle-Video service
   */
  async stop(): Promise<void> {
    console.log('[PixelleVideo] Stopping service...');

    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
      this.healthCheckTimer = null;
    }

    if (this.process) {
      try {
        this.process.kill('SIGTERM');
        await new Promise(resolve => setTimeout(resolve, 2000));
        if (this.process && !this.process.killed) {
          this.process.kill('SIGKILL');
        }
      } catch (err) {
        console.error('[PixelleVideo] Error stopping process:', (err as Error).message);
      }
      this.process = null;
    }

    this.started = false;
    console.log('[PixelleVideo] Service stopped');
  }

  /**
   * Start background health check
   */
  startHealthCheck(): void {
    if (this.healthCheckTimer) return;

    this.healthCheckTimer = setInterval(async () => {
      if (!await this.isRunning()) {
        console.log('[PixelleVideo] Health check: service not responding, attempting restart...');
        await this.start();
      }
    }, this.healthCheckInterval);
  }

  /**
   * Stop background health check
   */
  stopHealthCheck(): void {
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
      this.healthCheckTimer = null;
    }
  }

  /**
   * Get service base URL
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }

  /**
   * Initialize and optionally start the service
   */
  async initialize(autoStart?: boolean): Promise<boolean> {
    if (autoStart === undefined) autoStart = this.autoStart;

    if (autoStart) {
      await this.start();
      this.startHealthCheck();
    }

    return true;
  }
}

// Singleton instance
export const pixelleVideo = new PixelleVideoProcess();