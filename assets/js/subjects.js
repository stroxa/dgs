/**
 * Subjects - Konu yonetimi ve calisma plani olusturma
 */
const Subjects = {
    SUBJECT_COLORS: ['#7c5af0', '#22c55e', '#f59e0b', '#60a5fa', '#f87171', '#a78bfa', '#34d399', '#fb923c'],

    render() {
        const subjects  = Storage.getSubjects();
        const settings  = Storage.getSettings();
        const dailyGoal = settings.dailyVideoGoal || 2;
        const plan      = Storage.getStudyPlan();

        const totalVideos     = subjects.reduce((s, sub) => s + this.getTotalVideos(sub), 0);
        const completedVideos = subjects.reduce((s, sub) => s + this.getCompletedVideos(sub), 0);
        const remaining       = totalVideos - completedVideos;
        const finishDate      = this.calcFinishDate(remaining, dailyGoal);

        return `
            <div class="page">
                <div class="subjects-header">
                    <div>
                        <div class="section-title">Konular</div>
                        <div class="section-desc">Calisma planini olustur, konularin ilerlemesini takip et</div>
                    </div>
                    <div class="subjects-actions">
                        <button class="btn btn-ghost btn-sm" id="generate-plan-btn">Plan Olustur</button>
                        <button class="btn btn-primary btn-sm" id="add-subject-btn">Konu Ekle</button>
                    </div>
                </div>

                <!-- Gunluk hedef -->
                <div class="plan-settings-bar">
                    <label>Gunluk hedef:</label>
                    <input type="number" id="daily-goal-input" value="${dailyGoal}" min="1" max="20" style="width:70px">
                    <label>video/gun</label>
                    <button class="btn btn-ghost btn-sm" id="save-daily-goal">Kaydet</button>
                    <span style="color:var(--text-3);font-size:0.8rem;margin-left:8px">
                        ${remaining > 0 && dailyGoal > 0
                            ? `${remaining} video kaldi — tahmini bitis: ${finishDate}`
                            : remaining === 0 && totalVideos > 0
                            ? 'Tum videolar tamamlandi!'
                            : 'Henuz konu eklenmedi'}
                    </span>
                </div>

                <!-- Konular grid -->
                ${subjects.length === 0
                    ? `<div class="empty-state">
                        <div class="empty-icon">&#128218;</div>
                        <div class="empty-title">Henuz konu yok</div>
                        <div class="empty-desc">"Konu Ekle" butonuyla ilk konunu ekle</div>
                       </div>`
                    : `<div class="subjects-grid">${subjects.map(s => this.renderSubjectCard(s)).join('')}</div>`
                }

                <!-- Plan ozeti -->
                ${Object.keys(plan).length > 0 ? this.renderPlanSummary(plan, subjects) : ''}
            </div>
        `;
    },

    renderSubjectCard(subject) {
        const total     = this.getTotalVideos(subject);
        const completed = this.getCompletedVideos(subject);
        const pct       = total > 0 ? Math.round((completed / total) * 100) : 0;
        const color     = subject.color || this.SUBJECT_COLORS[0];
        const fillClass = pct >= 80 ? 'green' : pct >= 40 ? '' : 'yellow';

        // Video listesi varsa ilk birkaçini goster
        const hasVideoNames = subject.videoNames && subject.videoNames.length > 0;
        const videoPreview  = hasVideoNames
            ? subject.videoNames.slice(0, 3).map(v => `
                <div style="font-size:0.75rem;color:var(--text-3);padding:2px 0;
                    white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                    ${this.esc(v)}
                </div>`).join('') +
              (subject.videoNames.length > 3
                ? `<div style="font-size:0.73rem;color:var(--text-3)">+${subject.videoNames.length - 3} daha...</div>`
                : '')
            : '';

        return `
            <div class="subject-card" data-id="${subject.id}">
                <div class="subject-card-header">
                    <div style="display:flex;align-items:center;gap:8px">
                        <div class="color-dot" style="background:${color}"></div>
                        <span class="subject-name">${this.esc(subject.name)}</span>
                    </div>
                    <div class="subject-card-actions">
                        <button class="btn btn-ghost btn-icon btn-sm" data-action="edit-subject"
                            data-id="${subject.id}" title="Duzenle">&#9998;</button>
                        <button class="btn btn-ghost btn-icon btn-sm" data-action="delete-subject"
                            data-id="${subject.id}" title="Sil">&#215;</button>
                    </div>
                </div>
                <div class="subject-stats">
                    <span>${completed} / ${total} video</span>
                    <span>${pct}%</span>
                </div>
                <div class="progress">
                    <div class="progress-fill ${fillClass}" style="width:${pct}%"></div>
                </div>
                ${videoPreview ? `<div style="margin-top:10px">${videoPreview}</div>` : ''}
                ${subject.subtopics && subject.subtopics.length > 0
                    ? `<div class="subtopics-list">${subject.subtopics.map(st => this.renderSubtopicRow(st)).join('')}</div>`
                    : ''}
                <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
                    ${completed < total
                        ? `<button class="btn btn-ghost btn-sm" data-action="mark-video" data-id="${subject.id}">+1 Video Tamamla</button>`
                        : `<span class="badge badge-green">Tamamlandi</span>`
                    }
                </div>
            </div>
        `;
    },

    renderSubtopicRow(subtopic) {
        const pct = subtopic.videoCount > 0
            ? Math.round(((subtopic.completedCount || 0) / subtopic.videoCount) * 100)
            : 0;
        return `
            <div class="subtopic-row">
                <span style="flex:1">${this.esc(subtopic.name)}</span>
                <span style="color:var(--text-3);font-size:0.75rem">${subtopic.completedCount || 0}/${subtopic.videoCount}</span>
                <div class="progress" style="width:60px;margin-left:8px">
                    <div class="progress-fill" style="width:${pct}%"></div>
                </div>
            </div>
        `;
    },

    renderPlanSummary(plan, subjects) {
        const today           = new Date().toISOString().split('T')[0];
        const todayItems      = plan[today] || [];
        const totalDays       = Object.keys(plan).length;
        const todayVideoCount = todayItems.reduce((s, item) => s + (item.count || 1), 0);

        return `
            <div class="plan-summary">
                <div class="plan-summary-header">
                    <span class="plan-summary-title">Aktif Calisma Plani</span>
                    <button class="btn btn-ghost btn-sm" id="clear-plan-btn">Plani Sil</button>
                </div>
                <div class="plan-stats">
                    <div class="plan-stat">
                        <span class="plan-stat-label">Toplam Gun</span>
                        <span class="plan-stat-value">${totalDays}</span>
                    </div>
                    <div class="plan-stat">
                        <span class="plan-stat-label">Bugun</span>
                        <span class="plan-stat-value">${todayVideoCount} video</span>
                    </div>
                    <div class="plan-stat">
                        <span class="plan-stat-label">Baslangic</span>
                        <span class="plan-stat-value" style="font-size:0.9rem">
                            ${Object.keys(plan).sort()[0] || '-'}
                        </span>
                    </div>
                    <div class="plan-stat">
                        <span class="plan-stat-label">Bitis</span>
                        <span class="plan-stat-value" style="font-size:0.9rem">
                            ${Object.keys(plan).sort().pop() || '-'}
                        </span>
                    </div>
                </div>
                ${todayItems.length > 0 ? `
                    <div class="divider"></div>
                    <div style="font-size:0.82rem;font-weight:600;color:var(--text-3);margin-bottom:10px">BUGUNUN PROGRAMI</div>
                    <div style="display:flex;flex-direction:column;gap:8px">
                        ${todayItems.map((item, idx) => {
                            const color     = this.getSubjectColor(item.subjectId, subjects);
                            const itemStyle = item.done ? 'opacity:0.5;text-decoration:line-through' : '';
                            const videoList = item.videoNames && item.videoNames.length > 0
                                ? item.videoNames.map(v =>
                                    `<div style="font-size:0.78rem;color:var(--text-2);padding-left:14px;margin-top:2px">— ${this.esc(v)}</div>`
                                  ).join('')
                                : '';
                            return `
                                <div style="${itemStyle}">
                                    <div style="display:flex;align-items:center;gap:8px;font-size:0.85rem">
                                        <div class="task-checkbox ${item.done ? 'checked' : ''}"
                                            data-plan-date="${today}" data-plan-idx="${idx}">
                                            ${item.done ? '&#10003;' : ''}
                                        </div>
                                        <div class="color-dot" style="background:${color}"></div>
                                        <span style="font-weight:500">${this.esc(item.subjectName)}</span>
                                        <span style="color:var(--text-3)">${item.count} video</span>
                                    </div>
                                    ${videoList}
                                </div>
                            `;
                        }).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    },

    bindEvents() {
        document.getElementById('add-subject-btn')?.addEventListener('click', () => {
            this.showAddSubjectModal();
        });

        document.getElementById('save-daily-goal')?.addEventListener('click', () => {
            const val      = parseInt(document.getElementById('daily-goal-input').value) || 2;
            const settings = Storage.getSettings();
            settings.dailyVideoGoal = val;
            Storage.saveSettings(settings);
            App.showToast('Gunluk hedef kaydedildi', 'success');
            App.navigateTo('subjects');
        });

        document.getElementById('generate-plan-btn')?.addEventListener('click', () => {
            this.generateAndSavePlan();
        });

        document.getElementById('clear-plan-btn')?.addEventListener('click', () => {
            Storage.saveStudyPlan({});
            App.showToast('Plan silindi', 'info');
            App.navigateTo('subjects');
        });

        document.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                const id     = btn.dataset.id;
                if (action === 'edit-subject')   { this.showEditSubjectModal(id); }
                if (action === 'delete-subject') { this.confirmDeleteSubject(id); }
                if (action === 'mark-video')     { this.markOneVideoComplete(id); }
            });
        });

        this.bindPlanCompletionEvents();
    },

    bindPlanCompletionEvents() {
        document.querySelectorAll('[data-plan-date]').forEach(el => {
            el.onclick = () => {
                const dateStr = el.dataset.planDate;
                const idx     = parseInt(el.dataset.planIdx);
                Storage.togglePlanItemDone(dateStr, idx);
                App.navigateTo('subjects');
            };
        });
    },

    // --- Modaller ---

    showAddSubjectModal() {
        const colorOptions = this.SUBJECT_COLORS.map((c, i) => `
            <div class="color-option ${i === 0 ? 'selected' : ''}"
                style="background:${c}" data-color="${c}"></div>
        `).join('');

        App.openModal('Konu Ekle', `
            <div class="form-group">
                <label class="form-label">Konu Adi</label>
                <input type="text" id="subject-name-input" placeholder="Ornek: Matematik">
            </div>
            <div class="form-group">
                <label class="form-label">Renk</label>
                <div class="color-options" id="color-options">${colorOptions}</div>
            </div>

            <!-- Mod secimi -->
            <div style="display:flex;gap:6px;margin-bottom:16px">
                <button class="filter-chip active" id="mode-list" data-mode="list">Video Listesi</button>
                <button class="filter-chip" id="mode-count" data-mode="count">Sadece Sayi</button>
                <button class="filter-chip" id="mode-subtopic" data-mode="subtopic">Alt Konular</button>
            </div>

            <!-- Video listesi modu -->
            <div id="section-list">
                <div class="form-group">
                    <label class="form-label">Video/Konu Listesi</label>
                    <textarea id="video-names-input" placeholder="Her satira bir video/konu adi yaz:
Ornek:
Kumeler Giris
Kume Islemleri
Alt Kume ve Us Kume
Kartezyen Carpim" style="min-height:160px;font-size:0.82rem;line-height:1.6"></textarea>
                    <div class="form-hint" id="video-count-hint">0 video girildi</div>
                </div>
                <div class="form-group">
                    <label class="form-label">Tamamlanan Video Sayisi</label>
                    <input type="number" id="completed-videos-input-list" placeholder="0" min="0" value="0">
                </div>
            </div>

            <!-- Sadece sayi modu -->
            <div id="section-count" style="display:none">
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Toplam Video Sayisi</label>
                        <input type="number" id="total-videos-input" placeholder="30" min="1">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Tamamlanan</label>
                        <input type="number" id="completed-videos-input" placeholder="0" min="0" value="0">
                    </div>
                </div>
            </div>

            <!-- Alt konular modu -->
            <div id="section-subtopic" style="display:none">
                <div style="font-size:0.82rem;font-weight:600;color:var(--text-3);margin-bottom:8px">ALT KONULAR</div>
                <div id="subtopics-container"></div>
                <button class="btn btn-ghost btn-sm" id="add-subtopic-btn" type="button" style="margin-top:6px">
                    + Alt Konu Ekle
                </button>
            </div>
        `, () => {
            this.saveNewSubject();
        });

        this.bindColorPicker();
        this.bindModeSwitcher();
        this.bindVideoNamesCounter();
    },

    showEditSubjectModal(id) {
        const subject       = Storage.getSubjects().find(s => s.id === id);
        if (!subject) { return; }

        const hasVideoNames = subject.videoNames && subject.videoNames.length > 0;
        const hasSubtopics  = subject.subtopics  && subject.subtopics.length  > 0;

        const activeMode = hasVideoNames ? 'list' : hasSubtopics ? 'subtopic' : 'count';

        const colorOptions = this.SUBJECT_COLORS.map((c) => `
            <div class="color-option ${c === subject.color ? 'selected' : ''}"
                style="background:${c}" data-color="${c}"></div>
        `).join('');

        const subtopicsHtml = hasSubtopics
            ? subject.subtopics.map((st, i) => this.subtopicInputRow(i, st)).join('')
            : '';

        const videoNamesText = hasVideoNames ? subject.videoNames.join('\n') : '';

        App.openModal('Konuyu Duzenle', `
            <div class="form-group">
                <label class="form-label">Konu Adi</label>
                <input type="text" id="subject-name-input" value="${this.esc(subject.name)}">
            </div>
            <div class="form-group">
                <label class="form-label">Renk</label>
                <div class="color-options" id="color-options">${colorOptions}</div>
            </div>

            <div style="display:flex;gap:6px;margin-bottom:16px">
                <button class="filter-chip ${activeMode === 'list'     ? 'active' : ''}" id="mode-list"    data-mode="list">Video Listesi</button>
                <button class="filter-chip ${activeMode === 'count'    ? 'active' : ''}" id="mode-count"   data-mode="count">Sadece Sayi</button>
                <button class="filter-chip ${activeMode === 'subtopic' ? 'active' : ''}" id="mode-subtopic" data-mode="subtopic">Alt Konular</button>
            </div>

            <div id="section-list" style="${activeMode !== 'list' ? 'display:none' : ''}">
                <div class="form-group">
                    <label class="form-label">Video/Konu Listesi</label>
                    <textarea id="video-names-input" style="min-height:160px;font-size:0.82rem;line-height:1.6">${this.esc(videoNamesText)}</textarea>
                    <div class="form-hint" id="video-count-hint">${subject.videoNames ? subject.videoNames.length : 0} video girildi</div>
                </div>
                <div class="form-group">
                    <label class="form-label">Tamamlanan Video Sayisi</label>
                    <input type="number" id="completed-videos-input-list" min="0" value="${subject.completedVideos || 0}">
                </div>
            </div>

            <div id="section-count" style="${activeMode !== 'count' ? 'display:none' : ''}">
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Toplam Video Sayisi</label>
                        <input type="number" id="total-videos-input" value="${subject.totalVideos || 0}" min="1">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Tamamlanan</label>
                        <input type="number" id="completed-videos-input" value="${subject.completedVideos || 0}" min="0">
                    </div>
                </div>
            </div>

            <div id="section-subtopic" style="${activeMode !== 'subtopic' ? 'display:none' : ''}">
                <div style="font-size:0.82rem;font-weight:600;color:var(--text-3);margin-bottom:8px">ALT KONULAR</div>
                <div id="subtopics-container">${subtopicsHtml}</div>
                <button class="btn btn-ghost btn-sm" id="add-subtopic-btn" type="button" style="margin-top:6px">
                    + Alt Konu Ekle
                </button>
            </div>
            <input type="hidden" id="edit-subject-id" value="${id}">
        `, () => {
            this.saveEditedSubject(id);
        });

        this.bindColorPicker();
        this.bindModeSwitcher();
        this.bindVideoNamesCounter();
        this.bindAddSubtopicBtn();
    },

    bindModeSwitcher() {
        const sections = { list: 'section-list', count: 'section-count', subtopic: 'section-subtopic' };

        document.querySelectorAll('[data-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('[data-mode]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                Object.values(sections).forEach(id => {
                    const el = document.getElementById(id);
                    if (el) { el.style.display = 'none'; }
                });
                const target = sections[btn.dataset.mode];
                if (target) {
                    document.getElementById(target).style.display = '';
                    if (btn.dataset.mode === 'subtopic' && !document.querySelector('#subtopics-container [data-subtopic-index]')) {
                        document.getElementById('subtopics-container').innerHTML = this.subtopicInputRow(0);
                        this.bindAddSubtopicBtn();
                    }
                }
            });
        });
    },

    bindVideoNamesCounter() {
        const textarea = document.getElementById('video-names-input');
        if (!textarea) { return; }
        const updateHint = () => {
            const lines = textarea.value.split('\n').filter(l => l.trim().length > 0);
            const hint  = document.getElementById('video-count-hint');
            if (hint) { hint.textContent = `${lines.length} video girildi`; }
        };
        textarea.addEventListener('input', updateHint);
        updateHint();
    },

    subtopicInputRow(index, subtopic = {}) {
        return `
            <div class="form-row" style="margin-bottom:8px" data-subtopic-index="${index}">
                <input type="text" placeholder="Alt konu adi" class="st-name"
                    value="${this.esc(subtopic.name || '')}">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                    <input type="number" placeholder="Video" class="st-total" min="0"
                        value="${subtopic.videoCount || ''}">
                    <input type="number" placeholder="Tamam" class="st-done" min="0"
                        value="${subtopic.completedCount || ''}">
                </div>
            </div>
        `;
    },

    bindColorPicker() {
        document.getElementById('color-options')?.addEventListener('click', (e) => {
            const opt = e.target.closest('.color-option');
            if (!opt) { return; }
            document.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
        });
    },

    bindAddSubtopicBtn() {
        document.getElementById('add-subtopic-btn')?.addEventListener('click', () => {
            const container = document.getElementById('subtopics-container');
            const index     = container.querySelectorAll('[data-subtopic-index]').length;
            container.insertAdjacentHTML('beforeend', this.subtopicInputRow(index));
        });
    },

    getSelectedColor() {
        return document.querySelector('.color-option.selected')?.dataset.color || this.SUBJECT_COLORS[0];
    },

    getActiveMode() {
        return document.querySelector('[data-mode].active')?.dataset.mode || 'list';
    },

    parseVideoNames(rawText) {
        return rawText.split('\n')
            .map(l => l.trim())
            .filter(l => l.length > 0);
    },

    collectSubtopics() {
        const rows   = document.querySelectorAll('[data-subtopic-index]');
        const result = [];
        rows.forEach((row) => {
            const name  = row.querySelector('.st-name')?.value?.trim();
            const total = parseInt(row.querySelector('.st-total')?.value) || 0;
            const done  = parseInt(row.querySelector('.st-done')?.value)  || 0;
            if (name) {
                result.push({
                    id:             Storage.generateId(),
                    name,
                    videoCount:     total,
                    completedCount: Math.min(done, total)
                });
            }
        });
        return result;
    },

    buildSubjectData() {
        const name  = document.getElementById('subject-name-input')?.value?.trim();
        const color = this.getSelectedColor();
        const mode  = this.getActiveMode();

        if (!name) { App.showToast('Konu adi girin', 'warning'); return null; }

        const subject = { name, color };

        if (mode === 'list') {
            const raw        = document.getElementById('video-names-input')?.value || '';
            const videoNames = this.parseVideoNames(raw);
            if (videoNames.length === 0) { App.showToast('En az bir video ismi girin', 'warning'); return null; }
            const completed  = parseInt(document.getElementById('completed-videos-input-list')?.value) || 0;
            subject.videoNames       = videoNames;
            subject.totalVideos      = videoNames.length;
            subject.completedVideos  = Math.min(completed, videoNames.length);
            subject.subtopics        = [];
        } else if (mode === 'count') {
            subject.videoNames       = [];
            subject.totalVideos      = parseInt(document.getElementById('total-videos-input')?.value)     || 0;
            subject.completedVideos  = parseInt(document.getElementById('completed-videos-input')?.value) || 0;
            subject.subtopics        = [];
        } else {
            subject.videoNames       = [];
            subject.subtopics        = this.collectSubtopics();
            subject.totalVideos      = subject.subtopics.reduce((s, st) => s + st.videoCount, 0);
            subject.completedVideos  = subject.subtopics.reduce((s, st) => s + st.completedCount, 0);
        }

        return subject;
    },

    saveNewSubject() {
        const subject = this.buildSubjectData();
        if (!subject) { return; }
        Storage.addSubject(subject);
        App.showToast('Konu eklendi', 'success');
        App.hideModal();
        App.navigateTo('subjects');
    },

    saveEditedSubject(id) {
        const updates = this.buildSubjectData();
        if (!updates) { return; }
        Storage.updateSubject(id, updates);
        App.showToast('Konu guncellendi', 'success');
        App.hideModal();
        App.navigateTo('subjects');
    },

    confirmDeleteSubject(id) {
        App.showConfirm('Bu konuyu silmek istediginizden emin misiniz?', () => {
            Storage.deleteSubject(id);
            App.showToast('Konu silindi', 'info');
            App.navigateTo('subjects');
        });
    },

    markOneVideoComplete(id) {
        const subject = Storage.getSubjects().find(s => s.id === id);
        if (!subject) { return; }

        if (subject.subtopics && subject.subtopics.length > 0) {
            const st = subject.subtopics.find(s => (s.completedCount || 0) < s.videoCount);
            if (st) { st.completedCount = (st.completedCount || 0) + 1; }
            Storage.updateSubject(id, { subtopics: subject.subtopics });
        } else {
            const total    = subject.videoNames ? subject.videoNames.length : (subject.totalVideos || 0);
            const completed = Math.min((subject.completedVideos || 0) + 1, total);
            Storage.updateSubject(id, { completedVideos: completed });
        }

        App.showToast('Video tamamlandi', 'success');
        App.navigateTo('subjects');
    },

    // --- Plan uretme ---

    generateAndSavePlan() {
        const subjects = Storage.getSubjects();
        if (subjects.length === 0) {
            App.showToast('Once konu ekleyin', 'warning');
            return;
        }
        this.showPlanModal(subjects);
    },

    showPlanModal(subjects) {
        const settings   = Storage.getSettings();
        const savedGoals = settings.subjectGoals || {};

        const rows = subjects.map(sub => {
            const remaining = this.getTotalVideos(sub) - this.getCompletedVideos(sub);
            const saved     = savedGoals[sub.id] || 2;
            const color     = sub.color || this.SUBJECT_COLORS[0];

            return `
                <div class="plan-modal-row" data-subject-id="${sub.id}">
                    <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:0">
                        <div class="color-dot" style="background:${color};flex-shrink:0"></div>
                        <div style="min-width:0">
                            <div style="font-size:0.875rem;font-weight:500;
                                white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                                ${this.esc(sub.name)}
                            </div>
                            <div style="font-size:0.75rem;color:var(--text-3)">
                                ${remaining} video kaldi
                            </div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
                        <input type="number" class="goal-input" data-id="${sub.id}"
                            value="${saved}" min="0" max="20"
                            style="width:64px;text-align:center"
                            ${remaining === 0 ? 'disabled' : ''}>
                        <span style="font-size:0.78rem;color:var(--text-3);white-space:nowrap">
                            video/gun
                        </span>
                        <span class="est-days" data-id="${sub.id}"
                            style="font-size:0.75rem;color:var(--accent-text);
                                min-width:54px;text-align:right">
                            ${remaining > 0 ? Math.ceil(remaining / saved) + ' gun' : 'Bitti'}
                        </span>
                    </div>
                </div>
            `;
        }).join('');

        const today = new Date().toISOString().split('T')[0];

        App.openModal('Plan Olustur', `
            <div style="margin-bottom:16px;font-size:0.82rem;color:var(--text-2)">
                Her konu icin gunluk video hedefi belirle.
                0 girerek konuyu plandan cikarabilirsin.
            </div>
            <div class="form-group" style="margin-bottom:16px">
                <label class="form-label">Baslangic Tarihi</label>
                <input type="date" id="plan-start-date" value="${today}" style="color-scheme:dark">
            </div>
            <div style="display:flex;flex-direction:column;gap:2px;margin-bottom:16px">
                <div style="display:flex;justify-content:space-between;
                    padding:0 0 8px;border-bottom:1px solid var(--border);
                    font-size:0.73rem;font-weight:600;color:var(--text-3);
                    text-transform:uppercase;letter-spacing:0.06em">
                    <span>Konu</span>
                    <span>Gunluk Hedef</span>
                </div>
                ${rows}
            </div>
            <div id="plan-preview"
                style="padding:12px 14px;background:var(--accent-dim);
                    border:1px solid rgba(124,90,240,0.2);
                    border-radius:var(--r-md);font-size:0.82rem">
                ${this.calcPlanPreview(subjects, savedGoals)}
            </div>
        `, () => {
            this.savePlanFromModal(subjects);
        });

        // Canli onizleme
        document.querySelectorAll('.goal-input').forEach(inp => {
            inp.addEventListener('input', () => {
                const id  = inp.dataset.id;
                const val = Math.max(0, parseInt(inp.value) || 0);
                const sub = subjects.find(s => s.id === id);
                if (sub) {
                    const rem     = this.getTotalVideos(sub) - this.getCompletedVideos(sub);
                    const estEl   = document.querySelector(`.est-days[data-id="${id}"]`);
                    if (estEl) {
                        estEl.textContent = rem === 0
                            ? 'Bitti'
                            : val === 0
                            ? 'Plansiz'
                            : Math.ceil(rem / val) + ' gun';
                    }
                }
                // Genel onizlemeyi guncelle
                const goals = this.collectGoalsFromModal();
                const prev  = document.getElementById('plan-preview');
                if (prev) { prev.innerHTML = this.calcPlanPreview(subjects, goals); }
            });
        });
    },

    collectGoalsFromModal() {
        const goals = {};
        document.querySelectorAll('.goal-input').forEach(inp => {
            goals[inp.dataset.id] = Math.max(0, parseInt(inp.value) || 0);
        });
        return goals;
    },

    calcPlanPreview(subjects, goals) {
        let maxDays = 0;
        let totalVideos = 0;
        let activeSubjects = 0;

        subjects.forEach(sub => {
            const dailyCount = goals[sub.id] || 0;
            if (dailyCount <= 0) { return; }
            const remaining = this.getTotalVideos(sub) - this.getCompletedVideos(sub);
            if (remaining <= 0) { return; }
            const days = Math.ceil(remaining / dailyCount);
            if (days > maxDays) { maxDays = days; }
            totalVideos  += remaining;
            activeSubjects++;
        });

        if (activeSubjects === 0) {
            return '<span style="color:var(--text-3)">Hicbir konu secilmedi veya tum videolar tamamlandi.</span>';
        }

        const endDate = new Date();
        endDate.setDate(endDate.getDate() + maxDays);
        const dateStr = endDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

        return `
            <span style="color:var(--accent-text);font-weight:600">${maxDays} gunde</span>
            ${totalVideos} video tamamlanir —
            <span style="color:var(--text-2)">Tahmini bitis: ${dateStr}</span>
        `;
    },

    savePlanFromModal(subjects) {
        const goals     = this.collectGoalsFromModal();
        const startDate = document.getElementById('plan-start-date')?.value || new Date().toISOString().split('T')[0];
        const settings  = Storage.getSettings();
        settings.subjectGoals = goals;
        Storage.saveSettings(settings);

        const existingPlan  = Storage.getStudyPlan();
        const hasDoneItems  = Object.values(existingPlan).some(items =>
            items.some(item => item.done)
        );

        const doGenerate = () => {
            const plan = this.generatePlanFromGoals(subjects, goals, startDate);
            Storage.saveStudyPlan(plan);
            App.showToast('Calisma plani olusturuldu', 'success');
            App.hideModal();
            App.navigateTo('subjects');
        };

        if (hasDoneItems) {
            App.showConfirm('Mevcut tamamlanma kayitlari silinecek. Devam etmek istiyor musunuz?', doGenerate);
        } else {
            doGenerate();
        }
    },

    generatePlanFromGoals(subjects, goals, startDateStr = null) {
        const plan  = {};
        const today = startDateStr ? new Date(startDateStr + 'T00:00:00') : new Date();
        today.setHours(0, 0, 0, 0);

        subjects.forEach(subject => {
            const dailyCount = goals[subject.id] || 0;
            if (dailyCount <= 0) { return; }

            const queue     = this.buildSubjectQueue(subject);
            let   queueIdx  = 0;
            let   dayOffset = 0;

            while (queueIdx < queue.length) {
                const dayDate = new Date(today);
                dayDate.setDate(dayDate.getDate() + dayOffset);
                const dateStr = dayDate.toISOString().split('T')[0];

                if (!plan[dateStr]) { plan[dateStr] = []; }

                const chunk    = queue.slice(queueIdx, queueIdx + dailyCount);
                const dayItems = [];

                chunk.forEach(item => {
                    const mergeIdx = dayItems.findIndex(
                        d => d.subjectId === item.subjectId && d.subtopicId === item.subtopicId
                    );
                    if (mergeIdx >= 0) {
                        dayItems[mergeIdx].count++;
                        if (item.videoName) { dayItems[mergeIdx].videoNames.push(item.videoName); }
                    } else {
                        dayItems.push({
                            subjectId:    item.subjectId,
                            subjectName:  item.subjectName,
                            subtopicId:   item.subtopicId   || null,
                            subtopicName: item.subtopicName || null,
                            videoNames:   item.videoName ? [item.videoName] : [],
                            count:        1
                        });
                    }
                });

                dayItems.forEach(newItem => {
                    const existingIdx = plan[dateStr].findIndex(
                        d => d.subjectId === newItem.subjectId && d.subtopicId === newItem.subtopicId
                    );
                    if (existingIdx >= 0) {
                        plan[dateStr][existingIdx].count += newItem.count;
                        newItem.videoNames.forEach(v => plan[dateStr][existingIdx].videoNames.push(v));
                    } else {
                        plan[dateStr].push(newItem);
                    }
                });

                queueIdx  += dailyCount;
                dayOffset++;
            }
        });

        return plan;
    },

    buildSubjectQueue(subject) {
        const queue = [];
        if (subject.subtopics && subject.subtopics.length > 0) {
            subject.subtopics.forEach(st => {
                const remaining = (st.videoCount || 0) - (st.completedCount || 0);
                for (let i = 0; i < remaining; i++) {
                    queue.push({
                        subjectId:    subject.id,
                        subjectName:  subject.name,
                        videoName:    null,
                        subtopicId:   st.id,
                        subtopicName: st.name
                    });
                }
            });
        } else if (subject.videoNames && subject.videoNames.length > 0) {
            const completed = subject.completedVideos || 0;
            subject.videoNames.slice(completed).forEach(videoName => {
                queue.push({
                    subjectId:    subject.id,
                    subjectName:  subject.name,
                    videoName,
                    subtopicId:   null,
                    subtopicName: null
                });
            });
        } else {
            const remaining = (subject.totalVideos || 0) - (subject.completedVideos || 0);
            for (let i = 0; i < remaining; i++) {
                queue.push({
                    subjectId:    subject.id,
                    subjectName:  subject.name,
                    videoName:    null,
                    subtopicId:   null,
                    subtopicName: null
                });
            }
        }
        return queue;
    },

    generatePlan(subjects, dailyGoal) {
        // Queue: her giris bir video
        const queue = [];

        subjects.forEach(subject => {
            if (subject.subtopics && subject.subtopics.length > 0) {
                // Alt konular varsa
                subject.subtopics.forEach(st => {
                    const remaining = (st.videoCount || 0) - (st.completedCount || 0);
                    for (let i = 0; i < remaining; i++) {
                        queue.push({
                            subjectId:    subject.id,
                            subjectName:  subject.name,
                            videoName:    null,
                            subtopicId:   st.id,
                            subtopicName: st.name
                        });
                    }
                });
            } else if (subject.videoNames && subject.videoNames.length > 0) {
                // Video isimleri listesi varsa
                const completed = subject.completedVideos || 0;
                subject.videoNames.slice(completed).forEach(videoName => {
                    queue.push({
                        subjectId:   subject.id,
                        subjectName: subject.name,
                        videoName:   videoName,
                        subtopicId:  null,
                        subtopicName: null
                    });
                });
            } else {
                // Sadece sayi
                const remaining = (subject.totalVideos || 0) - (subject.completedVideos || 0);
                for (let i = 0; i < remaining; i++) {
                    queue.push({
                        subjectId:   subject.id,
                        subjectName: subject.name,
                        videoName:   null,
                        subtopicId:  null,
                        subtopicName: null
                    });
                }
            }
        });

        // Gunlere dagit
        const plan   = {};
        const today  = new Date();
        today.setHours(0, 0, 0, 0);

        let queueIdx  = 0;
        let dayOffset = 0;

        while (queueIdx < queue.length) {
            const dayDate = new Date(today);
            dayDate.setDate(dayDate.getDate() + dayOffset);
            const dateStr = dayDate.toISOString().split('T')[0];

            const dayItems   = [];
            let   dayCount   = 0;

            while (dayCount < dailyGoal && queueIdx < queue.length) {
                const item = queue[queueIdx];

                // Ayni konu + alt konu -> birlestir
                const mergeIdx = dayItems.findIndex(
                    d => d.subjectId === item.subjectId && d.subtopicId === item.subtopicId
                );

                if (mergeIdx >= 0) {
                    dayItems[mergeIdx].count++;
                    if (item.videoName) {
                        dayItems[mergeIdx].videoNames = dayItems[mergeIdx].videoNames || [];
                        dayItems[mergeIdx].videoNames.push(item.videoName);
                    }
                } else {
                    dayItems.push({
                        subjectId:    item.subjectId,
                        subjectName:  item.subjectName,
                        subtopicId:   item.subtopicId   || null,
                        subtopicName: item.subtopicName || null,
                        videoNames:   item.videoName ? [item.videoName] : [],
                        count:        1
                    });
                }

                dayCount++;
                queueIdx++;
            }

            plan[dateStr] = dayItems;
            dayOffset++;
        }

        return plan;
    },

    // --- Yardimcilar ---

    getTotalVideos(subject) {
        if (subject.videoNames && subject.videoNames.length > 0) {
            return subject.videoNames.length;
        }
        if (subject.subtopics && subject.subtopics.length > 0) {
            return subject.subtopics.reduce((s, st) => s + (Number(st.videoCount) || 0), 0);
        }
        return Number(subject.totalVideos) || 0;
    },

    getCompletedVideos(subject) {
        if (subject.subtopics && subject.subtopics.length > 0) {
            return subject.subtopics.reduce((s, st) => s + (Number(st.completedCount) || 0), 0);
        }
        return Number(subject.completedVideos) || 0;
    },

    getSubjectColor(id, subjects) {
        const s = subjects.find(s => s.id === id);
        return s ? (s.color || this.SUBJECT_COLORS[0]) : '#7c5af0';
    },

    calcFinishDate(remaining, dailyGoal) {
        if (!remaining || !dailyGoal) { return '-'; }
        const daysNeeded = Math.ceil(remaining / dailyGoal);
        const date       = new Date();
        date.setDate(date.getDate() + daysNeeded);
        return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    },

    esc(text) {
        if (!text) { return ''; }
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
