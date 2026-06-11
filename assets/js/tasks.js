/**
 * Tasks - Gorev yonetimi
 */
const Tasks = {
    activeFilter: 'pending',
    searchQuery:  '',

    PRIORITIES: {
        high:   { label: 'Yuksek', color: 'var(--red)' },
        medium: { label: 'Orta',   color: 'var(--yellow)' },
        low:    { label: 'Dusuk',  color: 'var(--green)' }
    },

    DAY_NAMES: ['Pzt', 'Sal', 'Car', 'Per', 'Cum', 'Cmt', 'Paz'],

    render() {
        const tasks    = this.getFilteredTasks();
        const allTasks = Storage.getTasks();
        const todayStr = Storage.localDateStr(new Date());
        const todayIdx = this.getTodayDayIndex();
        const pending  = allTasks.filter(t => this.isTaskPending(t, todayIdx, todayStr)).length;
        const done     = allTasks.filter(t => this.isTaskDone(t, todayStr)).length;

        return `
            <div class="page">
                <div class="tasks-toolbar">
                    <div>
                        <div class="section-title">Gorevler</div>
                        <div class="section-desc">${pending} bekleyen, ${done} tamamlanan</div>
                    </div>
                    <button class="btn btn-primary btn-sm" id="add-task-btn">Gorev Ekle</button>
                </div>

                <div style="display:flex;gap:6px;margin-bottom:12px">
                    <button class="filter-chip ${this.activeFilter === 'pending' ? 'active' : ''}"
                        data-filter="pending">Bekleyenler</button>
                    <button class="filter-chip ${this.activeFilter === 'done' ? 'active' : ''}"
                        data-filter="done">Tamamlananlar</button>
                    <button class="filter-chip ${this.activeFilter === 'all' ? 'active' : ''}"
                        data-filter="all">Tumu</button>
                </div>
                <div style="margin-bottom:20px">
                    <input type="text" id="task-search-input" placeholder="Gorev ara..."
                        value="${this.esc(this.searchQuery)}"
                        style="width:100%;max-width:340px">
                </div>

                ${tasks.length === 0
                    ? `<div class="empty-state">
                        <div class="empty-icon">&#9989;</div>
                        <div class="empty-title">
                            ${this.activeFilter === 'done' ? 'Tamamlanan gorev yok' : 'Bekleyen gorev yok'}
                        </div>
                        <div class="empty-desc">
                            ${this.activeFilter === 'pending' || this.activeFilter === 'all'
                                ? '"Gorev Ekle" butonuyla gorev olustur' : ''}
                        </div>
                       </div>`
                    : `<div class="task-list">${tasks.map(t => this.renderTaskItem(t)).join('')}</div>`
                }
            </div>
        `;
    },

    renderTaskItem(task) {
        const priority    = this.PRIORITIES[task.priority] || this.PRIORITIES.medium;
        const todayStr    = Storage.localDateStr(new Date());
        const isRecurring = task.recurrence && task.recurrence.days && task.recurrence.days.length > 0;
        const doneDates   = isRecurring ? (task.doneDates || (task.doneDate ? [task.doneDate] : [])) : [];
        const isDone      = isRecurring ? doneDates.includes(todayStr) : task.done;

        const dueLabel = !isRecurring && task.dueDate
            ? new Date(task.dueDate + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
            : '';

        const recurBadge = isRecurring
            ? `<span class="recur-days-display">
                ${this.DAY_NAMES.map((name, i) => `
                    <span class="recur-day-pip ${task.recurrence.days.includes(i) ? 'active' : ''}">${name}</span>
                `).join('')}
               </span>`
            : '';

        return `
            <div class="task-item ${isDone ? 'done' : ''}" data-task-id="${task.id}">
                <div class="task-checkbox ${isDone ? 'checked' : ''}"
                    data-toggle="${task.id}" title="Durumu degistir">
                    ${isDone ? '&#10003;' : ''}
                </div>
                <div class="task-content">
                    <div class="task-title">${this.esc(task.title)}</div>
                    <div class="task-meta">
                        <div class="priority-dot" style="background:${priority.color}"></div>
                        <span>${priority.label}</span>
                        ${dueLabel ? `<span>&#8226; ${dueLabel}</span>` : ''}
                        ${task.category ? `<span>&#8226; ${this.esc(task.category)}</span>` : ''}
                        ${recurBadge}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-ghost btn-icon btn-sm" data-action="edit-task" data-id="${task.id}" title="Duzenle">&#9998;</button>
                    <button class="btn btn-ghost btn-icon btn-sm" data-action="delete-task" data-id="${task.id}" title="Sil">&#215;</button>
                </div>
            </div>
        `;
    },

    bindEvents() {
        document.getElementById('add-task-btn')?.addEventListener('click', () => {
            this.showTaskModal(null);
        });

        // Filter chips
        document.querySelectorAll('.filter-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                this.activeFilter = chip.dataset.filter;
                App.navigateTo('tasks');
            });
        });

        // Checkbox toggle
        document.querySelectorAll('[data-toggle]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                const id          = el.dataset.toggle;
                const task        = Storage.getTasks().find(t => t.id === id);
                const isRecurring = task && task.recurrence && task.recurrence.days && task.recurrence.days.length > 0;
                if (!task) { return; }
                if (isRecurring) {
                    const todayStr = Storage.localDateStr(new Date());
                    Storage.toggleTaskDoneForDate(id, todayStr);
                } else {
                    Storage.updateTask(id, { done: !task.done });
                }
                App.navigateTo('tasks');
            });
        });

        // Arama
        document.getElementById('task-search-input')?.addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            const list = document.querySelector('.task-list');
            const empty = document.querySelector('.empty-state');
            const tasks = this.getFilteredTasks();
            if (list) {
                list.innerHTML = tasks.map(t => this.renderTaskItem(t)).join('');
                this.rebindTaskActions();
                this.rebindCheckboxes();
            } else if (tasks.length > 0 && empty) {
                empty.outerHTML = `<div class="task-list">${tasks.map(t => this.renderTaskItem(t)).join('')}</div>`;
                this.rebindTaskActions();
                this.rebindCheckboxes();
            }
        });

        // Card actions
        this.rebindTaskActions();
    },

    rebindTaskActions() {
        document.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                const id     = btn.dataset.id;
                if (action === 'edit-task')   { this.showTaskModal(id); }
                if (action === 'delete-task') { this.confirmDeleteTask(id); }
            });
        });
    },

    rebindCheckboxes() {
        document.querySelectorAll('[data-toggle]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                const id          = el.dataset.toggle;
                const task        = Storage.getTasks().find(t => t.id === id);
                const isRecurring = task && task.recurrence && task.recurrence.days && task.recurrence.days.length > 0;
                if (!task) { return; }
                if (isRecurring) {
                    const todayStr = Storage.localDateStr(new Date());
                    Storage.toggleTaskDoneForDate(id, todayStr);
                } else {
                    Storage.updateTask(id, { done: !task.done });
                }
                App.navigateTo('tasks');
            });
        });
    },

    showTaskModal(id) {
        const task         = id ? Storage.getTasks().find(t => t.id === id) : null;
        const existingDays = task && task.recurrence ? task.recurrence.days : [];
        const isRecurring  = existingDays.length > 0;

        const CATEGORIES = ['Matematik', 'Turkce', 'Sosyal', 'Fen', 'Genel', 'Diger'];

        App.openModal(task ? 'Gorevi Duzenle' : 'Gorev Ekle', `
            <div class="form-group">
                <label class="form-label">Baslik</label>
                <input type="text" id="task-title-input" placeholder="Gorev basligi"
                    value="${task ? this.esc(task.title) : ''}">
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label class="form-label">Oncelik</label>
                    <select id="task-priority-input">
                        <option value="high"   ${task && task.priority === 'high'   ? 'selected' : ''}>Yuksek</option>
                        <option value="medium" ${!task || task.priority === 'medium' ? 'selected' : ''}>Orta</option>
                        <option value="low"    ${task && task.priority === 'low'    ? 'selected' : ''}>Dusuk</option>
                    </select>
                </div>
                <div class="form-group" id="due-date-group" style="${isRecurring ? 'display:none' : ''}">
                    <label class="form-label">Son Tarih</label>
                    <input type="date" id="task-due-input"
                        value="${task && !isRecurring ? (task.dueDate || '') : ''}"
                        style="color-scheme:dark">
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">Tekrar</label>
                <div class="recur-presets">
                    <button type="button" class="btn btn-ghost btn-sm recur-preset" data-preset="none">Yok</button>
                    <button type="button" class="btn btn-ghost btn-sm recur-preset" data-preset="daily">Her gun</button>
                    <button type="button" class="btn btn-ghost btn-sm recur-preset" data-preset="weekday">Hafta ici</button>
                    <button type="button" class="btn btn-ghost btn-sm recur-preset" data-preset="weekend">Haftasonu</button>
                </div>
                <div class="recur-days" id="recur-days">
                    ${this.DAY_NAMES.map((name, i) => `
                        <button type="button" class="recur-day-btn ${existingDays.includes(i) ? 'active' : ''}"
                            data-day="${i}">${name}</button>
                    `).join('')}
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">Kategori</label>
                <select id="task-category-input">
                    <option value="">Sec (opsiyonel)</option>
                    ${CATEGORIES.map(cat => `
                        <option value="${this.esc(cat)}" ${task && task.category === cat ? 'selected' : ''}>
                            ${this.esc(cat)}
                        </option>
                    `).join('')}
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Notlar (opsiyonel)</label>
                <textarea id="task-notes-input" placeholder="Ek notlar..." style="min-height:80px">${task ? this.esc(task.notes || '') : ''}</textarea>
            </div>
            ${task ? `<input type="hidden" id="task-edit-id" value="${task.id}">` : ''}
        `, () => {
            this.saveTask(id);
        });

        this.bindRecurDayButtons();
    },

    bindRecurDayButtons() {
        document.querySelectorAll('.recur-day-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.classList.toggle('active');
                this.updateDueDateVisibility();
            });
        });

        document.querySelectorAll('.recur-preset').forEach(btn => {
            btn.addEventListener('click', () => {
                const preset  = btn.dataset.preset;
                const dayBtns = document.querySelectorAll('.recur-day-btn');
                dayBtns.forEach(b => b.classList.remove('active'));
                if (preset === 'daily') {
                    dayBtns.forEach(b => b.classList.add('active'));
                } else if (preset === 'weekday') {
                    dayBtns.forEach(b => { if (parseInt(b.dataset.day) <= 4) { b.classList.add('active'); } });
                } else if (preset === 'weekend') {
                    dayBtns.forEach(b => { if (parseInt(b.dataset.day) >= 5) { b.classList.add('active'); } });
                }
                this.updateDueDateVisibility();
            });
        });
    },

    updateDueDateVisibility() {
        const hasRecur = document.querySelectorAll('.recur-day-btn.active').length > 0;
        const group    = document.getElementById('due-date-group');
        if (group) { group.style.display = hasRecur ? 'none' : ''; }
    },

    saveTask(id) {
        const title    = document.getElementById('task-title-input')?.value?.trim();
        const priority = document.getElementById('task-priority-input')?.value || 'medium';
        const category = document.getElementById('task-category-input')?.value || '';
        const notes    = document.getElementById('task-notes-input')?.value?.trim() || '';

        const recurDays  = Array.from(document.querySelectorAll('.recur-day-btn.active'))
            .map(b => parseInt(b.dataset.day));
        const recurrence = recurDays.length > 0 ? { days: recurDays } : null;
        const dueDate    = recurrence ? '' : (document.getElementById('task-due-input')?.value || '');

        if (!title) { App.showToast('Baslik girin', 'warning'); return; }

        if (id) {
            Storage.updateTask(id, { title, priority, dueDate, category, notes, recurrence, doneDate: null, doneDates: [], done: false });
            App.showToast('Gorev guncellendi', 'success');
        } else {
            Storage.addTask({ title, priority, dueDate, category, notes, recurrence });
            App.showToast('Gorev eklendi', 'success');
        }

        App.hideModal();
        App.navigateTo('tasks');
    },

    confirmDeleteTask(id) {
        App.showConfirm('Bu gorevi silmek istediginizden emin misiniz?', () => {
            Storage.saveUndoSnapshot();
            Storage.deleteTask(id);
            App.showToast('Gorev silindi', 'info', true);
            App.navigateTo('tasks');
        });
    },

    getFilteredTasks() {
        const tasks    = Storage.getTasks();
        const todayStr = Storage.localDateStr(new Date());
        const todayIdx = this.getTodayDayIndex();
        const query    = this.searchQuery.trim().toLowerCase();

        let filtered = tasks;
        if (this.activeFilter === 'pending') {
            filtered = tasks.filter(t => this.isTaskPending(t, todayIdx, todayStr));
        } else if (this.activeFilter === 'done') {
            filtered = tasks.filter(t => this.isTaskDone(t, todayStr));
        }

        if (query) {
            filtered = filtered.filter(t => t.title.toLowerCase().includes(query));
        }

        return filtered;
    },

    getTodayDayIndex() {
        const jsDay = new Date().getDay(); // 0=Sun, 1=Mon ... 6=Sat
        return jsDay === 0 ? 6 : jsDay - 1; // 0=Mon ... 6=Sun
    },

    isTaskPending(task, todayIdx, todayStr) {
        if (task.recurrence && task.recurrence.days && task.recurrence.days.length > 0) {
            const doneDates = task.doneDates || (task.doneDate ? [task.doneDate] : []);
            return task.recurrence.days.includes(todayIdx) && !doneDates.includes(todayStr);
        }
        return !task.done;
    },

    isTaskDone(task, todayStr) {
        if (task.recurrence && task.recurrence.days && task.recurrence.days.length > 0) {
            const doneDates = task.doneDates || (task.doneDate ? [task.doneDate] : []);
            return doneDates.includes(todayStr);
        }
        return !!task.done;
    },

    esc(text) {
        if (!text) { return ''; }
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
