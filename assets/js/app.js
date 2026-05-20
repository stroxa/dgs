/**
 * App - Ana koordinator: navigasyon, modal, toast, dosya UI
 */
const App = {
    currentPage: 'dashboard',
    _modalConfirmHandler: null,

    async init() {
        try {
            const connected = await Storage.initFileSync();
            if (connected) {
                this.updateFileStatus(Storage.fileHandle.name);
            } else {
                this.updateFileStatus(null);
            }
        } catch (e) {
            console.error('File sync init error:', e);
            this.updateFileStatus(null);
        }

        this.bindNavEvents();
        this.bindModalEvents();
        this.bindFileSetupEvents();
        this.navigateTo('dashboard');
    },

    // --- Navigation ---

    navigateTo(page) {
        Dashboard.destroy?.();

        this.currentPage = page;

        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.toggle('active', link.dataset.page === page);
        });

        const main = document.getElementById('main');

        switch (page) {
            case 'dashboard':
                main.innerHTML = Dashboard.render();
                Dashboard.bindEvents();
                break;
            case 'subjects':
                main.innerHTML = Subjects.render();
                Subjects.bindEvents();
                break;
            case 'calendar':
                main.innerHTML = DgsCalendar.render();
                DgsCalendar.bindEvents();
                break;
            case 'notes':
                main.innerHTML = Notes.render();
                Notes.bindEvents();
                break;
            case 'exams':
                main.innerHTML = Exams.render();
                Exams.bindEvents();
                break;
            case 'tasks':
                main.innerHTML = Tasks.render();
                Tasks.bindEvents();
                break;
            default:
                main.innerHTML = Dashboard.render();
                Dashboard.bindEvents();
        }
    },

    bindNavEvents() {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(link.dataset.page);
            });
        });

        document.getElementById('file-status-btn')?.addEventListener('click', () => {
            if (Storage.fileHandle) {
                this.handleDisconnectFile();
            } else if (!Storage.fileApiSupported) {
                this.showExportImportModal();
            } else {
                this.showFileSetupOverlay();
            }
        });
    },

    // --- Modal system ---

    bindModalEvents() {
        document.getElementById('modal-overlay')?.addEventListener('click', (e) => {
            if (e.target.id === 'modal-overlay') { this.hideModal(); }
        });

        document.getElementById('modal-close')?.addEventListener('click', () => {
            this.hideModal();
        });

        document.getElementById('modal-cancel')?.addEventListener('click', () => {
            this.hideModal();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { this.hideModal(); }
        });
    },

    openModal(title, bodyHtml, onConfirm = null) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML    = bodyHtml;
        document.getElementById('modal-footer').style.display = 'flex';
        document.getElementById('modal-confirm').textContent  = 'Kaydet';
        document.getElementById('modal-confirm').className    = 'btn btn-primary';

        // Remove old confirm handler
        const confirmBtn = document.getElementById('modal-confirm');
        if (this._modalConfirmHandler) {
            confirmBtn.removeEventListener('click', this._modalConfirmHandler);
        }

        if (onConfirm) {
            this._modalConfirmHandler = onConfirm;
            confirmBtn.addEventListener('click', onConfirm);
        }

        document.getElementById('modal-overlay').classList.add('active');
    },

    hideModal() {
        document.getElementById('modal-overlay').classList.remove('active');
        document.getElementById('modal-footer').style.display = 'flex';
        document.getElementById('modal-confirm').className    = 'btn btn-primary';

        const confirmBtn = document.getElementById('modal-confirm');
        if (this._modalConfirmHandler) {
            confirmBtn.removeEventListener('click', this._modalConfirmHandler);
            this._modalConfirmHandler = null;
        }
    },

    showConfirm(message, onConfirm) {
        document.getElementById('modal-title').textContent = 'Onay';
        document.getElementById('modal-body').innerHTML = `
            <div style="padding:8px 0;color:var(--text-2);font-size:0.9rem">${this.esc(message)}</div>
        `;
        document.getElementById('modal-footer').style.display = 'flex';
        document.getElementById('modal-confirm').textContent  = 'Evet, Sil';
        document.getElementById('modal-confirm').className    = 'btn btn-danger';

        const confirmBtn = document.getElementById('modal-confirm');
        if (this._modalConfirmHandler) {
            confirmBtn.removeEventListener('click', this._modalConfirmHandler);
        }

        this._modalConfirmHandler = () => {
            this.hideModal();
            if (onConfirm) { onConfirm(); }
        };
        confirmBtn.addEventListener('click', this._modalConfirmHandler);

        document.getElementById('modal-overlay').classList.add('active');
    },

    // --- Toast ---

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast     = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'toastIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    // --- File setup overlay ---

    bindFileSetupEvents() {
        document.getElementById('file-new-btn')?.addEventListener('click', async () => {
            const name = await Storage.connectNewFile();
            if (name) {
                this.hideFileSetupOverlay();
                this.updateFileStatus(name);
                this.showToast('Dosya olusturuldu: ' + name, 'success');
            }
        });

        document.getElementById('file-open-btn')?.addEventListener('click', async () => {
            const name = await Storage.openExistingFile();
            if (name) {
                this.hideFileSetupOverlay();
                this.updateFileStatus(name);
                this.showToast('Dosya yuklendi: ' + name, 'success');
                this.navigateTo(this.currentPage);
            }
        });

        document.getElementById('file-skip-btn')?.addEventListener('click', () => {
            this.hideFileSetupOverlay();
            this.updateFileStatus(null);
        });
    },

    showFileSetupOverlay() {
        document.getElementById('file-setup-overlay').classList.add('active');
    },

    hideFileSetupOverlay() {
        document.getElementById('file-setup-overlay').classList.remove('active');
    },

    updateFileStatus(fileName) {
        const btn  = document.getElementById('file-status-btn');
        const dot  = btn?.querySelector('.file-dot');
        const label = btn?.querySelector('.file-label');
        if (!btn) { return; }

        if (fileName) {
            btn.classList.add('connected');
            if (label) { label.textContent = fileName; }
            if (dot)   { dot.style.background = 'var(--green)'; }
            btn.title = 'Baglanti kes: ' + fileName;
        } else if (!Storage.fileApiSupported) {
            btn.classList.remove('connected');
            if (label) { label.textContent = 'Disari/Iceri Aktar'; }
            btn.title = 'Veriyi disari/iceri aktar';
        } else {
            btn.classList.remove('connected');
            if (label) { label.textContent = 'Baglanmadi'; }
            if (dot)   { dot.style.background = ''; }
            btn.title = 'Dosya baglamak icin tikla';
        }
    },

    async handleDisconnectFile() {
        await Storage.disconnectFile();
        this.updateFileStatus(null);
        this.showToast('Dosya baglantisi kesildi', 'info');
    },

    showExportImportModal() {
        this.openModal('Veri Yonetimi', `
            <div style="display:flex;flex-direction:column;gap:14px">
                <div style="display:flex;align-items:center;justify-content:space-between;padding:14px;
                    background:var(--bg-raised);border-radius:var(--r-md)">
                    <div>
                        <div style="font-size:0.875rem;font-weight:600;margin-bottom:3px">Disari Aktar</div>
                        <div style="font-size:0.8rem;color:var(--text-2)">Tum veriyi dgs-data.json olarak indir</div>
                    </div>
                    <button class="btn btn-primary btn-sm" id="export-btn">Indir</button>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;padding:14px;
                    background:var(--bg-raised);border-radius:var(--r-md)">
                    <div>
                        <div style="font-size:0.875rem;font-weight:600;margin-bottom:3px">Iceri Aktar</div>
                        <div style="font-size:0.8rem;color:var(--text-2)">Daha once kaydedilen dosyayi yukle</div>
                    </div>
                    <button class="btn btn-ghost btn-sm" id="import-btn">Dosya Sec</button>
                    <input type="file" id="import-file-input" accept=".json" style="display:none">
                </div>
            </div>
        `);

        document.getElementById('modal-footer').style.display = 'none';

        document.getElementById('export-btn')?.addEventListener('click', () => {
            Storage.exportToDownload();
            this.showToast('Dosya indiriliyor...', 'success');
        });

        document.getElementById('import-btn')?.addEventListener('click', () => {
            document.getElementById('import-file-input').click();
        });

        document.getElementById('import-file-input')?.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) { return; }
            try {
                await Storage.importFromFile(file);
                this.hideModal();
                this.showToast('Veri yuklendi: ' + file.name, 'success');
                this.navigateTo(this.currentPage);
            } catch (err) {
                this.showToast('Hata: Gecersiz dosya formati', 'error');
                console.error('Import hatasi:', err);
            }
        });
    },

    esc(text) {
        if (!text) { return ''; }
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
