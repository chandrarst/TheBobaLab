const CURRENCY_FORMATTER = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
});

function formatCurrency(value) {
    return CURRENCY_FORMATTER.format(value).replace(/\u00A0/g, ' ');
}

function prettifyTag(tag) {
    return tag
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, character => character.toUpperCase());
}

function initLoadingScreen() {
    const loadingScreen = document.getElementById('loading-screen');

    if (!loadingScreen) {
        document.body.classList.add('loaded');
        return null;
    }

    const progressBar = loadingScreen.querySelector('.loading-bar-fill');
    const statusText = loadingScreen.querySelector('.loading-status');
    let progress = 0;
    let completed = false;

    const updateProgress = value => {
        const upperBound = completed ? 100 : 96;
        const clampedValue = Math.min(value, upperBound);
        progress = Math.max(progress, clampedValue);

        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }

        if (statusText) {
            statusText.textContent = `${Math.round(progress)}%`;
        }
    };

    const intervalId = window.setInterval(() => {
        if (completed || progress >= 96) {
            return;
        }

        const increment = Math.random() * 6 + 2;
        updateProgress(progress + increment);
    }, 180);

    const finalize = () => {
        if (completed) {
            return;
        }

        completed = true;
        window.clearInterval(intervalId);
        updateProgress(100);
        loadingScreen.setAttribute('aria-hidden', 'true');
        document.body.classList.add('loaded');

        window.setTimeout(() => {
            loadingScreen.style.display = 'none';
        }, 520);
    };

    if (document.readyState === 'complete') {
        window.setTimeout(finalize, 0);
    } else {
        window.addEventListener('load', finalize, { once: true });
        // Never hold a usable page behind the loader on a slow connection.
        window.setTimeout(finalize, 1500);
    }

    return {
        advance(amount = 18) {
            if (completed) {
                return;
            }

            updateProgress(progress + amount);
        },
        complete: finalize
    };
}

function initSlider() {
    const slider = document.querySelector('.hero-slider');
    if (!slider) {
        return;
    }

    const slides = slider.querySelectorAll('.slide');
    const dots = slider.querySelectorAll('.dot');

    function showSlide(index) {
        slides.forEach((slide, i) => {
            slide.classList.toggle('active', i === index);
            slide.setAttribute('aria-hidden', String(i !== index));
        });
        dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === index);
            dot.setAttribute('aria-current', String(i === index));
        });
    }

    dots.forEach((dot, index) => dot.addEventListener('click', () => showSlide(index)));
    showSlide(0);
}

function initNavigation() {
    const navToggle = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.main-nav');
    const header = document.querySelector('.site-header');

    if (!navToggle || !nav || !header) {
        return;
    }

    let overlay = document.querySelector('.nav-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'nav-overlay';
        document.body.appendChild(overlay);
    }

    const closeNav = () => {
        if (!document.body.classList.contains('nav-open')) {
            return;
        }
        document.body.classList.remove('nav-open');
        navToggle.setAttribute('aria-expanded', 'false');
    };

    const openNav = () => {
        if (document.body.classList.contains('nav-open')) {
            return;
        }
        document.body.classList.add('nav-open');
        navToggle.setAttribute('aria-expanded', 'true');
    };

    navToggle.addEventListener('click', () => {
        if (document.body.classList.contains('nav-open')) {
            closeNav();
        } else {
            openNav();
        }
    });

    overlay.addEventListener('click', closeNav);

    nav.addEventListener('click', event => {
        const target = event.target;
        if (target instanceof HTMLElement && target.tagName === 'A') {
            closeNav();
        }
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 1024) {
            closeNav();
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && document.body.classList.contains('nav-open')) {
            closeNav();
            navToggle.focus();
        }
    });

    const updateHeaderElevation = () => {
        if (window.scrollY > 16) {
            header.classList.add('is-elevated');
        } else {
            header.classList.remove('is-elevated');
        }
    };

    updateHeaderElevation();
    window.addEventListener('scroll', updateHeaderElevation);
}

function highlightActiveNav() {
    const navLinks = document.querySelectorAll('.main-nav a[href]');

    if (!navLinks.length) {
        return;
    }

    const currentPath = window.location.pathname.split('/').pop() || 'index.html';

    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (!href) {
            return;
        }

        const normalizedHref = href.replace('./', '');
        if (normalizedHref === currentPath) {
            link.classList.add('active');
        }
    });
}

let updateBannerElement = null;
let teardownUpdateBannerHandler = null;

function ensureUpdateBannerElement() {
    if (updateBannerElement && document.body.contains(updateBannerElement)) {
        return updateBannerElement;
    }

    const header = document.querySelector('.site-header');
    if (!header) {
        return null;
    }

    const banner = document.createElement('div');
    banner.className = 'update-banner';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');
    banner.innerHTML = `
        <span class="update-banner__message">A new version is available. Refresh to update.</span>
        <button type="button" class="update-banner__action">Refresh</button>
    `;

    header.insertAdjacentElement('afterend', banner);
    updateBannerElement = banner;
    return banner;
}

