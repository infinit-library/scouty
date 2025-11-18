import { View, Text, StyleSheet, ScrollView } from 'react-native'
import React from 'react'
import { colors } from '../../../constants/colors';



const termsData = [
    {
        title: '第1条（適用）',
        content: [
            '1. 本規約は、本アプリの利用に関する当社とユーザーとの間の関係を定めるものとし、ユーザーは本アプリを利用する際、本規約を遵守するものとします。',
            '2. 当社は本規約のほか、本アプリの利用に関する個別の規定やガイドラインを定めることができ、これらは本規約の一部を構成するものとします。'
        ]
    },
    {
        title: '第2条（利用登録）',
        content: [
            '3. 本アプリの利用を希望する者は、当社が定める方法により利用登録を申請し、当社がこれを承認することで、利用登録が完了するものとします。',
            '4. 当社は、利用登録の申請者が以下のいずれかに該当する場合、登録を拒否または抹消することができます。',
            '    a. 虚偽の情報を申請した場合',
            '           b. 本規約に違反したことがある場合',
            '           c. その他、当社が登録を適当でないと判断した場合'
        ]
    },
    {
        title: '第3条（ユーザーの責任）',
        content: [
            '5. ユーザーは、本アプリを自己の責任において利用するものとし、利用に伴う一切の行為およびその結果について責任を負うものとします。',
            '6. ユーザーは、本アプリを利用するにあたり、以下の行為を行ってはなりません。',
            '    a. 法令または公序良俗に違反する行為',
            '           b. 他のユーザーや第三者の権利を侵害する行為できるもので、これによりユーザーに生じた損害について責任を負いません。'
        ]
    },
    // duplicate content
    {
        title: '第1条（適用）',
        content: [
            '7. 本規約は、本アプリの利用に関する当社とユーザーとの間の関係を定めるものとし、ユーザーは本アプリを利用する際、本規約を遵守するものとします。',
            '8. 当社は本規約のほか、本アプリの利用に関する個別の規定やガイドラインを定めることができ、これらは本規約の一部を構成するものとします。'
        ]
    },
    {
        title: '第2条（利用登録）',
        content: [
            '9. 本アプリの利用を希望する者は、当社が定める方法により利用登録を申請し、当社がこれを承認することで、利用登録が完了するものとします。',
            '10. 当社は、利用登録の申請者が以下のいずれかに該当する場合、登録を拒否または抹消することができます。',
            '    a. 虚偽の情報を申請した場合',
            '           b. 本規約に違反したことがある場合',
            '           c. その他、当社が登録を適当でないと判断した場合'
        ]
    },
    {
        title: '第3条（ユーザーの責任）',
        content: [
            '11. ユーザーは、本アプリを自己の責任において利用するものとし、利用に伴う一切の行為およびその結果について責任を負うものとします。',
            '12. ユーザーは、本アプリを利用するにあたり、以下の行為を行ってはなりません。',
            '    a. 法令または公序良俗に違反する行為',
            '    b. 他のユーザーや第三者の権利を侵害する行為できるもので、これによりユーザーに生じた損害について責任を負いません。'
        ]
    }
];

interface TermsContentProps {
    isScrolledToBottom: boolean;
    setIsScrolledToBottom: (value: boolean) => void;
}

const TermsContent = ({ isScrolledToBottom, setIsScrolledToBottom }: TermsContentProps) => {

    const handleScroll = (event: any) => {
        const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;

        const isBottom =
            layoutMeasurement.height + contentOffset.y >= contentSize.height - 20;

        if (isBottom) {
            setIsScrolledToBottom(true);
        }
    };


    return (
        <ScrollView
            style={styles.scrollView}
            scrollEventThrottle={16}
            onScroll={handleScroll}
            showsVerticalScrollIndicator={false}>
            {termsData.map((section, index) => (
                <View key={index} style={{ marginBottom: 20 }}>
                    <Text style={styles.text}>{section.title}</Text>
                    {section.content.map((line, idx) => (
                        <Text key={idx} style={line.trim().startsWith('a.') ? styles.indentedText : styles.text}>
                            {line}
                        </Text>
                    ))}
                </View>
            ))}
        </ScrollView>
    )
}

export default TermsContent;

const styles = StyleSheet.create({
    scrollView: {
        padding: 20,
        paddingHorizontal: 24,
    },
    text: {
        fontSize: 12,
        lineHeight: 20,
        fontWeight: '400',
        color: colors.grayAlpha100,
    },
    indentedText: {
        fontSize: 14,
        lineHeight: 22,
        color: '#333',
        paddingLeft: 20,
    },
})