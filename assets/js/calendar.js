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
            <div class="page">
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

                <div id="day-detail-area"></div>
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
        const todayStr    = today.toISOString().split('T')[0];
        const plan        = Storage.getStudyPlan();
        const tasks       = Storage.getTasks();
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
            const maxShow = 3;
            let shown = 0;

            planItems.slice(0, 2).forEach(item => {
                if (shown >= maxShow) { return; }
                const label      = item.videoNames && item.videoNames.length > 0
                    ? item.subjectName + ': ' + item.videoNames[0]
                    : item.subjectName + ' x' + item.count;
                const doneClass  = isPast ? (item.done ? ' done' : ' undone') : '';
                const statusHtml = isPast
                    ? (item.done ? '<span class="cal-status ok">&#10003;</span>'
                                 : '<span class="cal-status fail">&#215;</span>')
                    : '';
                itemsHtml += `<div class="cal-item study${doneClass}">${this.esc(label)}${statusHtml}</div>`;
                shown++;
            });

            dayTasks.slice(0, maxShow - shown).forEach(task => {
                const isRecurring = task.recurrence && task.recurrence.days && task.recurrence.days.length > 0;
                const taskDoneDates = isRecurring ? (task.doneDates || (task.doneDate ? [task.doneDate] : [])) : [];
                const isDone      = isRecurring ? taskDoneDates.includes(dateStr) : task.done;
                const doneClass   = isPast ? (isDone ? ' done' : ' undone') : '';
                const statusHtml  = isPast
                    ? (isDone ? '<span class="cal-status ok">&#10003;</span>'
                              : '<span class="cal-status fail">&#215;</span>')
                    : '';
                itemsHtml += `<div class="cal-item task${doneClass}">${this.esc(task.title)}${statusHtml}</div>`;
                shown++;
            });

            const totalMore = (planItems.length + dayTasks.length) - shown;
            const moreHtml  = totalMore > 0 ? `<div class="cal-more">+${totalMore} daha</div>` : '';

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
                    <div class="cal-items">${examDayLabel}${itemsHtml}${moreHtml}</div>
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

        const planItems = plan[dateStr] || [];
        const dayTasks  = this.getTasksForDate(tasks, dateStr);
        const todayStr  = new Date().toISOString().split('T')[0];

        // Tarih formatla (UTC offset sorununu onle)
        const parts    = dateStr.split('-');
        const dateObj  = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        const dateLabel = dateObj.toLocaleDateString('tr-TR', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });

        let studyHtml = planItems.length === 0
            ? '<div style="color:var(--text-3);font-size:0.82rem">Bu gun icin calisma plani yok</div>'
            : planItems.map((item, idx) => {
                const color = this.getSubjectColor(item.subjectId, subjects);
                const videoListHtml = item.videoNames && item.videoNames.length > 0
                    ? item.videoNames.map(v => `
                        <div style="font-size:0.78rem;color:var(--text-2);padding-left:16px;
                            border-left:2px solid rgba(124,90,240,0.3);margin-top:3px">
                            ${this.esc(v)}
                        </div>`).join('')
                    : '';
                const titleStyle = item.done ? 'font-weight:500;text-decoration:line-through;color:var(--text-3)' : 'font-weight:500';
                return `
                    <div style="padding:8px 0;border-bottom:1px solid var(--border)">
                        <div style="display:flex;align-items:center;gap:8px;font-size:0.85rem">
                            <div class="task-checkbox ${item.done ? 'checked' : ''}"
                                data-toggle-plan="${dateStr}" data-plan-idx="${idx}">
                                ${item.done ? '&#10003;' : ''}
                            </div>
                            <div class="color-dot" style="background:${color}"></div>
                            <span style="${titleStyle}">${this.esc(item.subjectName)}</span>
                            <span style="margin-left:auto;color:var(--text-3)">${item.count} video</span>
                        </div>
                        ${videoListHtml}
                    </div>
                `;
            }).join('');

        let tasksHtml = dayTasks.length === 0
            ? '<div style="color:var(--text-3);font-size:0.82rem">Bu gun icin gorev yok</div>'
            : dayTasks.map(task => {
                const isRecurring   = task.recurrence && task.recurrence.days && task.recurrence.days.length > 0;
                const taskDoneDates = isRecurring ? (task.doneDates || (task.doneDate ? [task.doneDate] : [])) : [];
                const isDone        = isRecurring ? taskDoneDates.includes(dateStr) : task.done;
                const recurLabel  = isRecurring
                    ? `<span style="font-size:0.72rem;color:var(--accent-text);background:var(--accent-dim);
                        padding:1px 5px;border-radius:3px;margin-left:auto">&#8635;</span>`
                    : '';
                return `
                    <div style="display:flex;align-items:center;gap:10px;padding:8px 0;
                        border-bottom:1px solid var(--border);font-size:0.85rem">
                        <div class="task-checkbox ${isDone ? 'checked' : ''}" data-toggle-task="${task.id}">
                            ${isDone ? '&#10003;' : ''}
                        </div>
                        <span style="${isDone ? 'text-decoration:line-through;color:var(--text-3)' : ''}">
                            ${this.esc(task.title)}
                        </span>
                        ${task.priority === 'high' ? `<span class="badge badge-red">Yuksek</span>` : ''}
                        ${recurLabel}
                    </div>
                `;
            }).join('');

        return `
            <div class="day-detail" id="day-detail">
                <div class="day-detail-header">
                    <span class="day-detail-title">${dateLabel}</span>
                    <button class="btn btn-ghost btn-sm" id="close-day-detail">&#10005;</button>
                </div>
                <div class="day-detail-section">
                    <div class="day-detail-section-title">Calisma Plani</div>
                    ${studyHtml}
                </div>
                <div class="day-detail-section">
                    <div class="day-detail-section-title">Gorevler</div>
                    ${tasksHtml}
                </div>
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

            const detailArea = document.getElementById('day-detail-area');
            if (detailArea) {
                detailArea.innerHTML = this.renderDayDetail(dateStr);
                this.bindDayDetailEvents();
                detailArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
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

    esc(text) {
        if (!text) { return ''; }
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
