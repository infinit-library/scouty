import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../../constants/colors';
import { ConnectionState } from '../../utils/WebSocketManager';

interface ConnectionStatusProps {
  state: ConnectionState;
  reconnectAttempts?: number;
  onReconnectPress?: () => void;
  suppressInitialDisplay?: boolean; // 初期表示を抑制するフラグ
  suppressionDuration?: number; // 抑制期間（ミリ秒）
}

const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ 
  state, 
  reconnectAttempts = 0, 
  onReconnectPress,
  suppressInitialDisplay = false,
  suppressionDuration = 3000 // デフォルト3秒
}) => {
  const [showStatus, setShowStatus] = useState(false);
  const [delayedState, setDelayedState] = useState<ConnectionState>(state);
  const [isInitialMount, setIsInitialMount] = useState(true);
  const [suppressionActive, setSuppressionActive] = useState(suppressInitialDisplay);

  // 初期マウント状態の管理
  useEffect(() => {
    // 2秒後に初期マウント状態を解除
    const initialTimeout = setTimeout(() => {
      setIsInitialMount(false);
    }, 2000);

    return () => clearTimeout(initialTimeout);
  }, []);

  // 抑制期間の管理
  useEffect(() => {
    if (suppressInitialDisplay) {
      setSuppressionActive(true);
      const suppressionTimeout = setTimeout(() => {
        setSuppressionActive(false);
      }, suppressionDuration);

      return () => clearTimeout(suppressionTimeout);
    }
  }, [suppressInitialDisplay, suppressionDuration]);

  // 接続状態変化時の遅延制御
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    // 抑制期間中は表示しない（接続成功は例外）
    if (suppressionActive && state !== ConnectionState.CONNECTED) {
      return;
    }

    if (state === ConnectionState.CONNECTING) {
      // 接続中状態は1200ms後に表示（抑制期間を考慮してさらに遅延）
      const delay = suppressionActive ? 2000 : (isInitialMount ? 1200 : 700);
      timeoutId = setTimeout(() => {
        if (!suppressionActive) {
          setDelayedState(state);
          setShowStatus(true);
        }
      }, delay);
    } else if (state === ConnectionState.RECONNECTING) {
      // 再接続中状態の処理
      const baseDelay = isInitialMount ? 2000 : 1000;
      const delay = suppressionActive ? Math.max(baseDelay, suppressionDuration + 500) : baseDelay;
      
      timeoutId = setTimeout(() => {
        if (state === ConnectionState.RECONNECTING && !suppressionActive) {
          setDelayedState(state);
          setShowStatus(true);
        }
      }, delay);
    } else if (state === ConnectionState.DISCONNECTED) {
      // 切断状態の処理
      const baseDelay = isInitialMount ? 2500 : 1200;
      const delay = suppressionActive ? Math.max(baseDelay, suppressionDuration + 800) : baseDelay;
      
      timeoutId = setTimeout(() => {
        if (state === ConnectionState.DISCONNECTED && !suppressionActive) {
          setDelayedState(state);
          setShowStatus(true);
        }
      }, delay);
    } else if (state === ConnectionState.FAILED) {
      // 失敗状態の処理
      const baseDelay = isInitialMount ? 2500 : 800;
      const delay = suppressionActive ? Math.max(baseDelay, suppressionDuration + 1000) : baseDelay;
      
      timeoutId = setTimeout(() => {
        if (state === ConnectionState.FAILED && !suppressionActive) {
          setDelayedState(state);
          setShowStatus(true);
        }
      }, delay);
    } else if (state === ConnectionState.CONNECTED) {
      // 接続完了時は即座に非表示（抑制期間も解除）
      setShowStatus(false);
      if (suppressionActive) {
        setSuppressionActive(false);
      }
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [state, isInitialMount, suppressionActive, suppressionDuration]);

  const getStatusInfo = () => {
    switch (delayedState) {
      case ConnectionState.CONNECTING:
        return {
          message: '接続中...',
          backgroundColor: colors.primary,
          textColor: '#fff',
          showReconnect: false
        };
      case ConnectionState.RECONNECTING:
        return {
          message: `再接続中... (${reconnectAttempts}回目)`,
          backgroundColor: '#ff9800',
          textColor: '#fff',
          showReconnect: false
        };
      case ConnectionState.DISCONNECTED:
        return {
          message: 'オフライン',
          backgroundColor: '#757575',
          textColor: '#fff',
          showReconnect: true
        };
      case ConnectionState.FAILED:
        return {
          message: '接続に失敗しました',
          backgroundColor: '#f44336',
          textColor: '#fff',
          showReconnect: true
        };
      default:
        return null;
    }
  };

  const statusInfo = getStatusInfo();

  // 表示条件: showStatusがtrueで、statusInfoが存在し、抑制期間中でない場合
  if (!showStatus || !statusInfo || suppressionActive) {
    return null;
  }

  return (
    <View style={[styles.container, { backgroundColor: statusInfo.backgroundColor }]}>
      <Text style={[styles.message, { color: statusInfo.textColor }]}>
        {statusInfo.message}
      </Text>
      {statusInfo.showReconnect && onReconnectPress && (
        <TouchableOpacity 
          style={styles.reconnectButton} 
          onPress={onReconnectPress}
        >
          <Text style={styles.reconnectText}>再接続</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 40,
  },
  message: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  reconnectButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  reconnectText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default ConnectionStatus; 