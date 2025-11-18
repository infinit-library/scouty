import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors';
import RequestFormCard from './RequestFormCard';
import { Icons } from '../../../constants/Icons';
import { useNavigation } from '@react-navigation/native';
import { deleteFormRecordApi } from '../../../api/FormRecordApi';

interface Result {
    image: string;
    storeName: string;
    managerName: string;
    sbContent: string;
    date: string;
}

interface RequestFormProps {
    data: Result[];
    loading: boolean;
    onDelete?: () => void;
}

const RequestForm = ({ data, loading, onDelete }: RequestFormProps) => {
    const navigation = useNavigation();
    
    return (
        <View style={styles.container}>
            <TouchableOpacity style={styles.edit}
                activeOpacity={0.7}
                onPress={() => {
                    navigation.navigate('TableList');
                }}
            >
                <Text style={styles.editText}>一覧で確認</Text>
                <View style={styles.rotate}>
                    <Icons.Blueback />
                </View>
            </TouchableOpacity>

            <FlatList
                data={data}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => <RequestFormCard data={item} onDelete={onDelete} />}
                // loading activity indicator
                ListEmptyComponent={
                    loading ? (
                        <ActivityIndicator size="large" color={colors.primary} />
                    ) : data.length === 0 ? (
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ color: colors.primary }}>データがありません</Text>
                        </View>
                    ) : null
                }
            />
        </View>
    )
}

export default RequestForm

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: 15,
    },
    edit: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 10,
        justifyContent: 'flex-end',
        columnGap: 10,
    },
    rotate: {
        transform: [{ rotate: '180deg' }],
    },
    editText: {
        fontSize: 12,
        fontWeight: '500',
        color: colors.primary,
    },
});
