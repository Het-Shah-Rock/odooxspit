import axios from 'axios';

const testAuth = async () => {
    const API_URL = 'http://localhost:3000/api/auth';

    try {
        // Register
        console.log('Testing Register...');
        const registerRes = await axios.post(`${API_URL}/register`, {
            name: 'Test User',
            email: `test${Date.now()}@example.com`,
            password: 'password123'
        });
        console.log('Register Success:', registerRes.data);

        // Login
        console.log('Testing Login...');
        const loginRes = await axios.post(`${API_URL}/login`, {
            email: registerRes.data.email,
            password: 'password123'
        });
        console.log('Login Success:', loginRes.data);

    } catch (error: any) {
        console.error('Error:', error.response ? error.response.data : error.message);
    }
};

testAuth();
