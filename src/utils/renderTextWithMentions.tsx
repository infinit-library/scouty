import React from 'react';
import { Text, StyleSheet } from 'react-native'; // Import Text and StyleSheet
import { colors } from '../constants/colors';

// Define your base style for the description text
const baseDescriptionStyle: React.CSSProperties = {
    fontSize: 11,
    color: colors.grayAlpha80, // Replace with colors.grayAlpha80 or actual color value
    marginTop: 4,
    // Add any other base styles like fontFamily, lineHeight etc.
};

// Define the specific style for the bold mentioned name
const boldMentionStyle: React.CSSProperties = {
    fontWeight: 'bold' as 'bold',
    color: colors.primary, // Make mention blue
};


export const renderDescriptionWithMentions = (
    descriptionText: string,
    baseTextStyle: object = baseDescriptionStyle,
    boldStyle: object = boldMentionStyle
) => {
    if (!descriptionText) {
        // Return a single Text component for empty/null text to maintain component structure
        return [<Text key="empty-desc" style={baseTextStyle}></Text>];
    }

    const elements = [];
    // Regex to find pattern @[DisplayName](userId)
    // Captures Display Name in group 1, userId in group 2
    const mentionRegex = /@\[(.*?)\]\((.*?)\)/g; // Non-greedy match for content
    let lastIndex = 0;
    let match;
    let keyCounter = 0; // Counter for generating unique keys

    while ((match = mentionRegex.exec(descriptionText)) !== null) {
        const plainTextBefore = descriptionText.substring(lastIndex, match.index);
        const mentionedName = match[1];
        // const userId = match[2]; // Not needed for display here, but captured

        // Add the plain text segment before the mention
        if (plainTextBefore) {
            elements.push(
                <Text key={`plain-${keyCounter++}`} style={baseTextStyle}>
                    {plainTextBefore}
                </Text>
            );
        }

        // Add the mentioned name in bold, preceded by '@'
        // Create a parent <Text> to hold '@' and the bold name for potential single style application later
        // or keep them separate if fine. Let's keep them separate within the element list for now.
        elements.push(
            <Text key={`at-${keyCounter++}`} style={baseTextStyle}>{'@'}</Text> // The '@' symbol
        );
        elements.push(
            <Text key={`mention-name-${keyCounter++}`} style={[baseTextStyle, boldStyle]}>
                {mentionedName}
            </Text>
        );


        // Move the lastIndex past the full matched pattern (@[...](...))
        lastIndex = mentionRegex.lastIndex;
    }

    // Add any remaining plain text segment after the last mention
    const plainTextAfter = descriptionText.substring(lastIndex);
    if (plainTextAfter) {
        elements.push(
            <Text key={`plain-${keyCounter++}`} style={baseTextStyle}>
                {plainTextAfter}
            </Text>
        );
    }
    return elements;
};

export const renderPlainTextDescription = (descriptionText: string) => {
    if (!descriptionText) return '';

    // Convert @[Display Name](userId) → @Display Name
    return descriptionText.replace(/@\[(.*?)\]\((.*?)\)/g, (_: string, displayName: string) => `@${displayName}`);
};