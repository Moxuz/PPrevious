import React, { useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useNavigate } from 'react-router-dom';

const Callback = () => {
    const { handleOAuthCallback } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const handleCallback = async () => {
            try {
                const params = new URLSearchParams(window.location.search);
                const code = params.get('code');
                const state = params.get('state');

                if (!code) {
                    throw new Error('No authorization code received');
                }

                await handleOAuthCallback(code);
                navigate('/dashboard');
            } catch (error) {
                console.error('Callback error:', error);
                navigate('/login', { state: { error: 'Authentication failed' } });
            }
        };

        handleCallback();
    }, [handleOAuthCallback, navigate]);

    return (
        <div className="callback-container">
            <div className="callback-message">
                Processing authentication...
            </div>
        </div>
    );
};

export default Callback; 