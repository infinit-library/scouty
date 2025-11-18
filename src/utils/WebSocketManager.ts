import { io, Socket } from 'socket.io-client';

export enum ConnectionState {
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  DISCONNECTED = 'disconnected',
  FAILED = 'failed'
}

export interface WebSocketManagerEvents {
  onStateChange: (state: ConnectionState) => void;
  onConnect: (socket: Socket) => void;
  onDisconnect: (reason: string) => void;
  onError: (error: Error) => void;
}

class ExponentialBackoff {
  private attempt = 0;
  private readonly baseDelay = 1000;
  private readonly maxDelay = 60000;
  private readonly maxAttempts = 8;

  getNextDelay(): number {
    if (this.attempt >= this.maxAttempts) {
      throw new Error('Maximum reconnection attempts exceeded');
    }

    const delay = Math.min(
      this.baseDelay * Math.pow(2, this.attempt),
      this.maxDelay
    );

    // ジッター（ランダム要素）を追加して同時接続を防ぐ
    const jitter = Math.random() * 0.5 * delay;
    
    this.attempt++;
    return delay + jitter;
  }

  reset() {
    this.attempt = 0;
  }

  get currentAttempt() {
    return this.attempt;
  }

  get hasExceededMaxAttempts() {
    return this.attempt >= this.maxAttempts;
  }
}

export class WebSocketManager {
  private static instance: WebSocketManager | null = null;
  private socket: Socket | null = null;
  private backoff: ExponentialBackoff;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private pongTimeout: NodeJS.Timeout | null = null;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private isDestroyed = false;
  private currentState: ConnectionState = ConnectionState.DISCONNECTED;
  private missedPongCount = 0;
  private readonly maxMissedPongs = 3;
  private readonly heartbeatInterval_ms = 45000;
  private readonly pongTimeout_ms = 8000;
  private isConnecting = false;
  private lastConnectAttempt = 0;
  
  // 複数のコンポーネントからのイベントリスナーを管理
  private eventListeners: Map<string, WebSocketManagerEvents> = new Map();
  private socketUrl: string = '';
  private token: string = '';

  private constructor() {
    this.backoff = new ExponentialBackoff();
    console.log('🔧 WebSocketManager singleton created');
  }

