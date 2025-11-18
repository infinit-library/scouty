import { View, Text, StyleSheet } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors';
import { StarIcons } from '../../../constants/Icons';
import SelectableTextWithLinks from '../../common/SelectableTextWithLinks';


const StarRating = ({ rating }) => {
    const filledStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    const emptyStars = 5 - Math.ceil(rating);

    const stars = [];
    for (let i = 0; i < filledStars; i++) {
        stars.push(<StarIcons.FullStar key={`full-${i}`} />);
    }
    if (hasHalfStar) {
        stars.push(<StarIcons.HalfStar key="half" />);
    }
    for (let i = 0; i < emptyStars; i++) {
        stars.push(<StarIcons.EmptyStar key={`empty-${i}`} />);
    }
    return <View style={styles.starContainer}>{stars}</View>;
};


const AdditionalInformation = ({ data }) => {

    return (
        <View style={styles.shadowContainer}>
            {/* Background Shadows */}
            <View style={[styles.shadow, styles.shadow1]} />
            <View style={[styles.shadow, styles.shadow2]} />

            {/* Card Content */}
            <View style={styles.card}>

                <View style={styles.detailsContainer}>
                    <View style={styles.row}>
                        <Text style={styles.label}>業種</Text>
                        <Text style={styles.value}>{data?.Industry?.industryName}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>ランク</Text>
                        <StarRating rating={data?.rating} />
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>SB</Text>
                        <Text style={styles.valueLong}>{data?.SB}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>ハッシュタグ</Text>
                        <Text style={styles.valueHash}>{
                            data?.hashTag?.map((tag, index) => (
                                <Text key={index} style={styles.valueHash}>
                                    #
                                    {tag.name}
                                    {index < data.hashTag.length - 1 ? ', ' : ''}
                                </Text>
                            ))
                        }
                        </Text>
                    </View>
                </View>

                <SelectableTextWithLinks
                    text={data?.Details || ''}
                    style={styles.description}
                    linkStyle={styles.link}
                />
            </View>
        </View>

    )
}

export default AdditionalInformation;

const styles = StyleSheet.create({
    shadowContainer: {
        position: 'relative',
        marginVertical: 16,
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
        flexDirection: 'column',
        backgroundColor: '#fff',
        padding: 24,
        borderRadius: 24,
    },
    detailsContainer: {
        flexDirection: 'column',
        rowGap: 12,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        width: '100%',
    },
    label: {
        fontSize: 12,
        color: colors.grayAlpha60,
        textAlign: 'left',
        width: '30%',
    },
    value: {
        fontSize: 12,
        color: colors.grayAlpha100,
        textAlign: 'left',
        flex: 1,
    },
    valueLong: {
        fontSize: 12,
        color: colors.grayAlpha100,
        textAlign: 'left',
        flex: 1,
        lineHeight: 22,
    },
    valueHash: {
        fontSize: 12,
        color: colors.grayAlpha100,
        flex: 1,
    },
    starContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        flex: 1,
    },
    description: {
        fontSize: 12,
        color: colors.grayAlpha100,
        textAlign: 'left',
        marginTop: 24,
        lineHeight: 20,
    },
    link: {
        color: '#0074D9',
        textDecorationLine: 'underline',
    },
});