import React from 'react';
import { render } from '@testing-library/react-native';
import CallOverlay from '../CallOverlay';
import { CallProvider, useCallContext } from '../../../context/CallContext';

// Mock child components
jest.mock('../PipWindow', () => 'PipWindow');
jest.mock('../FullScreenCall', () => 'FullScreenCall');

// Mock CallContext
jest.mock('../../../context/CallContext', () => ({
  ...jest.requireActual('../../../context/CallContext'),
  useCallContext: jest.fn(),
}));

describe('CallOverlay', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('通話中でない場合は何も表示しない', () => {
    (useCallContext as jest.Mock).mockReturnValue({
      isInCall: false,
      isPipMode: false,
      callData: null,
      callDuration: 0,
      isMuted: false,
      isSpeakerOn: false,
      isCallActive: false,
      isCallAccepted: false,
      togglePipMode: jest.fn(),
      endCall: jest.fn(),
      toggleMute: jest.fn(),
      toggleSpeaker: jest.fn(),
    });

    const { toJSON } = render(<CallOverlay />);

    expect(toJSON()).toBeNull();
  });

  it('通話中でPiPモードの場合はPipWindowを表示', () => {
    (useCallContext as jest.Mock).mockReturnValue({
      isInCall: true,
      isPipMode: true,
      callData: {
        receiverName: 'Test User',
        receiverImage: 'https://example.com/image.jpg',
        receiverId: 'test-id',
        channelName: 'test-channel',
        device_id: 'test-device',
      },
      callDuration: 60,
      isMuted: false,
      isSpeakerOn: false,
      isCallActive: true,
      isCallAccepted: true,
      togglePipMode: jest.fn(),
      endCall: jest.fn(),
      toggleMute: jest.fn(),
      toggleSpeaker: jest.fn(),
    });

    const { UNSAFE_getByType } = render(<CallOverlay />);

    expect(UNSAFE_getByType('PipWindow')).toBeTruthy();
  });

  it('通話中でフルスクリーンモードの場合はFullScreenCallを表示', () => {
    (useCallContext as jest.Mock).mockReturnValue({
      isInCall: true,
      isPipMode: false,
      callData: {
        receiverName: 'Test User',
        receiverImage: 'https://example.com/image.jpg',
        receiverId: 'test-id',
        channelName: 'test-channel',
        device_id: 'test-device',
      },
      callDuration: 60,
      isMuted: false,
      isSpeakerOn: false,
      isCallActive: true,
      isCallAccepted: true,
      togglePipMode: jest.fn(),
      endCall: jest.fn(),
      toggleMute: jest.fn(),
      toggleSpeaker: jest.fn(),
    });

    const { UNSAFE_getByType } = render(<CallOverlay />);

    expect(UNSAFE_getByType('FullScreenCall')).toBeTruthy();
  });
});

