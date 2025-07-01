const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export const CONFIG = {
    API_URL,
    CLIENT_ID: process.env.REACT_APP_CLIENT_ID || 'ca2f95542d8ef92eebd99e643498ffa1',
    CLIENT_SECRET: process.env.REACT_APP_CLIENT_SECRET || 'your-client-secret',
    REDIRECT_URI: process.env.REACT_APP_REDIRECT_URI || 'http://localhost:3000/callback',
    AUTH_ENDPOINTS: {
        LOGIN: '/api/auth/login',
        REGISTER: '/api/auth/register',
        PROFILE: '/api/auth/profile',
        AUTHORIZE: '/oauth/authorize',
        TOKEN: '/oauth/token'
    }
};