import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { CallProvider, useCallContext } from '../CallContext';

// Mock dependencies
jest.mock('react-native-agora', () => ({
  createAgoraRtcEngine: jest.fn(() => ({
    initialize: jest.fn(),
    setChannelProfile: jest.fn(),
    setClientRole: jest.fn(),
    enableAudio: jest.fn(() => 0),
    setEnableSpeakerphone: jest.fn(),
    setDefaultAudioRouteToSpeakerphone: jest.fn(),
    setAudioProfile: jest.fn(),
    setParameters: jest.fn(),
    enableAudioVolumeIndication: jest.fn(() => 0),
    registerEventHandler: jest.fn(),
    joinChannel: jest.fn(() => 0),
    leaveChannel: jest.fn(),
    release: jest.fn(),
    muteLocalAudioStream: jest.fn(),
  })),
  ChannelProfileType: { ChannelProfileLiveBroadcasting: 1 },
  ClientRoleType: { ClientRoleBroadcaster: 1 },
  AudioProfileType: { AudioProfileDefault: 0 },
  AudioScenarioType: { AudioScenarioDefault: 0 },
}));

jest.mock('socket.io-client', () => ({
  io: jest.fn(() => ({
    on: jest.fn(),
    emit: jest.fn(),
    disconnect: jest.fn(),
  })),
}));

jest.mock('react-native-sound', () => {
  return jest.fn().mockImplementation(() => ({
    setNumberOfLoops: jest.fn(),
    setVolume: jest.fn(),
    play: jest.fn((callback) => callback?.(true)),
    stop: jest.fn((callback) => callback?.()),
    release: jest.fn(),
  }));
});

jest.mock('../../redux/slices/userSlice', () => ({
  getToken: jest.fn(() => Promise.resolve('mock-token')),
}));

jest.mock('../../../config', () => ({
  HOSTNAME: 'http://localhost:3000/',
  SOCKET_HOSTNAME: 'http://localhost:3000',
}));

jest.mock('axios', () => ({
  post: jest.fn(() =>
    Promise.resolve({
      data: { token: 'mock-agora-token' },
    })
  ),
}));

describe('CallContext', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <CallProvider>{children}</CallProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('初期状態が正しく設定される', () => {
    const { result } = renderHook(() => useCallContext(), { wrapper });

    expect(result.current.isInCall).toBe(false);
    expect(result.current.isPipMode).toBe(false);
    expect(result.current.callData).toBe(null);
    expect(result.current.callDuration).toBe(0);
    expect(result.current.isMuted).toBe(false);
    expect(result.current.isSpeakerOn).toBe(false);
  });

  it('通話を開始できる', async () => {
    const { result } = renderHook(() => useCallContext(), { wrapper });

    const callData = {
      receiverId: 'test-receiver-id',
      receiverName: 'Test User',
      receiverImage: 'https://example.com/image.jpg',
      channelName: 'test-channel',
      device_id: 'test-device-id',
      isIncoming: false,
    };

    await act(async () => {
      await result.current.startCall(callData, 'test-user-id');
    });

    expect(result.current.isInCall).toBe(true);
    expect(result.current.callData).toEqual(callData);
  });

  it('PiPモードを切り替えられる', () => {
    const { result } = renderHook(() => useCallContext(), { wrapper });

    act(() => {
      result.current.togglePipMode();
    });

    expect(result.current.isPipMode).toBe(true);

    act(() => {
      result.current.togglePipMode();
    });

    expect(result.current.isPipMode).toBe(false);
  });

  it('ミュートを切り替えられる', () => {
    const { result } = renderHook(() => useCallContext(), { wrapper });

    act(() => {
      result.current.toggleMute();
    });

    expect(result.current.isMuted).toBe(true);

    act(() => {
      result.current.toggleMute();
    });

    expect(result.current.isMuted).toBe(false);
  });

  it('スピーカーを切り替えられる', () => {
    const { result } = renderHook(() => useCallContext(), { wrapper });

    act(() => {
      result.current.toggleSpeaker();
    });

    expect(result.current.isSpeakerOn).toBe(true);

    act(() => {
      result.current.toggleSpeaker();
    });

    expect(result.current.isSpeakerOn).toBe(false);
  });

  it('通話を終了できる', async () => {
    const { result } = renderHook(() => useCallContext(), { wrapper });

    const callData = {
      receiverId: 'test-receiver-id',
      receiverName: 'Test User',
      receiverImage: 'https://example.com/image.jpg',
      channelName: 'test-channel',
      device_id: 'test-device-id',
      isIncoming: false,
    };

    await act(async () => {
      await result.current.startCall(callData, 'test-user-id');
    });

    expect(result.current.isInCall).toBe(true);

    await act(async () => {
      await result.current.endCall();
    });

    expect(result.current.isInCall).toBe(false);
    expect(result.current.callData).toBe(null);
    expect(result.current.callDuration).toBe(0);
  });
});

