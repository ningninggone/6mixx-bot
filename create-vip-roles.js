/**
 * Script để tạo 31 VIP roles (VIP 0 đến VIP 30)
 * Roles sẽ được đặt nằm trên role có ID: 1397497664274305025
 */

import { Client, GatewayIntentBits } from 'discord.js';
import dotenv from 'dotenv';
dotenv.config();

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers]
});

const REFERENCE_ROLE_ID = '1397497664274305025';

client.once('ready', async () => {
  console.log(`Bot đã sẵn sàng! Logged in as ${client.user.tag}`);

  try {
    // Lấy guild (server) đầu tiên
    const guild = client.guilds.cache.first();
    if (!guild) {
      console.error('Bot không có trong guild nào!');
      return;
    }

    console.log(`Đang làm việc với guild: ${guild.name} (${guild.id})`);

    // Lấy role tham chiếu
    const referenceRole = guild.roles.cache.get(REFERENCE_ROLE_ID);
    if (!referenceRole) {
      console.error(`Không tìm thấy role tham chiếu với ID: ${REFERENCE_ROLE_ID}`);
      return;
    }

    console.log(`Role tham chiếu: ${referenceRole.name} (position: ${referenceRole.position})`);

    // Tạo VIP roles từ 0 đến 30
    console.log('Bắt đầu tạo VIP roles...');

    for (let i = 30; i >= 0; i--) {
      // Tạo từ cao xuống thấp để position đúng
      const roleName = `VIP ${i}`;
      const rolePosition = referenceRole.position + (i + 1); // VIP 30 cao nhất, VIP 0 thấp nhất

      try {
        // Kiểm tra xem role đã tồn tại chưa
        const existingRole = guild.roles.cache.find(role => role.name === roleName);

        if (existingRole) {
          console.log(
            `⚠️  Role ${roleName} đã tồn tại (ID: ${existingRole.id}, position: ${existingRole.position})`
          );

          // Cập nhật position nếu cần
          if (existingRole.position !== rolePosition) {
            await existingRole.setPosition(rolePosition);
            console.log(`✅ Đã cập nhật position của ${roleName} thành ${rolePosition}`);
          }
        } else {
          // Tạo role mới
          const newRole = await guild.roles.create({
            name: roleName,
            color: '#FFD700', // Gold color
            hoist: false, // Không tách biệt
            mentionable: false, // Không thể mention
            reason: 'VIP system role creation'
          });

          // Đặt position
          await newRole.setPosition(rolePosition);

          console.log(`✅ Đã tạo role ${roleName} (ID: ${newRole.id}, position: ${rolePosition})`);
        }

        // Delay nhỏ để tránh rate limit
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`❌ Lỗi khi tạo/cập nhật role ${roleName}:`, error.message);
      }
    }

    console.log('\n🎉 Hoàn thành! Đã kiểm tra/tạo 31 VIP roles.');
    console.log(
      'VIP roles được đặt nằm trên role tham chiếu với positions từ',
      referenceRole.position + 1,
      'đến',
      referenceRole.position + 31
    );

    // Hiển thị danh sách roles đã tạo
    console.log('\n📋 Danh sách VIP roles:');
    for (let i = 0; i <= 30; i++) {
      const role = guild.roles.cache.find(r => r.name === `VIP ${i}`);
      if (role) {
        console.log(`VIP ${i}: ${role.id} (position: ${role.position})`);
      }
    }
  } catch (error) {
    console.error('❌ Lỗi:', error);
  } finally {
    // Đóng connection
    client.destroy();
    process.exit(0);
  }
});

// Login bot
client.login(process.env.DISCORD_TOKEN).catch(error => {
  console.error('❌ Lỗi login:', error);
  process.exit(1);
});
