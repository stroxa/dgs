/**
 * Notes - Not yonetimi
 */
const Notes = {
    activeFilter:  'all',
    searchQuery:   '',

    DEFAULT_CATEGORIES: ['Genel', 'Matematik', 'Turkce', 'Sosyal', 'Fen', 'Strateji', 'Diger'],

    render() {
        const notes      = this.getFilteredNotes();
        const categories = this.getCategories();

        return `
            <div class="page">
                <div class="notes-toolbar">
                    <div>
                        <div class="section-title">Notlar</div>
                        <div class="section-desc">${Storage.getNotes().length} not kayitli</div>
                    </div>
                    <button class="btn btn-primary btn-sm" id="add-note-btn">Not Ekle</button>
                </div>

                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:12px">
                    <div class="notes-filters">
                        <button class="filter-chip ${this.activeFilter === 'all' ? 'active' : ''}"
                            data-filter="all">Tumu</button>
                        ${categories.map(cat => `
                            <button class="filter-chip ${this.activeFilter === cat ? 'active' : ''}"
                                data-filter="${this.esc(cat)}">${this.esc(cat)}</button>
                        `).join('')}
                    </div>
                    <button class="btn btn-ghost btn-sm" id="manage-categories-btn">Kategoriler</button>
                </div>
                <div style="margin-bottom:16px">
                    <input type="text" id="note-search-input" placeholder="Notlarda ara..."
                        value="${this.esc(this.searchQuery)}"
                        style="width:100%;max-width:340px">
                </div>

                ${notes.length === 0
                    ? `<div class="empty-state">
                        <div class="empty-icon">&#128203;</div>
                        <div class="empty-title">Henuz not yok</div>
                        <div class="empty-desc">
                            ${this.activeFilter !== 'all' ? 'Bu kategoride not bulunamadi' : '"Not Ekle" butonuyla ilk notunu olustur'}
                        </div>
                       </div>`
                    : `<div class="notes-grid">${notes.map(n => this.renderNoteCard(n)).join('')}</div>`
                }
            </div>
        `;
    },

    renderNoteCard(note) {
        const date = new Date(note.updatedAt || note.createdAt).toLocaleDateString('tr-TR', {
            day: 'numeric', month: 'short'
        });
        const preview = (note.content || '').replace(/\n/g, ' ').slice(0, 120);

        return `
            <div class="note-card" data-note-id="${note.id}">
                <div class="note-card-header">
                    <span class="note-title">${this.esc(note.title)}</span>
                    <div class="note-card-actions">
                        <button class="btn btn-ghost btn-icon btn-sm" data-action="edit-note" data-id="${note.id}" title="Duzenle">&#9998;</button>
                        <button class="btn btn-ghost btn-icon btn-sm" data-action="delete-note" data-id="${note.id}" title="Sil">&#215;</button>
                    </div>
                </div>
                ${preview ? `<div class="note-preview">${this.esc(preview)}</div>` : ''}
                <div class="note-footer">
                    ${note.category ? `<span class="badge badge-accent">${this.esc(note.category)}</span>` : '<span></span>'}
                    <span class="note-date">${date}</span>
                </div>
            </div>
        `;
    },

    bindEvents() {
        document.getElementById('add-note-btn')?.addEventListener('click', () => {
            this.showNoteModal(null);
        });

        document.getElementById('manage-categories-btn')?.addEventListener('click', () => {
            this.showCategoryModal();
        });

        // Filter chips
        document.querySelectorAll('.filter-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                this.activeFilter = chip.dataset.filter;
                App.navigateTo('notes');
            });
        });

        // Note card actions (delegated)
        document.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                const id     = btn.dataset.id;
                if (action === 'edit-note')   { this.showNoteModal(id); }
                if (action === 'delete-note') { this.confirmDeleteNote(id); }
            });
        });

        // Note card click -> open
        document.querySelectorAll('.note-card').forEach(card => {
            card.addEventListener('click', () => {
                this.showNoteModal(card.dataset.noteId);
            });
        });

        // Arama
        document.getElementById('note-search-input')?.addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            const notes = this.getFilteredNotes();
            const grid  = document.querySelector('.notes-grid');
            const empty = document.querySelector('.empty-state');
            if (grid) {
                grid.innerHTML = notes.map(n => this.renderNoteCard(n)).join('');
                this.rebindNoteCards();
            } else if (notes.length > 0 && empty) {
                empty.outerHTML = `<div class="notes-grid">${notes.map(n => this.renderNoteCard(n)).join('')}</div>`;
                this.rebindNoteCards();
            } else if (notes.length === 0 && grid) {
                grid.outerHTML = `<div class="empty-state">
                    <div class="empty-icon">&#128203;</div>
                    <div class="empty-title">Sonuc bulunamadi</div>
                </div>`;
            }
        });
    },

    rebindNoteCards() {
        document.querySelectorAll('.note-card').forEach(card => {
            card.addEventListener('click', () => {
                this.showNoteModal(card.dataset.noteId);
            });
        });
        document.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                const id     = btn.dataset.id;
                if (action === 'edit-note')   { this.showNoteModal(id); }
                if (action === 'delete-note') { this.confirmDeleteNote(id); }
            });
        });
    },

    showNoteModal(id) {
        const note       = id ? Storage.getNotes().find(n => n.id === id) : null;
        const categories = this.getCategories();

        App.openModal(note ? 'Notu Duzenle' : 'Not Ekle', `
            <div class="note-editor">
                <div class="form-group">
                    <label class="form-label">Baslik</label>
                    <input type="text" id="note-title-input" placeholder="Not basligi"
                        value="${note ? this.esc(note.title) : ''}">
                </div>
                <div class="form-group">
                    <label class="form-label">Kategori</label>
                    <select id="note-category-input">
                        <option value="">Kategori sec</option>
                        ${categories.map(cat => `
                            <option value="${this.esc(cat)}" ${note && note.category === cat ? 'selected' : ''}>
                                ${this.esc(cat)}
                            </option>
                        `).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Icerik</label>
                    <textarea id="note-content-input" placeholder="Not icerigini buraya yaz..."
                        style="min-height:220px">${note ? this.esc(note.content || '') : ''}</textarea>
                </div>
                ${note ? `<input type="hidden" id="note-id" value="${note.id}">` : ''}
            </div>
        `, () => {
            this.saveNote(id);
        });
    },

    saveNote(id) {
        const title   = document.getElementById('note-title-input')?.value?.trim();
        const content = document.getElementById('note-content-input')?.value?.trim();
        const category = document.getElementById('note-category-input')?.value;

        if (!title) { App.showToast('Baslik girin', 'warning'); return; }

        if (id) {
            Storage.updateNote(id, { title, content, category });
            App.showToast('Not guncellendi', 'success');
        } else {
            Storage.addNote({ title, content, category });
            App.showToast('Not eklendi', 'success');
        }

        App.hideModal();
        App.navigateTo('notes');
    },

    confirmDeleteNote(id) {
        App.showConfirm('Bu notu silmek istediginizden emin misiniz?', () => {
            Storage.saveUndoSnapshot();
            Storage.deleteNote(id);
            App.showToast('Not silindi', 'info', true);
            App.navigateTo('notes');
        });
    },

    showCategoryModal() {
        const categories = this.getCategories();

        App.openModal('Kategorileri Yonet', `
            <div id="category-list" style="display:flex;flex-direction:column;gap:6px;margin-bottom:16px">
                ${categories.map((cat, i) => `
                    <div style="display:flex;align-items:center;gap:8px" data-cat-index="${i}">
                        <input type="text" value="${this.esc(cat)}" class="cat-name-input"
                            style="flex:1">
                        <button class="btn btn-ghost btn-icon btn-sm" data-delete-cat="${i}">&#215;</button>
                    </div>
                `).join('')}
            </div>
            <button class="btn btn-ghost btn-sm" id="add-category-btn">+ Kategori Ekle</button>
        `, () => {
            this.saveCategories();
        });

        document.getElementById('add-category-btn')?.addEventListener('click', () => {
            const list = document.getElementById('category-list');
            const idx  = list.querySelectorAll('[data-cat-index]').length;
            list.insertAdjacentHTML('beforeend', `
                <div style="display:flex;align-items:center;gap:8px" data-cat-index="${idx}">
                    <input type="text" value="" class="cat-name-input" placeholder="Kategori adi" style="flex:1">
                    <button class="btn btn-ghost btn-icon btn-sm" data-delete-cat="${idx}">&#215;</button>
                </div>
            `);
            this.bindDeleteCatBtns();
        });

        this.bindDeleteCatBtns();
    },

    bindDeleteCatBtns() {
        document.querySelectorAll('[data-delete-cat]').forEach(btn => {
            btn.onclick = () => {
                btn.closest('[data-cat-index]').remove();
            };
        });
    },

    saveCategories() {
        const inputs = document.querySelectorAll('.cat-name-input');
        const cats   = Array.from(inputs)
            .map(i => i.value.trim())
            .filter(v => v.length > 0);

        const settings = Storage.getSettings();
        settings.noteCategories = cats;
        Storage.saveSettings(settings);

        App.showToast('Kategoriler kaydedildi', 'success');
        App.hideModal();
        App.navigateTo('notes');
    },

    getCategories() {
        const settings = Storage.getSettings();
        return settings.noteCategories || this.DEFAULT_CATEGORIES;
    },

    getFilteredNotes() {
        const notes = Storage.getNotes();
        const query = this.searchQuery.trim().toLowerCase();

        let filtered = this.activeFilter === 'all'
            ? notes
            : notes.filter(n => n.category === this.activeFilter);

        if (query) {
            filtered = filtered.filter(n =>
                (n.title || '').toLowerCase().includes(query) ||
                (n.content || '').toLowerCase().includes(query)
            );
        }

        return filtered;
    },

    esc(text) {
        if (!text) { return ''; }
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
