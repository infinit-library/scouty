import { View, Text, StyleSheet, TextInput, TouchableOpacity, Image } from 'react-native';
import React from 'react';
import { colors } from '../../../constants/colors';
import { Icons } from '../../../constants/Icons';
import { launchImageLibrary } from 'react-native-image-picker';

interface Message {
  _id: string;
  content: string;
  sender: { _id: string };
  createdAt: string;
  readBy: string[];
  fileType?: string;
  fileName?: string;
  replyTo?: string | Message;
}

interface ChatSenderProps {
    text: string;
    setText: (text: string) => void;
    sendMessage: () => void;
    onFileSelect?: (file: any) => void;
    isUploading?: boolean;
    replyTo?: string | Message | null;
    clearReply?: () => void;
    messages?: Message[];
}

const isImageMessage = (msg: Message) => {
  return (
    typeof msg.content === 'string' &&
    msg.content.match(/\.(jpeg|jpg|png|gif|webp)$/i)
  );
};

const ChatSender = ({ text, setText, sendMessage, onFileSelect, isUploading = false, replyTo, clearReply, messages = [] }: ChatSenderProps) => {
    const [showSendButton, setShowSendButton] = React.useState<boolean>(false);

    const handleCommentChange = (text: string) => {
        setText(text);
        setShowSendButton(text.length > 0);
    };

    const handleAttachment = async () => {
        if (isUploading) return; // Disable attachment while uploading
        
        try {
            const result = await launchImageLibrary({
                mediaType: 'photo',
                quality: 1,
                includeBase64: false,
            });

            console.log('Image picker result:', result);
            
            if (result.didCancel) {
                console.log('User cancelled image picker');
                return;
            }

            if (result.errorCode) {
                console.error('ImagePicker Error:', result.errorMessage);
                return;
            }

            if (result.assets && result.assets[0]) {
                console.log('Selected image:', result.assets[0]);
                onFileSelect?.(result.assets[0]);
            } else {
                console.log('No image selected');
            }
        } catch (err) {
            console.error('ImagePicker Error:', err);
        }
    };

    return (
        <View style={styles.commentInputContainer}>
            {/* Reply preview */}
            {replyTo && (() => {
                let repliedMsg: Message | undefined;
                if (typeof replyTo === 'object') {
                  repliedMsg = replyTo;
                } else if (typeof replyTo === 'string') {
                  repliedMsg = messages.find(m => m._id === replyTo);
                }
                if (!repliedMsg) {
                  return (
                    <View style={styles.replyPreviewContainer}>
                      <Text style={styles.replyPreviewText}>元のメッセージがありません</Text>
                      {clearReply && (
                        <TouchableOpacity onPress={clearReply} style={styles.replyPreviewClose}>
                          <Text style={{ fontSize: 18, color: '#888' }}>×</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                }
                if (isImageMessage(repliedMsg)) {
                  return (
                    <View style={styles.replyPreviewContainer}>
                      <Image
                        source={{ uri: repliedMsg.content }}
                        style={{ width: 40, height: 40, borderRadius: 6, marginRight: 8 }}
                        resizeMode="cover"
                      />
                      {clearReply && (
                        <TouchableOpacity onPress={clearReply} style={styles.replyPreviewClose}>
                          <Text style={{ fontSize: 18, color: '#888' }}>×</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                }
                return (
                  <View style={styles.replyPreviewContainer}>
                    <Text style={styles.replyPreviewText}>{repliedMsg.content}</Text>
                    {clearReply && (
                      <TouchableOpacity onPress={clearReply} style={styles.replyPreviewClose}>
                        <Text style={{ fontSize: 18, color: '#888' }}>×</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
            })()}
            {/* Input row */}
            <View style={styles.inputRow}>
                <TouchableOpacity
                    activeOpacity={0.8}
                    style={[styles.sendButton, { backgroundColor: 'transparent' }]}
                    onPress={handleAttachment}
                    disabled={isUploading}
                >
                    <Icons.AttachmentBlack />
                </TouchableOpacity>
                <TextInput
                    style={[styles.commentInput, { height: 'auto', minHeight: 44 }]}
                    placeholder="メッセージを入力して"
                    value={text}
                    onChangeText={handleCommentChange}
                    placeholderTextColor={colors.grayAlpha40}
                    editable={!isUploading}
                    multiline={true}
                    numberOfLines={10}
                />
                {
                    showSendButton && !isUploading ? (
                        <TouchableOpacity activeOpacity={0.8} style={styles.sendButton} onPress={sendMessage}>
                            <Icons.Send />
                        </TouchableOpacity>
                    ) : (null)
                }
            </View>
        </View>
    );
};

export default ChatSender;

const styles = StyleSheet.create({
    commentInputContainer: {
        flexDirection: 'column',
        alignItems: 'stretch',
        backgroundColor: "transparent",
        padding: 10,
        borderRadius: 25,
        marginTop: 12,
        rowGap: 8,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: 8,
    },
    replyPreviewContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#e3f0ff',
        borderLeftWidth: 4,
        borderLeftColor: colors.primary,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 10,
        marginBottom: 6,
        marginRight: 8,
    },
    replyPreviewLabel: {
        fontSize: 11,
        color: colors.primary,
        fontWeight: 'bold',
    },
    replyPreviewText: {
        fontSize: 13,
        color: '#333',
        marginTop: 2,
    },
    replyPreviewClose: {
        marginLeft: 8,
        padding: 2,
    },
    commentInput: {
        flex: 1,
        fontSize: 14,
        backgroundColor: colors.white,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 25,
        color: colors.grayAlpha100,
        maxHeight: 120,
    },
    sendButton: {
        backgroundColor: colors.blue5,
        height: 40,
        width: 40,
        borderRadius: 100,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 8,
    },
});
