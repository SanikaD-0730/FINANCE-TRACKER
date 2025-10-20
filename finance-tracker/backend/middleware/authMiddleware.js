// backend/middleware/authMiddleware.js

import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Protects routes by verifying the JWT token in the request header
const protect = async (req, res, next) => {
    let token;

    // Check if Authorization header exists and starts with 'Bearer'
    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            // 1. Get token from header (e.g., "Bearer tokenValue")
            token = req.headers.authorization.split(' ')[1];

            // 2. Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // 3. Get user from the token payload (excluding the password hash)
            // This attaches the user object (including the user ID) to the request object
            req.user = await User.findById(decoded.id).select('-password');

            // 4. Move to the next middleware or route handler
            next();

        } catch (error) {
            console.error('Token failed verification:', error.message);
            return res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        return res.status(401).json({ message: 'Not authorized, no token' });
    }
};

export { protect };
