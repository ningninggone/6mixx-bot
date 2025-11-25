/**
 * Coin Remove Command
 * Admin command to remove coins from user accounts
 */

import { BaseManagementCommand } from '../BaseManagementCommand.js';
import { ManagementHandler } from '../ManagementHandler.js';

const COMMAND_NAME = 'coinremove';
const COMMAND_ALIASES = ['botcoin'];

class CoinRemoveCommand extends BaseManagementCommand {
  constructor() {
    super(
      'REMOVE',
      COMMAND_NAME,
      'Xác nhận',
      'Hủy',
      'remove_confirm',
      'remove_cancel',
      ManagementHandler.removeTimeouts
    );

    this.getCommandSyntax = () => 'Cú pháp: `!coinremove @user <amount>`';
  }
}

const coinRemoveCommand = new CoinRemoveCommand();

export default {
  name: COMMAND_NAME,
  aliases: COMMAND_ALIASES,
  description: 'Bớt coin từ tài khoản người dùng (Admin only)',
  usage: '!coinremove @user <amount>',
  permission: 'ADMINISTRATOR',

  execute: coinRemoveCommand.execute.bind(coinRemoveCommand)
};
