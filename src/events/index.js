import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readdirSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load tất cả events
 */
export async function loadEvents(client) {
  console.log('📦 Đang load events...');

  let eventCount = 0;

  const eventFiles = readdirSync(__dirname).filter(
    (file) => file.endsWith('.js') && file !== 'index.js'
  );

  for (const file of eventFiles) {
    try {
      const filePath = `file:///${join(__dirname, file).replace(/\\/g, '/')}`;
      const event = await import(filePath);

      if (event.default && event.default.name) {
        client.on(event.default.name, (...args) =>
          event.default.execute(...args, client)
        );

        eventCount++;
        console.log(`  ✅ Loaded event: ${event.default.name}`);
      }
    } catch (error) {
      console.error(`  ❌ Lỗi khi load event ${file}:`, error.message);
    }
  }

  console.log(`✅ Đã load ${eventCount} events!`);
}
