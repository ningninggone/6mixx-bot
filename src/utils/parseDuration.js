/**
 * Parse duration string thành milliseconds
 * @param {string} durationStr - String dạng "12h12p2s", "12p2s", "2s", etc.
 * @returns {number} Duration in milliseconds, hoặc null nếu invalid
 */
export function parseDuration(durationStr) {
  const regex = /(\d+)([hpms])/gi;
  let totalMs = 0;
  let match;

  while ((match = regex.exec(durationStr)) !== null) {
    const value = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();

    switch (unit) {
      case 'h': // giờ
        totalMs += value * 60 * 60 * 1000;
        break;
      case 'p': // phút (phút trong tiếng Việt)
        totalMs += value * 60 * 1000;
        break;
      case 'm': // phút (minute)
        totalMs += value * 60 * 1000;
        break;
      case 's': // giây
        totalMs += value * 1000;
        break;
      default:
        return null; // Invalid unit
    }
  }

  // Nếu không có match nào, invalid format
  if (totalMs === 0) return null;

  return totalMs;
}

/**
 * Format milliseconds thành readable string
 * @param {number} ms - Milliseconds
 * @returns {string} Readable duration string
 */
export function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  const remainingMinutes = minutes % 60;
  const remainingSeconds = seconds % 60;

  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (remainingMinutes > 0) parts.push(`${remainingMinutes}p`);
  if (remainingSeconds > 0) parts.push(`${remainingSeconds}s`);

  return parts.join('') || '0s';
}
