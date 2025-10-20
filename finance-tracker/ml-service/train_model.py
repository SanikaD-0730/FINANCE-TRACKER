import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
import joblib
import os

# --- 1. DATA GENERATION (Mock Dataset) ---
print("1. Generating mock training data...")
data = {
    'description': [
        'Starbucks coffee', 'Lunch at the cafeteria', 'Pizza for dinner', 'Groceries from Reliance',
        'Electricity bill', 'Internet subscription', 'Rent payment for apartment', 'Water utility charges',
        'New running shoes', 'Books from Amazon', 'Movie tickets for FDFS', 'New shirt from Zara',
        'Plane ticket to Goa', 'Gasoline for road trip', 'Uber ride home', 'Hotel booking',
        'Monthly salary deposit', 'Freelance payment', 'Rental income', 'Interest on savings account'
    ],
    'category': [
        'Food', 'Food', 'Food', 'Groceries',
        'Bills', 'Bills', 'Rent', 'Bills',
        'Shopping', 'Shopping', 'Entertainment', 'Shopping',
        'Travel', 'Travel', 'Travel', 'Travel',
        'Income', 'Income', 'Income', 'Income'
    ]
}
df = pd.DataFrame(data)

# --- 2. FEATURE ENGINEERING (TF-IDF) ---
print("2. Training TF-IDF Vectorizer...")
# TF-IDF converts text into numerical vectors suitable for ML
vectorizer = TfidfVectorizer()
X = vectorizer.fit_transform(df['description'])
y = df['category']

# --- 3. MODEL TRAINING ---
print("3. Training Logistic Regression model...")
# Train the final predictor model
model = LogisticRegression(max_iter=1000)
model.fit(X, y)

# --- 4. MODEL PERSISTENCE ---
# Save the model pipeline (vectorizer + classifier) to disk
model_path = os.path.join(os.path.dirname(__file__), 'model.pkl')
joblib.dump({
    'model': model,
    'vectorizer': vectorizer
}, model_path)

print(f"✅ Training complete. Model saved to {model_path}")
print("   Ready to serve predictions!")