  // シングルトンインスタンス取得
  public static getInstance(): WebSocketManager {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager();
    }
    return WebSocketManager.instance;
  }

  // イベントリスナー登録
  public addEventListeners(listenerId: string, events: WebSocketManagerEvents): void {
    console.log(`📡 Adding event listeners for: ${listenerId}`);
    this.eventListeners.set(listenerId, events);
  }

  // イベントリスナー削除
  public removeEventListeners(listenerId: string): void {
    console.log(`📡 Removing event listeners for: ${listenerId}`);
    this.eventListeners.delete(listenerId);
  }

  // 設定更新
  public updateConfig(socketUrl: string, token: string): void {
    this.socketUrl = socketUrl;
    this.token = token;
  }

  async connect(): Promise<Socket> {
    if (this.isDestroyed) {
      throw new Error('WebSocketManager has been destroyed');
    }

    if (!this.socketUrl || !this.token) {
      throw new Error('Socket URL and token must be configured before connecting');
    }

    // 既に接続済みの場合は既存の接続を返す
    if (this.socket?.connected && this.currentState === ConnectionState.CONNECTED) {
      console.log('✅ Using existing WebSocket connection');
      return this.socket;
    }

    // 重複接続を防ぐ
    if (this.isConnecting) {
      console.log('⏳ Connection already in progress, waiting...');
      // 接続完了まで待機
      return new Promise((resolve, reject) => {
        const checkConnection = () => {
          if (this.socket?.connected && this.currentState === ConnectionState.CONNECTED) {
            resolve(this.socket);
          } else if (!this.isConnecting) {
            reject(new Error('Connection failed'));
          } else {
            setTimeout(checkConnection, 100);
          }
        };
        checkConnection();
      });
    }

    // 最後の接続試行から1秒以内の場合は拒否
    const now = Date.now();
    if (now - this.lastConnectAttempt < 1000) {
      throw new Error('Connection attempt too frequent');
    }

    this.isConnecting = true;
    this.lastConnectAttempt = now;
    this.setState(ConnectionState.CONNECTING);

    console.log('🔌 Creating new WebSocket connection...');

    return new Promise((resolve, reject) => {
      // 既存の接続を切断
      if (this.socket) {
        this.socket.disconnect();
        this.socket = null;
      }

      // タイムアウトを設定
      const connectTimeout = setTimeout(() => {
        this.isConnecting = false;
        reject(new Error('Connection timeout'));
      }, 20000);

      try {
        this.socket = io(this.socketUrl, {
          extraHeaders: { Authorization: this.token },
          transports: ['websocket'],
          reconnection: false, // 手動で制御
          timeout: 20000,
          forceNew: true,
          autoConnect: true
        });

        this.setupEventHandlers(resolve, reject, connectTimeout);
      } catch (error) {
        this.isConnecting = false;
        clearTimeout(connectTimeout);
        reject(error);
      }
    });
  }

  private setupEventHandlers(
    resolve: (socket: Socket) => void,
    reject: (error: Error) => void,
    connectTimeout: NodeJS.Timeout
  ) {
    if (!this.socket) return;

    // 接続成功
    this.socket.on('connect', () => {
      clearTimeout(connectTimeout);
      this.isConnecting = false;
      console.log('✅ WebSocket connected successfully');
      this.backoff.reset();
      this.missedPongCount = 0;
      this.setState(ConnectionState.CONNECTED);
      this.startHeartbeat();
      
      // 全てのリスナーに通知
      this.eventListeners.forEach((events) => {
        events.onConnect(this.socket!);
      });
      
      resolve(this.socket!);
    });

    // 接続エラー
    this.socket.on('connect_error', (error) => {
      clearTimeout(connectTimeout);
      this.isConnecting = false;
      console.error('❌ WebSocket connection error:', error);
      
      // 全てのリスナーに通知
      this.eventListeners.forEach((events) => {
        events.onError(error);
      });
      
      this.scheduleReconnect();
      reject(error);
    });

    // 切断
    this.socket.on('disconnect', (reason) => {
      this.isConnecting = false;
      console.log('🔌 WebSocket disconnected:', reason);
      this.stopHeartbeat();
      this.setState(ConnectionState.DISCONNECTED);
      
      // 全てのリスナーに通知
      this.eventListeners.forEach((events) => {
        events.onDisconnect(reason);
      });
      
      // サーバーからの切断または異常切断の場合は再接続
      if (reason === 'io server disconnect' || 
          reason === 'transport close' || 
          reason === 'transport error') {
        this.scheduleReconnect();
      }
    });

    // ハートビート応答
    this.socket.on('pong', () => {
      console.log('💓 Heartbeat pong received');
      this.missedPongCount = 0;
      this.clearPongTimeout();
    });

    // エラーハンドリング
    this.socket.on('error', (error) => {
      console.error('🚨 Socket error:', error);
      this.eventListeners.forEach((events) => {
        events.onError(error);
      });
    });
  }

  // 指数バックオフによる再接続スケジュール
  private scheduleReconnect() {
    if (this.isDestroyed || this.currentState === ConnectionState.RECONNECTING || this.isConnecting) {
      return;
    }

    if (this.backoff.hasExceededMaxAttempts) {
      console.error('❌ Maximum reconnection attempts exceeded');
      this.setState(ConnectionState.FAILED);
      const error = new Error('Maximum reconnection attempts exceeded');
      this.eventListeners.forEach((events) => {
        events.onError(error);
      });
      return;
    }

    this.setState(ConnectionState.RECONNECTING);

    try {
      const delay = this.backoff.getNextDelay();
      console.log(`🔄 Scheduling reconnect in ${Math.round(delay)}ms (attempt ${this.backoff.currentAttempt})`);

      this.reconnectTimeout = setTimeout(() => {
        if (!this.isDestroyed && 
            !this.isConnecting &&
            (this.currentState === ConnectionState.RECONNECTING || 
             this.currentState === ConnectionState.DISCONNECTED)) {
          console.log('🔄 Attempting reconnection...');
          this.connect().catch((error) => {
            console.error('❌ Reconnection failed:', error);
          });
        }
      }, delay);
    } catch (error) {
      console.error('❌ Failed to schedule reconnect:', error);
      this.setState(ConnectionState.FAILED);
      this.eventListeners.forEach((events) => {
        events.onError(error as Error);
      });
    }
  }

  // ハートビート開始
  private startHeartbeat() {
    this.stopHeartbeat();

    console.log('💓 Starting heartbeat');
    this.heartbeatInterval = setInterval(() => {
      if (this.socket && this.socket.connected && !this.isDestroyed) {
        console.log('💓 Sending heartbeat ping');
        this.socket.emit('ping');
        
        // pongの応答をタイムアウトで監視
        this.pongTimeout = setTimeout(() => {
          this.missedPongCount++;
          console.warn(`⚠️ Heartbeat pong timeout (${this.missedPongCount}/${this.maxMissedPongs})`);
          
          if (this.missedPongCount >= this.maxMissedPongs) {
            console.error('💔 Too many missed pongs - connection appears dead');
            this.socket?.disconnect();
          }
        }, this.pongTimeout_ms);
      }
    }, this.heartbeatInterval_ms);
  }

  // ハートビート停止
  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
      console.log('💓 Heartbeat stopped');
    }
    this.clearPongTimeout();
  }

  private clearPongTimeout() {
    if (this.pongTimeout) {
      clearTimeout(this.pongTimeout);
      this.pongTimeout = null;
    }
  }

  private setState(newState: ConnectionState) {
    if (this.currentState !== newState) {
      console.log(`🔄 Connection state: ${this.currentState} → ${newState}`);
      this.currentState = newState;
      
      // 全てのリスナーに状態変更を通知
      this.eventListeners.forEach((events) => {
        events.onStateChange(newState);
      });
    }
  }

  // 手動再接続
  public reconnect() {
    if (this.isDestroyed) return;
    
    console.log('🔄 Manual reconnection requested');
    this.backoff.reset();
    this.clearReconnectTimeout();
    this.connect().catch((error) => {
      console.error('❌ Manual reconnection failed:', error);
    });
  }

  // 接続状態取得
  public getState(): ConnectionState {
    return this.currentState;
  }

  public isConnected(): boolean {
    return !!(this.socket?.connected && this.currentState === ConnectionState.CONNECTED);
  }

  public getSocket(): Socket | null {
    return this.socket;
  }

  // 再接続試行回数取得
  public getReconnectAttempts(): number {
    return this.backoff.currentAttempt;
  }

  private clearReconnectTimeout() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
  }

  // 接続終了（完全にインスタンスを破棄）
  public destroy() {
    console.log('🗑️ Destroying WebSocketManager singleton');
    this.isDestroyed = true;
    this.stopHeartbeat();
    this.clearReconnectTimeout();
    
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.eventListeners.clear();
    this.setState(ConnectionState.DISCONNECTED);
    WebSocketManager.instance = null;
  }

  // 切断（インスタンスは保持）
  public disconnect() {
    console.log('🔌 Disconnecting WebSocket (keeping instance)');
    this.stopHeartbeat();
    this.clearReconnectTimeout();
    
    if (this.socket) {
      this.socket.disconnect();
    }
    
    this.setState(ConnectionState.DISCONNECTED);
  }
}

// シングルトンインスタンスを取得するヘルパー関数
export const getWebSocketManager = (): WebSocketManager => {
  return WebSocketManager.getInstance();
};

export default WebSocketManager; 