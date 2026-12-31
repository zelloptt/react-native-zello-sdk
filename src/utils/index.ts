import {
  ZelloChannel,
  ZelloChannelConnectionStatus,
  ZelloChannelOptions,
  ZelloChannelType,
  ZelloChannelUser,
  ZelloConsoleSettings,
  ZelloContact,
  ZelloDispatchCall,
  ZelloDispatchCallStatus,
  ZelloDispatchChannel,
  ZelloGroupConversation,
  ZelloHistoryAlertMessage,
  ZelloHistoryImageMessage,
  ZelloHistoryLocationMessage,
  ZelloHistoryMessage,
  ZelloHistoryTextMessage,
  ZelloHistoryVoiceMessage,
  ZelloIncomingEmergency,
  ZelloRecentEntry,
  ZelloTranscription,
  ZelloTranslation,
  ZelloUser,
  ZelloUserStatus,
  ZelloUserSupportedFeatures,
} from '../types';
import { Platform } from 'react-native';

export const isSameContact = (a: ZelloContact, b: ZelloContact): boolean =>
  a.name.toLowerCase() === b.name.toLowerCase() && a.type === b.type;

export const isAndroid = Platform.OS === 'android';
export const isiOS = Platform.OS === 'ios';

export function bridgeContactToSdkContact(
  eventContact: any
): ZelloContact | undefined {
  let contact: ZelloContact | undefined;
  const contactName = eventContact.name;
  if (contactName) {
    if (eventContact.isChannel) {
      const isMuted = eventContact.isMuted;
      const connectionStatus = eventContact.isConnected
        ? ZelloChannelConnectionStatus.Connected
        : eventContact.isConnecting
          ? ZelloChannelConnectionStatus.Connecting
          : ZelloChannelConnectionStatus.Disconnected;
      const usersOnline = eventContact.usersOnline;
      const eventOptions = eventContact.options;
      let options: ZelloChannelOptions | undefined;
      if (eventOptions) {
        options = {
          noDisconnect: eventOptions.noDisconnect,
          hidePowerButton: eventOptions.hidePowerButton,
          listenOnly: eventOptions.listenOnly,
          allowAlertMessages: eventOptions.allowAlerts,
          allowLocationMessages: eventOptions.allowLocations,
          allowTextMessages: eventOptions.allowTextMessages,
          allowEmergencyEndOwn: eventOptions.allowEmergencyEndOwn === true,
          allowEmergencyEndOthers:
            eventOptions.allowEmergencyEndOthers === true,
        };
      }
      if (!options) {
        return undefined;
      }
      const translationsEnabled = eventContact.translationsEnabled === true;
      if (eventContact.isDispatchChannel) {
        let call: ZelloDispatchCall | undefined;
        if (eventContact.currentCall) {
          const statusValue =
            eventContact.currentCall.status.toLowerCase() as ZelloDispatchCallStatus;
          if (Object.values(ZelloDispatchCallStatus).includes(statusValue)) {
            call = new ZelloDispatchCall(
              statusValue,
              eventContact.currentCall.dispatcher
            );
          }
        }
        contact = new ZelloDispatchChannel(
          contactName,
          isMuted,
          connectionStatus,
          usersOnline,
          options,
          call,
          translationsEnabled
        );
      } else if (eventContact.isGroupConversation) {
        contact = new ZelloGroupConversation(
          contactName,
          isMuted,
          connectionStatus,
          usersOnline,
          options,
          eventContact.displayName,
          eventContact.users.map((user: any) =>
            bridgeChannelUserToSdkChannelUser(user)
          ),
          eventContact.onlineUsers.map((user: any) =>
            bridgeChannelUserToSdkChannelUser(user)
          )
        );
      } else {
        contact = new ZelloChannel(
          contactName,
          isMuted,
          connectionStatus,
          usersOnline,
          options,
          bridgeChannelTypeToSdkChannelType(eventContact.channelType),
          translationsEnabled
        );
      }
    } else {
      const statusValue = eventContact.status.toLowerCase() as ZelloUserStatus;
      let userStatus = ZelloUserStatus.Offline;
      if (Object.values(ZelloUserStatus).includes(statusValue)) {
        userStatus = statusValue;
      }
      contact = new ZelloUser(
        contactName,
        eventContact.displayName,
        eventContact.isMuted,
        userStatus,
        eventContact.profilePictureUrl,
        eventContact.profilePictureThumbnailUrl,
        new ZelloUserSupportedFeatures(
          eventContact.supportedFeatures.groupConversations
        )
      );
    }
  }
  return contact;
}

function bridgeChannelTypeToSdkChannelType(channelType: any): ZelloChannelType {
  switch (channelType?.toLowerCase()) {
    case 'dispatch':
      return ZelloChannelType.Dispatch;
    case 'team':
      return ZelloChannelType.Team;
    case 'group_conversation':
      return ZelloChannelType.GroupConversation;
    default:
      return ZelloChannelType.Dynamic;
  }
}

