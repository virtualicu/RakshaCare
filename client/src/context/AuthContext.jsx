import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5002`;

    useEffect(() => {
        const storedUser = localStorage.getItem('virtual_icu_user');
        if (storedUser) {
            const parsed = JSON.parse(storedUser);
            setUser(parsed);
            
            // Sync with backend to get latest name/role/avatar
            fetch(`${API_URL}/api/auth/profile`, {
                headers: {
                    'Authorization': `Bearer ${parsed.token}`,
                    'ngrok-skip-browser-warning': 'true',
                }
            })
            .then(res => {
                if(res.ok) return res.json();
                throw new Error("Failed to fetch fresh user data");
            })
            .then(data => {
                const latestUser = { ...parsed, ...data };
                setUser(latestUser);
                localStorage.setItem('virtual_icu_user', JSON.stringify(latestUser));
            })
            .catch(err => console.error("Error refreshing profile:", err));
        }
        setLoading(false);
    }, []);

    const login = async (userData) => {
        try {
            const response = await fetch(`${API_URL}/api/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
                body: JSON.stringify(userData)
            });

            const data = await response.json();

            if (response.ok) {
                setUser(data);
                localStorage.setItem('virtual_icu_user', JSON.stringify(data));
                return { success: true };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error("Login Error", error);
            return { success: false, message: error.message || "Server connection failed" };
        }
    };

    const register = async (userData) => {
        try {
            const response = await fetch(`${API_URL}/api/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true',
                },
                body: JSON.stringify(userData)
            });

            const data = await response.json();

            if (response.ok) {
                setUser(data);
                localStorage.setItem('virtual_icu_user', JSON.stringify(data));
                return { success: true };
            } else {
                return { success: false, message: data.message };
            }
        } catch (error) {
            console.error("Register Error", error);
            return { success: false, message: error.message || "Server connection failed" };
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('virtual_icu_user');
    };

    return (
        <AuthContext.Provider value={{ user, login, register, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
