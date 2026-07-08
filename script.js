document.addEventListener('DOMContentLoaded', () => {
    // ⚠️ Remplacez VOTRE_FORM_ID par l'ID donné par Formspree (https://formspree.io)
    // Exemple : const FORMSPREE_ENDPOINT = 'https://formspree.io/f/abcdwxyz';
    const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xaqggwwa';

    const searchInput = document.getElementById('searchInput');
    const priceFilter = document.getElementById('priceFilter');
    const resetBtn = document.getElementById('resetFilters');
    const grid = document.getElementById('productGrid');
    const cards = Array.from(grid.querySelectorAll('.card'));
    const resultCount = document.getElementById('resultCount');
    const noResults = document.getElementById('noResults');

    const commandeInput = document.getElementById('commandeInput');
    const plantsChecklist = document.getElementById('plantsChecklist');
    const formConfirm = document.getElementById('formConfirm');
    const contactForm = document.getElementById('contactForm');

    // Génère la liste à cocher à partir des cartes produits (nom + prix)
    cards.forEach((card, index) => {
        const name = card.dataset.name || card.querySelector('h3').textContent.trim();
        const price = card.dataset.price || '0';

        const item = document.createElement('div');
        item.className = 'plant-check-item';
        item.dataset.index = index;

        item.innerHTML = `
            <label>
                <input type="checkbox" class="plant-check" data-index="${index}">
                ${name} — ${price} DT
            </label>
            <input type="number" class="plant-qty" min="1" value="1" disabled aria-label="Quantité pour ${name}">
        `;
        plantsChecklist.appendChild(item);
    });

    // Active/désactive le champ quantité selon la case cochée
    plantsChecklist.addEventListener('change', (e) => {
        if (e.target.classList.contains('plant-check')) {
            const qtyInput = e.target.closest('.plant-check-item').querySelector('.plant-qty');
            qtyInput.disabled = !e.target.checked;
            if (e.target.checked) qtyInput.focus();
        }
    });

    function buildCommandeSummary() {
        const lines = [];
        plantsChecklist.querySelectorAll('.plant-check-item').forEach(item => {
            const check = item.querySelector('.plant-check');
            const qty = item.querySelector('.plant-qty');
            if (check.checked) {
                const label = check.closest('label').textContent.trim().replace(/\s+/g, ' ');
                lines.push(`${label} x${qty.value}`);
            }
        });
        return lines.join(' | ');
    }

    function matchesPrice(price, filterValue) {
        if (filterValue === 'all') return true;
        if (filterValue === 'low') return price < 10;
        if (filterValue === 'mid') return price >= 10 && price <= 20;
        if (filterValue === 'high') return price > 20;
        return true;
    }

    function applyFilters() {
        const term = searchInput.value.trim().toLowerCase();
        const priceValue = priceFilter.value;
        let visibleCount = 0;

        cards.forEach(card => {
            const name = (card.dataset.name || '').toLowerCase();
            const price = parseFloat(card.dataset.price || '0');
            const matchesSearch = term === '' || name.includes(term);
            const matchesPriceRange = matchesPrice(price, priceValue);
            const show = matchesSearch && matchesPriceRange;
            card.classList.toggle('hidden-card', !show);
            if (show) visibleCount++;
        });

        resultCount.textContent = visibleCount === 0
            ? ''
            : `${visibleCount} plante(s) trouvée(s)`;
        noResults.hidden = visibleCount !== 0;
    }

    searchInput.addEventListener('input', applyFilters);
    priceFilter.addEventListener('change', applyFilters);
    resetBtn.addEventListener('click', () => {
        searchInput.value = '';
        priceFilter.value = 'all';
        applyFilters();
    });

    // Clicking "Acheter" coche automatiquement la plante correspondante dans la liste
    grid.querySelectorAll('.btn-buy').forEach(btn => {
        btn.addEventListener('click', () => {
            const card = btn.closest('.card');
            const index = cards.indexOf(card);
            const checkItem = plantsChecklist.querySelector(`.plant-check-item[data-index="${index}"]`);

            if (checkItem) {
                const check = checkItem.querySelector('.plant-check');
                const qty = checkItem.querySelector('.plant-qty');
                check.checked = true;
                qty.disabled = false;
            }

            document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
        });
    });

    // Envoi réel de la commande vers Formspree (déclenche un email admin)
    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const summary = buildCommandeSummary();
            if (!summary) {
                alert('Veuillez cocher au moins une plante avant d\'envoyer votre commande.');
                return;
            }
            commandeInput.value = summary;

            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Envoi en cours...';

            const formData = new FormData(contactForm);

            try {
                const response = await fetch(FORMSPREE_ENDPOINT, {
                    method: 'POST',
                    body: formData,
                    headers: { 'Accept': 'application/json' }
                });

                if (response.ok) {
                    formConfirm.hidden = false;
                    formConfirm.textContent = '✅ Merci ! Votre commande a bien été envoyée, nous vous contactons par téléphone pour confirmer.';
                    contactForm.reset();
                    plantsChecklist.querySelectorAll('.plant-qty').forEach(q => { q.disabled = true; q.value = 1; });
                } else {
                    formConfirm.hidden = false;
                    formConfirm.textContent = "⚠️ Une erreur est survenue. Merci de nous contacter directement par téléphone.";
                }
            } catch (err) {
                formConfirm.hidden = false;
                formConfirm.textContent = "⚠️ Impossible d'envoyer la commande. Vérifiez votre connexion et réessayez.";
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }

    applyFilters();
});