function showServiceWorkerUpdateBanner(onRefresh) {
    const banner = ensureUpdateBannerElement();

    if (!banner) {
        if (typeof onRefresh === 'function') {
            onRefresh();
        }
        return;
    }

    banner.classList.remove('is-pending');

    const actionButton = banner.querySelector('.update-banner__action');
    if (!actionButton) {
        return;
    }

    actionButton.disabled = false;
    actionButton.textContent = 'Refresh';

    if (typeof teardownUpdateBannerHandler === 'function') {
        teardownUpdateBannerHandler();
        teardownUpdateBannerHandler = null;
    }

    const handleClick = () => {
        banner.classList.add('is-pending');
        actionButton.disabled = true;
        actionButton.textContent = 'Loading…';

        if (typeof onRefresh === 'function') {
            onRefresh();
        } else {
            window.location.reload();
        }
    };

    actionButton.addEventListener('click', handleClick, { once: true });
    teardownUpdateBannerHandler = () => actionButton.removeEventListener('click', handleClick);
}

const modalCallbacks = new WeakMap();
const modalTriggers = new WeakMap();

function getEasterEggElements() {
    const overlay = document.getElementById('easterOverlay');
    if (!overlay) {
        return { overlay: null, symbol: null };
    }

    const symbol = overlay.querySelector('.easteregg-symbol');
    return { overlay, symbol };
}

function playBobaAnimation(options = {}) {
    const { overlayElement, symbolElement, duration = 1800, resetDelay = 600, symbolText = '🧋' } = options;
    const { overlay: defaultOverlay, symbol: defaultSymbol } = getEasterEggElements();
    const overlay = overlayElement || defaultOverlay;
    const symbol = symbolElement || defaultSymbol;

    return new Promise(resolve => {
        if (!overlay || !symbol) {
            resolve();
            return;
        }

        const originalText = symbol.textContent;
        const originalClass = symbol.className;
        const originalDisplay = symbol.style.display;
        const originalTransform = symbol.style.transform;
        const originalOpacity = symbol.style.opacity;

        if (typeof symbolText === 'string') {
            symbol.textContent = symbolText;
        }

        overlay.classList.add('show');
        overlay.setAttribute('aria-hidden', 'false');
        symbol.style.display = originalDisplay || '';

        let startTime = null;

        const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

        const step = timestamp => {
            if (!startTime) {
                startTime = timestamp;
            }

            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);

            let rotation = 0;
            let scale = 1;
            let translateY = 0;
            let opacity = 1;

            if (progress <= 0.25) {
                const fall = easeInOut(progress / 0.25);
                translateY = -200 + 200 * fall;
                scale = 0.8 + 0.4 * fall;
            } else if (progress <= 0.4) {
                const bounce = easeInOut((progress - 0.25) / 0.15);
                translateY = -15 * (1 - bounce);
                scale = 1.2 + 0.1 * bounce;
            } else if (progress <= 0.85) {
                const spin = easeInOut((progress - 0.4) / 0.45);
                rotation = spin * 360;
                scale = 1.3 + 0.15 * spin;
            } else {
                const fade = (progress - 0.85) / 0.15;
                rotation = 360;
                scale = 1.45 + 0.2 * fade;
                opacity = 1 - fade;
            }

            symbol.style.transform = `translateY(${translateY}px) scale(${scale}) rotate(${rotation}deg)`;
            symbol.style.opacity = opacity;

            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                overlay.classList.remove('show');
                overlay.setAttribute('aria-hidden', 'true');
                symbol.style.display = 'none';

                window.setTimeout(() => {
                    symbol.style.display = originalDisplay || '';
                    symbol.style.transform = originalTransform || '';
                    symbol.style.opacity = originalOpacity || '';
                    symbol.className = originalClass || 'easteregg-symbol';

                    if (typeof symbolText === 'string') {
                        symbol.textContent = originalText;
                    }

                    resolve();
                }, resetDelay);
            }
        };

        window.requestAnimationFrame(step);
    });
}

function showToast(message) {
    const existing = document.querySelector('.toast');
    if (existing) {
        existing.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add('visible');
    });

    window.setTimeout(() => {
        toast.classList.remove('visible');
        window.setTimeout(() => toast.remove(), 320);
    }, 3200);
}

function openModal(modal) {
    if (!modal) {
        return;
    }

    modalTriggers.set(modal, document.activeElement);
    modal.removeAttribute('hidden');
    modal.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
        modal.classList.add('is-open');
        modal.querySelector('[data-close-modal]')?.focus({ preventScroll: true });
    });
    document.body.classList.add('modal-open');
}

function closeModal(modal) {
    if (!modal) {
        return;
    }

    modalTriggers.get(modal)?.focus({ preventScroll: true });
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');

    const callback = modalCallbacks.get(modal);
    if (typeof callback === 'function') {
        callback();
    }

    window.setTimeout(() => {
        if (!modal.classList.contains('is-open')) {
            modal.setAttribute('hidden', '');
        }

        if (!document.querySelector('.modal.is-open')) {
            document.body.classList.remove('modal-open');
        }
    }, 250);
}

function attachModalDismiss(modal, onClose) {
    if (!modal) {
        return;
    }

    if (typeof onClose === 'function') {
        modalCallbacks.set(modal, onClose);
    }

    const dismissTriggers = modal.querySelectorAll('[data-close-modal]');
    dismissTriggers.forEach(trigger => {
        trigger.addEventListener('click', () => closeModal(modal));
    });

    modal.addEventListener('click', event => {
        if (event.target === modal) {
            closeModal(modal);
        }
    });
}

