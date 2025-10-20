import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// --- CRITICAL FIX: Manually load .env content here ---
// This bypasses unreliable automatic loading in some Windows/ES Module setups
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dotenv_path = path.resolve(__dirname, '.env');

// This forces the loading of the variables before the Mongoose connection starts
const config = dotenv.config({ path: dotenv_path });

if (config.error) {
    console.error('❌ FATAL ERROR: Failed to load .env file. Ensure the file exists in the backend directory.');
}

const MONGO_URI = process.env.MONGO_URI;

// --- Connect to MongoDB ---
const connectDB = async () => {
    // CRITICAL VALIDATION: Check if the variable loaded successfully
    if (typeof MONGO_URI !== 'string' || MONGO_URI.length < 10) {
        throw new Error('MONGO_URI is missing or not a string. Check your .env file!');
    }
    
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ MongoDB connected successfully!');
    } catch (error) {
        console.error('❌ CRITICAL ERROR: Failed to connect to MongoDB. Check MONGO_URI in .env.');
        console.error('Error:', error.message);
        process.exit(1); // Exit process with failure
    }
};

// --- Import Routes ---
import authRoutes from './routes/authRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';

const app = express();

// --- Middleware ---
app.use(express.json()); // Body parser for JSON data
app.use(cors({ origin: 'http://localhost:3000' })); // Allow frontend access

// --- API Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);

// --- Server Start ---
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 Server listening on port ${PORT}...`);
    });
});