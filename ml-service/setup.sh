#!/bin/bash
# Setup script for ml-service

echo "🐍 Setting up Python ML Service..."

cd "$(dirname "$0")"

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
echo "📦 Installing packages..."
pip install -r requirements.txt -q

# Train model
echo "🤖 Training model with synthetic data..."
python scripts/train.py

echo "✅ ML Service setup complete!"
echo ""
echo "To start the service:"
echo "  source venv/bin/activate"
echo "  uvicorn main:app --host 0.0.0.0 --port 8000 --reload"
