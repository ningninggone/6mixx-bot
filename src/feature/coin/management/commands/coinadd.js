/**
 * Coin Add Command
 * Admin command to add coins to user accounts
 */

import { BaseManagementCommand } from '../BaseManagementCommand.js';
import { ManagementHandler } from '../ManagementHandler.js';

const COMMAND_NAME = 'coinadd';
const COMMAND_ALIASES = ['themcoin'];

class CoinAddCommand extends BaseManagementCommand {
  constructor() {
    super(
      'ADD',
      COMMAND_NAME,
      'Xác nhận',
      'Hủy',
      'add_confirm',
      'add_cancel',
      ManagementHandler.addTimeouts
    );

    this.getCommandSyntax = () => 'Cú pháp: `!coinadd @user <amount>`';
  }
}

const coinAddCommand = new CoinAddCommand();

export default {
  name: COMMAND_NAME,
  aliases: COMMAND_ALIASES,
  description: 'Thêm coin vào tài khoản người dùng (Admin only)',
  usage: '!coinadd @user <amount>',
  permission: 'ADMINISTRATOR',

  execute: coinAddCommand.execute.bind(coinAddCommand)
};