document.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
        const modal = document.querySelector('.modal.is-open');
        if (!modal) return;
        const controls = [...modal.querySelectorAll('button:enabled, input:enabled, a[href], select:enabled, textarea:enabled')].filter(el => el.getClientRects().length);
        const edge = event.shiftKey ? controls[0] : controls.at(-1);
        if (edge && document.activeElement === edge) {
            event.preventDefault();
            (event.shiftKey ? controls.at(-1) : controls[0]).focus();
        }
    }
    if (event.key !== 'Escape') {
        return;
    }

    const openModals = Array.from(document.querySelectorAll('.modal.is-open'));
    const lastModal = openModals.pop();
    if (lastModal) {
        closeModal(lastModal);
    }
});

function createCartItemElement(item) {
    const listItem = document.createElement('li');
    listItem.className = 'cart-item';
    listItem.innerHTML = `
        <div class="item-info">
            <h4>${item.name}</h4>
            <span>${item.optionsLabel}</span>
        </div>
        <div class="item-meta">
            <div class="quantity-control" aria-label="Set quantity of ${item.name}">
                <button type="button" class="qty-btn" data-action="decrease" data-key="${item.key}" aria-label="Decrease ${item.name}">−</button>
                <span class="quantity">${item.quantity}</span>
                <button type="button" class="qty-btn" data-action="increase" data-key="${item.key}" aria-label="Increase ${item.name}">+</button>
            </div>
            <span class="item-price">${formatCurrency(item.price * item.quantity)}</span>
        </div>
    `;

    return listItem;
}

function buildOptionsLabel(options) {
    const readable = [options.ice, options.sweetness];
    if (options.topping && options.topping !== 'No Topping') {
        readable.push(options.topping);
    }

    return readable.join(' • ');
}

function buildKey(id, options) {
    return [id, options.ice, options.sweetness, options.topping].join('|').toLowerCase();
}

