const chatArea = document.getElementById('chat-area');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const recordBtn = document.getElementById('record-btn');
const statusIndicator = document.getElementById('status-indicator');
const currentLangBadge = document.getElementById('current-lang');

let isRecording = false;
let mediaRecorder;
let audioChunks = [];

// Get Language from URL
const urlParams = new URLSearchParams(window.location.search);
const currentLang = urlParams.get('lang') || 'en';

// Update Badge and Welcome Message
if (currentLangBadge) {
    currentLangBadge.textContent = currentLang.toUpperCase();
}

const welcomeTranslations = {
    en: "Hello! I'm your AI assistant. You can type or speak to me.",
    fr: "Bonjour ! Je suis votre assistant IA. Vous pouvez m'écrire ou me parler.",
    ar: "مرحباً! أنا مساعدك الذكي. يمكنك التحدث إلي أو الكتابة."
};

const chatUITranslations = {
    en: {
        title: '<i class="fa-solid fa-robot"></i> AI Companion <span id="current-lang" class="lang-badge">EN</span>',
        back: "Dashboard",
        status: "Ready",
        placeholder: "Type a message...",
        listening: "Listening...",
        transcribing: "Transcribing...",
        thinking: "Thinking...",
        speaking: "Speaking...",
        error: "Error"
    },
    fr: {
        title: '<i class="fa-solid fa-robot"></i> Compagnon IA <span id="current-lang" class="lang-badge">FR</span>',
        back: "Tableau de bord",
        status: "Prêt",
        placeholder: "Écrivez un message...",
        listening: "Écoute...",
        transcribing: "Transcription...",
        thinking: "Réfléchit...",
        speaking: "Parle...",
        error: "Erreur"
    },
    ar: {
        title: '<i class="fa-solid fa-robot"></i> رفيقك الذكي <span id="current-lang" class="lang-badge">AR</span>',
        back: "الرئيسية",
        status: "مستعد",
        placeholder: "أكتب رسالة...",
        listening: "أسمعك...",
        transcribing: "أكتب ما قلت...",
        thinking: "أفكر...",
        speaking: "أتحدث...",
        error: "خطأ"
    }
};

function applyChatTranslations() {
    const t = chatUITranslations[currentLang];
    if (!t) return;

    // Static Elements
    document.getElementById('page-title').innerHTML = t.title;
    document.getElementById('back-text').textContent = t.back;
    document.getElementById('status-text').textContent = t.status;
    document.getElementById('user-input').placeholder = t.placeholder;

    // Welcome Message
    const welcomeMsg = document.getElementById('welcome-message');
    if (welcomeMsg && welcomeTranslations[currentLang]) {
        welcomeMsg.textContent = welcomeTranslations[currentLang];
    }
    
    // RTL for Arabic
    if (currentLang === 'ar') {
        document.body.style.direction = 'rtl';
        document.querySelector('.back-btn').style.flexDirection = 'row-reverse';
        document.querySelector('.input-area').style.direction = 'rtl';
    }

    // Update Back Link to preserve language
    const backBtn = document.querySelector('.back-btn');
    if (backBtn) backBtn.href = `/?lang=${currentLang}`;
}

applyChatTranslations();

// Auto-scroll to bottom of chat
function scrollToBottom() {
    chatArea.scrollTop = chatArea.scrollHeight;
}

// Add message to chat interface
function addMessage(content, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message');
    messageDiv.classList.add(sender === 'user' ? 'user-message' : 'bot-message');
    messageDiv.textContent = content;
    chatArea.appendChild(messageDiv);
    scrollToBottom();
}

// Set status
function setStatus(text, color = '#22c55e') {
    const statusText = statusIndicator.querySelector('.status-text');
    const statusDot = statusIndicator.querySelector('.status-dot');
    statusText.textContent = text;
    statusDot.style.backgroundColor = color;
    statusDot.style.boxShadow = `0 0 10px ${color}`;
}

// --- Text Chat Logic ---

async function handleChat() {
    const message = userInput.value.trim();
    if (!message) return;

    addMessage(message, 'user');
    userInput.value = '';
    setStatus(chatUITranslations[currentLang].thinking, '#eab308');

    try {
        // 1. Get Text Response
        const chatResponse = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                message: message,
                language: currentLang 
            })
        });
        const chatData = await chatResponse.json();
        const botText = chatData.response;
        
        addMessage(botText, 'bot');
        setStatus('Speaking...', '#3b82f6');

        // 2. Get Audio Response (TTS)
        const ttsResponse = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: botText })
        });
        
        const audioBlob = await ttsResponse.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audio.play();

        audio.onended = () => {
            setStatus('Ready', '#22c55e');
        };

    } catch (error) {
        console.error('Error:', error);
        addMessage('Sorry, something went wrong.', 'bot');
        setStatus('Error', '#ef4444');
    }
}

sendBtn.addEventListener('click', handleChat);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleChat();
});

// --- Voice Logic ---

async function setupRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);

        mediaRecorder.ondataavailable = (event) => {
            audioChunks.push(event.data);
        };

        mediaRecorder.onstop = async () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            audioChunks = [];
            
            setStatus('Transcribing...', '#a855f7');
            
            // Send to Whisper
            const formData = new FormData();
            formData.append('file', audioBlob);

            try {
                const transcribeResponse = await fetch('/api/transcribe', {
                    method: 'POST',
                    body: formData
                });
                const transcribeData = await transcribeResponse.json();
                
                if (transcribeData.text) {
                    userInput.value = transcribeData.text;
                    handleChat(); // Auto-send after transcribing
                }
            } catch (error) {
                console.error('Transcription error:', error);
                setStatus('Error', '#ef4444');
            }
        };
    } catch (err) {
        console.error('Microphone access denied:', err);
        alert('Please allow microphone access to use voice features.');
    }
}

recordBtn.addEventListener('mousedown', () => {
    if (!mediaRecorder) setupRecording().then(() => startRecording());
    else startRecording();
});

recordBtn.addEventListener('mouseup', stopRecording);
recordBtn.addEventListener('mouseleave', stopRecording);

// Touch events for mobile
recordBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (!mediaRecorder) setupRecording().then(() => startRecording());
    else startRecording();
});
recordBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    stopRecording();
});

function startRecording() {
    if (isRecording) return;
    if (!mediaRecorder || mediaRecorder.state === 'recording') return;
    
    isRecording = true;
    audioChunks = [];
    mediaRecorder.start();
    recordBtn.classList.add('recording');
    setStatus('Listening...', '#ef4444');
}

function stopRecording() {
    if (!isRecording) return;
    
    isRecording = false;
    mediaRecorder.stop();
    recordBtn.classList.remove('recording');
}

// Initial setup
setupRecording();
