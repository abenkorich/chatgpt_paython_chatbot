#!/bin/bash

# Prevent screen from turning off
xset s noblank
xset s off
xset -dpms

# Wait for backend to be ready (optional loop)
sleep 10

# Start Chromium in Kiosk Mode
# Pointing to localhost:8000
/usr/bin/chromium-browser --noerrdialogs --disable-infobars --kiosk http://localhost:8000