function initOrderExperience() {
    const menuCards = document.querySelectorAll('.menu-card');
    const cartItemsContainer = document.querySelector('.cart-items');
    const cartCountElement = document.querySelector('.cart-count');
    const subtotalElement = document.querySelector('[data-subtotal]');
    const shippingElement = document.querySelector('[data-shipping]');
    const totalElement = document.querySelector('[data-total]');
    const discountRow = document.querySelector('.summary-row.discount');
    const discountValueElement = document.querySelector('[data-discount]');
    const checkoutButton = document.querySelector('.checkout-btn');
    const emptyCartMessage = document.querySelector('.empty-cart');
    const menuEmptyMessage = document.querySelector('.menu-empty');
    const searchInput = document.querySelector('#search');
    const tagButtons = document.querySelectorAll('.menu-tags .tag');
    const promoForm = document.querySelector('.promo-form');
    const promoInput = document.querySelector('#promo-code');
    const promoMessage = document.querySelector('.promo-message');
    const customizeModal = document.querySelector('#customize-modal');
    const checkoutModal = document.querySelector('#checkout-modal');
    const cartPanel = document.querySelector('.cart-panel');
    const mobileCartBar = document.querySelector('[data-mobile-cart]');
    const cartFeedbackElement = document.querySelector('[data-cart-feedback]');
    const successModal = document.querySelector('#order-success-modal');

    if (!menuCards.length || !cartItemsContainer || !cartCountElement || !subtotalElement || !shippingElement || !totalElement) {
        return;
    }

    const SHIPPING_FEE = 8000;
    const PROMO_CODES = {
        BOBALAB10: {
            type: 'percentage',
            value: 0.1,
            message: 'Yay! A 10% discount has been applied.'
        },
        LABFREESHIP: {
            type: 'shipping',
            value: 1,
            message: 'Free delivery is applied to this order.'
        }
    };

    const cart = [];
    let activeFilter = 'all';
    let appliedPromo = null;
    const totals = {
        subtotal: 0,
        shipping: 0,
        discount: 0,
        total: 0
    };
    let currentCustomization = null;
    let selectedPaymentMethod = 'qris';
    let cartFeedbackTimer = null;
    let cartFeedbackHideTimer = null;
    let cartHighlightTimer = null;

    function announceCartUpdate(message) {
        if (cartFeedbackElement) {
            cartFeedbackElement.textContent = message;
            cartFeedbackElement.hidden = false;
            cartFeedbackElement.classList.add('is-visible');

            if (cartFeedbackTimer) {
                window.clearTimeout(cartFeedbackTimer);
            }
            if (cartFeedbackHideTimer) {
                window.clearTimeout(cartFeedbackHideTimer);
            }

            cartFeedbackTimer = window.setTimeout(() => {
                cartFeedbackElement.classList.remove('is-visible');
                cartFeedbackHideTimer = window.setTimeout(() => {
                    cartFeedbackElement.hidden = true;
                    cartFeedbackElement.textContent = '';
                }, 260);
            }, 2400);
        } else {
            showToast(message);
        }

        if (cartPanel) {
            cartPanel.classList.add('cart-panel--pulse');
            if (cartHighlightTimer) {
                window.clearTimeout(cartHighlightTimer);
            }
            cartHighlightTimer = window.setTimeout(() => {
                cartPanel.classList.remove('cart-panel--pulse');
            }, 600);
        }
    }

    const customizeElements = customizeModal ? {
        title: customizeModal.querySelector('[data-modal-title]'),
        description: customizeModal.querySelector('[data-modal-description]'),
        image: customizeModal.querySelector('[data-modal-image]'),
        volume: customizeModal.querySelector('[data-modal-volume]'),
        basePrice: customizeModal.querySelector('[data-modal-price]'),
        total: customizeModal.querySelector('[data-modal-total]'),
        optionGroups: {
            ice: customizeModal.querySelector('[data-option-group="ice"]'),
            sweetness: customizeModal.querySelector('[data-option-group="sweetness"]'),
            topping: customizeModal.querySelector('[data-option-group="topping"]')
        },
        selectionLabels: {
            ice: customizeModal.querySelector('[data-selection-label="ice"]'),
            sweetness: customizeModal.querySelector('[data-selection-label="sweetness"]'),
            topping: customizeModal.querySelector('[data-selection-label="topping"]')
        },
        quantityValue: customizeModal.querySelector('[data-quantity-value]'),
        addButton: customizeModal.querySelector('[data-action="add-to-cart"]'),
        decreaseButton: customizeModal.querySelector('[data-quantity-action="decrease"]'),
        increaseButton: customizeModal.querySelector('[data-quantity-action="increase"]')
    } : null;

    const checkoutElements = checkoutModal ? {
        summaryList: checkoutModal.querySelector('[data-checkout-summary]'),
        promoMessage: checkoutModal.querySelector('[data-checkout-promo]'),
        subtotal: checkoutModal.querySelector('[data-checkout-subtotal]'),
        discountRow: checkoutModal.querySelector('[data-checkout-discount-row]'),
        discountValue: checkoutModal.querySelector('[data-checkout-discount]'),
        shipping: checkoutModal.querySelector('[data-checkout-shipping]'),
        total: checkoutModal.querySelector('[data-checkout-total]'),
        confirmButton: checkoutModal.querySelector('[data-action="confirm-checkout"]'),
        paymentOptions: checkoutModal.querySelectorAll('.payment-option'),
        paymentInfos: checkoutModal.querySelectorAll('.payment-info')
    } : null;

    const successElements = successModal ? {
        orderId: successModal.querySelector('[data-success-order-id]'),
        total: successModal.querySelector('[data-success-total]'),
        method: successModal.querySelector('[data-success-method]'),
        note: successModal.querySelector('[data-success-note]'),
        backToMenu: successModal.querySelector('[data-action="back-to-menu"]')
    } : null;

    attachModalDismiss(customizeModal, () => {
        currentCustomization = null;
        syncUrl();
    });
    attachModalDismiss(checkoutModal);
    attachModalDismiss(successModal);

    if (customizeModal) {
        customizeModal.setAttribute('aria-hidden', 'true');
    }
    if (checkoutModal) {
        checkoutModal.setAttribute('aria-hidden', 'true');
    }
    if (successModal) {
        successModal.setAttribute('aria-hidden', 'true');
    }

    const parseOptions = value => (value ? value.split('|').map(option => option.trim()).filter(Boolean) : []);

    function getMenuData(card) {
        const options = {
            ice: parseOptions(card.dataset.iceOptions),
            sweetness: parseOptions(card.dataset.sweetnessOptions),
            topping: parseOptions(card.dataset.toppingOptions)
        };
        const defaults = {
            ice: card.dataset.defaultIce || options.ice[0] || 'Normal Ice',
            sweetness: card.dataset.defaultSweetness || options.sweetness[0] || 'Normal Sugar',
            topping: card.dataset.defaultTopping || options.topping[0] || 'No Topping'
        };
        const imageElement = card.querySelector('.menu-image img');
        const descriptionElement = card.querySelector('.menu-info p');
        const volumeElement = card.querySelector('.menu-volume');

        return {
            id: card.dataset.id,
            name: card.dataset.name,
            price: Number(card.dataset.price) || 0,
            image: imageElement ? imageElement.getAttribute('src') : '',
            description: descriptionElement ? descriptionElement.textContent : '',
            volume: volumeElement ? volumeElement.textContent : '',
            options,
            defaults
        };
    }

    function updateCartUI() {
        const hasItems = cart.length > 0;
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        let subtotal = 0;

        cartItemsContainer.innerHTML = '';

        if (hasItems) {
            cart.forEach(item => {
                subtotal += item.price * item.quantity;
                cartItemsContainer.appendChild(createCartItemElement(item));
            });
        }

        if (emptyCartMessage) {
            emptyCartMessage.hidden = hasItems;
        }

        const itemsLabel = `${totalItems} ${totalItems === 1 ? 'item' : 'items'}`;
        cartCountElement.textContent = itemsLabel;

        let discount = 0;
        let shippingFee = hasItems ? SHIPPING_FEE : 0;

        if (!hasItems) {
            appliedPromo = null;
            if (promoMessage) {
                promoMessage.textContent = '';
                promoMessage.classList.remove('error');
            }
            if (promoInput) {
                promoInput.value = '';
            }
        }

        if (appliedPromo && hasItems) {
            if (appliedPromo.type === 'percentage') {
                discount = Math.floor(subtotal * appliedPromo.value);
            } else if (appliedPromo.type === 'shipping') {
                shippingFee = 0;
            }
        }

        if (discountRow && discountValueElement) {
            if (discount > 0) {
                discountRow.hidden = false;
                discountValueElement.textContent = `-${formatCurrency(discount)}`;
            } else {
                discountRow.hidden = true;
                discountValueElement.textContent = `-${formatCurrency(0)}`;
            }
        }

        subtotalElement.textContent = formatCurrency(subtotal);
        shippingElement.textContent = formatCurrency(shippingFee);

        const total = Math.max(subtotal + shippingFee - discount, 0);
        totalElement.textContent = formatCurrency(total);

        if (mobileCartBar) {
            mobileCartBar.hidden = !hasItems;
            mobileCartBar.querySelector('[data-mobile-cart-count]').textContent = itemsLabel;
            mobileCartBar.querySelector('[data-mobile-cart-total]').textContent = formatCurrency(total);
        }

        totals.subtotal = subtotal;
        totals.shipping = shippingFee;
        totals.discount = discount;
        totals.total = total;

        if (checkoutButton) {
            checkoutButton.disabled = !hasItems;
            checkoutButton.textContent = hasItems ? 'Check Out Now' : 'Your cart is empty';
        }
    }

    function addItemToCart(itemData, selectedOptions, quantity = 1) {
        if (!itemData) {
            return;
        }

        const normalizedOptions = {
            ice: selectedOptions?.ice || itemData.defaults.ice,
            sweetness: selectedOptions?.sweetness || itemData.defaults.sweetness,
            topping: selectedOptions?.topping || itemData.defaults.topping
        };

        const key = buildKey(itemData.id, normalizedOptions);
        const existing = cart.find(item => item.key === key);

        if (existing) {
            existing.quantity += quantity;
        } else {
            cart.push({
                id: itemData.id,
                name: itemData.name,
                price: itemData.price,
                options: { ...normalizedOptions },
                optionsLabel: buildOptionsLabel(normalizedOptions),
                quantity,
                key
            });
        }

        updateCartUI();
    }

    function removeItem(key) {
        const index = cart.findIndex(item => item.key === key);
        if (index !== -1) {
            cart.splice(index, 1);
            updateCartUI();
        }
    }

    function changeQuantity(key, delta) {
        const item = cart.find(cartItem => cartItem.key === key);
        if (!item) {
            return;
        }

        item.quantity += delta;

        if (item.quantity <= 0) {
            removeItem(key);
            return;
        }

        updateCartUI();
    }

    // Filter, search and the open drink live in the URL, so a reload or a shared link keeps them.
    function syncUrl() {
        const params = new URLSearchParams();
        const query = searchInput ? searchInput.value.trim() : '';
        if (activeFilter !== 'all') params.set('filter', activeFilter);
        if (query) params.set('q', query);
        if (currentCustomization) params.set('drink', currentCustomization.data.id);
        const search = params.toString();
        history.replaceState(null, '', `${location.pathname}${search ? `?${search}` : ''}${location.hash}`);
    }

    function applyFilter() {
        const searchValue = searchInput ? searchInput.value.trim().toLowerCase() : '';
        let visibleItems = 0;

        menuCards.forEach(card => {
            const name = card.dataset.name ? card.dataset.name.toLowerCase() : '';
            const tags = card.dataset.tags ? card.dataset.tags.toLowerCase() : '';
            const descriptionElement = card.querySelector('p');
            const description = descriptionElement ? descriptionElement.textContent.toLowerCase() : '';

            const matchesSearch = !searchValue || name.includes(searchValue) || description.includes(searchValue);
            const matchesTag = activeFilter === 'all' || tags.split(',').map(tag => tag.trim()).includes(activeFilter);
            const shouldShow = matchesSearch && matchesTag;

            card.hidden = !shouldShow;

            if (shouldShow) {
                visibleItems += 1;
            }
        });

        if (menuEmptyMessage) {
            menuEmptyMessage.hidden = visibleItems > 0;
        }
    }

    menuCards.forEach(card => {
        const priceElement = card.querySelector('[data-price-display]');
        if (priceElement) {
            const price = Number(card.dataset.price) || 0;
            priceElement.textContent = formatCurrency(price);
        }

        const tags = card.dataset.tags ? card.dataset.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [];
        const tagContainer = card.querySelector('[data-taglist]');
        if (tagContainer && !tagContainer.children.length && tags.length) {
            const fragment = document.createDocumentFragment();
            tags.slice(0, 3).forEach(tag => {
                const badge = document.createElement('span');
                badge.textContent = prettifyTag(tag);
                fragment.appendChild(badge);
            });
            tagContainer.appendChild(fragment);
        }

        const addButton = card.querySelector('.add-btn');
        if (!addButton) {
            return;
        }

        addButton.addEventListener('click', () => {
            openCustomizeModal(card);
        });
    });

    function updateCustomizeTotal() {
        if (!currentCustomization || !customizeElements) {
            return;
        }

        const total = currentCustomization.data.price * currentCustomization.quantity;
        if (customizeElements.total) {
            customizeElements.total.textContent = formatCurrency(total);
        }
    }

    function updateOptionGroup(type) {
        if (!currentCustomization || !customizeElements) {
            return;
        }

        const group = customizeElements.optionGroups[type];
        const label = customizeElements.selectionLabels[type];
        if (!group) {
            return;
        }

        const values = currentCustomization.data.options[type] || [];
        const section = group.closest('.option-group');

        if (!values.length) {
            if (section) {
                section.hidden = true;
            }
            return;
        }

        if (section) {
            section.hidden = false;
        }

        group.innerHTML = '';
        values.forEach(optionValue => {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = optionValue;
            button.className = 'option-pill';
            button.setAttribute('aria-pressed', String(optionValue === currentCustomization.selected[type]));
            if (optionValue === currentCustomization.selected[type]) {
                button.classList.add('active');
            }
            button.addEventListener('click', () => {
                currentCustomization.selected[type] = optionValue;
                updateOptionGroup(type);
                group.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
                updateCustomizeTotal();
            });
            group.appendChild(button);
        });

        if (label) {
            label.textContent = currentCustomization.selected[type] || 'Not set';
        }
    }

    function renderCustomizeModal(menuData) {
        if (!customizeElements) {
            return;
        }

        if (customizeElements.title) {
            customizeElements.title.textContent = menuData.name;
        }
        if (customizeElements.description) {
            customizeElements.description.textContent = menuData.description;
        }
        if (customizeElements.image) {
            customizeElements.image.src = menuData.image || '';
            customizeElements.image.alt = menuData.name || '';
        }
        if (customizeElements.volume) {
            customizeElements.volume.textContent = menuData.volume || '';
        }
        if (customizeElements.basePrice) {
            customizeElements.basePrice.textContent = formatCurrency(menuData.price);
        }
        if (customizeElements.quantityValue) {
            customizeElements.quantityValue.textContent = String(currentCustomization.quantity);
        }

        updateOptionGroup('ice');
        updateOptionGroup('sweetness');
        updateOptionGroup('topping');
        updateCustomizeTotal();
    }

    function openCustomizeModal(card) {
        const data = getMenuData(card);
        if (!customizeModal || !customizeElements) {
            addItemToCart(data, data.defaults, 1);
            announceCartUpdate(`${data.name} added to the cart.`);
            return;
        }

        currentCustomization = {
            data,
            selected: { ...data.defaults },
            quantity: 1
        };

        renderCustomizeModal(data);
        openModal(customizeModal);
        syncUrl();
    }

    if (customizeElements) {
        if (customizeElements.decreaseButton) {
            customizeElements.decreaseButton.addEventListener('click', () => {
                if (!currentCustomization || currentCustomization.quantity <= 1) {
                    return;
                }
                currentCustomization.quantity -= 1;
                if (customizeElements.quantityValue) {
                    customizeElements.quantityValue.textContent = String(currentCustomization.quantity);
                }
                updateCustomizeTotal();
            });
        }

        if (customizeElements.increaseButton) {
            customizeElements.increaseButton.addEventListener('click', () => {
                if (!currentCustomization) {
                    return;
                }
                currentCustomization.quantity += 1;
                if (customizeElements.quantityValue) {
                    customizeElements.quantityValue.textContent = String(currentCustomization.quantity);
                }
                updateCustomizeTotal();
            });
        }

        if (customizeElements.addButton) {
            customizeElements.addButton.addEventListener('click', () => {
                if (!currentCustomization) {
                    return;
                }
                const addedName = currentCustomization.data.name;
                addItemToCart(currentCustomization.data, currentCustomization.selected, currentCustomization.quantity);
                closeModal(customizeModal);
                announceCartUpdate(`${addedName} added to the cart.`);
                currentCustomization = null;
            });
        }
    }

    function updatePaymentDetail(method) {
        if (!checkoutElements) {
            return;
        }

        selectedPaymentMethod = method;

        checkoutElements.paymentOptions.forEach(option => {
            const input = option.querySelector('input[type="radio"]');
            const isActive = input && input.value === method;
            if (input) {
                input.checked = isActive;
            }
            option.classList.toggle('selected', Boolean(isActive));
        });

        checkoutElements.paymentInfos.forEach(info => {
            info.hidden = info.dataset.method !== method;
        });
    }

    function populateCheckoutModal() {
        if (!checkoutElements) {
            return;
        }

        if (checkoutElements.summaryList) {
            checkoutElements.summaryList.innerHTML = '';

            cart.forEach(item => {
                const li = document.createElement('li');
                li.className = 'checkout-item';
                li.innerHTML = `
                    <div class="item-info">
                        <strong>${item.name}</strong>
                        <span>${item.optionsLabel}</span>
                    </div>
                    <div class="item-totals">
                        <span class="item-quantity">x${item.quantity}</span>
                        <span class="item-total">${formatCurrency(item.price * item.quantity)}</span>
                    </div>
                `;
                checkoutElements.summaryList.appendChild(li);
            });
        }

        if (checkoutElements.promoMessage) {
            if (appliedPromo && totals.discount > 0) {
                checkoutElements.promoMessage.hidden = false;
                const promoText = appliedPromo.code ? `${appliedPromo.message} (${appliedPromo.code})` : appliedPromo.message;
                checkoutElements.promoMessage.textContent = promoText || '';
            } else {
                checkoutElements.promoMessage.hidden = true;
                checkoutElements.promoMessage.textContent = '';
            }
        }

        if (checkoutElements.subtotal) {
            checkoutElements.subtotal.textContent = formatCurrency(totals.subtotal);
        }
        if (checkoutElements.shipping) {
            checkoutElements.shipping.textContent = formatCurrency(totals.shipping);
        }
        if (checkoutElements.total) {
            checkoutElements.total.textContent = formatCurrency(totals.total);
        }
        if (checkoutElements.discountRow && checkoutElements.discountValue) {
            if (totals.discount > 0) {
                checkoutElements.discountRow.hidden = false;
                checkoutElements.discountValue.textContent = `-${formatCurrency(totals.discount)}`;
            } else {
                checkoutElements.discountRow.hidden = true;
            }
        }
    }

    if (checkoutElements && checkoutElements.paymentOptions.length) {
        checkoutElements.paymentOptions.forEach(option => {
            const input = option.querySelector('input[type="radio"]');
            if (!input) {
                return;
            }

            input.addEventListener('change', () => {
                updatePaymentDetail(input.value);
            });

            option.addEventListener('click', event => {
                if (event.target !== input) {
                    input.checked = true;
                    updatePaymentDetail(input.value);
                }
            });
        });

        updatePaymentDetail(selectedPaymentMethod);
    }

    if (checkoutButton && checkoutModal && checkoutElements) {
        checkoutButton.addEventListener('click', () => {
            if (!cart.length) {
                return;
            }
            populateCheckoutModal();
            updatePaymentDetail(selectedPaymentMethod);
            openModal(checkoutModal);
        });
    }

    if (checkoutElements && checkoutElements.confirmButton) {
        checkoutElements.confirmButton.addEventListener('click', () => {
            if (!cart.length) {
                closeModal(checkoutModal);
                return;
            }

            const paymentMessages = {
                qris: 'Scan the QR code to complete the payment.',
                transfer: 'Transfer to BCA account 123 456 7890 (account name: The Boba Lab).',
                cod: 'Pay when you receive or pick up your order.'
            };

            const paymentNote = paymentMessages[selectedPaymentMethod] || 'Your order is being processed.';
            const paymentLabels = {
                qris: 'QRIS',
                transfer: 'BCA bank transfer',
                cod: 'COD / Pickup'
            };
            const orderId = `TBL-${Math.floor(100000 + Math.random() * 900000)}`;
            const totalDue = totals.total;

            checkoutElements.confirmButton.disabled = true;
            closeModal(checkoutModal);

            const handleCompletion = () => {
                cart.length = 0;
                updateCartUI();

                if (successModal && successElements) {
                    if (successElements.orderId) {
                        successElements.orderId.textContent = orderId;
                    }
                    if (successElements.total) {
                        successElements.total.textContent = formatCurrency(totalDue);
                    }
                    if (successElements.method) {
                        successElements.method.textContent = paymentLabels[selectedPaymentMethod] || 'Other method';
                    }
                    if (successElements.note) {
                        successElements.note.textContent = `We are processing your order. ${paymentNote}`;
                    }

                    openModal(successModal);
                } else {
                    showToast(`Your order is being processed. ${paymentNote}`);
                }

                checkoutElements.confirmButton.disabled = false;
            };

            playBobaAnimation().then(handleCompletion);
        });
    }

    if (successElements && successElements.backToMenu) {
        successElements.backToMenu.addEventListener('click', () => {
            closeModal(successModal);
            const menuPanelElement = document.querySelector('.menu-panel');
            if (menuPanelElement) {
                menuPanelElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }

    if (cartItemsContainer) {
        cartItemsContainer.addEventListener('click', event => {
            const target = event.target;
            if (!(target instanceof HTMLElement)) {
                return;
            }

            const action = target.dataset.action;
            const key = target.dataset.key;

            if (!action || !key) {
                return;
            }

            if (action === 'increase') {
                changeQuantity(key, 1);
            } else if (action === 'decrease') {
                changeQuantity(key, -1);
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            applyFilter();
            syncUrl();
        });
    }

    if (tagButtons.length) {
        tagButtons.forEach(button => {
            button.addEventListener('click', () => {
                tagButtons.forEach(btn => {
                    btn.classList.toggle('active', btn === button);
                    btn.setAttribute('aria-pressed', String(btn === button));
                });
                activeFilter = button.dataset.filter || 'all';
                applyFilter();
                syncUrl();
            });
        });
    }

    if (promoForm && promoInput && promoMessage) {
        promoForm.addEventListener('submit', event => {
            event.preventDefault();

            const rawCode = promoInput.value.trim();

            if (!rawCode) {
                if (appliedPromo) {
                    appliedPromo = null;
                    promoMessage.textContent = 'Promo code removed.';
                    promoMessage.classList.remove('error');
                    updateCartUI();
                } else {
                    promoMessage.textContent = 'Enter a promo code first.';
                    promoMessage.classList.add('error');
                }
                return;
            }

            const code = rawCode.toUpperCase();

            if (!cart.length) {
                promoMessage.textContent = 'Add a drink to the cart before using a promo code.';
                promoMessage.classList.add('error');
                return;
            }

            const promo = PROMO_CODES[code];

            if (!promo) {
                promoMessage.textContent = 'Promo code not found. Please check it and try again.';
                promoMessage.classList.add('error');
                appliedPromo = null;
                updateCartUI();
                return;
            }

            appliedPromo = {
                ...promo,
                code
            };
            promoMessage.textContent = `${promo.message} (${code})`;
            promoMessage.classList.remove('error');
            updateCartUI();
        });
    }

    const initialParams = new URLSearchParams(location.search);
    if (searchInput && initialParams.get('q')) {
        searchInput.value = initialParams.get('q');
    }
    const initialTag = [...tagButtons].find(button => button.dataset.filter === initialParams.get('filter'));
    initialTag?.click();

    applyFilter();
    updateCartUI();

    const initialDrink = [...menuCards].find(card => card.dataset.id === initialParams.get('drink'));
    if (initialDrink) {
        openCustomizeModal(initialDrink);
    }
}

function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
        return;
    }

    let refreshing = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) {
            return;
        }

        refreshing = true;
        window.location.reload();
    });

    navigator.serviceWorker.register('./service-worker.js').then(registration => {
        const promptUserToRefresh = () => {
            if (!navigator.serviceWorker.controller) {
                return;
            }

            showServiceWorkerUpdateBanner(() => {
                const waitingWorker = registration.waiting || registration.installing;
                if (waitingWorker) {
                    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
                } else {
                    window.location.reload();
                }
            });
        };

        const trackInstalling = worker => {
            if (!worker) {
                return;
            }

            worker.addEventListener('statechange', () => {
                if (worker.state === 'installed') {
                    if (navigator.serviceWorker.controller) {
                        promptUserToRefresh();
                    }
                }
            });
        };

        if (registration.waiting && navigator.serviceWorker.controller) {
            promptUserToRefresh();
        }

        trackInstalling(registration.installing);

        registration.addEventListener('updatefound', () => {
            trackInstalling(registration.installing);
        });
    }).catch(error => {
        console.warn('Service worker registration failed:', error);
    });
}

