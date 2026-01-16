const startBtn = document.getElementById('start-btn');
const startScreen = document.getElementById('start-screen');
const rollCallScreen = document.getElementById('roll-call-screen');
const summaryScreen = document.getElementById('summary-screen');
const studentNameEl = document.getElementById('student-name');
const voiceStatusEl = document.getElementById('voice-status');

const btnPresent = document.getElementById('btn-present');
const btnAbsent = document.getElementById('btn-absent');

// Language Context
const urlParams = new URLSearchParams(window.location.search);
const currentLang = urlParams.get('lang') || 'en';

let students = [];
let currentIndex = 0;
let attendanceRecords = [];
let mediaRecorder;
let audioChunks = [];
let isListening = false;

// Phrases
const prompts = {
    en: (name) => `Is ${name} present?`,
    fr: (name) => `${name} est-il présent ?`,
    ar: (name) => `هل ${name} حاضر؟`
};

const keywords = {
    present: {
        en: ['present', 'here', 'yes', 'yep'],
        fr: ['présent', 'ici', 'oui', 'là'],
        ar: ['حاضر', 'نعم', 'موجود', 'هنا']
    },
    absent: {
        en: ['absent', 'no', 'not here'],
        fr: ['absent', 'non', 'pas là'],
        ar: ['غائب', 'لا', 'غير موجود']
    }
};

// UI Translations
const uiTranslations = {
    en: {
        title: '<i class="fa-solid fa-user-check"></i> Attendance Check',
        ready: "Ready to start?",
        startBtn: "Start Roll Call",
        presentBtn: "Present",
        absentBtn: "Absent",
        summaryTitle: "Roll Call Complete!",
        summaryDesc: "Data saved successfully.",
        backBtn: "Back to Dashboard",
        statusListening: "Listening...",
        statusSpeaking: "Speaking...",
        statusProcessing: "Processing..."
    },
    fr: {
        title: '<i class="fa-solid fa-user-check"></i> Appel',
        ready: "Prêt à commencer ?",
        startBtn: "Commencer l'appel",
        presentBtn: "Présent",
        absentBtn: "Absent",
        summaryTitle: "Appel Terminé !",
        summaryDesc: "Données enregistrées avec succès.",
        backBtn: "Retour au Tableau de Bord",
        statusListening: "Écoute...",
        statusSpeaking: "Parle...",
        statusProcessing: "Traitement..."
    },
    ar: {
        title: '<i class="fa-solid fa-user-check"></i> متابعة الحضور',
        ready: "مستعد للبدء؟",
        startBtn: "ابدأ المتابعة",
        presentBtn: "حاضر",
        absentBtn: "غائب",
        summaryTitle: "تم الانتهاء!",
        summaryDesc: "تم حفظ البيانات بنجاح.",
        backBtn: "العودة للرئيسية",
        statusListening: "يستمع...",
        statusSpeaking: "يتحدث...",
        statusProcessing: "معالجة..."
    }
};

// Apply Translations
function applyTranslations() {
    const t = uiTranslations[currentLang];
    
    document.getElementById('page-title').innerHTML = t.title;
    document.getElementById('ready-text').textContent = t.ready;
    document.getElementById('start-btn-text').textContent = t.startBtn;
    document.getElementById('btn-present-text').textContent = t.presentBtn;
    document.getElementById('btn-absent-text').textContent = t.absentBtn;
    document.getElementById('summary-title').textContent = t.summaryTitle;
    document.getElementById('summary-desc').textContent = t.summaryDesc;
    document.getElementById('back-dashboard-btn').textContent = t.backBtn;

    // RTL for Arabic
    if (currentLang === 'ar') {
        document.body.style.direction = 'rtl';
        document.querySelector('.back-btn').style.flexDirection = 'row-reverse';
    }

    // Update Back Links to preserve language
    const topBackBtn = document.querySelector('.back-btn');
    const summaryBackBtn = document.getElementById('back-dashboard-btn');
    const dashboardUrl = `/?lang=${currentLang}`;
    
    if (topBackBtn) topBackBtn.href = dashboardUrl;
    if (summaryBackBtn) summaryBackBtn.href = dashboardUrl;
}

