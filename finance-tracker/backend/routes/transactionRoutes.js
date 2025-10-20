import express from 'express';
import axios from 'axios'; // We need axios here to talk to the Flask service
import Transaction from '../models/Transaction.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// IMPORTANT: Flask ML Service runs on Port 5001
const ML_SERVICE_URL = 'http://localhost:5001/api/predict-category';

// @desc    Get all user transactions
// @route   GET /api/transactions
// @access  Private (Requires JWT token)
router.get('/', protect, async (req, res) => {
    try {
        // Find transactions belonging only to the authenticated user
        const transactions = await Transaction.find({ userId: req.user.id }).sort({ date: -1 });
        res.json(transactions);
    } catch (error) {
        res.status(500).json({ error: 'Server error while fetching transactions.' });
    }
});

// @desc    Create a new transaction (with ML Category Prediction)
// @route   POST /api/transactions
// @access  Private (Requires JWT token)
router.post('/', protect, async (req, res) => {
    const { amount, type, description, date, category: manualCategory } = req.body;

    if (!amount || !type || !description) {
        return res.status(400).json({ error: 'Please include amount, type, and description.' });
    }

    let finalCategory = manualCategory;

    // --- WEEK 5 INTEGRATION POINT ---
    if (type === 'expense' && !manualCategory) {
        try {
            console.log(`[NODE] Calling ML service for description: ${description}`);
            
            // Call the Flask ML Service (Port 5001)
            const mlResponse = await axios.post(ML_SERVICE_URL, {
                description: description
            });

            // Set the predicted category
            finalCategory = mlResponse.data.predicted_category || 'Other';
            console.log(`[NODE] ML Predicted Category: ${finalCategory}`);

        } catch (error) {
            console.error('[NODE] ERROR calling ML Service:', error.message);
            // If the ML service is down, fall back to a default category
            finalCategory = 'Uncategorized';
        }
    }
    
    // If the transaction is income, label it as Income
    if (type === 'income') {
        finalCategory = 'Income';
    }


    try {
        const newTransaction = new Transaction({
            userId: req.user.id,
            amount,
            type,
            category: finalCategory, // Use the ML-predicted category
            description,
            date: date || new Date(),
        });

        const createdTransaction = await newTransaction.save();
        res.status(201).json(createdTransaction);
    } catch (error) {
        res.status(500).json({ error: 'Server error while creating transaction.' });
    }
});

// @desc    Delete a transaction
// @route   DELETE /api/transactions/:id
// @access  Private (Requires JWT token)
router.delete('/:id', protect, async (req, res) => {
    try {
        const transaction = await Transaction.findById(req.params.id);

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found.' });
        }

        // Ensure the transaction belongs to the logged-in user before deleting
        if (transaction.userId.toString() !== req.user.id) {
            return res.status(401).json({ error: 'User not authorized.' });
        }

        await transaction.deleteOne();
        res.json({ message: 'Transaction removed.' });

    } catch (error) {
        res.status(500).json({ error: 'Server error while deleting transaction.' });
    }
});

export default router;