const loadingController = initLoadingScreen();

document.addEventListener('DOMContentLoaded', () => {
    initSlider();
    initNavigation();
    highlightActiveNav();

    if (document.body.classList.contains('order-page')) {
        initOrderExperience();
    }

    if (loadingController) {
        loadingController.advance(28);
    }

    registerServiceWorker();
});

document.addEventListener("DOMContentLoaded", () => {
    const img = document.getElementById("easterEgg");
    const stepsTitle = document.getElementById("stepsTitle");
    const step1Title = document.getElementById("step1Title");
    const step1Text = document.getElementById("step1Text");
    const step2Title = document.getElementById("step2Title");
    const step2Text = document.getElementById("step2Text");
    const step3Title = document.getElementById("step3Title");
    const step3Text = document.getElementById("step3Text");
    const { overlay, symbol: overlaySymbol } = getEasterEggElements();

    if (!img || !overlay || !overlaySymbol || !stepsTitle || !step1Title || !step2Title || !step3Title || !step1Text || !step2Text || !step3Text) {
        return;
    }

    let clickCount = 0;
    let isFreya = false;

    img.addEventListener("click", () => {
        clickCount++;

        if (clickCount === 3) {
            if (!isFreya) {
                overlaySymbol.textContent = "!";
                overlaySymbol.className = "easteregg-symbol";
                overlay.classList.add("show");

                setTimeout(() => {
                    img.src = "assets/images/freya.png";
                    stepsTitle.textContent = "Freya JKT48 Once Had Boba Here";
                    step1Title.textContent = "Discover Freya's Secret Flavour";
                    step1Text.textContent = "A special boba recipe that only appears if you are patient enough to click the picture three times.";
                    step2Title.textContent = "An Experiment with an Idol";
                    step2Text.textContent = "Freya picked her favourite sweetness, ice level, and toppings, and the result became a limited edition drink.";
                    step3Title.textContent = "Enjoy It in the Flavour Lab";
                    step3Text.textContent = "Every sip feels like sitting next to Freya in a corner of The Boba Lab.";
                    isFreya = true;
                    overlay.classList.remove("show");
                }, 900);
            } else {
                playBobaAnimation({ overlayElement: overlay, symbolElement: overlaySymbol, symbolText: "🧋" });
                window.setTimeout(() => {
                    img.src = "assets/images/about-us.webp";
                    stepsTitle.textContent = "Order in 3 Simple Steps";
                    step1Title.textContent = "Choose a Drink";
                    step1Text.textContent = "Browse our signature and seasonal series. Every drink comes with a description and pairing suggestions.";
                    step2Title.textContent = "Set Up Your Experiment";
                    step2Text.textContent = "Choose the sweetness, ice level, and favourite toppings. The total updates in real time.";
                    step3Title.textContent = "Enjoy Without the Wait";
                    step3Text.textContent = "We prepare your drink in minutes and send it with our trusted couriers.";
                    isFreya = false;
                }, 900);
            }
            clickCount = 0;
        }
    });
});
