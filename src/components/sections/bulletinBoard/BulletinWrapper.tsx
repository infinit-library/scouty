import { View, StyleSheet, FlatList, Text, ActivityIndicator } from 'react-native'
import React from 'react'
import BulletinCard from './BulletinCard'
import { colors } from '../../../constants/colors'


interface User {
    _id: string;
    firstName: string;
    lastName: string;
    profilePicture: string;
}

interface Bulletin {
    _id: string;
    user: User;
    profilePicture: string;
    bulletinType: string;
    title: string;
    description: string;
    likes: string[]; // Array of user IDs who liked the bulletin
    comments: string[]; // Array of comment IDs
    publishDate: string; // ISO date string
    publishTime: string; // ISO time string
    createdAt: string; // ISO date string
    updatedAt: string; // ISO date string
    __v: number;
    likedByUser: boolean; // Whether the current user liked the bulletin
}

interface BulletinWrapperProps {
    data: Bulletin[];
    loading: boolean;
}

const BulletinWrapper = ({ data, loading }: BulletinWrapperProps) => {
    // Filter out expired bulletins
    const now = new Date();
    const filteredData = data.filter((item) => {
        // Combine publishDate and publishTime into a single Date object
        console.log(item.publishDate,item.publishTime)
        const date = new Date(item.publishDate);
        const time = new Date(item.publishTime);
        const expiration = new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
            time.getHours(),
            time.getMinutes(),
            time.getSeconds()
        );
        // If expiration is in the future, or if publishDate/time is missing, show the post
        return !item.publishDate || !item.publishTime || expiration > now;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return (
        <View style={styles.container}>
            <FlatList
                data={filteredData}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => <BulletinCard data={item} />}
                // loading activity indicator
                ListEmptyComponent={
                    loading ? (
                        <ActivityIndicator size="large" color={colors.primary} />
                    ) : data.length === 0 ? (
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ color: colors.primary }}>投稿がありません</Text>
                        </View>
                    ) : null
                }
            />
        </View>
    )
}

export default BulletinWrapper;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        marginTop: 12,
    },
});
