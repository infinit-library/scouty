import React from 'react';
import { View, TextInput, Text, TouchableOpacity, Linking, Alert, StyleSheet, TextStyle } from 'react-native';

interface SelectableTextWithLinksProps {
    text: string;
    style?: TextStyle;
    linkStyle?: TextStyle;
}

const SelectableTextWithLinks: React.FC<SelectableTextWithLinksProps> = ({
    text,
    style,
    linkStyle
}) => {
    // URLを検出する正規表現
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = text.match(urlRegex) || [];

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

    return (
        <View style={styles.container}>
            {/* 選択可能なテキスト */}
            <TextInput
                style={[style, { backgroundColor: 'transparent', textAlignVertical: 'top' }]}
                value={text}
                editable={false}
                multiline={true}
                scrollEnabled={false}
                showSoftInputOnFocus={false}
                caretHidden={true}
                selectTextOnFocus={false}
                selectionColor="rgba(0, 116, 255, 0.3)"
                contextMenuHidden={false}
            />

            {/* URLがある場合のリンクボタン */}
            {urls.length > 0 && (
                <View style={styles.linksContainer}>
                    <Text style={styles.linksLabel}>リンク:</Text>
                    {urls.map((url, index) => (
                        <TouchableOpacity
                            key={index}
                            onPress={() => handleLinkPress(url)}
                            style={styles.linkButton}
                        >
                            <Text style={[styles.linkText, linkStyle]}>
                                {url}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    linksContainer: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#E5E5E5',
    },
    linksLabel: {
        fontSize: 10,
        color: '#666',
        marginBottom: 4,
    },
    linkButton: {
        marginBottom: 4,
    },
    linkText: {
        fontSize: 12,
        color: '#0074D9',
        textDecorationLine: 'underline',
    },
});

export default SelectableTextWithLinks;