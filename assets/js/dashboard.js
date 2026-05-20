/**
 * Dashboard - Ana ekran: geri sayim, zamanlayici, hizli istatistikler
 */
const Dashboard = {
    stopwatchMs:       0,
    stopwatchInterval: null,
    stopwatchRunning:  false,

    countdownMs:       0,
    countdownInterval: null,
    countdownRunning:  false,
    countdownTarget:   0,

    activeTimerTab: 'stopwatch',

    render() {
        const settings     = Storage.getSettings();
        const examDateStr  = settings.examDate || '';

        return `
            <div class="page">
                <div class="stats-grid" id="dash-stats">
                    ${this.renderStats()}
                </div>

                <div class="dashboard-grid">
                    <!-- Countdown -->
                    <div class="countdown-card dashboard-full">
                        ${this.renderCountdown(examDateStr)}
                    </div>

                    <!-- Timer -->
                    <div class="timer-card" id="timer-card">
                        <div class="timer-header">
                            <span class="timer-title">Zamanlayici</span>
                            <div class="timer-tabs">
                                <button class="timer-tab ${this.activeTimerTab === 'stopwatch' ? 'active' : ''}"
                                    id="tab-stopwatch">Kronometre</button>
                                <button class="timer-tab ${this.activeTimerTab === 'countdown' ? 'active' : ''}"
                                    id="tab-countdown">Geri Sayim</button>
                            </div>
                        </div>

                        <div id="stopwatch-panel" style="${this.activeTimerTab !== 'stopwatch' ? 'display:none' : ''}">
                            <div class="timer-display" id="stopwatch-display">
                                ${this.formatTime(this.stopwatchMs)}
                            </div>
                            <div class="timer-controls">
                                <button class="btn btn-primary" id="sw-start-stop">
                                    ${this.stopwatchRunning ? 'Durdur' : 'Baslat'}
                                </button>
                                <button class="btn btn-ghost" id="sw-reset">Sifirla</button>
                            </div>
                        </div>

                        <div id="countdown-panel" style="${this.activeTimerTab !== 'countdown' ? 'display:none' : ''}">
                            <div class="countdown-setup" id="countdown-setup" style="${this.countdownRunning || this.countdownMs > 0 ? 'display:none' : ''}">
                                <input type="number" id="cd-hours" placeholder="ss" min="0" max="23" value="0">
                                <input type="number" id="cd-minutes" placeholder="dd" min="0" max="59" value="25">
                                <input type="number" id="cd-seconds" placeholder="sn" min="0" max="59" value="0">
                            </div>
                            <div class="timer-display" id="countdown-display">
                                ${this.formatTime(this.countdownMs)}
                            </div>
                            <div class="timer-controls">
                                <button class="btn btn-primary" id="cd-start-stop">
                                    ${this.countdownRunning ? 'Durdur' : 'Baslat'}
                                </button>
                                <button class="btn btn-ghost" id="cd-reset">Sifirla</button>
                            </div>
                        </div>
                    </div>

                    <!-- Quick stats -->
                    <div class="quick-stats">
                        <div class="quick-stats-title">Genel Ozet</div>
                        ${this.renderQuickStats()}
                    </div>
                </div>

                <!-- Bottom panels -->
                <div class="dash-bottom-grid">
                    <div class="dash-panel dash-panel-full" id="today-plan-panel">
                        <div class="dash-panel-title">Bugunun Programi</div>
                        ${this.renderTodayPlan()}
                    </div>
                    <div class="dash-panel">
                        <div class="dash-panel-title">Konu Ilerlemesi</div>
                        ${this.renderSubjectProgress()}
                    </div>
                    <div class="dash-panel">
                        <div class="dash-panel-title">Son Deneme</div>
                        ${this.renderLastExam()}
                    </div>
                    <div class="dash-panel dash-panel-full">
                        <div class="dash-panel-title">Son Notlar</div>
                        ${this.renderRecentNotes()}
                    </div>
                </div>
            </div>
        `;
    },

    renderStats() {
        const subjects  = Storage.getSubjects();
        const exams     = Storage.getExams();
        const settings  = Storage.getSettings();
        const examDate  = settings.examDate ? new Date(settings.examDate) : null;

        const totalVideos     = subjects.reduce((s, sub) => s + this.getSubjectTotalVideos(sub), 0);
        const completedVideos = subjects.reduce((s, sub) => s + this.getSubjectCompletedVideos(sub), 0);
        const progressPct     = totalVideos > 0 ? Math.round((completedVideos / totalVideos) * 100) : 0;

        const lastExam     = exams.length > 0 ? exams[exams.length - 1] : null;
        const lastExamNet  = lastExam ? this.calcTotalNet(lastExam) : null;
        const targetNet    = settings.targetNet || null;
        const netGap       = targetNet !== null && lastExamNet !== null ? targetNet - lastExamNet : null;

        const daysLeft     = examDate ? Math.ceil((examDate - new Date()) / 86400000) : null;
        const streak       = Storage.getStudyStreak();

        return `
            <div class="stat-card">
                <div class="stat-label">Konu Ilerlemesi</div>
                <div class="stat-value ${progressPct >= 80 ? 'green' : progressPct >= 40 ? 'accent' : ''}">${progressPct}%</div>
                <div class="stat-sub">${completedVideos} / ${totalVideos} video</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Calisma Serisi</div>
                <div class="stat-value ${streak >= 7 ? 'green' : streak >= 3 ? 'accent' : ''}">${streak}</div>
                <div class="stat-sub">gun ust uste</div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Son Deneme Neti</div>
                <div class="stat-value ${lastExamNet !== null && netGap !== null && netGap <= 0 ? 'green' : 'accent'}">
                    ${lastExamNet !== null ? lastExamNet.toFixed(1) : '-'}
                </div>
                <div class="stat-sub">
                    ${netGap !== null
                        ? (netGap <= 0
                            ? 'hedefe ulastin!'
                            : 'hedefe ' + netGap.toFixed(1) + ' net kaldi')
                        : (lastExam ? lastExam.name || 'son deneme' : 'henuz deneme yok')}
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-label">Sinava Kalan</div>
                <div class="stat-value ${daysLeft !== null && daysLeft <= 30 ? 'yellow' : 'accent'}">
                    ${daysLeft !== null ? daysLeft : '-'}
                </div>
                <div class="stat-sub">gun</div>
            </div>
        `;
    },

    renderCountdown(examDateStr) {
        const settings  = Storage.getSettings();
        const targetNet = settings.targetNet || '';
        const daysLeft  = this.calcDaysLeft(examDateStr);

        let displayClass = '';
        let subText = '';

        if (!examDateStr) {
            subText = 'Sinav tarihi girilmedi';
        } else if (daysLeft < 0) {
            subText = 'Sinav gunu gecmis';
            displayClass = 'red';
        } else if (daysLeft === 0) {
            subText = 'Bugun sinav gunu!';
            displayClass = 'yellow';
        } else if (daysLeft <= 30) {
            subText = `${new Date(examDateStr).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} tarihine kadar`;
            displayClass = 'yellow';
        } else {
            subText = `${new Date(examDateStr).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} tarihine kadar`;
        }

        return `
            <div class="countdown-label">DGS SINAV GERI SAYIMI</div>
            <div class="countdown-display ${displayClass}">
                ${daysLeft !== null ? Math.abs(daysLeft) : '--'}
            </div>
            <div class="countdown-sub">${subText}</div>
            <div class="countdown-date-form">
                <input type="date" id="exam-date-input" value="${examDateStr}"
                    style="color-scheme:dark">
                <button class="btn btn-ghost btn-sm" id="save-exam-date">Kaydet</button>
            </div>
            <div class="countdown-date-form" style="margin-top:8px">
                <input type="number" id="target-net-input" value="${targetNet}"
                    placeholder="Hedef net" min="0" max="80" style="width:110px">
                <button class="btn btn-ghost btn-sm" id="save-target-net">Hedef Kaydet</button>
                <span style="font-size:0.78rem;color:var(--text-3)">/ 80 net</span>
            </div>
        `;
    },

    renderQuickStats() {
        const subjects = Storage.getSubjects();
        const tasks    = Storage.getTasks();
        const exams    = Storage.getExams();

        const todayStr   = new Date().toISOString().split('T')[0];
        const jsDay      = new Date().getDay();
        const todayIdx   = jsDay === 0 ? 6 : jsDay - 1;
        const pendingTasks = tasks.filter(t => {
            if (t.recurrence && t.recurrence.days && t.recurrence.days.length > 0) {
                const doneDates = t.doneDates || (t.doneDate ? [t.doneDate] : []);
                return t.recurrence.days.includes(todayIdx) && !doneDates.includes(todayStr);
            }
            return !t.done;
        }).length;
        const totalSubjects  = subjects.length;

        const avgNet = exams.length > 0
            ? (exams.reduce((s, e) => s + this.calcTotalNet(e), 0) / exams.length).toFixed(1)
            : '-';

        const lastNetValues = exams.slice(-5).map(e => this.calcTotalNet(e));
        const trend = lastNetValues.length >= 2
            ? (lastNetValues[lastNetValues.length - 1] - lastNetValues[0] >= 0 ? '+' : '')
              + (lastNetValues[lastNetValues.length - 1] - lastNetValues[0]).toFixed(1)
            : '-';

        const streak = Storage.getStudyStreak();

        return `
            <div class="quick-stat-row">
                <span class="quick-stat-name">Bekleyen Gorev</span>
                <span class="quick-stat-val">${pendingTasks}</span>
            </div>
            <div class="quick-stat-row">
                <span class="quick-stat-name">Konu Sayisi</span>
                <span class="quick-stat-val">${totalSubjects}</span>
            </div>
            <div class="quick-stat-row">
                <span class="quick-stat-name">Ortalama Net</span>
                <span class="quick-stat-val">${avgNet}</span>
            </div>
            <div class="quick-stat-row">
                <span class="quick-stat-name">Net Trendi (son 5)</span>
                <span class="quick-stat-val">${trend}</span>
            </div>
            <div class="quick-stat-row">
                <span class="quick-stat-name">Calisma Serisi</span>
                <span class="quick-stat-val">${streak > 0 ? streak + ' gun' : '-'}</span>
            </div>
        `;
    },

    renderTodayPlan() {
        const todayStr  = new Date().toISOString().split('T')[0];
        const jsDay     = new Date().getDay();
        const todayIdx  = jsDay === 0 ? 6 : jsDay - 1;
        const plan      = Storage.getStudyPlan();
        const tasks     = Storage.getTasks();
        const subjects  = Storage.getSubjects();
        const todayPlan = plan[todayStr] || [];

        const todayTasks = tasks.filter(t => {
            if (t.recurrence && t.recurrence.days && t.recurrence.days.length > 0) {
                return t.recurrence.days.includes(todayIdx);
            }
            return t.dueDate && t.dueDate.startsWith(todayStr);
        });

        if (todayPlan.length === 0 && todayTasks.length === 0) {
            return `<div id="today-plan-body"><div class="dash-empty">Bugun icin program yok</div></div>`;
        }

        const planHtml = todayPlan.map((item, idx) => {
            const subject   = subjects.find(s => s.id === item.subjectId);
            const color     = subject ? (subject.color || '#7c5af0') : '#7c5af0';
            const itemStyle = item.done ? 'opacity:0.5;text-decoration:line-through' : '';
            const videos    = item.videoNames && item.videoNames.length > 0
                ? item.videoNames.map(v => `<div class="today-plan-video">${this.esc(v)}</div>`).join('')
                : '';
            return `
                <div class="today-plan-item" style="${itemStyle}">
                    <div class="today-plan-header">
                        <div class="task-checkbox ${item.done ? 'checked' : ''}"
                            data-dash-plan-idx="${idx}" style="flex-shrink:0">
                            ${item.done ? '&#10003;' : ''}
                        </div>
                        <div class="color-dot" style="background:${color}"></div>
                        <span class="today-plan-subject">${this.esc(item.subjectName)}</span>
                        <span class="today-plan-count">${item.count} video</span>
                    </div>
                    ${videos ? `<div class="today-plan-videos">${videos}</div>` : ''}
                </div>
            `;
        }).join('');

        const tasksHtml = todayTasks.map(task => {
            const PRIORITIES  = { high: 'var(--red)', medium: 'var(--yellow)', low: 'var(--green)' };
            const isRecurring = task.recurrence && task.recurrence.days && task.recurrence.days.length > 0;
            const doneDates   = isRecurring ? (task.doneDates || (task.doneDate ? [task.doneDate] : [])) : [];
            const isDone      = isRecurring ? doneDates.includes(todayStr) : task.done;
            const color       = PRIORITIES[task.priority] || PRIORITIES.medium;
            return `
                <div class="today-task-item" style="${isDone ? 'opacity:0.5;text-decoration:line-through' : ''}">
                    <div class="priority-dot" style="background:${color}"></div>
                    <span>${this.esc(task.title)}</span>
                </div>
            `;
        }).join('');

        return `
            <div id="today-plan-body">
                <div class="today-plan-grid">
                    ${planHtml}
                    ${tasksHtml ? `<div class="today-tasks-block">${tasksHtml}</div>` : ''}
                </div>
            </div>
        `;
    },

    renderSubjectProgress() {
        const subjects = Storage.getSubjects();
        if (subjects.length === 0) {
            return `<div class="dash-empty">Henuz konu eklenmedi</div>`;
        }
        return subjects.map(sub => {
            const total     = this.getSubjectTotalVideos(sub);
            const completed = this.getSubjectCompletedVideos(sub);
            const pct       = total > 0 ? Math.round((completed / total) * 100) : 0;
            const color     = sub.color || '#7c5af0';
            const fillClass = pct >= 80 ? 'green' : pct >= 40 ? '' : 'yellow';
            return `
                <div class="dash-subject-row">
                    <div class="dash-subject-info">
                        <div class="color-dot" style="background:${color}"></div>
                        <span class="dash-subject-name">${this.esc(sub.name)}</span>
                        <span class="dash-subject-pct">${pct}%</span>
                    </div>
                    <div class="progress">
                        <div class="progress-fill ${fillClass}" style="width:${pct}%"></div>
                    </div>
                    <div class="dash-subject-count">${completed} / ${total} video</div>
                </div>
            `;
        }).join('');
    },

    renderLastExam() {
        const exams = Storage.getExams();
        if (exams.length === 0) {
            return `<div class="dash-empty">Henuz deneme eklenmedi</div>`;
        }
        const exam      = exams[exams.length - 1];
        const totalNet  = this.calcTotalNet(exam);
        const sections  = exam.sections || [];
        const dateLabel = exam.date
            ? new Date(exam.date + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
            : '';

        return `
            <div class="last-exam-name">${this.esc(exam.name || 'Isimsiz Deneme')}</div>
            ${dateLabel ? `<div class="last-exam-date">${dateLabel}</div>` : ''}
            <div class="last-exam-net">
                <span class="last-exam-net-val">${totalNet.toFixed(2)}</span>
                <span class="last-exam-net-label">toplam net</span>
            </div>
            <div class="last-exam-sections">
                ${sections.map(sec => {
                    const net = Number(sec.correct || 0) - Number(sec.wrong || 0) / 4;
                    return `
                        <div class="last-exam-sec">
                            <div class="last-exam-sec-name">${this.esc(sec.name)}</div>
                            <div class="last-exam-sec-net">${net.toFixed(2)} net</div>
                            <div class="last-exam-sec-detail">${sec.correct}D / ${sec.wrong}Y</div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    renderRecentNotes() {
        const notes = Storage.getNotes().slice(-3).reverse();
        if (notes.length === 0) {
            return `<div class="dash-empty">Henuz not eklenmedi</div>`;
        }
        return `
            <div class="recent-notes-grid">
                ${notes.map(note => {
                    const date    = new Date(note.updatedAt || note.createdAt)
                        .toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
                    const preview = (note.content || '').replace(/\n/g, ' ').slice(0, 100);
                    return `
                        <div class="recent-note-card" data-nav="notes">
                            <div class="recent-note-header">
                                <span class="recent-note-title">${this.esc(note.title)}</span>
                                <span class="recent-note-date">${date}</span>
                            </div>
                            ${note.category
                                ? `<span class="badge badge-accent" style="margin-bottom:6px">${this.esc(note.category)}</span>`
                                : ''}
                            ${preview ? `<div class="recent-note-preview">${this.esc(preview)}</div>` : ''}
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    bindEvents() {
        // Panel navigasyon linkleri
        document.querySelectorAll('[data-nav]').forEach(el => {
            el.addEventListener('click', () => App.navigateTo(el.dataset.nav));
        });

        // Countdown + target net
        this.bindCountdownEvents();

        // Today plan toggles
        this.bindTodayPlanEvents();

        // Timer tabs
        document.getElementById('tab-stopwatch')?.addEventListener('click', () => {
            this.activeTimerTab = 'stopwatch';
            document.getElementById('tab-stopwatch').classList.add('active');
            document.getElementById('tab-countdown').classList.remove('active');
            document.getElementById('stopwatch-panel').style.display = '';
            document.getElementById('countdown-panel').style.display = 'none';
        });

        document.getElementById('tab-countdown')?.addEventListener('click', () => {
            this.activeTimerTab = 'countdown';
            document.getElementById('tab-countdown').classList.add('active');
            document.getElementById('tab-stopwatch').classList.remove('active');
            document.getElementById('countdown-panel').style.display = '';
            document.getElementById('stopwatch-panel').style.display = 'none';
        });

        // Stopwatch
        document.getElementById('sw-start-stop')?.addEventListener('click', () => {
            if (this.stopwatchRunning) {
                this.pauseStopwatch();
            } else {
                this.startStopwatch();
            }
        });

        document.getElementById('sw-reset')?.addEventListener('click', () => {
            this.resetStopwatch();
        });

        // Countdown
        document.getElementById('cd-start-stop')?.addEventListener('click', () => {
            if (this.countdownRunning) {
                this.pauseCountdown();
            } else {
                this.startCountdown();
            }
        });

        document.getElementById('cd-reset')?.addEventListener('click', () => {
            this.resetCountdown();
        });
    },

    bindCountdownEvents() {
        const saveExamBtn = document.getElementById('save-exam-date');
        if (saveExamBtn) {
            saveExamBtn.onclick = () => {
                const val      = document.getElementById('exam-date-input')?.value || '';
                const settings = Storage.getSettings();
                settings.examDate = val;
                Storage.saveSettings(settings);
                this.refreshCountdown();
                document.getElementById('dash-stats').innerHTML = this.renderStats();
                App.showToast('Sinav tarihi kaydedildi', 'success');
            };
        }

        const saveNetBtn = document.getElementById('save-target-net');
        if (saveNetBtn) {
            saveNetBtn.onclick = () => {
                const val      = parseInt(document.getElementById('target-net-input')?.value) || 0;
                const settings = Storage.getSettings();
                settings.targetNet = val > 0 ? val : null;
                Storage.saveSettings(settings);
                this.refreshCountdown();
                document.getElementById('dash-stats').innerHTML = this.renderStats();
                App.showToast('Hedef net kaydedildi', 'success');
            };
        }
    },

    refreshCountdown() {
        const examDateStr = Storage.getSettings().examDate || '';
        const card = document.querySelector('.countdown-card');
        if (card) {
            card.innerHTML = this.renderCountdown(examDateStr);
            this.bindCountdownEvents();
        }
    },

    bindTodayPlanEvents() {
        const todayStr = new Date().toISOString().split('T')[0];
        document.querySelectorAll('[data-dash-plan-idx]').forEach(el => {
            el.onclick = () => {
                const idx = parseInt(el.dataset.dashPlanIdx);
                Storage.togglePlanItemDone(todayStr, idx);
                const panel = document.getElementById('today-plan-panel');
                if (panel) {
                    panel.innerHTML = `
                        <div class="dash-panel-title">Bugunun Programi</div>
                        ${this.renderTodayPlan()}
                    `;
                    this.bindTodayPlanEvents();
                }
            };
        });
    },

    // --- Stopwatch ---

    startStopwatch() {
        if (this.stopwatchRunning) { return; }
        this.stopwatchRunning = true;
        const startTime = Date.now() - this.stopwatchMs;
        this.stopwatchInterval = setInterval(() => {
            this.stopwatchMs = Date.now() - startTime;
            const el = document.getElementById('stopwatch-display');
            if (el) { el.textContent = this.formatTime(this.stopwatchMs); }
        }, 100);
        const btn = document.getElementById('sw-start-stop');
        if (btn) { btn.textContent = 'Durdur'; }
    },

    pauseStopwatch() {
        this.stopwatchRunning = false;
        clearInterval(this.stopwatchInterval);
        this.stopwatchInterval = null;
        const btn = document.getElementById('sw-start-stop');
        if (btn) { btn.textContent = 'Devam'; }
    },

    resetStopwatch() {
        this.stopwatchRunning = false;
        clearInterval(this.stopwatchInterval);
        this.stopwatchInterval = null;
        this.stopwatchMs = 0;
        const el = document.getElementById('stopwatch-display');
        if (el) { el.textContent = this.formatTime(0); }
        const btn = document.getElementById('sw-start-stop');
        if (btn) { btn.textContent = 'Baslat'; }
    },

    // --- Countdown timer ---

    startCountdown() {
        if (this.countdownRunning) { return; }

        if (this.countdownMs === 0) {
            const h = parseInt(document.getElementById('cd-hours')?.value  || 0);
            const m = parseInt(document.getElementById('cd-minutes')?.value || 25);
            const s = parseInt(document.getElementById('cd-seconds')?.value || 0);
            this.countdownMs = (h * 3600 + m * 60 + s) * 1000;
        }

        if (this.countdownMs <= 0) {
            App.showToast('Gecerli bir sure girin', 'warning');
            return;
        }

        const setup = document.getElementById('countdown-setup');
        if (setup) { setup.style.display = 'none'; }

        this.countdownRunning = true;
        const endTime = Date.now() + this.countdownMs;

        this.countdownInterval = setInterval(() => {
            this.countdownMs = Math.max(0, endTime - Date.now());
            const el = document.getElementById('countdown-display');
            if (el) { el.textContent = this.formatTime(this.countdownMs); }

            if (this.countdownMs <= 0) {
                this.countdownRunning = false;
                clearInterval(this.countdownInterval);
                this.countdownInterval = null;
                App.showToast('Sure doldu!', 'success');
                const btn = document.getElementById('cd-start-stop');
                if (btn) { btn.textContent = 'Baslat'; }
            }
        }, 200);

        const btn = document.getElementById('cd-start-stop');
        if (btn) { btn.textContent = 'Durdur'; }
    },

    pauseCountdown() {
        this.countdownRunning = false;
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
        const btn = document.getElementById('cd-start-stop');
        if (btn) { btn.textContent = 'Devam'; }
    },

    resetCountdown() {
        this.countdownRunning = false;
        clearInterval(this.countdownInterval);
        this.countdownInterval = null;
        this.countdownMs = 0;
        const el = document.getElementById('countdown-display');
        if (el) { el.textContent = this.formatTime(0); }
        const btn = document.getElementById('cd-start-stop');
        if (btn) { btn.textContent = 'Baslat'; }
        const setup = document.getElementById('countdown-setup');
        if (setup) { setup.style.display = ''; }
    },

    // --- Helpers ---

    formatTime(ms) {
        const totalSec = Math.floor(ms / 1000);
        const h = Math.floor(totalSec / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        const pad = (n) => String(n).padStart(2, '0');
        if (h > 0) {
            return `${pad(h)}:${pad(m)}:${pad(s)}`;
        }
        return `${pad(m)}:${pad(s)}`;
    },

    calcDaysLeft(dateStr) {
        if (!dateStr) { return null; }
        const target = new Date(dateStr);
        const today  = new Date();
        today.setHours(0, 0, 0, 0);
        target.setHours(0, 0, 0, 0);
        return Math.ceil((target - today) / 86400000);
    },

    calcTotalNet(exam) {
        if (!exam.sections) { return 0; }
        return exam.sections.reduce((sum, sec) => {
            const d = Number(sec.correct || 0);
            const y = Number(sec.wrong   || 0);
            return sum + (d - y / 4);
        }, 0);
    },

    getSubjectTotalVideos(subject) {
        if (subject.subtopics && subject.subtopics.length > 0) {
            return subject.subtopics.reduce((s, st) => s + (Number(st.videoCount) || 0), 0);
        }
        return Number(subject.totalVideos) || 0;
    },

    getSubjectCompletedVideos(subject) {
        if (subject.subtopics && subject.subtopics.length > 0) {
            return subject.subtopics.reduce((s, st) => s + (Number(st.completedCount) || 0), 0);
        }
        return Number(subject.completedVideos) || 0;
    },

    destroy() {
        clearInterval(this.stopwatchInterval);
        clearInterval(this.countdownInterval);
    },

    esc(text) {
        if (!text) { return ''; }
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
