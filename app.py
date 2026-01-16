import os
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from openai import OpenAI
from dotenv import load_dotenv
import io
import json

load_dotenv()

app = FastAPI()

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Initialize OpenAI client
# Ensure OPENAI_API_KEY is set in your environment variables
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

class ChatRequest(BaseModel):
    message: str
    language: str = "en"  # Default to English

class TTSRequest(BaseModel):
    text: str

@app.get("/")
async def read_root():
    return FileResponse("templates/dashboard.html")

@app.get("/chat")
async def read_chat():
    return FileResponse("templates/index.html")

@app.post("/api/chat")
async def chat(request: ChatRequest):
    try:
        completion = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": f"You are a helpful assistant. You must reply in this language: {request.language}."},
                {"role": "user", "content": request.message}
            ]
        )
        return {"response": completion.choices[0].message.content}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/transcribe")
async def transcribe(file: UploadFile = File(...)):
    try:
        # Read the file content
        audio_content = await file.read()
        # Create a file-like object with a name, as OpenAI expects a file
        audio_file = io.BytesIO(audio_content)
        audio_file.name = "recording.webm" # whisper handles various formats

        transcription = client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_file
        )
        return {"text": transcription.text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/tts")
async def tts(request: TTSRequest):
    try:
        response = client.audio.speech.create(
            model="tts-1",
            voice="alloy",
            input=request.text
        )
        # Stream the audio back
        return StreamingResponse(io.BytesIO(response.content), media_type="audio/mpeg")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- Attendance Endpoints ---

@app.get("/attendance")
async def read_attendance():
    return FileResponse("templates/attendance.html")

@app.get("/api/students")
async def get_students():
    try:
        with open("data/students.json", "r") as f:
            return json.load(f)
    except FileNotFoundError:
        return []

class AttendanceRecord(BaseModel):
    id: int
    name: str
    status: str # "present" or "absent"

class AttendanceLog(BaseModel):
    date: str
    language: str
    records: list[AttendanceRecord]

@app.post("/api/attendance")
async def save_attendance(log: AttendanceLog):
    try:
        file_path = f"data/attendance_logs/{log.date}.json"
        
        # If file exists, maybe append or overwrite? For now, we overwrite/save daily log.
        # We will save strictly by filename = date.
        
        with open(file_path, "w") as f:
            json.dump(log.dict(), f, indent=4)
            
        return {"message": "Attendance saved successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- Schedule Endpoints ---

@app.get("/courses")
async def read_courses():
    return FileResponse("templates/courses.html")

@app.get("/api/schedule")
async def get_schedule():
    try:
        with open("data/schedules.json", "r") as f:
            return json.load(f)
    except FileNotFoundError:
        return []

class ScheduleItem(BaseModel):
    day: str
    time: str
    course: str
    room: str

@app.post("/api/schedule")
async def add_schedule_item(item: ScheduleItem):
    try:
        # Load existing
        try:
            with open("data/schedules.json", "r") as f:
                data = json.load(f)
        except FileNotFoundError:
            data = []
        
        data.append(item.dict())
        
        with open("data/schedules.json", "w") as f:
            json.dump(data, f, indent=4)
            
        return {"message": "Schedule updated"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
