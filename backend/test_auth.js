"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const testAuth = () => __awaiter(void 0, void 0, void 0, function* () {
    const API_URL = 'http://localhost:3000/api/auth';
    try {
        // Register
        console.log('Testing Register...');
        const registerRes = yield axios_1.default.post(`${API_URL}/register`, {
            name: 'Test User',
            email: `test${Date.now()}@example.com`,
            password: 'password123'
        });
        console.log('Register Success:', registerRes.data);
        // Login
        console.log('Testing Login...');
        const loginRes = yield axios_1.default.post(`${API_URL}/login`, {
            email: registerRes.data.email,
            password: 'password123'
        });
        console.log('Login Success:', loginRes.data);
    }
    catch (error) {
        console.error('Error:', error.response ? error.response.data : error.message);
    }
});
testAuth();
