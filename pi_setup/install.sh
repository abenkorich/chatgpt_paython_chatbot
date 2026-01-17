#!/bin/bash

# Setup Script for Raspberry Pi
# Run this script *on the Pi* inside the project directory.

echo "=========================================="
echo "    AI Chatbot - Standalone Setup"
echo "=========================================="

# 1. Determine Paths
PROJECT_DIR=$(pwd)
CURRENT_USER=$(whoami)
SERVICE_FILE="pi_setup/chatbot.service"

echo "[1/3] Configuring Backend Service..."
# Replace placeholders in service file
sed -i "s|WorkingDirectory=.*|WorkingDirectory=$PROJECT_DIR|g" $SERVICE_FILE
sed -i "s|ExecStart=.*|ExecStart=$PROJECT_DIR/venv/bin/uvicorn app:app --host 0.0.0.0 --port 8000|g" $SERVICE_FILE
sed -i "s|User=.*|User=$CURRENT_USER|g" $SERVICE_FILE

# Install Service
sudo cp $SERVICE_FILE /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable chatbot.service
sudo systemctl start chatbot.service
echo "Backend service started!"

echo "[2/3] Configuring Display (Kiosk Mode)..."
chmod +x pi_setup/start_browser.sh
mkdir -p ~/.config/autostart

# Create Desktop Entry for Autostart
echo "[Desktop Entry]" > ~/.config/autostart/chatbot_kiosk.desktop
echo "Type=Application" >> ~/.config/autostart/chatbot_kiosk.desktop
echo "Name=Chatbot Kiosk" >> ~/.config/autostart/chatbot_kiosk.desktop
echo "Exec=$PROJECT_DIR/pi_setup/start_browser.sh" >> ~/.config/autostart/chatbot_kiosk.desktop
echo "X-GNOME-Autostart-enabled=true" >> ~/.config/autostart/chatbot_kiosk.desktop

echo "[3/3] Installing Dependencies..."
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate
pip install -r requirements.txt

echo "=========================================="
echo "Success! The app will now run on boot."
echo "Please REBOOT your Pi to test."
echo "=========================================="
