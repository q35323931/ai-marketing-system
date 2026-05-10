// Simple logger utility (console-based, no winston dependency)

const LOG_LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 } as const;
type LogLevel = keyof typeof LOG_LEVELS;

const currentLevel: LogLevel = process.env.NODE_ENV === 'production' ? 'INFO' : 'DEBUG';

function formatMessage(level: LogLevel, message: string): string {
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  return `${now} [${level}]: ${message}`;
}

export const logger = {
  debug: (message: string, ...args: any[]) => {
    if (LOG_LEVELS[currentLevel] <= LOG_LEVELS.DEBUG) {
      console.debug(formatMessage('DEBUG', message), ...args);
    }
  },
  info: (message: string, ...args: any[]) => {
    if (LOG_LEVELS[currentLevel] <= LOG_LEVELS.INFO) {
      console.info(formatMessage('INFO', message), ...args);
    }
  },
  warn: (message: string, ...args: any[]) => {
    if (LOG_LEVELS[currentLevel] <= LOG_LEVELS.WARN) {
      console.warn(formatMessage('WARN', message), ...args);
    }
  },
  error: (message: string, ...args: any[]) => {
    if (LOG_LEVELS[currentLevel] <= LOG_LEVELS.ERROR) {
      console.error(formatMessage('ERROR', message), ...args);
    }
  },
};
