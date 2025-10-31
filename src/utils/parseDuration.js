/**
 * Parse duration string to milliseconds
 * Supports: d (days), h (hours), p/m (minutes), s (seconds)
 * @param {string} durationStr - Duration string (e.g., "1d12h30p", "2h30m", "1d")
 * @returns {number|null} Duration in milliseconds or null if invalid
 */
export function parseDuration(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return null;

  // Regex để parse: d (ngày), h (giờ), p/m (phút), s (giây)
  const regex = /(\d+)(d|h|p|m|s)/gi;
  const matches = durationStr.matchAll(regex);

  let totalMs = 0;
  let hasValidUnit = false;

  for (const match of matches) {
    const value = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();

    if (isNaN(value) || value < 0) continue;

    hasValidUnit = true;

    switch (unit) {
      case 'd': // days
        totalMs += value * 24 * 60 * 60 * 1000;
        break;
      case 'h': // hours
        totalMs += value * 60 * 60 * 1000;
        break;
      case 'p': // phút (Vietnamese)
      case 'm': // minutes (English)
        totalMs += value * 60 * 1000;
        break;
      case 's': // seconds
        totalMs += value * 1000;
        break;
    }
  }

  return hasValidUnit && totalMs > 0 ? totalMs : null;
}

/**
 * Format duration from milliseconds to readable string
 * @param {number} ms - Duration in milliseconds
 * @returns {string} Formatted duration string
 */
export function formatDuration(ms) {
  if (!ms || ms <= 0) return '0 giây';

  const days = Math.floor(ms / (24 * 60 * 60 * 1000));
  const hours = Math.floor((ms % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
  const seconds = Math.floor((ms % (60 * 1000)) / 1000);

  const parts = [];

  if (days > 0) parts.push(`${days} ngày`);
  if (hours > 0) parts.push(`${hours} giờ`);
  if (minutes > 0) parts.push(`${minutes} phút`);
  if (seconds > 0) parts.push(`${seconds} giây`);

  return parts.join(' ') || '0 giây';
}
