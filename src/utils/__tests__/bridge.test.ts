import {
  bridgeHistoryMessageToSdkHistoryMessage,
  bridgeRecentEntryToSdkRecentEntry,
} from '../index';
import {
  ZelloChannelUser,
  ZelloHistoryTextMessage,
  ZelloRecentEntryType,
} from '../../types';

const channel = {
  name: 'dispatch',
  isChannel: true,
  isConnected: true,
  usersOnline: 2,
  options: {},
};

const sender = { name: 'alice', displayName: 'Alice Smith' };

describe('bridgeHistoryMessageToSdkHistoryMessage', () => {
  it('maps the sender of a channel history message', () => {
    const message = bridgeHistoryMessageToSdkHistoryMessage({
      type: 'text',
      contact: channel,
      channelUser: sender,
      timestamp: '1700000000000',
      historyId: 'h1',
      incoming: true,
      text: 'hello',
    });

    expect(message).toBeInstanceOf(ZelloHistoryTextMessage);
    expect(message?.channelUser).toEqual(
      new ZelloChannelUser('alice', 'Alice Smith')
    );
  });

  it('leaves the sender undefined when there is none', () => {
    const message = bridgeHistoryMessageToSdkHistoryMessage({
      type: 'text',
      contact: channel,
      timestamp: '1700000000000',
      historyId: 'h1',
      incoming: false,
      text: 'hello',
    });

    expect(message?.channelUser).toBeUndefined();
  });
});

describe('bridgeRecentEntryToSdkRecentEntry', () => {
  it("maps each entry's own sender", () => {
    const recent = bridgeRecentEntryToSdkRecentEntry({
      contact: channel,
      channelUser: sender,
      type: 'TEXT',
      timestamp: '1700000000000',
      incoming: true,
    });

    expect(recent?.channelUser).toEqual(
      new ZelloChannelUser('alice', 'Alice Smith')
    );
    expect(recent?.type).toBe(ZelloRecentEntryType.Text);
    expect(recent?.timestamp).toBe(1700000000000);
  });

  it('leaves the sender undefined for an outgoing entry', () => {
    const recent = bridgeRecentEntryToSdkRecentEntry({
      contact: channel,
      type: 'VOICE',
      timestamp: '1700000000000',
      incoming: false,
    });

    expect(recent?.channelUser).toBeUndefined();
  });

  it('drops an entry whose contact cannot be mapped', () => {
    expect(
      bridgeRecentEntryToSdkRecentEntry({
        contact: {},
        type: 'TEXT',
        timestamp: '1700000000000',
        incoming: true,
      })
    ).toBeUndefined();
  });
});
