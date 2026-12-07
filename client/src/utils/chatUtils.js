/**
 * Generates a unique, sorted conversation ID for two participants.
 * This ensures that User A chatting with User B and vice-versa use the same record.
 * @param {string} id1 - First participant ID
 * @param {string} id2 - Second participant ID
 * @returns {string} The sorted and joined conversation ID.
 */
export const getConversationId = (id1, id2) => {
    if (!id1 || !id2) return 'system_broadcast';
    return [id1, id2].sort().join('_');
};
