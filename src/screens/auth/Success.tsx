import { Text, StyleSheet, View } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../constants/colors'
import { Icons } from '../../constants/Icons'
import PrimaryButton from '../../components/buttons/primaryButton'
import { useNavigation } from '@react-navigation/native'

const Success = () => {
    const navigation = useNavigation()
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.contentWrapper}>
                <Icons.Success />
                <Text style={styles.heading}>申請が完了しました</Text>
                <Text style={styles.text}>申請内容の確認完了までしばらくお待ちください。
                    審査結果は、申請時に入力した﻿電話番号へSMSで通知されます。</Text>
            </View>


            <View style={{ width: '100%', marginBottom: 12 }}>
                <PrimaryButton
                    text="閉じる"
                    onPress={() => {
                        navigation.navigate('login')
                    }
                    }
                    width={'100%'}
                />
            </View>

        </SafeAreaView>
    )
}

export default Success

const styles = StyleSheet.create({
    container: {
        flex: 1,
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
        backgroundColor: colors.background,
    },

    contentWrapper: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    heading: {
        fontSize: 28,
        fontWeight: '700',
        color: colors.primary,
        marginTop: 32,
    },
    text: {
        fontSize: 12,
        fontWeight: '400',
        color: colors.grayAlpha60,
        marginTop: 16,
        textAlign: 'center',
        lineHeight: 20,
    },
})