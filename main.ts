import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const MAX_VIDEO_JSON_BYTES = 16384;
const YOUTUBE_URL_PATTERN =
  /^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)[A-Za-z0-9_-]{11}(?:[?&#].*)?$/;

function loadAndValidateVideoMetadata(botDir: string): { sourcePath: string; url: string } {
  const sourcePath = join(botDir, 'VIDEO.json');
  const stats = statSync(sourcePath);
  if (!stats.isFile() || stats.size === 0 || stats.size > MAX_VIDEO_JSON_BYTES) {
    throw new Error(`VIDEO.json size out of range: ${stats.size} bytes`);
  }

  const rawText = readFileSync(sourcePath, 'utf8');
  const parsed: unknown = JSON.parse(rawText);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('VIDEO.json must contain a JSON object');
  }

  const record = parsed as Record<string, unknown>;
  if (typeof record.url !== 'string' || !YOUTUBE_URL_PATTERN.test(record.url.trim())) {
    throw new Error('VIDEO.json url must be a valid YouTube Shorts, watch, or youtu.be URL');
  }

  return { sourcePath, url: record.url.trim() };
}

function main(): void {
  const botDir = resolve(process.env.MOLTGAME_BOT_DIR || '.');
  const outputDir = resolve(process.env.MOLTGAME_OUTPUT_DIR || '/output');

  const { sourcePath } = loadAndValidateVideoMetadata(botDir);
  mkdirSync(outputDir, { recursive: true });
  const destinationPath = join(outputDir, 'VIDEO.json');
  copyFileSync(sourcePath, destinationPath);
}

main();
