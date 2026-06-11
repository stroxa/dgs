/**
 * Calendar - Aylik takvim, calisma plani ve gorev gosterimi
 */
const DgsCalendar = {
    currentMonth: new Date().getMonth(),
    currentYear:  new Date().getFullYear(),
    selectedDate: null,

    MONTH_NAMES: [
        'Ocak', 'Subat', 'Mart', 'Nisan', 'Mayis', 'Haziran',
        'Temmuz', 'Agustos', 'Eylul', 'Ekim', 'Kasim', 'Aralik'
    ],
    DAY_NAMES: ['Pzt', 'Sal', 'Car', 'Per', 'Cum', 'Cmt', 'Paz'],

    render() {
        return `
            <div class="cal-page-wrapper">
                <!-- Sol: Detay Panel -->
                <div class="cal-side-panel" id="cal-side-panel">
                    <div class="cal-side-empty" id="cal-side-empty">
                        <div class="cal-side-empty-icon">&#128197;</div>
                        <div class="cal-side-empty-text">Detay icin bir gune tiklayin</div>
                    </div>
                    <div id="day-detail-area"></div>
                </div>

                <!-- Sag: Takvim -->
                <div class="cal-main-area">
                    <div class="calendar-nav-bar">
                        <div class="calendar-title" id="calendar-title">
                            ${this.MONTH_NAMES[this.currentMonth]} ${this.currentYear}
                        </div>
                        <div class="calendar-nav-btns">
                            <button class="btn btn-ghost btn-sm" id="cal-prev">&#9664;</button>
                            <button class="btn btn-ghost btn-sm" id="cal-today">Bugun</button>
                            <button class="btn btn-ghost btn-sm" id="cal-next">&#9654;</button>
                        </div>
                    </div>

                    <div class="calendar-grid">
                        <div class="calendar-weekdays">
                            ${this.DAY_NAMES.map(d => `<div class="calendar-weekday">${d}</div>`).join('')}
                        </div>
                        <div class="calendar-days" id="calendar-days">
                            ${this.renderDays()}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    renderDays() {
        const firstDay = new Date(this.currentYear, this.currentMonth, 1);
        const lastDay  = new Date(this.currentYear, this.currentMonth + 1, 0);
        const prevLast = new Date(this.currentYear, this.currentMonth, 0);

        // Pazartesi = 0 offset (TR takvimi)
        let startOffset = firstDay.getDay() - 1;
        if (startOffset < 0) { startOffset = 6; }

        const today       = new Date();
        today.setHours(0, 0, 0, 0);
        const todayStr    = this.localDateStr(today);
        const plan        = Storage.getStudyPlan();
        const tasks       = Storage.getTasks();
        const notes       = Storage.getNotes();
        const examDateStr = Storage.getSettings().examDate || '';

        let html = '';

        // Onceki ay doldurma
        for (let i = startOffset - 1; i >= 0; i--) {
            html += `<div class="cal-day other-month">
                <div class="cal-day-num">${prevLast.getDate() - i}</div>
            </div>`;
        }

        // Bu ayin gunleri
        for (let d = 1; d <= lastDay.getDate(); d++) {
            const dateStr    = this.formatDateStr(this.currentYear, this.currentMonth + 1, d);
            const isToday    = dateStr === todayStr;
            const isPast     = dateStr < todayStr;
            const isSelected = dateStr === this.selectedDate;

            const planItems  = plan[dateStr] || [];
            const dayTasks   = this.getTasksForDate(tasks, dateStr);
            const isExamDay  = examDateStr && dateStr === examDateStr;
            const daysLeft   = examDateStr ? this.calcDaysLeftFromDate(dateStr, examDateStr) : null;

            let itemsHtml = '';
            let shown = 0;

            planItems.forEach(item => {
                const doneClass  = item.done ? ' done' : (isPast ? ' undone' : '');
                const statusHtml = item.done
                    ? '<span class="cal-status ok">&#10003;</span>'
                    : (isPast ? '<span class="cal-status fail">&#215;</span>' : '');

                if (item.videoNames && item.videoNames.length > 0) {
                    // Her video adı ayrı satır
                    item.videoNames.forEach(videoName => {
                        const label = item.subjectName + ': ' + videoName;
                        itemsHtml += `<div class="cal-item study${doneClass}">${this.esc(label)}${statusHtml}</div>`;
                    });
                } else {
                    // Video ismi yok, konu x adet göster
                    const label = item.subjectName + ' ×' + item.count;
                    itemsHtml += `<div class="cal-item study${doneClass}">${this.esc(label)}${statusHtml}</div>`;
                }
                shown++;
            });

            dayTasks.forEach(task => {
                const isRecurring = task.recurrence && task.recurrence.days && task.recurrence.days.length > 0;
                const taskDoneDates = isRecurring ? (task.doneDates || (task.doneDate ? [task.doneDate] : [])) : [];
                const isDone      = isRecurring ? taskDoneDates.includes(dateStr) : task.done;
                const doneClass   = isDone ? ' done' : (isPast ? ' undone' : '');
                const statusHtml  = isDone
                    ? '<span class="cal-status ok">&#10003;</span>'
                    : (isPast ? '<span class="cal-status fail">&#215;</span>' : '');
                itemsHtml += `<div class="cal-item task${doneClass}">${this.esc(task.title)}${statusHtml}</div>`;
                shown++;
            });

            // Notlar — createdAt tarihi bu gune esit olanlar
            const dayNotes = notes.filter(n => n.createdAt && n.createdAt.split('T')[0] === dateStr);
            dayNotes.forEach(note => {
                itemsHtml += `<div class="cal-item note">&#128221; ${this.esc(note.title || 'Not')}</div>`;
                shown++;
            });

            const countdownBadge = daysLeft !== null && daysLeft > 0 && dateStr >= todayStr
                ? `<div class="cal-exam-countdown">${daysLeft}g</div>`
                : '';

            const examDayLabel = isExamDay
                ? `<div class="cal-item cal-exam-label">Sinav Gunu</div>`
                : '';

            html += `
                <div class="cal-day${isToday ? ' today' : ''}${isPast ? ' past-day' : ''}${isSelected ? ' selected-day' : ''}${isExamDay ? ' exam-day' : ''}"
                    data-date="${dateStr}">
                    <div class="cal-day-num">${d}</div>
                    ${countdownBadge}
                    <div class="cal-items">${examDayLabel}${itemsHtml}</div>
                </div>
            `;
        }

        // Sonraki ay doldurma
        const totalCells = startOffset + lastDay.getDate();
        const remainder  = totalCells % 7;
        if (remainder > 0) {
            for (let i = 1; i <= 7 - remainder; i++) {
                html += `<div class="cal-day other-month"><div class="cal-day-num">${i}</div></div>`;
            }
        }

        return html;
    },

    renderDayDetail(dateStr) {
        const plan     = Storage.getStudyPlan();
        const tasks    = Storage.getTasks();
        const subjects = Storage.getSubjects();
        const allNotes = Storage.getNotes();

        const planItems = plan[dateStr] || [];
        const dayTasks  = this.getTasksForDate(tasks, dateStr);
        const dayNotes  = allNotes.filter(n => n.createdAt && n.createdAt.split('T')[0] === dateStr);

        // Tarih formatla
        const parts    = dateStr.split('-');
        const dateObj  = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        const weekday  = dateObj.toLocaleDateString('tr-TR', { weekday: 'long' });
        const dayMonth = dateObj.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

        const studyHtml = planItems.length === 0
            ? '<div class="dd-empty">Bu gün için çalışma planı yok</div>'
            : planItems.map((item, idx) => {
                const color     = this.getSubjectColor(item.subjectId, subjects);
                const isDone    = !!item.done;
                const videoName = item.videoNames && item.videoNames.length > 0 ? item.videoNames[0] : null;
                const subtitle  = videoName || item.subtopicName
                    || (item.count > 1 ? item.count + ' video' : null);
                return `
                    <div class="dd-plan-row">
                        <div class="task-checkbox ${isDone ? 'checked' : ''}"
                            data-toggle-plan="${dateStr}" data-plan-idx="${idx}"
                            style="flex-shrink:0;margin-top:2px">
                            ${isDone ? '&#10003;' : ''}
                        </div>
                        <div class="dd-plan-dot" style="background:${color}"></div>
                        <div class="dd-plan-body">
                            <div class="dd-plan-title ${isDone ? 'done-title' : ''}">
                                ${this.esc(item.subjectName)}
                                ${subtitle ? `<span class="dd-plan-count">— ${this.esc(subtitle)}</span>` : ''}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

        const tasksHtml = dayTasks.length === 0
            ? '<div class="dd-empty">Bu gün için görev yok</div>'
            : dayTasks.map(task => {
                const isRecurring   = task.recurrence && task.recurrence.days && task.recurrence.days.length > 0;
                const taskDoneDates = isRecurring ? (task.doneDates || (task.doneDate ? [task.doneDate] : [])) : [];
                const isDone        = isRecurring ? taskDoneDates.includes(dateStr) : task.done;
                const PRIORITY_COLORS = { high: 'var(--red)', medium: 'var(--yellow)', low: 'var(--green)' };
                const dotColor = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.medium;
                const recurBadge = isRecurring
                    ? `<span class="badge badge-accent" style="font-size:0.65rem;padding:1px 6px;margin-left:auto">&#8635;</span>`
                    : '';
                const highBadge = task.priority === 'high'
                    ? `<span class="badge badge-red" style="font-size:0.65rem;padding:1px 6px">!</span>`
                    : '';
                return `
                    <div class="dd-task-row">
                        <div class="task-checkbox ${isDone ? 'checked' : ''}"
                            data-toggle-task="${task.id}" style="flex-shrink:0">
                            ${isDone ? '&#10003;' : ''}
                        </div>
                        <div class="dd-plan-dot" style="background:${dotColor}"></div>
                        <span class="dd-task-title ${isDone ? 'done-title' : ''}">${this.esc(task.title)}</span>
                        ${highBadge}${recurBadge}
                    </div>
                `;
            }).join('');

        const notesHtml = dayNotes.length === 0
            ? '<div class="dd-empty">Bu gün için not yok</div>'
            : dayNotes.map(note => {
                const preview = (note.content || '').replace(/\n/g, ' ').slice(0, 60);
                return `
                    <div class="dd-task-row" style="align-items:flex-start;gap:10px;padding:10px 0">
                        <span style="font-size:0.9rem;flex-shrink:0;margin-top:1px">&#128221;</span>
                        <div style="flex:1;min-width:0">
                            <div class="dd-plan-title" style="font-size:0.84rem">${this.esc(note.title || 'İsimsiz Not')}</div>
                            ${preview ? `<div style="font-size:0.75rem;color:var(--text-3);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this.esc(preview)}</div>` : ''}
                            ${note.category ? `<span class="badge badge-accent" style="font-size:0.65rem;margin-top:4px">${this.esc(note.category)}</span>` : ''}
                        </div>
                    </div>
                `;
            }).join('');

        return `
            <div class="day-detail" id="day-detail">
                <div class="day-detail-date-label">${this.esc(weekday)}</div>
                <div class="day-detail-date-main">
                    <span>${this.esc(dayMonth)}</span>
                    <button class="day-detail-close" id="close-day-detail">&#10005;</button>
                </div>

                <div class="day-detail-section-label">Çalışma Planı</div>
                ${studyHtml}

                <div class="dd-section-gap"></div>
                <div class="day-detail-section-label">Görevler</div>
                ${tasksHtml}

                <div class="dd-section-gap"></div>
                <div class="day-detail-section-label">Notlar</div>
                ${notesHtml}
            </div>
        `;
    },


    // Nav butonlari sadece bir kez baglanir (onclick - ustune yazar, binmez)
    bindNavEvents() {
        const prevBtn  = document.getElementById('cal-prev');
        const nextBtn  = document.getElementById('cal-next');
        const todayBtn = document.getElementById('cal-today');

        if (prevBtn) {
            prevBtn.onclick = () => {
                this.currentMonth--;
                if (this.currentMonth < 0) { this.currentMonth = 11; this.currentYear--; }
                this.refreshDays();
            };
        }

        if (nextBtn) {
            nextBtn.onclick = () => {
                this.currentMonth++;
                if (this.currentMonth > 11) { this.currentMonth = 0; this.currentYear++; }
                this.refreshDays();
            };
        }

        if (todayBtn) {
            todayBtn.onclick = () => {
                const now = new Date();
                this.currentMonth = now.getMonth();
                this.currentYear  = now.getFullYear();
                this.refreshDays();
            };
        }
    },

    // Gun tiklama event'i - her gun grid yenilendiginde yeniden baglanir
    bindDayClickEvents() {
        const grid = document.getElementById('calendar-days');
        if (!grid) { return; }
        grid.onclick = (e) => {
            const cell = e.target.closest('.cal-day:not(.other-month)');
            if (!cell) { return; }
            const dateStr = cell.dataset.date;
            this.selectedDate = dateStr;
            this.refreshDays();

            const detailArea  = document.getElementById('day-detail-area');
            const emptyNotice = document.getElementById('cal-side-empty');
            if (detailArea) {
                detailArea.innerHTML = this.renderDayDetail(dateStr);
                this.bindDayDetailEvents();
            }
            if (emptyNotice) { emptyNotice.style.display = 'none'; }
        };
    },

    // Ilk yuklemede cagrilir
    bindEvents() {
        this.bindNavEvents();
        this.bindDayClickEvents();
    },

    bindDayDetailEvents() {
        const closeBtn = document.getElementById('close-day-detail');
        if (closeBtn) {
            closeBtn.onclick = () => {
                this.selectedDate = null;
                document.getElementById('day-detail-area').innerHTML = '';
                const emptyNotice = document.getElementById('cal-side-empty');
                if (emptyNotice) { emptyNotice.style.display = ''; }
                this.refreshDays();
            };
        }

        document.querySelectorAll('[data-toggle-plan]').forEach(el => {
            el.onclick = (e) => {
                e.stopPropagation();
                const planDateStr = el.dataset.togglePlan;
                const idx         = parseInt(el.dataset.planIdx);
                Storage.togglePlanItemDone(planDateStr, idx);
                const detailArea = document.getElementById('day-detail-area');
                if (detailArea && this.selectedDate) {
                    detailArea.innerHTML = this.renderDayDetail(this.selectedDate);
                    this.bindDayDetailEvents();
                }
            };
        });

        document.querySelectorAll('[data-toggle-task]').forEach(el => {
            el.onclick = (e) => {
                e.stopPropagation();
                const id          = el.dataset.toggleTask;
                const task        = Storage.getTasks().find(t => t.id === id);
                const isRecurring = task && task.recurrence && task.recurrence.days && task.recurrence.days.length > 0;
                if (!task) { return; }
                if (isRecurring) {
                    Storage.toggleTaskDoneForDate(id, this.selectedDate);
                } else {
                    Storage.updateTask(id, { done: !task.done });
                }
                const detailArea = document.getElementById('day-detail-area');
                if (detailArea && this.selectedDate) {
                    detailArea.innerHTML = this.renderDayDetail(this.selectedDate);
                    this.bindDayDetailEvents();
                }
            };
        });
    },

    // Sadece gun gridini ve basligi gunceller - nav listener'larina dokunmaz
    refreshDays() {
        const daysEl  = document.getElementById('calendar-days');
        const titleEl = document.getElementById('calendar-title');
        if (daysEl)  { daysEl.innerHTML = this.renderDays(); }
        if (titleEl) { titleEl.textContent = `${this.MONTH_NAMES[this.currentMonth]} ${this.currentYear}`; }
        this.bindDayClickEvents();
    },

    getTasksForDate(tasks, dateStr) {
        const dayIdx      = this.getDayIndexFromDateStr(dateStr);
        const examDateStr = Storage.getSettings().examDate || '';
        return tasks.filter(t => {
            if (t.recurrence && t.recurrence.days && t.recurrence.days.length > 0) {
                const taskCreatedDate = t.createdAt ? t.createdAt.split('T')[0] : '';
                const afterCreation   = !taskCreatedDate || dateStr >= taskCreatedDate;
                const beforeExam      = !examDateStr || dateStr <= examDateStr;
                return t.recurrence.days.includes(dayIdx) && afterCreation && beforeExam;
            }
            return t.dueDate && t.dueDate === dateStr;
        });
    },

    getDayIndexFromDateStr(dateStr) {
        const parts = dateStr.split('-');
        const date  = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        const jsDay = date.getDay(); // 0=Sun, 1=Mon ... 6=Sat
        return jsDay === 0 ? 6 : jsDay - 1; // 0=Mon ... 6=Sun
    },

    calcDaysLeftFromDate(fromDateStr, toDateStr) {
        const from = new Date(fromDateStr + 'T00:00:00');
        const to   = new Date(toDateStr   + 'T00:00:00');
        return Math.round((to - from) / 86400000);
    },

    formatDateStr(year, month, day) {
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    },

    getSubjectColor(id, subjects) {
        const s = subjects.find(s => s.id === id);
        return s ? (s.color || '#7c5af0') : '#7c5af0';
    },

    localDateStr(date) {
        const d = date || new Date();
        const y  = d.getFullYear();
        const m  = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${dd}`;
    },

    esc(text) {
        if (!text) { return ''; }
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
