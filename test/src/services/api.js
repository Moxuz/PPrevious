import { CONFIG } from '../config';

export const authService = {
    // OAuth Flow
    async initiateOAuth() {
        const params = new URLSearchParams({
            client_id: CONFIG.CLIENT_ID,
            redirect_uri: CONFIG.REDIRECT_URI,
            response_type: 'code',
            scope: 'openid profile email',
            state: crypto.randomUUID()
        });

        window.location.href = `${CONFIG.API_URL}${CONFIG.AUTH_ENDPOINTS.AUTHORIZE}?${params.toString()}`;
    },

    async handleOAuthCallback(code) {
        try {
            const response = await fetch(`${CONFIG.API_URL}${CONFIG.AUTH_ENDPOINTS.TOKEN}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    grant_type: 'authorization_code',
                    code,
                    redirect_uri: CONFIG.REDIRECT_URI,
                    client_id: CONFIG.CLIENT_ID,
                    client_secret: CONFIG.CLIENT_SECRET
                }),
            });

            if (!response.ok) {
                throw new Error('Token exchange failed');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('OAuth callback error:', error);
            throw error;
        }
    },

    // Direct Login (Fallback)
    async login(email, password) {
        try {
            const response = await fetch(`${CONFIG.API_URL}${CONFIG.AUTH_ENDPOINTS.LOGIN}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
                throw new Error('Login failed');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    },

    async register(email, password, name) {
        try {
            const response = await fetch(`${CONFIG.API_URL}${CONFIG.AUTH_ENDPOINTS.REGISTER}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password, name }),
            });

            if (!response.ok) {
                throw new Error('Registration failed');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Registration error:', error);
            throw error;
        }
    },

    async getProfile(token) {
        try {
            const response = await fetch(`${CONFIG.API_URL}${CONFIG.AUTH_ENDPOINTS.PROFILE}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error('Failed to get profile');
            }

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Profile error:', error);
            throw error;
        }
    }
};