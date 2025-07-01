import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from './services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const checkAuthentication = async () => {
            try {
                const token = localStorage.getItem('token');
                
                if (token) {
                    const userInfo = await authService.getProfile(token);
                    setUser(userInfo);
                    setIsAuthenticated(true);
                }
                
                setLoading(false);
            } catch (error) {
                console.error('Authentication check failed:', error);
                logout();
            }
        };

        checkAuthentication();
    }, []);

    const login = async (email, password) => {
        try {
            const response = await authService.login(email, password);
            localStorage.setItem('token', response.token);
            
            const userInfo = await authService.getProfile(response.token);
            setUser(userInfo);
            setIsAuthenticated(true);
            setError(null);
        } catch (error) {
            console.error('Login error:', error);
            setError('Login failed');
            throw error;
        }
    };

    const loginWithOAuth = () => {
        authService.initiateOAuth();
    };

    const handleOAuthCallback = async (code) => {
        try {
            const response = await authService.handleOAuthCallback(code);
            localStorage.setItem('token', response.access_token);
            
            const userInfo = await authService.getProfile(response.access_token);
            setUser(userInfo);
            setIsAuthenticated(true);
            setError(null);
        } catch (error) {
            console.error('OAuth callback error:', error);
            setError('OAuth authentication failed');
            throw error;
        }
    };

    const register = async (email, password, name) => {
        try {
            const response = await authService.register(email, password, name);
            return response;
        } catch (error) {
            console.error('Registration error:', error);
            setError('Registration failed');
            throw error;
        }
    };

    const logout = () => {
        try {
            localStorage.removeItem('token');
            setIsAuthenticated(false);
            setUser(null);
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    const contextValue = {
        isAuthenticated,
        user,
        loading,
        error,
        login,
        loginWithOAuth,
        handleOAuthCallback,
        register,
        logout
    };

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    
    return context;
};