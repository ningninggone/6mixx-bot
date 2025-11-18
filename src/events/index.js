import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readdirSync } from 'fs';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load tất cả events
 */
export async function loadEvents(client) {
  logger.info('Đang tải sự kiện...', {
    module: 'EventsLoader',
    function: 'loadEvents'
  });

  let eventCount = 0;

  const eventFiles = readdirSync(__dirname).filter(
    file => file.endsWith('.js') && file !== 'index.js'
  );

  for (const file of eventFiles) {
    try {
      const filePath = `file:///${join(__dirname, file).replace(/\\/g, '/')}`;
      const event = await import(filePath);

      if (event.default && event.default.name) {
        client.on(event.default.name, (...args) => event.default.execute(...args, client));

        eventCount++;
        logger.info(`Đã tải sự kiện: ${event.default.name}`, {
          module: 'EventsLoader',
          function: 'loadEvents',
          eventName: event.default.name
        });
      }
    } catch (error) {
      logger.error(`Lỗi khi tải sự kiện ${file}`, error, {
        module: 'EventsLoader',
        function: 'loadEvents',
        fileName: file
      });
    }
  }

  logger.info(`Đã tải ${eventCount} sự kiện!`, {
    module: 'EventsLoader',
    function: 'loadEvents'
  });
}
