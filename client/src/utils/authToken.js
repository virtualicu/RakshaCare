/**
 * Retrieves the authentication token from local storage.
 * @returns {string|null} The JWT token or null if not found.
 */
export const getAuthToken = () => {
    try {
        const storedData = localStorage.getItem('virtual_icu_user');
        if (!storedData) return null;

        const parsedData = JSON.parse(storedData);
        return parsedData?.token || null;
    } catch (error) {
        console.error("Error parsing auth token", error);
        return null;
    }
};

/**
 * Helper to construct the Authorization header object.
 * @returns {object} Header object with Authorization if token exists, empty object otherwise.
 */
export const getAuthHeaders = () => {
    const token = getAuthToken();
    return {
        'ngrok-skip-browser-warning': 'true',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    };
};
