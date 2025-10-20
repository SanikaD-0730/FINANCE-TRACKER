// backend/models/Transaction.js

import mongoose from 'mongoose';

const transactionSchema = mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User', // Links this transaction to a specific User document
    },
    amount: {
        type: Number,
        required: [true, 'Please add an amount'],
    },
    type: {
        // e.g., 'expense' or 'income'
        type: String,
        required: [true, 'Please select a transaction type'],
        enum: ['expense', 'income'], 
    },
    category: {
        // This will be auto-populated by the ML service later (Week 5)
        type: String,
        required: [true, 'Please select or predict a category'],
        default: 'Uncategorized',
    },
    description: {
        type: String,
        trim: true,
        required: [true, 'Please add a description'],
    },
    date: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: true,
});

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;
