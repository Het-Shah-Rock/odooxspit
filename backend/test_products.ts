import axios from 'axios';

const API_URL = 'http://localhost:3000/api';
let token: string;
let productId: number;

const login = async () => {
    try {
        const response = await axios.post(`${API_URL}/auth/login`, {
            email: 'test@example.com',
            password: 'password123',
        });
        token = response.data.token;
        console.log('Login successful, token:', token);
    } catch (error: any) {
        console.error('Login failed:', error.response?.data || error.message);
    }
};

const createProduct = async () => {
    try {
        const response = await axios.post(
            `${API_URL}/products`,
            {
                name: 'Test Product',
                category: 'Test Category',
                price: 100,
                quantity: 50,
            },
            {
                headers: { Authorization: `Bearer ${token}` }, // Note: Auth middleware not implemented yet, but good to have
            }
        );
        productId = response.data.id;
        console.log('Create Product successful:', response.data);
    } catch (error: any) {
        console.error('Create Product failed:', error.response?.data || error.message);
    }
};

const getProducts = async () => {
    try {
        const response = await axios.get(`${API_URL}/products`);
        console.log('Get Products successful, count:', response.data.length);
    } catch (error: any) {
        console.error('Get Products failed:', error.response?.data || error.message);
    }
};

const updateProduct = async () => {
    try {
        const response = await axios.put(
            `${API_URL}/products/${productId}`,
            {
                name: 'Updated Product',
                category: 'Updated Category',
                price: 150,
                quantity: 60,
            }
        );
        console.log('Update Product successful:', response.data);
    } catch (error: any) {
        console.error('Update Product failed:', error.response?.data || error.message);
    }
};

const deleteProduct = async () => {
    try {
        const response = await axios.delete(`${API_URL}/products/${productId}`);
        console.log('Delete Product successful:', response.data);
    } catch (error: any) {
        console.error('Delete Product failed:', error.response?.data || error.message);
    }
};

const runTests = async () => {
    await login();
    await createProduct();
    await getProducts();
    await updateProduct();
    await deleteProduct();
};

runTests();
