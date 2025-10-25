import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readdirSync, statSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load tất cả commands từ thư mục commands
 */
export async function loadCommands(client) {
  console.log('📦 Đang load commands...');

  let commandCount = 0;

  // Đọc tất cả các thư mục con trong commands
  const commandFolders = readdirSync(__dirname).filter((file) => {
    const fullPath = join(__dirname, file);
    return statSync(fullPath).isDirectory();
  });

  for (const folder of commandFolders) {
    const commandFiles = readdirSync(join(__dirname, folder)).filter((file) =>
      file.endsWith('.js')
    );

    for (const file of commandFiles) {
      try {
        const filePath = `file:///${join(__dirname, folder, file).replace(
          /\\/g,
          '/'
        )}`;
        const command = await import(filePath);

        if (command.default && command.default.name) {
          client.commands.set(command.default.name, command.default);
          commandCount++;
          console.log(
            `  ✅ Loaded: ${command.default.name} (${folder}/${file})`
          );
        }
      } catch (error) {
        console.error(`  ❌ Lỗi khi load ${folder}/${file}:`, error.message);
      }
    }
  }

  console.log(`✅ Đã load ${commandCount} commands!`);
}
