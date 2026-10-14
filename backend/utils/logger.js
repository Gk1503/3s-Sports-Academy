const levels = { debug: 10, info: 20, warn: 30, error: 40 };
const threshold = levels[process.env.LOG_LEVEL] ?? levels.info;
const isProd = process.env.NODE_ENV === 'production';
const silent = process.env.NODE_ENV === 'test';

function log(level, message, meta) {
  if (silent || levels[level] < threshold) return;
  if (isProd) {
    // Structured JSON logs are easier to search in hosting log viewers.
    const line = JSON.stringify({ level, time: new Date().toISOString(), message, ...(meta && { meta }) });
    (level === 'error' ? console.error : console.log)(line);
  } else {
    (level === 'error' ? console.error : console.log)(`[${level}] ${message}`, meta ?? '');
  }
}

export const logger = {
  debug: (m, meta) => log('debug', m, meta),
  info: (m, meta) => log('info', m, meta),
  warn: (m, meta) => log('warn', m, meta),
  error: (m, meta) => log('error', m, meta),
};
