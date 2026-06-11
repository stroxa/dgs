/**
 * Storage - localStorage yonetimi ve dosya senkronizasyonu
 */
const Storage = {
    KEYS: {
        NOTES:      'dgs-notes',
        TASKS:      'dgs-tasks',
        SUBJECTS:   'dgs-subjects',
        EXAMS:      'dgs-exams',
        STUDY_PLAN: 'dgs-study-plan',
        SETTINGS:   'dgs-settings'
    },

    FILE_HANDLE_DB_NAME:  'dgs-file-sync',
    FILE_HANDLE_DB_STORE: 'handles',
    FILE_HANDLE_DB_KEY:   'dgs-data-file-handle',

    fileHandle: null,
    fileApiSupported: typeof window !== 'undefined' && 'showSaveFilePicker' in window,
    _undoSnapshot: null,

    saveUndoSnapshot() {
        this._undoSnapshot = JSON.stringify(this.getAllData());
    },

    undo() {
        if (!this._undoSnapshot) { return false; }
        this.loadAllData(JSON.parse(this._undoSnapshot));
        this._undoSnapshot = null;
        this.syncToFile();
        return true;
    },

    clearUndoSnapshot() {
        this._undoSnapshot = null;
    },

    generateId() {
        return 'id_' + Math.random().toString(36).slice(2, 11) + '_' + Date.now().toString(36);
    },

    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            this.syncToFile();
            return true;
        } catch (e) {
            console.error('Storage save error:', e);
            return false;
        }
    },

    load(key, defaultValue = null) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : defaultValue;
        } catch (e) {
            console.error('Storage load error:', e);
            return defaultValue;
        }
    },

    // --- Bulk export/import ---

    getAllData() {
        return {
            version: 1,
            savedAt: new Date().toISOString(),
            notes:     this.load(this.KEYS.NOTES,      []),
            tasks:     this.load(this.KEYS.TASKS,      []),
            subjects:  this.load(this.KEYS.SUBJECTS,   []),
            exams:     this.load(this.KEYS.EXAMS,      []),
            studyPlan: this.load(this.KEYS.STUDY_PLAN, {}),
            settings:  this.load(this.KEYS.SETTINGS,   {})
        };
    },

    loadAllData(data) {
        if (!data || data.version !== 1) {
            console.error('loadAllData: gecersiz veri formati', data);
            return;
        }
        const map = {
            notes:     this.KEYS.NOTES,
            tasks:     this.KEYS.TASKS,
            subjects:  this.KEYS.SUBJECTS,
            exams:     this.KEYS.EXAMS,
            studyPlan: this.KEYS.STUDY_PLAN,
            settings:  this.KEYS.SETTINGS
        };
        Object.entries(map).forEach(([field, key]) => {
            if (data[field] != null) {
                localStorage.setItem(key, JSON.stringify(data[field]));
            }
        });
    },

    // --- File System API ---

    async syncToFile() {
        if (!this.fileHandle) { return; }
        try {
            const writable = await this.fileHandle.createWritable();
            await writable.write(JSON.stringify(this.getAllData(), null, 2));
            await writable.close();
        } catch (e) {
            console.error('syncToFile hatasi:', e);
        }
    },

    async loadFromFile() {
        if (!this.fileHandle) { return false; }
        try {
            const file = await this.fileHandle.getFile();
            const text = await file.text();
            this.loadAllData(JSON.parse(text));
            return true;
        } catch (e) {
            console.error('loadFromFile hatasi:', e);
            return false;
        }
    },

    openIndexedDb() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(this.FILE_HANDLE_DB_NAME, 1);
            req.onupgradeneeded = (e) => {
                e.target.result.createObjectStore(this.FILE_HANDLE_DB_STORE);
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror   = (e) => reject(e.target.error);
        });
    },

    async saveHandleToDb(handle) {
        try {
            const db = await this.openIndexedDb();
            await new Promise((resolve, reject) => {
                const tx = db.transaction(this.FILE_HANDLE_DB_STORE, 'readwrite');
                tx.objectStore(this.FILE_HANDLE_DB_STORE).put(handle, this.FILE_HANDLE_DB_KEY);
                tx.oncomplete = () => resolve();
                tx.onerror    = (e) => reject(e.target.error);
            });
        } catch (e) {
            console.error('saveHandleToDb hatasi:', e);
        }
    },

    async loadHandleFromDb() {
        try {
            const db = await this.openIndexedDb();
            return await new Promise((resolve, reject) => {
                const tx  = db.transaction(this.FILE_HANDLE_DB_STORE, 'readonly');
                const req = tx.objectStore(this.FILE_HANDLE_DB_STORE).get(this.FILE_HANDLE_DB_KEY);
                req.onsuccess = (e) => resolve(e.target.result || null);
                req.onerror   = (e) => reject(e.target.error);
            });
        } catch (e) {
            return null;
        }
    },

    async clearHandleFromDb() {
        try {
            const db = await this.openIndexedDb();
            await new Promise((resolve, reject) => {
                const tx = db.transaction(this.FILE_HANDLE_DB_STORE, 'readwrite');
                tx.objectStore(this.FILE_HANDLE_DB_STORE).delete(this.FILE_HANDLE_DB_KEY);
                tx.oncomplete = () => resolve();
                tx.onerror    = (e) => reject(e.target.error);
            });
        } catch (e) {
            console.error('clearHandleFromDb hatasi:', e);
        }
    },

    async initFileSync() {
        if (!this.fileApiSupported) { return false; }
        const handle = await this.loadHandleFromDb();
        if (!handle) { return false; }
        try {
            const permission = await handle.requestPermission({ mode: 'readwrite' });
            if (permission !== 'granted') { return false; }
            this.fileHandle = handle;
            await this.loadFromFile();
            return true;
        } catch (e) {
            console.error('initFileSync hatasi:', e);
            return false;
        }
    },

    async connectNewFile() {
        try {
            const handle = await window.showSaveFilePicker({
                suggestedName: 'dgs-data.json',
                types: [{ description: 'JSON Dosyasi', accept: { 'application/json': ['.json'] } }]
            });
            this.fileHandle = handle;
            await this.saveHandleToDb(handle);
            await this.syncToFile();
            return handle.name;
        } catch (e) {
            if (e.name !== 'AbortError') { console.error('connectNewFile hatasi:', e); }
            return null;
        }
    },

    async openExistingFile() {
        try {
            const [handle] = await window.showOpenFilePicker({
                types: [{ description: 'JSON Dosyasi', accept: { 'application/json': ['.json'] } }]
            });
            this.fileHandle = handle;
            await this.saveHandleToDb(handle);
            await this.loadFromFile();
            return handle.name;
        } catch (e) {
            if (e.name !== 'AbortError') { console.error('openExistingFile hatasi:', e); }
            return null;
        }
    },

    async disconnectFile() {
        this.fileHandle = null;
        await this.clearHandleFromDb();
    },

    exportToDownload() {
        const blob = new Blob([JSON.stringify(this.getAllData(), null, 2)], { type: 'application/json' });
        const url  = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href     = url;
        link.download = 'dgs-data.json';
        link.click();
        URL.revokeObjectURL(url);
    },

    importFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    this.loadAllData(JSON.parse(e.target.result));
                    resolve();
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = () => reject(reader.error);
            reader.readAsText(file);
        });
    },

    // --- Domain helpers ---

    getNotes()           { return this.load(this.KEYS.NOTES,      []); },
    saveNotes(v)         { return this.save(this.KEYS.NOTES,      v);  },

    getTasks()           { return this.load(this.KEYS.TASKS,      []); },
    saveTasks(v)         { return this.save(this.KEYS.TASKS,      v);  },

    getSubjects()        { return this.load(this.KEYS.SUBJECTS,   []); },
    saveSubjects(v)      { return this.save(this.KEYS.SUBJECTS,   v);  },

    getExams()           { return this.load(this.KEYS.EXAMS,      []); },
    saveExams(v)         { return this.save(this.KEYS.EXAMS,      v);  },

    getStudyPlan()       { return this.load(this.KEYS.STUDY_PLAN, {}); },
    saveStudyPlan(v)     { return this.save(this.KEYS.STUDY_PLAN, v);  },

    getSettings()        { return this.load(this.KEYS.SETTINGS,   {}); },
    saveSettings(v)      { return this.save(this.KEYS.SETTINGS,   v);  },

    togglePlanItemDone(dateStr, idx) {
        const plan = this.getStudyPlan();
        if (!plan[dateStr] || plan[dateStr][idx] == null) { return; }
        plan[dateStr][idx].done = !plan[dateStr][idx].done;
        this.saveStudyPlan(plan);
    },

    addNote(note) {
        const notes = this.getNotes();
        note.id        = this.generateId();
        note.createdAt = new Date().toISOString();
        notes.push(note);
        this.saveNotes(notes);
        return note;
    },

    updateNote(id, updates) {
        const notes = this.getNotes();
        const idx   = notes.findIndex(n => n.id === id);
        if (idx === -1) { return null; }
        notes[idx] = { ...notes[idx], ...updates, updatedAt: new Date().toISOString() };
        this.saveNotes(notes);
        return notes[idx];
    },

    deleteNote(id) {
        this.saveNotes(this.getNotes().filter(n => n.id !== id));
    },

    addTask(task) {
        const tasks = this.getTasks();
        task.id        = this.generateId();
        task.createdAt = new Date().toISOString();
        task.done      = false;
        tasks.push(task);
        this.saveTasks(tasks);
        return task;
    },

    updateTask(id, updates) {
        const tasks = this.getTasks();
        const idx   = tasks.findIndex(t => t.id === id);
        if (idx === -1) { return null; }
        tasks[idx] = { ...tasks[idx], ...updates, updatedAt: new Date().toISOString() };
        this.saveTasks(tasks);
        return tasks[idx];
    },

    deleteTask(id) {
        this.saveTasks(this.getTasks().filter(t => t.id !== id));
    },

    addSubject(subject) {
        const subjects    = this.getSubjects();
        subject.id        = this.generateId();
        subject.createdAt = new Date().toISOString();
        subjects.push(subject);
        this.saveSubjects(subjects);
        return subject;
    },

    updateSubject(id, updates) {
        const subjects = this.getSubjects();
        const idx      = subjects.findIndex(s => s.id === id);
        if (idx === -1) { return null; }
        subjects[idx] = { ...subjects[idx], ...updates };
        this.saveSubjects(subjects);
        return subjects[idx];
    },

    deleteSubject(id) {
        this.saveSubjects(this.getSubjects().filter(s => s.id !== id));
    },

    addExam(exam) {
        const exams    = this.getExams();
        exam.id        = this.generateId();
        exam.createdAt = new Date().toISOString();
        exams.push(exam);
        this.saveExams(exams);
        return exam;
    },

    updateExam(id, updates) {
        const exams = this.getExams();
        const idx   = exams.findIndex(e => e.id === id);
        if (idx === -1) { return null; }
        exams[idx] = { ...exams[idx], ...updates };
        this.saveExams(exams);
        return exams[idx];
    },

    deleteExam(id) {
        this.saveExams(this.getExams().filter(e => e.id !== id));
    },

    toggleTaskDoneForDate(id, dateStr) {
        const tasks   = this.getTasks();
        const taskIdx = tasks.findIndex(t => t.id === id);
        if (taskIdx === -1) { return; }
        const task      = tasks[taskIdx];
        const doneDates = Array.isArray(task.doneDates)
            ? [...task.doneDates]
            : (task.doneDate ? [task.doneDate] : []);
        const doneIdx = doneDates.indexOf(dateStr);
        if (doneIdx >= 0) {
            doneDates.splice(doneIdx, 1);
        } else {
            doneDates.push(dateStr);
        }
        tasks[taskIdx] = { ...task, doneDates, doneDate: null };
        this.saveTasks(tasks);
    },

    localDateStr(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    },

    getStudyStreak() {
        const plan = this.getStudyPlan();
        const now  = new Date();
        now.setHours(0, 0, 0, 0);
        let streak = 0;
        const date = new Date(now);

        const todayStr   = this.localDateStr(date);
        const todayItems = plan[todayStr] || [];
        if (!todayItems.some(item => item.done)) {
            date.setDate(date.getDate() - 1);
        }

        for (let i = 0; i < 365; i++) {
            const dateStr = this.localDateStr(date);
            const items   = plan[dateStr] || [];
            if (items.length === 0 || !items.some(item => item.done)) { break; }
            streak++;
            date.setDate(date.getDate() - 1);
        }

        return streak;
    }
};