applyTranslations();

// Fetch Students
async function fetchStudents() {
    const res = await fetch('/api/students');
    students = await res.json();
}

// Start Process
startBtn.addEventListener('click', async () => {
    await fetchStudents();
    if (students.length === 0) {
        alert("No students found.");
        return;
    }
    
    startScreen.style.display = 'none';
    rollCallScreen.style.display = 'flex';
    rollCallScreen.style.flexDirection = 'column';
    rollCallScreen.style.alignItems = 'center';
    rollCallScreen.style.gap = '30px';

    processStudent(0);
});

async function processStudent(index) {
    if (index >= students.length) {
        finishRollCall();
        return;
    }

    currentIndex = index;
    const student = students[index];
    studentNameEl.textContent = student.name;
    const t = uiTranslations[currentLang];
    
    voiceStatusEl.textContent = t.statusSpeaking;
    voiceStatusEl.className = 'status-badge speaking';

    // 1. Speak Name
    const text = prompts[currentLang](student.name);
    await speakText(text);

    // 2. Listen for Response
    voiceStatusEl.textContent = t.statusListening;
    voiceStatusEl.className = 'status-badge listening';
    startRecording();
}

async function speakText(text) {
    return new Promise(async (resolve) => {
        try {
            const res = await fetch('/api/tts', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ text: text })
            });
            const blob = await res.blob();
            const audio = new Audio(URL.createObjectURL(blob));
            audio.onended = resolve;
            audio.play();
        } catch (e) {
            console.error(e);
            resolve(); // Fallback
        }
    });
}

function startRecording() {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];
        
        mediaRecorder.ondataavailable = e => audioChunks.push(e.data);
        
        mediaRecorder.onstop = async () => {
            const blob = new Blob(audioChunks, { type: 'audio/webm' });
            transcribeAudio(blob);
        };

        mediaRecorder.start();
        isListening = true;

        // Auto-stop after 3 seconds of listening
        setTimeout(() => {
            if (isListening) stopRecording();
        }, 3000);
    });
}

function stopRecording() {
    if (!isListening) return;
    isListening = false;
    mediaRecorder.stop();
    voiceStatusEl.textContent = "Processing...";
    voiceStatusEl.className = 'status-badge processing';
}

async function transcribeAudio(blob) {
    const formData = new FormData();
    formData.append('file', blob);

    try {
        const res = await fetch('/api/transcribe', { method: 'POST', body: formData });
        const data = await res.json();
        const text = data.text.toLowerCase().trim();
        console.log("Heard:", text);

        // Fuzzy Match
        let status = null;
        
        // Check Present Keywords
        if (keywords.present[currentLang].some(k => text.includes(k))) {
            status = 'present';
        } 
        // Check Absent Keywords
        else if (keywords.absent[currentLang].some(k => text.includes(k))) {
            status = 'absent';
        }

        if (status) {
            markStudent(status);
        } else {
            // Unclear, ask user to click manually or retry? 
            // For now, let's just wait for manual click or you could auto-retry.
            voiceStatusEl.textContent = `Unclear: "${text}"`;
            voiceStatusEl.className = 'status-badge error';
        }

    } catch (e) {
        console.error(e);
        voiceStatusEl.textContent = "Error";
    }
}

function markStudent(status) {
    recordStudent(students[currentIndex], status);
    processStudent(currentIndex + 1);
}

function recordStudent(student, status) {
    attendanceRecords.push({
        id: student.id,
        name: student.name,
        status: status
    });
}

async function finishRollCall() {
    rollCallScreen.style.display = 'none';
    summaryScreen.style.display = 'block';

    const log = {
        date: new Date().toISOString().split('T')[0], // YYYY-MM-DD
        language: currentLang,
        records: attendanceRecords
    };

    await fetch('/api/attendance', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(log)
    });
}

// Manual Buttons
btnPresent.addEventListener('click', () => markStudent('present'));
btnAbsent.addEventListener('click', () => markStudent('absent'));
