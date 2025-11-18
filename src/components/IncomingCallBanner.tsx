import React from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Image, ImageSourcePropType, Animated } from 'react-native';
import Sound from 'react-native-sound';
import { colors } from '../constants/colors';
import { images } from '../constants/images';
import { processProfileImageUrl } from '../utils/cleanImageUrl';

interface IncomingCallBannerProps {
    callerName: string;
    callerImage: string;
    onAccept: () => void;
    onReject: () => void;
    visible: boolean;
}

const IncomingCallBanner = ({ callerName, callerImage, onAccept, onReject, visible }: IncomingCallBannerProps) => {
    const slideAnim = React.useRef(new Animated.Value(-100)).current;
    const ringtoneSound = React.useRef<Sound | null>(null);
    const [isRingtoneLoaded, setIsRingtoneLoaded] = React.useState(false);
    
    // プロフィール画像URLの処理
    const profileImageUrl = processProfileImageUrl(callerImage, 'IncomingCallBanner');

    // 着信音の初期化
    React.useEffect(() => {
        // 音声カテゴリの設定（iOSの音声再生を改善）
        try {
            Sound.setCategory('Playback', true); // mixWithOthers を true に設定
            console.log('Audio category set to Playback');
        } catch (error) {
            console.log('Failed to set audio category:', error);
        }
        
        // 着信音ファイルの読み込み（CallKeepServiceと同じ方法）
        ringtoneSound.current = new Sound('ringtone.mp3', Sound.MAIN_BUNDLE, (error) => {
            if (error) {
                console.log('Failed to load ringtone in IncomingCallBanner:', error);
                console.log('Error details:', JSON.stringify(error));
                setIsRingtoneLoaded(false);
                return;
            }
            console.log('Ringtone loaded successfully in IncomingCallBanner');
            // ループ再生を有効にする
            ringtoneSound.current?.setNumberOfLoops(-1);
            
            // 音量を確認・設定
            const volume = ringtoneSound.current?.getVolume();
            console.log('Current ringtone volume:', volume);
            ringtoneSound.current?.setVolume(1.0); // 最大音量に設定
            
            setIsRingtoneLoaded(true);
        });

        // クリーンアップ
        return () => {
            if (ringtoneSound.current) {
                ringtoneSound.current.stop(() => {
                    ringtoneSound.current?.release();
                });
            }
        };
    }, []);

    // 着信音の再生/停止制御
    React.useEffect(() => {
        if (visible) {
            // バナー表示時にアニメーションを開始
            Animated.spring(slideAnim, {
                toValue: 0,
                useNativeDriver: true,
                tension: 100,
                friction: 8,
            }).start();

            // 着信音の再生開始（読み込み完了後）
            if (isRingtoneLoaded && ringtoneSound.current) {
                console.log('Starting ringtone playback...');
                ringtoneSound.current.play((success) => {
                    if (success) {
                        console.log('✅ Ringtone started playing successfully');
                    } else {
                        console.log('❌ Ringtone playback failed');
                        // 再試行
                        setTimeout(() => {
                            if (ringtoneSound.current && visible) {
                                console.log('Retrying ringtone playback...');
                                ringtoneSound.current.play((retrySuccess) => {
                                    console.log('Retry result:', retrySuccess ? 'Success' : 'Failed');
                                });
                            }
                        }, 500);
                    }
                });
            } else {
                console.log('Ringtone not ready yet. isLoaded:', isRingtoneLoaded, 'soundRef:', !!ringtoneSound.current);
            }
        } else {
            // バナー非表示時にアニメーションと着信音を停止
            Animated.timing(slideAnim, {
                toValue: -100,
                duration: 300,
                useNativeDriver: true,
            }).start();

            // 着信音の停止
            if (ringtoneSound.current) {
                ringtoneSound.current.stop(() => {
                    console.log('🔇 Ringtone stopped');
                });
            }
        }
    }, [visible, slideAnim, isRingtoneLoaded]);

    // ボタンを押した時に着信音を停止
    const handleAccept = () => {
        if (ringtoneSound.current) {
            ringtoneSound.current.stop();
        }
        onAccept();
    };

    const handleReject = () => {
        if (ringtoneSound.current) {
            ringtoneSound.current.stop();
        }
        onReject();
    };

    if (!visible) return null;

    return (
        <Animated.View 
            style={[
                styles.container,
                {
                    transform: [{ translateY: slideAnim }]
                }
            ]}
        >
            <View style={styles.content}>
                <View style={styles.leftSection}>
                    <Image
                        source={profileImageUrl ? {uri: profileImageUrl} : images.person as ImageSourcePropType}
                        style={styles.avatar}
                    />
                    <View style={styles.textContainer}>
                        <Text style={styles.nameText}>{callerName}</Text>
                        <Text style={styles.subText}>着信中...</Text>
                    </View>
                </View>
                
                <View style={styles.buttonsContainer}>
                    <TouchableOpacity
                        onPress={handleReject}
                        style={[styles.actionButton, styles.rejectButton]}
                        activeOpacity={0.8}
                    >
                        <Image 
                            source={images.phone as ImageSourcePropType} 
                            style={[styles.buttonIcon, styles.rejectIcon]} 
                        />
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                        onPress={handleAccept}
                        style={[styles.actionButton, styles.acceptButton]}
                        activeOpacity={0.8}
                    >
                        <Image 
                            source={images.phone as ImageSourcePropType} 
                            style={[styles.buttonIcon, styles.acceptIcon]} 
                        />
                    </TouchableOpacity>
                </View>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        backgroundColor: colors.primary?.[900] || '#1A1C22',
        paddingTop: 50, // StatusBar分のマージン
        paddingBottom: 20, // ボタンサイズ増加に合わせて調整
        paddingHorizontal: 16,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
        elevation: 8,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        borderWidth: 2,
        borderColor: colors.white,
        marginRight: 12,
    },
    textContainer: {
        flex: 1,
    },
    nameText: {
        color: colors.white,
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    subText: {
        color: colors.gray5 || '#9CA3AF',
        fontSize: 14,
    },
    buttonsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 40, // IncomingCallと同じ間隔
    },
    actionButton: {
        width: 60, // IncomingCallと同じサイズ
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)', // IncomingCallと同じベース背景
    },
    rejectButton: {
        backgroundColor: colors.red, // IncomingCallと同じ色
    },
    acceptButton: {
        backgroundColor: colors.green, // IncomingCallと同じ色
    },
    buttonIcon: {
        width: 30, // IncomingCallと同じサイズ
        height: 10,
        tintColor: colors.white,
    },
    rejectIcon: {
        transform: [{ rotate: '0deg' }],
    },
    acceptIcon: {
        transform: [{ rotate: '135deg' }],
    },
});

export default IncomingCallBanner; 