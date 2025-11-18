import React, { useRef, useState } from 'react';
import {
    View,
    StyleSheet,
    StatusBar,
    ImageBackground,
    Image,
    PanResponder,
    Animated,
    Dimensions,
    Platform,
} from 'react-native';
import Input from '../../components/input';
import Gap from '../../constants/gap';
import {
    widthPercentageToDP as wp,
    heightPercentageToDP as hp,
} from 'react-native-responsive-screen';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { images } from '../../constants/images';
import BottomButtons from '../../components/common/BottomButtons';
import { getToken } from '../../redux/slices/userSlice';
import { GetUserApi } from '../../api/ProfileApi';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

const DOT_RADIUS = 30;
const DETECTION_RADIUS = 40;

const DOT_POSITIONS_PERCENTAGE = {
    0: { x: 0.2, y: 0.35 },
    1: { x: 0.9, y: 0.35 },
    2: { x: 0.2, y: 0.55 },
    3: { x: 0.9, y: 0.55 },
};

const Z_PATTERN = [0, 1, 2, 3];

type RootStackParamList = {
    login: undefined;
    Memo: { login: boolean };
    main: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

interface DotPosition {
    x: number;
    y: number;
}

interface DotLayouts {
    [key: string]: DotPosition;
}

const GetStarted = () => {
    const navigation = useNavigation<NavigationProp>();
    const [gesturePath, setGesturePath] = useState<number[]>([]);
    const [isZSwiped, setIsZSwiped] = useState(false);
    const dotLayouts = useRef<DotLayouts>({});

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onPanResponderMove: (_, gestureState) => {
                const { moveX, moveY } = gestureState;

                Object.entries(dotLayouts.current).forEach(([key, pos]) => {
                    const index = parseInt(key);
                    const distance = Math.sqrt(
                        Math.pow(pos.x - moveX, 2) + Math.pow(pos.y - moveY, 2)
                    );

                    if (distance < DETECTION_RADIUS) {
                        setGesturePath(prev => {
                            if (prev.includes(index)) return prev;

                            const updated = [...prev, index];
                            console.log('Dot crossed:', index, 'Sequence:', updated);

                            if (updated.length === 4) {
                                const isMatch = Z_PATTERN.every((v, i) => v === updated[i]);
                                console.log('Z pattern matched:', isMatch);
                                setIsZSwiped(isMatch);
                            }

                            return updated;
                        });
                    }
                });
            },
            onPanResponderRelease: () => {
                console.log('Gesture complete:', gesturePath);
                setGesturePath([]);
            }
        })
    ).current;

    const handleButtonPress = async () => {
        const token = await getToken();
        if (isZSwiped) {
            if(token) {
                try {
                    console.log('[GetStarted] トークン有効性をAPI確認中...');
                    const user = await GetUserApi();
                    if (user?.data) {
                        console.log('✅ [GetStarted] トークン有効 - メイン画面に遷移');
                        navigation.reset({
                            index: 0,
                            routes: [{ name: 'main' }],
                        });
                    } else {
                        console.log('❌ [GetStarted] APIレスポンス無効 - ログイン画面に遷移');
                        // トークンをクリアしてログイン画面に遷移
                        await AsyncStorage.removeItem('@user_token');
                        navigation.navigate('login');
                    }
                } catch (apiError) {
                    console.error('❌ [GetStarted] API確認エラー:', apiError);
                    console.log('[GetStarted] API確認失敗 - ログイン画面に遷移');
                    await AsyncStorage.removeItem('@user_token');
                    navigation.navigate('login');
                }
            } else {
                console.log('[GetStarted] トークンなし - ログイン画面に遷移');
                navigation.navigate('login');
            }
        } else {
            // Handle incorrect gesture
            console.log('[GetStarted] ジェスチャー不正 - メモ画面に遷移');
            navigation.navigate('Memo',{login:true});
        }
    }

    return (
        <ImageBackground
            source={images.loginBg}
            style={styles.backgroundImage}
        >
            <StatusBar backgroundColor={'white'} barStyle={'dark-content'} />
            <View style={styles.container} {...panResponder.panHandlers}>
                <View style={styles.logoContainer}>
                    <Image source={images.logo} style={styles.logo} resizeMode='contain' />
                </View>

                {Object.entries(DOT_POSITIONS_PERCENTAGE).map(([index, pos]) => {
                    const x = pos.x * width;
                    const y = pos.y * height;

                    return (
                        <View
                            key={index}
                            onLayout={() => {
                                dotLayouts.current[index] = { x, y };
                            }}
                            style={[
                                styles.dot,
                                {
                                    left: x - DOT_RADIUS,
                                    top: y - DOT_RADIUS,
                                },
                            ]}
                        />
                    );
                })}
            </View>

            <BottomButtons
                primaryPress={handleButtonPress}
                isScrolledToBottom={true}
                style={{ paddingBottom: Platform.OS === 'ios' ? 40 : 15, backgroundColor: 'rgba(0, 11, 43, 1)' }}
                text="トライアル利用を開始"
                isBackButton={false}
            />
        </ImageBackground>
    );
};

const styles = StyleSheet.create({
    backgroundImage: {
        flex: 1,
        resizeMode: 'cover',
        backgroundColor: "rgba(0, 11, 43, 1)",
    },
    container: {
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    logoContainer: {
        flex: 1,
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
    },
    logo: {
        width: "70%",
        height: "100%",
    },
    dot: {
        position: 'absolute',
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: 'white',
        zIndex: 1000,
    },
});

export default GetStarted;
