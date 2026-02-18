document.addEventListener('DOMContentLoaded', () => {
    // Defines
    const grid = document.getElementById('media-grid');
    const navButtons = document.querySelectorAll('.nav-btn');
    const filterButtons = document.querySelectorAll('.filter-btn');

    // State
    let state = {
        type: 'book', // default view
        status: 'all',
        search: ''
    };

    // Modal & Form Elements
    const modal = document.getElementById('modal');
    const addBtn = document.getElementById('add-btn');
    const closeBtn = document.getElementById('close-modal');
    const addForm = document.getElementById('add-form');
    const deleteBtn = document.getElementById('delete-btn');
    const modalTitle = document.querySelector('#modal h2');

    // Initialize Data (Merge Static + Local)
    // NOTE: In a real app, we would avoid merging static every time to prevent duplicates if static ID conflicts.
    // Here we assume static IDs (b1, m1) don't conflict with Date.now() IDs.
    const storedData = JSON.parse(localStorage.getItem('goodsamuel-data') || '[]');
    let allData = [...libraryData, ...storedData];

    // Initialize
    render();

    // Event Listeners - Modal Open (New)
    addBtn.addEventListener('click', () => {
        openModal();
    });

    closeBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
    });

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.add('hidden');
        }
    });

    function openModal(item = null) {
        modal.classList.remove('hidden');
        document.getElementById('edit-id').value = ''; // Clear ID

        if (item) {
            // Edit Mode
            modalTitle.textContent = 'Editar Ítem';
            deleteBtn.classList.remove('hidden');

            // Fill Form
            addForm.title.value = item.title;
            addForm.type.value = item.type;
            updateStatusOptions(); // Refresh options for this type
            addForm.status.value = item.status;
            addForm.rating.value = item.rating;
            addForm.image.value = item.image;
            addForm.review.value = item.review || '';
            addForm.genres.value = (item.genres || []).join(', '); // Fill genres
            addForm.releaseDate.value = item.releaseDate || '';
            addForm.finishedDate.value = item.finishedDate || '';
            document.getElementById('edit-id').value = item.id; // Set ID

        } else {
            // New Mode
            modalTitle.textContent = 'Agregar Nuevo Ítem';
            deleteBtn.classList.add('hidden');
            addForm.reset();
            updateStatusOptions();
        }
    }

    // Event Listeners - Form Dynamic Status
    const typeSelect = document.getElementById('type-select');
    const statusSelect = document.getElementById('status-select');

    const statusOptions = {
        'book': [
            { value: 'read', label: 'Leído' },
            { value: 'reading', label: 'Leyendo' },
            { value: 'want-to-read', label: 'Pendiente' }
        ],
        'movie': [
            { value: 'watched', label: 'Visto' },
            { value: 'watching', label: 'Viendo' },
            { value: 'want-to-watch', label: 'Pendiente' }
        ],
        'series': [
            { value: 'watched', label: 'Visto' },
            { value: 'watching', label: 'Viendo' },
            { value: 'want-to-watch', label: 'Pendiente' }
        ],
        'game': [
            { value: 'played', label: 'Jugado' },
            { value: 'playing', label: 'Jugando' },
            { value: 'want-to-play', label: 'Pendiente' }
        ]
    };

    function updateStatusOptions() {
        const type = typeSelect.value;
        const options = statusOptions[type] || statusOptions['book'];

        statusSelect.innerHTML = '';
        options.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.label;
            statusSelect.appendChild(option);
        });
    }

    // Initialize & Listen trigger
    updateStatusOptions();
    typeSelect.addEventListener('change', updateStatusOptions);

    // Event Listeners - Delete
    deleteBtn.addEventListener('click', () => {
        const idToDelete = document.getElementById('edit-id').value;
        if (!idToDelete) return;

        if (confirm('¿Seguro que quieres eliminar este ítem?')) {
            // Remove from Memory
            allData = allData.filter(i => i.id !== idToDelete);

            // Remove from Storage (Filter out the deleted ID)
            const currentLocal = JSON.parse(localStorage.getItem('goodsamuel-data') || '[]');
            const newLocal = currentLocal.filter(i => i.id !== idToDelete);
            localStorage.setItem('goodsamuel-data', JSON.stringify(newLocal));

            // If it was a static item (not in local storage), we can't "delete" it from the file permanently 
            // without backend, but we filtered it from memory so it disappears until reload.
            // To make it persist, we would need a "exclude list" in local storage.
            // For now, this works for user-added items.

            render();
            modal.classList.add('hidden');
        }
    });

    // Event Listeners - Form Submission (Create or Update)
    addForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const formData = new FormData(addForm);
        const editId = formData.get('id');

        // Parse Genres
        const genresRaw = formData.get('genres') || '';
        const genresArray = genresRaw.split(',').map(g => g.trim()).filter(g => g.length > 0);

        const itemData = {
            id: editId || Date.now().toString(),
            title: formData.get('title'),
            type: formData.get('type'),
            status: formData.get('status'),
            rating: parseInt(formData.get('rating')),
            image: formData.get('image') || 'https://placehold.co/300x450?text=No+Image',
            review: formData.get('review'),
            genres: genresArray, // Save genres
            releaseDate: formData.get('releaseDate'),
            finishedDate: formData.get('finishedDate')
        };

        if (editId) {
            // UPDATE
            const index = allData.findIndex(i => i.id === editId);
            if (index !== -1) {
                allData[index] = itemData;

                // Update Local Storage
                const currentLocal = JSON.parse(localStorage.getItem('goodsamuel-data') || '[]');
                const localIndex = currentLocal.findIndex(i => i.id === editId);

                if (localIndex !== -1) {
                    currentLocal[localIndex] = itemData;
                    localStorage.setItem('goodsamuel-data', JSON.stringify(currentLocal));
                }
            }
        } else {
            // CREATE
            allData.push(itemData);

            // Save to Local Storage
            const currentLocal = JSON.parse(localStorage.getItem('goodsamuel-data') || '[]');
            currentLocal.push(itemData);
            localStorage.setItem('goodsamuel-data', JSON.stringify(currentLocal));
        }

        render();
        modal.classList.add('hidden');

        // Show the type
        document.querySelector(`.nav-btn[data-type="${itemData.type}"]`).click();
    });

    // Event Listeners - Type Navigation
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update UI
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Update State
            state.type = btn.dataset.type;
            state.status = 'all'; // Reset filter when switching types

            // Reset filters UI
            filterButtons.forEach(b => b.classList.remove('active'));
            document.querySelector('.filter-btn[data-status="all"]').classList.add('active');

            render();
        });
    });

    // Event Listeners - Status Filters
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update UI
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Update State
            state.status = btn.dataset.status;

            render();
        });
    });

    // Status Mapping
    const statusMap = {
        'completed': ['read', 'watched', 'played'],
        'active': ['reading', 'watching', 'playing'],
        'planned': ['want-to-read', 'want-to-watch', 'want-to-play']
    };

    // Search Element
    const searchInput = document.getElementById('search-input');

    // Event Listener - Search
    searchInput.addEventListener('input', (e) => {
        state.search = e.target.value.toLowerCase();
        render();
    });

    function render() {
        grid.innerHTML = '';

        // Filter Data
        const filteredData = allData.filter(item => {
            const typeMatch = item.type === state.type;

            let statusMatch = true;
            if (state.status !== 'all') {
                // Check if item.status exists in the mapped array for the current filter
                const allowedStatuses = statusMap[state.status] || [];
                statusMatch = allowedStatuses.includes(item.status);
            }

            // Search Match (Title or Genre)
            let searchMatch = true;
            if (state.search) {
                const titleMatch = item.title.toLowerCase().includes(state.search);
                const genreMatch = (item.genres || []).some(g => g.toLowerCase().includes(state.search));
                searchMatch = titleMatch || genreMatch;
            }

            return typeMatch && statusMatch && searchMatch;
        });

        // Empty State
        if (filteredData.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <h3>No items found 😔</h3>
                    <p>Try changing the filters or add some new items!</p>
                </div>
            `;
            return;
        }

        // Render Cards
        filteredData.forEach(item => {
            const card = createCard(item);
            grid.appendChild(card);
        });
    }

    function createCard(item) {
        const article = document.createElement('article');
        article.className = 'card';

        const statusLabel = getStatusLabel(item.status);
        const ratingStars = '⭐'.repeat(item.rating);

        // Translate Type
        const typeLabels = {
            'book': 'Libro',
            'movie': 'Película',
            'series': 'Serie',
            'game': 'Juego'
        };
        const typeLabel = typeLabels[item.type] || item.type;

        // Format Dates
        const dateInfo = item.finishedDate
            ? `🏁 ${new Date(item.finishedDate).toLocaleDateString('es-ES')}`
            : (item.releaseDate ? `📅 ${new Date(item.releaseDate).getFullYear()}` : '');

        // Tags HTML
        const tagsHtml = (item.genres || []).map(tag => `<span class="tag">${tag}</span>`).join('');

        article.innerHTML = `
            <div class="card-image-container">
                <button class="edit-btn" onclick="event.stopPropagation()">✏️</button>
                <span class="status-badge ${item.status}">${statusLabel}</span>
                <img src="${item.image}" alt="${item.title}" class="card-image" onerror="this.src='https://placehold.co/300x450?text=No+Image'">
            </div>
            <div class="card-content">
                <span class="card-type">${typeLabel}</span>
                <h3 class="card-title">${item.title}</h3>
                <div class="card-tags">${tagsHtml}</div>
                <p class="card-review">${item.review ? `"${item.review}"` : ''}</p>
                <div class="card-meta">
                    <span class="date">${dateInfo}</span>
                    <span class="rating">${ratingStars}</span>
                </div>
            </div>
        `;

        // Edit Click
        article.querySelector('.edit-btn').addEventListener('click', () => {
            openModal(item);
        });

        return article;
    }

    function getStatusLabel(status) {
        const labels = {
            'read': 'Leído',
            'reading': 'Leyendo',
            'want-to-read': 'Pendiente',
            'watched': 'Visto',
            'watching': 'Viendo',
            'want-to-watch': 'Pendiente',
            'played': 'Jugado',
            'playing': 'Jugando',
            'want-to-play': 'Pendiente'
        };
        return labels[status] || status;
    }
});
