from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import os
import numpy as np

# --- 1. CONFIGURATION ---
app = Flask(__name__)
# Allow requests from your React frontend (Port 3000/3001) and Node backend (Port 5000)
CORS(app, resources={r"/api/*": {"origins": ["http://localhost:3000", "http://localhost:3001"]}}) 

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'model.pkl')
MODEL_OBJECT = None

# --- 2. MODEL LOADING ---
def load_model():
    """Loads the trained model pipeline (model and vectorizer) from the .pkl file."""
    global MODEL_OBJECT
    if not os.path.exists(MODEL_PATH):
        print("❌ CRITICAL ERROR: model.pkl not found! Please run train_model.py first.")
        return None
    try:
        MODEL_OBJECT = joblib.load(MODEL_PATH)
        print("✅ ML Model and Vectorizer loaded successfully!")
    except Exception as e:
        print(f"❌ ERROR loading model: {e}")
        MODEL_OBJECT = None
    return MODEL_OBJECT

# Load the model when the application starts
load_model()

# --- 3. ML API ENDPOINT ---
# This endpoint will be called by your Node.js server
@app.route('/api/predict-category', methods=['POST'])
def predict_category():
    if not MODEL_OBJECT:
        return jsonify({"error": "Model not available. Check server logs."}), 503

    try:
        data = request.get_json()
        description = data.get('description', '')

        if not description:
            return jsonify({"error": "Missing 'description' field."}), 400

        # Predict Category
        vectorizer = MODEL_OBJECT['vectorizer']
        model = MODEL_OBJECT['model']
        
        # Transform the input text using the trained vectorizer
        X_new = vectorizer.transform([description])
        
        # Predict the category
        prediction = model.predict(X_new)[0]
        
        # Calculate confidence score (optional, for advanced insight)
        probabilities = model.predict_proba(X_new)[0]
        confidence = np.max(probabilities)
        
        return jsonify({
            "predicted_category": prediction,
            "confidence": round(confidence, 4)
        })

    except Exception as e:
        app.logger.error(f"Prediction error: {e}")
        return jsonify({"error": "Prediction processing failed."}), 500

# --- 4. START SERVER ---
if __name__ == '__main__':
    # Flask ML service runs on a different port (5001) to avoid collision with Node.js API (5000)
    app.run(debug=True, port=5001)