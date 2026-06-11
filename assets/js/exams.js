/**
 * Exams - Deneme yonetimi, net + puan hesaplama, grafik
 */
const Exams = {
    activeTab: 'list',

    MAX_SECTION_QUESTIONS: 40,

    SECTIONS: [
        { key: 'mat',    name: 'Matematik', group: 'sayisal' },
        { key: 'turkce', name: 'Turkce',    group: 'sozel'   }
    ],

    render() {
        return `
            <div class="page">
                <div class="section-header">
                    <div>
                        <div class="section-title">Denemeler</div>
                        <div class="section-desc">Deneme netlerini ve puanlarini takip et</div>
                    </div>
                    ${this.activeTab === 'list' ? `<button class="btn btn-primary btn-sm" id="add-exam-btn">Deneme Ekle</button>` : ''}
                </div>

                <div class="exams-tabs">
                    <button class="exam-tab ${this.activeTab === 'list'  ? 'active' : ''}" data-tab="list">Denemeler</button>
                    <button class="exam-tab ${this.activeTab === 'chart' ? 'active' : ''}" data-tab="chart">Grafik</button>
                </div>

                <div id="exam-tab-content">
                    ${this.activeTab === 'list' ? this.renderList() : this.renderChart()}
                </div>
            </div>
        `;
    },

    renderList() {
        const exams = Storage.getExams().slice().reverse();

        return `
            ${exams.length === 0
                ? `<div class="empty-state">
                    <div class="empty-icon">&#128221;</div>
                    <div class="empty-title">Henuz deneme yok</div>
                    <div class="empty-desc">"Deneme Ekle" butonuyla ilk denemeyi ekle</div>
                   </div>`
                : `<div class="exam-list">${exams.map(e => this.renderExamCard(e)).join('')}</div>`
            }
        `;
    },

    renderExamCard(exam) {
        const sections   = exam.sections || [];
        const totalNet   = this.calcTotalNet(exam);
        const sayisalNet = this.calcGroupNet(exam, 'sayisal');
        const sozelNet   = this.calcGroupNet(exam, 'sozel');

        const dateLabel = exam.date
            ? new Date(exam.date + 'T00:00:00').toLocaleDateString('tr-TR', {
                day: 'numeric', month: 'long', year: 'numeric'
              })
            : '-';

        return `
            <div class="exam-card" data-exam-id="${exam.id}">
                <div class="exam-card-header">
                    <div>
                        <div class="exam-name">${this.esc(exam.name || 'Isimsiz Deneme')}</div>
                        <div class="exam-date">${dateLabel}</div>
                    </div>
                    <div style="text-align:right">
                        <div class="exam-net-total">${totalNet.toFixed(2)} net</div>
                        <div style="font-size:0.73rem;color:var(--text-3);margin-top:2px">
                            Mat: ${sayisalNet.toFixed(2)} | Turkce: ${sozelNet.toFixed(2)}
                        </div>
                    </div>
                </div>

                <div class="exam-sections">
                    ${sections.map(sec => {
                        const net = this.calcSectionNet(sec);
                        return `
                            <div class="exam-section">
                                <div class="exam-section-name">${this.esc(sec.name)}</div>
                                <div class="exam-section-net">${net.toFixed(2)} net</div>
                                <div class="exam-section-detail">${sec.correct}D / ${sec.wrong}Y</div>
                                <div style="font-size:0.72rem;color:var(--text-3)">
                                    ${Number(sec.correct) + Number(sec.wrong)} / ${this.MAX_SECTION_QUESTIONS} soru
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>

                <div class="exam-card-actions">
                    <button class="btn btn-ghost btn-sm" data-action="edit-exam" data-id="${exam.id}">Duzenle</button>
                    <button class="btn btn-danger btn-sm" data-action="delete-exam" data-id="${exam.id}">Sil</button>
                </div>
            </div>
        `;
    },

    renderChart() {
        const exams = Storage.getExams().slice().sort((a, b) =>
            new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt)
        );

        return `
            <div class="chart-toolbar">
                <div>
                    <div class="section-title" style="font-size:0.95rem">Gelisim Grafigi</div>
                    <div class="section-desc">Denemeler boyunca net degisimi</div>
                </div>
            </div>

            ${exams.length < 2
                ? `<div class="chart-wrapper">
                    <div class="empty-state" style="padding:40px">
                        <div class="empty-icon">&#128200;</div>
                        <div class="empty-title">Yeterli veri yok</div>
                        <div class="empty-desc">Grafik icin en az 2 deneme gerekli</div>
                    </div>
                   </div>`
                : `<div class="chart-wrapper">${this.renderNetChart(exams)}</div>`
            }
        `;
    },

    renderNetChart(exams) {
        const sayisalData = exams.map(e => this.calcGroupNet(e, 'sayisal'));
        const sozelData   = exams.map(e => this.calcGroupNet(e, 'sozel'));
        const totalData   = exams.map(e => this.calcTotalNet(e));
        const labels      = exams.map(e => e.name || e.date || '');
        const targetNet   = Storage.getSettings().targetNet || null;

        return `
            <div class="chart-title">Net Gelisimi</div>
            <div class="chart-desc">Matematik, Turkce ve toplam net degerleri${targetNet ? ' — Hedef: ' + targetNet + ' net' : ''}</div>
            ${this.buildSvgChart([
                { label: 'Toplam Net', data: totalData,   color: '#7c5af0' },
                { label: 'Matematik',  data: sayisalData, color: '#60a5fa' },
                { label: 'Turkce',     data: sozelData,   color: '#22c55e' }
            ], labels, targetNet)}
            <div class="chart-legend">
                <div class="legend-item"><div class="legend-dot" style="background:#7c5af0"></div>Toplam Net</div>
                <div class="legend-item"><div class="legend-dot" style="background:#60a5fa"></div>Matematik</div>
                <div class="legend-item"><div class="legend-dot" style="background:#22c55e"></div>Turkce</div>
                ${targetNet ? '<div class="legend-item"><div class="legend-dot" style="background:#f87171;border-radius:0;height:2px"></div>Hedef Net</div>' : ''}
            </div>
        `;
    },

    buildSvgChart(series, labels, targetNet = null) {
        const W = 800, H = 280;
        const PAD = { top: 20, right: 24, bottom: 50, left: 56 };
        const innerW = W - PAD.left - PAD.right;
        const innerH = H - PAD.top  - PAD.bottom;

        const allValues = series.flatMap(s => s.data).concat(targetNet !== null ? [targetNet] : []);
        const minVal    = Math.min(...allValues);
        const maxVal    = Math.max(...allValues);
        const range     = maxVal - minVal || 1;
        const padded    = range * 0.15;
        const yMin      = Math.max(0, minVal - padded);
        const yMax      = maxVal + padded;

        const n     = labels.length;
        const xStep = n > 1 ? innerW / (n - 1) : innerW;
        const toX   = (i) => PAD.left + (n > 1 ? i * xStep : innerW / 2);
        const toY   = (v) => PAD.top + innerH - ((v - yMin) / (yMax - yMin)) * innerH;

        // Grid
        const gridCount = 5;
        let gridHtml = '', yAxisHtml = '';
        for (let i = 0; i <= gridCount; i++) {
            const v = yMin + (yMax - yMin) * (i / gridCount);
            const y = toY(v);
            gridHtml  += `<line x1="${PAD.left}" y1="${y}" x2="${W - PAD.right}" y2="${y}"
                stroke="rgba(255,255,255,0.05)" stroke-width="1"/>`;
            yAxisHtml += `<text x="${PAD.left - 6}" y="${y + 4}" text-anchor="end"
                fill="#5a5a6a" font-size="11">${Math.round(v)}</text>`;
        }

        // X labels
        let xAxisHtml = '';
        const maxLbls = Math.min(n, 8);
        const step    = Math.ceil(n / maxLbls);
        for (let i = 0; i < n; i += step) {
            const x     = toX(i);
            const label = (labels[i] || '').slice(0, 10);
            xAxisHtml += `<text x="${x}" y="${H - PAD.bottom + 16}" text-anchor="middle"
                fill="#5a5a6a" font-size="10">${this.esc(label)}</text>`;
        }

        // Seriler
        let seriesHtml = '';
        series.forEach(s => {
            if (s.data.length < 2) { return; }
            const points     = s.data.map((v, i) => `${toX(i)},${toY(v)}`).join(' ');
            const areaPoints = `${toX(0)},${toY(yMin)} ` + points + ` ${toX(n - 1)},${toY(yMin)}`;
            seriesHtml += `<polygon points="${areaPoints}" fill="${s.color}" fill-opacity="0.06"/>`;
            seriesHtml += `<polyline points="${points}" fill="none" stroke="${s.color}"
                stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
            s.data.forEach((v, i) => {
                seriesHtml += `<circle cx="${toX(i)}" cy="${toY(v)}" r="4"
                    fill="${s.color}" stroke="var(--bg-card)" stroke-width="2">
                    <title>${s.label}: ${v.toFixed(2)}</title>
                </circle>`;
            });
        });

        const targetLineHtml = targetNet !== null && targetNet >= yMin && targetNet <= yMax
            ? `<line x1="${PAD.left}" y1="${toY(targetNet)}" x2="${W - PAD.right}" y2="${toY(targetNet)}"
                stroke="#f87171" stroke-width="1.5" stroke-dasharray="6,4" opacity="0.7"/>
               <text x="${W - PAD.right + 2}" y="${toY(targetNet) + 4}" fill="#f87171" font-size="10">${targetNet}</text>`
            : '';

        return `
            <svg class="line-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
                ${gridHtml}${yAxisHtml}${xAxisHtml}${targetLineHtml}${seriesHtml}
            </svg>
        `;
    },

    bindEvents() {
        document.querySelectorAll('.exam-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.activeTab = tab.dataset.tab;
                App.navigateTo('exams');
            });
        });

        document.getElementById('add-exam-btn')?.addEventListener('click', () => {
            this.showExamModal(null);
        });

        document.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                const id     = btn.dataset.id;
                if (action === 'edit-exam')   { this.showExamModal(id); }
                if (action === 'delete-exam') { this.confirmDeleteExam(id); }
            });
        });

    },

    showExamModal(id) {
        const exam     = id ? Storage.getExams().find(e => e.id === id) : null;
        const sections = exam
            ? exam.sections
            : this.SECTIONS.map(s => ({ key: s.key, name: s.name, group: s.group, correct: 0, wrong: 0 }));

        const today = new Date().toISOString().split('T')[0];
        const MAX   = this.MAX_SECTION_QUESTIONS;

        App.openModal(exam ? 'Denemeyi Duzenle' : 'Deneme Ekle', `
            <div class="form-group">
                <label class="form-label">Deneme Adi</label>
                <input type="text" id="exam-name-input" placeholder="Ornek: Deneme 1"
                    value="${exam ? this.esc(exam.name || '') : ''}">
            </div>
            <div class="form-group">
                <label class="form-label">Tarih</label>
                <input type="date" id="exam-date-input" value="${exam ? (exam.date || today) : today}"
                    style="color-scheme:dark">
            </div>

            ${sections.map(sec => `
                <div class="exam-form-section">
                    <div class="exam-form-section-title">
                        ${this.esc(sec.name)}
                        <span style="font-weight:400;font-size:0.75rem;color:var(--text-3)">
                            — maks ${MAX} soru (D + Y ≤ ${MAX})
                        </span>
                    </div>
                    <div class="dy-inputs">
                        <div class="form-group" style="margin-bottom:0">
                            <label class="form-label">Dogru</label>
                            <input type="number" class="sec-correct" data-key="${sec.key}"
                                data-name="${this.esc(sec.name)}" data-group="${sec.group}"
                                min="0" max="${MAX}" value="${sec.correct || 0}">
                        </div>
                        <div class="form-group" style="margin-bottom:0">
                            <label class="form-label">Yanlis</label>
                            <input type="number" class="sec-wrong" data-key="${sec.key}"
                                min="0" max="${MAX}" value="${sec.wrong || 0}">
                        </div>
                    </div>
                    <div class="sec-validation" data-sec="${sec.key}"
                        style="font-size:0.76rem;color:var(--red);margin-top:4px;display:none">
                        D + Y toplami ${MAX}'i gecemez
                    </div>
                </div>
            `).join('')}

            <div id="live-net-preview"
                style="padding:10px;background:var(--bg-raised);border-radius:var(--r-sm);font-size:0.85rem;color:var(--text-2)">
                Net hesaplanacak...
            </div>
            ${exam ? `<input type="hidden" id="exam-edit-id" value="${exam.id}">` : ''}
        `, () => {
            this.saveExam(id);
        });

        document.querySelectorAll('.sec-correct, .sec-wrong').forEach(inp => {
            inp.addEventListener('input', () => this.updateLivePreview());
        });
        this.updateLivePreview();
    },

    updateLivePreview() {
        const sections = this.collectSectionsFromForm();
        let   valid    = true;

        sections.forEach(sec => {
            const total   = Number(sec.correct) + Number(sec.wrong);
            const validEl = document.querySelector(`.sec-validation[data-sec="${sec.key}"]`);
            if (validEl) {
                const exceeded = total > this.MAX_SECTION_QUESTIONS;
                validEl.style.display = exceeded ? '' : 'none';
                if (exceeded) { valid = false; }
            }
        });

        const totalNet = sections.reduce((s, sec) => s + this.calcSectionNet(sec), 0);
        const sayisal  = sections.filter(s => s.group === 'sayisal').reduce((s, sec) => s + this.calcSectionNet(sec), 0);
        const sozel    = sections.filter(s => s.group === 'sozel').reduce((s, sec) => s + this.calcSectionNet(sec), 0);

        const preview = document.getElementById('live-net-preview');
        if (preview) {
            preview.innerHTML = valid
                ? `<span style="color:var(--accent-text);font-weight:600">
                       Toplam: ${totalNet.toFixed(2)} net
                   </span>
                   &nbsp;|&nbsp; Mat: ${sayisal.toFixed(2)} &nbsp;|&nbsp; Turkce: ${sozel.toFixed(2)}`
                : `<span style="color:var(--red)">Hata: Soru sayisi asimi var</span>`;
        }
    },

    collectSectionsFromForm() {
        return Array.from(document.querySelectorAll('.sec-correct')).map(inp => {
            const key     = inp.dataset.key;
            const wrongInp = document.querySelector(`.sec-wrong[data-key="${key}"]`);
            return {
                key,
                name:    inp.dataset.name,
                group:   inp.dataset.group,
                correct: parseInt(inp.value) || 0,
                wrong:   parseInt(wrongInp?.value) || 0
            };
        });
    },

    saveExam(id) {
        const name     = document.getElementById('exam-name-input')?.value?.trim() || '';
        const date     = document.getElementById('exam-date-input')?.value || '';
        const sections = this.collectSectionsFromForm();

        if (!name) { App.showToast('Deneme adi girin', 'warning'); return; }

        // Validasyon
        for (const sec of sections) {
            if (Number(sec.correct) + Number(sec.wrong) > this.MAX_SECTION_QUESTIONS) {
                App.showToast(`${sec.name}: D + Y toplami ${this.MAX_SECTION_QUESTIONS}'i gecemez`, 'warning');
                return;
            }
        }

        if (id) {
            Storage.updateExam(id, { name, date, sections });
            App.showToast('Deneme guncellendi', 'success');
        } else {
            Storage.addExam({ name, date, sections });
            App.showToast('Deneme eklendi', 'success');
        }

        App.hideModal();
        App.navigateTo('exams');
    },

    confirmDeleteExam(id) {
        App.showConfirm('Bu denemeyi silmek istediginizden emin misiniz?', () => {
            Storage.saveUndoSnapshot();
            Storage.deleteExam(id);
            App.showToast('Deneme silindi', 'info', true);
            App.navigateTo('exams');
        });
    },

    // --- Hesaplamalar ---

    calcSectionNet(sec) {
        const d = Number(sec.correct || 0);
        const y = Number(sec.wrong   || 0);
        return d - y / 4;
    },

    calcGroupNet(exam, group) {
        if (!exam.sections) { return 0; }
        return exam.sections
            .filter(s => s.group === group)
            .reduce((sum, sec) => sum + this.calcSectionNet(sec), 0);
    },

    calcTotalNet(exam) {
        if (!exam.sections) { return 0; }
        return exam.sections.reduce((sum, sec) => sum + this.calcSectionNet(sec), 0);
    },

    esc(text) {
        if (!text) { return ''; }
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