export function bridgeTranscriptionToSdkTranscription(
  transcription: any
): ZelloTranscription | undefined {
  if (!transcription) {
    return undefined;
  }
  const translations = Array.isArray(transcription.translations)
    ? transcription.translations
        .filter((translation: any) => translation?.text != null)
        .map(
          (translation: any) =>
            new ZelloTranslation(translation.text, translation.language)
        )
    : [];
  return new ZelloTranscription(
    transcription.text ?? undefined,
    transcription.language ?? undefined,
    transcription.isTruncated === true,
    transcription.confidence ?? 0,
    translations
  );
}

export function bridgeIncomingEmergencyToSdkIncomingEmergency(
  emergency: any
): ZelloIncomingEmergency | undefined {
  const channel = bridgeContactToSdkContact(emergency.channel) as ZelloChannel;
  const channelUser = bridgeChannelUserToSdkChannelUser(emergency.channelUser);
  if (!channel || !channelUser) {
    return undefined;
  }
  return new ZelloIncomingEmergency(
    channel,
    channelUser,
    emergency.emergencyId,
    parseInt(emergency.startTimestamp, 10),
    parseInt(emergency.endTimestamp, 10)
  );
}

export function bridgeRecentEntryToSdkRecentEntry(
  recent: any
): ZelloRecentEntry | undefined {
  const contact = bridgeContactToSdkContact(recent.contact);
  if (!contact) {
    return undefined;
  }
  return new ZelloRecentEntry(
    contact,
    bridgeChannelUserToSdkChannelUser(recent.channelUser),
    parseInt(recent.timestamp, 10),
    recent.type.toLowerCase(),
    recent.incoming
  );
}

export function bridgeHistoryMessageToSdkHistoryMessage(
  message: any
): ZelloHistoryMessage | undefined {
  const contact = bridgeContactToSdkContact(message.contact);
  if (!contact) {
    return undefined;
  }
  switch (message.type) {
    case 'voice':
      return new ZelloHistoryVoiceMessage(
        contact,
        bridgeChannelUserToSdkChannelUser(message.channelUser),
        parseInt(message.timestamp, 10),
        message.historyId,
        message.incoming,
        message.durationMs,
        bridgeTranscriptionToSdkTranscription(message.transcription)
      );
    case 'image':
      return new ZelloHistoryImageMessage(
        contact,
        bridgeChannelUserToSdkChannelUser(message.channelUser),
        parseInt(message.timestamp, 10),
        message.historyId,
        message.incoming
      );
    case 'location':
      return new ZelloHistoryLocationMessage(
        contact,
        bridgeChannelUserToSdkChannelUser(message.channelUser),
        parseInt(message.timestamp, 10),
        message.historyId,
        message.incoming,
        message.latitude,
        message.longitude,
        message.accuracy,
        message.address
      );
    case 'text':
      return new ZelloHistoryTextMessage(
        contact,
        bridgeChannelUserToSdkChannelUser(message.channelUser),
        parseInt(message.timestamp, 10),
        message.historyId,
        message.incoming,
        message.text
      );
    case 'alert':
      return new ZelloHistoryAlertMessage(
        contact,
        bridgeChannelUserToSdkChannelUser(message.channelUser),
        parseInt(message.timestamp, 10),
        message.historyId,
        message.incoming,
        message.text
      );
    default:
      return undefined;
  }
}

export function bridgeCallToSdkCall(call: any): ZelloDispatchCall | undefined {
  if (!call) {
    return undefined;
  }
  const statusValue = call.status.toLowerCase() as ZelloDispatchCallStatus;
  if (!Object.values(ZelloDispatchCallStatus).includes(statusValue)) {
    return undefined;
  }
  return new ZelloDispatchCall(statusValue, call.dispatcher);
}

export function bridgeConsoleSettingsToSdkConsoleSettings(
  settings: any
): ZelloConsoleSettings | undefined {
  if (!settings) {
    return undefined;
  }
  return {
    allowNonDispatchersToEndCalls: settings.allowNonDispatchersToEndCalls,
    allowImageMessages: settings.allowImageMessages,
    allowLocationMessages: settings.allowLocationMessages,
    allowTextMessages: settings.allowTextMessages,
    allowAlertMessages: settings.allowAlertMessages,
    allowGroupConversations: settings.allowGroupConversations,
  };
}

export function bridgeChannelUserToSdkChannelUser(
  channelUser: any
): ZelloChannelUser | undefined {
  if (!channelUser?.name) {
    return undefined;
  }
  return new ZelloChannelUser(
    channelUser.name,
    channelUser.displayName ?? channelUser.name
  );
}
