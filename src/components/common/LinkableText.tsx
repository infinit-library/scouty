import React from 'react';
import { Text, Linking, Alert, StyleSheet, TextStyle } from 'react-native';

interface LinkableTextProps {
    text: string;
    style?: TextStyle;
    linkStyle?: TextStyle;
    selectable?: boolean;
}

const LinkableText: React.FC<LinkableTextProps> = ({
    text,
    style,
    linkStyle,
    selectable = true
}) => {
    // URLを検出する正規表現
    const urlRegex = /(https?:\/\/[^\s]+)/g;

    const handleLinkPress = async (url: string) => {
        try {
            const supported = await Linking.canOpenURL(url);
            if (supported) {
                await Linking.openURL(url);
            } else {
                Alert.alert('エラー', 'このURLを開くことができません');
            }
        } catch (error) {
            Alert.alert('エラー', 'URLを開く際にエラーが発生しました');
        }
    };

    // URLが含まれているかチェック
    const hasUrls = urlRegex.test(text);

    if (!hasUrls) {
        // URLが含まれていない場合は、通常のTextコンポーネントを返す
        return (
            <Text style={style} selectable={selectable}>
                {text}
            </Text>
        );
    }

    const renderTextWithLinks = () => {
        const parts = text.split(urlRegex);
        const elements: React.ReactNode[] = [];

        parts.forEach((part, index) => {
            if (urlRegex.test(part)) {
                // URLの場合
                elements.push(
                    <Text
                        key={index}
                        style={[styles.link, linkStyle]}
                        onPress={() => handleLinkPress(part)}
                    >
                        {part}
                    </Text>
                );
            } else if (part) {
                // 通常のテキストの場合（空文字列は除外）
                elements.push(part);
            }
        });

        return elements;
    };

    return (
        <Text style={style} selectable={selectable}>
            {renderTextWithLinks()}
        </Text>
    );
};

const styles = StyleSheet.create({
    link: {
        color: '#0074D9',
        textDecorationLine: 'underline',
    },
});

export default LinkableText;