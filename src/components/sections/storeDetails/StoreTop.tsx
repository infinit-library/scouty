import { View, Text, ScrollView, StyleSheet, Image } from 'react-native'
import React from 'react'
import { Icons } from '../../../constants/Icons';
import { colors } from '../../../constants/colors';
import AdditionalInformation from './AdditionalInformation';


const StoreTop = ({ data }) => {
    return (
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
            <Image
                source={{ uri: data?.presignedImageUrl }}
                style={styles.image}
            />

            <Text style={styles.title}>{data?.storeName}</Text>
            <View style={styles.locationContainer}>
                <View style={styles.iconContainer}>
                    <Icons.MapMarker />
                </View>
                <Text style={styles.locationText}>{data?.storeAddress}</Text>
            </View>

            {/* Additional Information */}
            <AdditionalInformation data={data} />
        </ScrollView>
    )
}

export default StoreTop;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingVertical: 16,
        paddingHorizontal: 24,
    },
    image: {
        width: '100%',
        height: 200,
        borderRadius: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.grayAlpha100,
        marginTop: 12,
    },
    locationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    iconContainer: {
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    locationText: {
        fontSize: 12,
        fontWeight: '400',
        color: colors.grayAlpha100,
        marginLeft: 8,
    },

})