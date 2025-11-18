import React from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Image, ImageSourcePropType, ImageBackground } from 'react-native';
import Sound from 'react-native-sound';
// import { useNavigation } from '@react-navigation/native';
import { colors } from '../constants/colors';
import { images } from '../constants/images';
import { processProfileImageUrl } from '../utils/cleanImageUrl';
// import { StackNavigationProp } from '@react-navigation/stack';

interface IncomingCallProps {
    callerName: string;
    callerImage: string;
    channelName: string;
    receiverId: string;
    device_id: string;
    onAccept: () => void;
    onReject: () => void;
}

const IncomingCall = ({ callerName, callerImage, channelName: _channelName, receiverId: _receiverId, device_id: _device_id, onAccept, onReject }: IncomingCallProps) => {
    console.log("callerImage",callerImage)
    const ringtoneSound = React.useRef<Sound | null>(null);
    const [isRingtoneLoaded, setIsRingtoneLoaded] = React.useState(false);
    
    // プロフィール画像URLの処理
    const profileImageUrl = processProfileImageUrl(callerImage, 'IncomingCall');
    
    // 着信音の初期化と再生
    React.useEffect(() => {
        // 音声カテゴリの設定（iOSの音声再生を改善）
        try {
            Sound.setCategory('Playback', true); // mixWithOthers を true に設定
            console.log('IncomingCall: Audio category set to Playback');
        } catch (error) {
            console.log('IncomingCall: Failed to set audio category:', error);
        }
        
        // 着信音ファイルの読み込み（CallKeepServiceと同じ方法）
        ringtoneSound.current = new Sound('ringtone.mp3', Sound.MAIN_BUNDLE, (error) => {
            if (error) {
                console.log('Failed to load ringtone in IncomingCall:', error);
                console.log('IncomingCall error details:', JSON.stringify(error));
                setIsRingtoneLoaded(false);
                return;
            }
            console.log('Ringtone loaded successfully in IncomingCall');
            // ループ再生を有効にする
            ringtoneSound.current?.setNumberOfLoops(-1);
            
            // 音量を確認・設定
            const volume = ringtoneSound.current?.getVolume();
            console.log('IncomingCall current ringtone volume:', volume);
            ringtoneSound.current?.setVolume(1.0); // 最大音量に設定
            
            setIsRingtoneLoaded(true);
        });

        // クリーンアップ
        return () => {
            if (ringtoneSound.current) {
                ringtoneSound.current.stop(() => {
                    ringtoneSound.current?.release();
                    console.log('IncomingCall ringtone stopped and released');
                });
            }
        };
    }, []);

    // 着信音の再生開始（読み込み完了後）
    React.useEffect(() => {
        if (isRingtoneLoaded && ringtoneSound.current) {
            console.log('Starting IncomingCall ringtone playback...');
            ringtoneSound.current.play((success) => {
                if (success) {
                    console.log('✅ IncomingCall ringtone started playing successfully');
                } else {
                    console.log('❌ IncomingCall ringtone playback failed');
                    // 再試行
                    setTimeout(() => {
                        if (ringtoneSound.current) {
                            console.log('Retrying IncomingCall ringtone playback...');
                            ringtoneSound.current.play((retrySuccess) => {
                                console.log('IncomingCall retry result:', retrySuccess ? 'Success' : 'Failed');
                            });
                        }
                    }, 500);
                }
            });
        }
    }, [isRingtoneLoaded]);
    
    const handleAccept = () => {
        // 着信音を停止
        if (ringtoneSound.current) {
            ringtoneSound.current.stop();
        }
        onAccept();
    };

    const handleReject = () => {
        // 着信音を停止
        if (ringtoneSound.current) {
            ringtoneSound.current.stop();
        }
        onReject();
    };

    return (
        <ImageBackground
            source={profileImageUrl ? {uri: profileImageUrl} : images.personBgGray as ImageSourcePropType}
            style={styles.container}
            blurRadius={10}
        >
            <View style={styles.centerContent}>
                <Image
                    source={profileImageUrl ? {uri: profileImageUrl} : images.person as ImageSourcePropType}
                    style={styles.avatar}
                />
                <Text style={styles.nameText}>{callerName}</Text>
                <Text style={styles.subText}>Incoming call...</Text>
            </View>
            <View style={styles.controls}>
                <TouchableOpacity
                    onPress={handleReject}
                    style={[styles.controlButton, styles.rejectButton]}
                >
                    <Image source={images.phone as ImageSourcePropType} style={[styles.buttonIcon, styles.rejectIcon]} />
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={handleAccept}
                    style={[styles.controlButton, styles.acceptButton]}
                >
                    <Image source={images.phone as ImageSourcePropType} style={[styles.buttonIcon, styles.acceptIcon]} />
                </TouchableOpacity>
            </View>
        </ImageBackground>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: colors.black,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 3,
        borderColor: 'white',
        marginBottom: 24,
    },
    nameText: {
        color: colors.white,
        fontSize: 22,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 8,
    },
    subText: {
        color: colors.gray5,
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 8,
    },
    controls: {
        position: 'absolute',
        bottom: 80,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 40,
    },
    controlButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    rejectButton: {
        backgroundColor: colors.red,
    },
    acceptButton: {
        backgroundColor: colors.green,
    },
    buttonIcon: {
        width: 30,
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

export default IncomingCall; 