# School AI Assistant

A comprehensive web application designed for educational environments, featuring an AI-powered chatbot, an attendance management system, and a course scheduler. This project leverages the power of OpenAI's models to provide intelligent interactions.

## Features

### 1. AI Chatbot
*   **Intelligent Conversations:** Powered by OpenAI's **GPT-4o-mini** model.
*   **Voice Interaction:**
    *   **Speech-to-Text (STT):** Transcribes user voice commands using OpenAI's **Whisper-1** model.
    *   **Text-to-Speech (TTS):** Reads out the AI's responses using OpenAI's **TTS-1** model.
*   **Multilingual Support:** Capable of understanding and responding in multiple languages.

### 2. Attendance Management
*   **Student Tracking:** View student lists loaded from a JSON database.
*   **Daily Logs:** Record whether students are "Present" or "Absent".
*   **Data Persistence:** Saves daily attendance records as JSON files (e.g., `2023-10-27.json`) for easy record-keeping.

### 3. Course Schedule Manager
*   **Weekly Validator:** View the weekly class schedule.
*   **Dynamic Updates:** Add new classes with details including Day, Time, Course Name, and Room Number.
*   **Storage:** Schedule data is persisted in a local JSON database.

### 4. Dashboard
*   A centralized hub (`dashboard.html`) to easily navigate between the Chat, Attendance, and Course modules.

## Tech Stack

*   **Backend:** [FastAPI](https://fastapi.tiangolo.com/) (Python)
*   **AI Services:** [OpenAI API](https://platform.openai.com/) (GPT-4o-mini, Whisper, TTS)
*   **Server:** [Uvicorn](https://www.uvicorn.org/)
*   **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
*   **Data Storage:** Local JSON file system

## Installation

1.  **Clone the repository:**
    ```bash
    git clone <repository_url>
    cd Chatbot
    ```

2.  **Create and activate a virtual environment:**
    ```bash
    # macOS/Linux
    python3 -m venv venv
    source venv/bin/activate
    
    # Windows
    python -m venv venv
    venv\Scripts\activate
    ```

3.  **Install dependencies:**
    ```bash
    pip install -r requirements.txt
    ```

4.  **Environment Configuration:**
    *   Create a `.env` file in the root directory.
    *   Add your OpenAI API key:
        ```bash
        OPENAI_API_KEY=your_sk_key_here
        ```

## Usage

1.  **Start the server:**
    ```bash
    python app.py
    ```
    *Alternatively, run with uvicorn directly:*
    ```bash
    uvicorn app:app --reload
    ```

2.  **Access the application:**
    Open your browser and navigate to:
    `http://localhost:8000`

## Project Structure

```
Chatbot/
├── app.py              # Main FastAPI application and API endpoints
├── requirements.txt    # Python dependencies
├── .env                # API keys and environment variables
├── data/               # JSON storage for students, schedules, and logs
├── static/             # Static assets (CSS, JS, Images)
└── templates/          # HTML templates (Dashboard, Chat, Attendance, Courses)
```
