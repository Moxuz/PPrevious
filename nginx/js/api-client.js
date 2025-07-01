const ApiClient = {
    baseUrl: '/api',
    
    // Authentication endpoints
    auth: {
        async login(email, password) {
            const response = await this.post('/auth/login', { email, password });
            if (response.success) {
                localStorage.setItem('authToken', response.token);
                localStorage.setItem('userProfile', JSON.stringify(response.user));
            }
            return response;
        },

        async register(userData) {
            return await this.post('/auth/register', userData);
        },

        async validateToken() {
            return await this.get('/auth/validate');
        },

        async logout() {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userProfile');
            window.location.href = '/index.html';
        }
    },

    // User endpoints
    user: {
        async getProfile() {
            return await ApiClient.get('/users/profile');
        },

        async updateProfile(profileData) {
            return await ApiClient.put('/users/profile', profileData);
        }
    },

    // Dashboard endpoints
    dashboard: {
        async getData() {
            return await ApiClient.get('/dashboard/data');
        },

        async updateSettings(settings) {
            return await ApiClient.put('/dashboard/settings', settings);
        }
    },

    // Client registration endpoints
    client: {
        async register(clientData) {
            return await ApiClient.post('/clients/register', clientData);
        },

        async getClients() {
            return await ApiClient.get('/clients');
        }
    },

    // Helper methods
    async get(endpoint) {
        return await this.request(endpoint, 'GET');
    },

    async post(endpoint, data) {
        return await this.request(endpoint, 'POST', data);
    },

    async put(endpoint, data) {
        return await this.request(endpoint, 'PUT', data);
    },

    async delete(endpoint) {
        return await this.request(endpoint, 'DELETE');
    },

    async request(endpoint, method, data = null) {
        const token = localStorage.getItem('authToken');
        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                ...(data ? { body: JSON.stringify(data) } : {})
            });

            if (response.status === 401) {
                this.auth.logout();
                return;
            }

            const result = await response.json();
            return result;
        } catch (error) {
            console.error('API Request Error:', error);
            throw error;
        }
    }
}; 