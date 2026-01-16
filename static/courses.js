const scheduleGrid = document.getElementById('schedule-grid');
const addModal = document.getElementById('add-modal');
const addBtn = document.getElementById('add-course-btn');
const cancelBtn = document.getElementById('cancel-course-btn');
const saveBtn = document.getElementById('save-course-btn');

// Form Inputs
const inputDay = document.getElementById('course-day');
const inputTime = document.getElementById('course-time');
const inputName = document.getElementById('course-name');
const inputRoom = document.getElementById('course-room');

// Language
const urlParams = new URLSearchParams(window.location.search);
const currentLang = urlParams.get('lang') || 'en';

// Translations
const translations = {
    en: {
        title: '<i class="fa-solid fa-calendar-alt"></i> Course Planning',
        back: "Dashboard",
        addBtn: "Add Course",
        modalTitle: "Add New Course",
        save: "Save",
        cancel: "Cancel",
        days: {
            Monday: "Monday", Tuesday: "Tuesday", Wednesday: "Wednesday",
            Thursday: "Thursday", Friday: "Friday", Saturday: "Saturday", Sunday: "Sunday"
        },
        labels: { day: "Day", time: "Time", name: "Course Name", room: "Room" }
    },
    fr: {
        title: '<i class="fa-solid fa-calendar-alt"></i> Planification',
        back: "Tableau de Bord",
        addBtn: "Ajouter un Cours",
        modalTitle: "Nouveau Cours",
        save: "Enregistrer",
        cancel: "Annuler",
        days: {
            Monday: "Lundi", Tuesday: "Mardi", Wednesday: "Mercredi",
            Thursday: "Jeudi", Friday: "Vendredi", Saturday: "Samedi", Sunday: "Dimanche"
        },
        labels: { day: "Jour", time: "Heure", name: "Nom du cours", room: "Salle" }
    },
    ar: {
        title: '<i class="fa-solid fa-calendar-alt"></i> جدول الدروس',
        back: "الرئيسية",
        addBtn: "إضافة درس",
        modalTitle: "إضافة درس جديد",
        save: "حفظ",
        cancel: "إلغاء",
        days: {
            Monday: "الاثنين", Tuesday: "الثلاثاء", Wednesday: "الأربعاء",
            Thursday: "الخميس", Friday: "الجمعة", Saturday: "السبت", Sunday: "الأحد"
        },
        labels: { day: "اليوم", time: "الوقت", name: "اسم الدرس", room: "القاعة" }
    }
};

function applyTranslations() {
    const t = translations[currentLang];
    
    document.getElementById('page-title').innerHTML = t.title;
    document.getElementById('back-text').textContent = t.back;
    document.getElementById('add-btn-text').textContent = t.addBtn;
    document.getElementById('modal-title').textContent = t.modalTitle;
    document.getElementById('save-course-btn').textContent = t.save;
    document.getElementById('cancel-course-btn').textContent = t.cancel;
    
    document.getElementById('lbl-day').textContent = t.labels.day;
    document.getElementById('lbl-time').textContent = t.labels.time;
    document.getElementById('lbl-name').textContent = t.labels.name;
    document.getElementById('lbl-room').textContent = t.labels.room;

    // Update Dropdown Options
    Array.from(inputDay.options).forEach(opt => {
        opt.textContent = t.days[opt.value];
    });

    // RTL
    if (currentLang === 'ar') {
        document.body.style.direction = 'rtl';
        document.querySelector('.back-btn').style.flexDirection = 'row-reverse';
        document.querySelector('.modal-content').style.textAlign = 'right';
        document.querySelectorAll('.form-group').forEach(el => el.style.textAlign = 'right');
    }

    // Back Link
    const backBtn = document.querySelector('.back-btn');
    if (backBtn) backBtn.href = `/?lang=${currentLang}`;
}

applyTranslations();

// Data Loading
async function loadSchedule() {
    const res = await fetch('/api/schedule');
    const schedule = await res.json();
    renderSchedule(schedule);
}

function renderSchedule(schedule) {
    scheduleGrid.innerHTML = '';
    const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    
    daysOrder.forEach(day => {
        // Filter courses for this day
        const courses = schedule.filter(c => c.day === day);
        // Sort by time
        courses.sort((a, b) => a.time.localeCompare(b.time));

        const dayCol = document.createElement('div');
        dayCol.className = 'day-column';
        
        const dayTitle = document.createElement('div');
        dayTitle.className = 'day-title';
        dayTitle.textContent = translations[currentLang].days[day];
        dayCol.appendChild(dayTitle);

        if (courses.length === 0) {
            const emptyMsg = document.createElement('div');
            emptyMsg.textContent = "-";
            emptyMsg.style.opacity = "0.5";
            emptyMsg.style.textAlign = "center";
            dayCol.appendChild(emptyMsg);
        } else {
            courses.forEach(course => {
                const card = document.createElement('div');
                card.className = 'course-card';
                card.innerHTML = `
                    <div class="course-time"><i class="fa-regular fa-clock"></i> ${course.time}</div>
                    <div class="course-title">${course.course}</div>
                    <div class="course-room"><i class="fa-solid fa-location-dot"></i> ${course.room}</div>
                `;
                dayCol.appendChild(card);
            });
        }

        scheduleGrid.appendChild(dayCol);
    });
}

// Modal Logic
addBtn.addEventListener('click', () => addModal.style.display = 'flex');
cancelBtn.addEventListener('click', () => addModal.style.display = 'none');

saveBtn.addEventListener('click', async () => {
    const newItem = {
        day: inputDay.value,
        time: inputTime.value,
        course: inputName.value,
        room: inputRoom.value
    };

    if (!newItem.time || !newItem.course) {
        alert("Please fill in required fields.");
        return;
    }

    await fetch('/api/schedule', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(newItem)
    });

    addModal.style.display = 'none';
    loadSchedule();
});

// Init
loadSchedule();
