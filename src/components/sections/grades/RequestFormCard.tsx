import { View, Text, StyleSheet, Image, TouchableOpacity, Alert } from 'react-native'
import React, { useState } from 'react'
import { colors } from '../../../constants/colors'
import { Icons } from '../../../constants/Icons'
import { useNavigation } from '@react-navigation/native'
import { deleteFormRecordApi } from '../../../api/FormRecordApi'



const RequestFormCard = ({ data, onDelete }: { data: any, onDelete: () => void }) => {
    const navigation = useNavigation();
    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();

        return `${year}年${month}月${day}日`;
    };

    const handleDelete = async () => {
        Alert.alert('確認', 'この記録を削除してもよろしいですか？', [
            {
                text: 'キャンセル',
                style: 'cancel'
            },
            {
                text: 'OK',
                onPress: async () => {
                    try {
                        await deleteFormRecordApi(data?._id);
                        onDelete();
                    } catch (error) {
                        console.error('Error deleting form:', error);
                    }
                }
            }
        ]);
    }
    
    return (
        <TouchableOpacity style={styles.shadowContainer} activeOpacity={0.9}
            onPress={() => navigation.navigate('FormCreation', { data: data })}>
            {/* Background Shadows */}
            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />

            {/* Card Content */}
            <View style={styles.card}>

                <View style={{ flexDirection: 'row', alignItems: 'center', rowGap: 12, flex: 1 }}>

                    <Image source={{ uri: data?.storeId?.storeImage }} style={styles.profileImage} />

                    <View style={styles.content}>
                        <Text style={styles.title} numberOfLines={1}>{data?.storeId?.storeName}</Text>
                        <Text style={styles.labelText}>
                            源氏名:{data?.minamotoName}
                        </Text>
                        <Text style={styles.labelText}>
                            入店日:{formatDate(data?.dateOfEntry)}
                        </Text>
                        <Text style={[styles.labelText, { marginTop: 4, fontWeight: '500' }]}>
                            {formatDate(data?.createdAt)}
                        </Text>
                    </View>
                </View>

                <TouchableOpacity onPress={handleDelete} activeOpacity={0.7} style={styles.moreButton}>
                    <Icons.CommentMore />
                </TouchableOpacity>

            </View>
        </TouchableOpacity>
    )
}

export default RequestFormCard

const styles = StyleSheet.create({
    shadowContainer: {
        position: 'relative',
        marginVertical: 8,
        marginHorizontal: 24,
    },
    shadow: {
        ...StyleSheet.absoluteFillObject, // Makes the shadow cover the card
        borderRadius: 24,
    },
    shadow1: {
        shadowColor: 'rgba(0, 0, 0, 0.08)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 10,
        elevation: 5, // For Android shadow
    },
    shadow2: {
        shadowColor: 'rgba(0, 116, 255, 0.05)',
        backgroundColor: '#fff',
        shadowOpacity: 1,
        shadowOffset: { width: 0, height: 0 },
        shadowRadius: 25,
        elevation: 5, // For Android shadow
    },
    card: {
        flex: 1,
        position: 'relative',
        flexDirection: 'row',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 24,
    },
    profileImage: {
        width: 48,
        height: 48,
        borderRadius: 16,
        marginRight: 12,
    },
    content: {
        flex: 1,
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        rowGap: 8,
    },
    title: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.grayAlpha100,
        marginTop: 4,
    },
    labelText: {
        fontSize: 12,
        fontWeight: '400',
        color: colors.grayAlpha60,
    },
    moreButton: {
        width: 32,
        height: 32,
        backgroundColor: colors.white,
        justifyContent: 'center',
        alignItems: 'center',
    },
});