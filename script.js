(() => {
    'use strict';

    const WEDDING_DATE = new Date('2027-01-17T11:30:00+03:00');
    const LOCAL_WISHES_KEY = 'binyamEmnetWishes';
    const LOCAL_RSVP_KEY = 'binyamEmnetRsvps';

    // Only three photos are currently available. The repeated entries create the requested
    // eight-slide carousel; replace them with new unique files when the remaining photos are supplied.
    const carouselPhotos = [
        { src: 'download (11).jfif', position: 'center 18%' },
        { src: 'download (12).jfif', position: 'center 20%' },
        { src: 'download (13).jfif', position: 'center 25%' },
        { src: 'download (11).jfif', position: 'center 48%' },
        { src: 'download (12).jfif', position: 'center 42%' },
        { src: 'download (13).jfif', position: 'center 55%' },
        { src: 'download (11).jfif', position: 'center 78%' },
        { src: 'download (13).jfif', position: 'center 18%' }
    ];

    const state = {
        currentSlide: 0,
        carouselTimer: null,
        wishes: [],
        lightboxIndex: 0,
        musicStarted: false
    };

    document.addEventListener('DOMContentLoaded', () => {
        initEnvelope();
        initMusic();
        initCountdown();
        initCarousel();
        initLightbox();
        initRsvpForm();
        initWishForm();
        initScrollAnimations();
        initNavigationHighlight();
        initParallax();
        loadWishes();
    });

    function initEnvelope() {
        const envelope = document.getElementById('envelope');
        const envelopeFlap = document.getElementById('envelope-flap');
        const invitationCard = document.getElementById('invitation-card');
        const envelopeContainer = document.getElementById('envelope-container');
        const mainWebsite = document.getElementById('main-website');
        const openBtn = document.getElementById('open-btn');

        if (!envelope || !envelopeFlap || !invitationCard || !envelopeContainer || !mainWebsite || !openBtn) {
            return;
        }

        envelope.setAttribute('tabindex', '0');
        envelope.setAttribute('role', 'button');
        envelope.setAttribute('aria-label', 'የጋብቻ ግብዣ ኤንቨሎፕ ክፈት');

        let envelopeOpened = false;
        let websiteOpened = false;

        const openEnvelope = () => {
            if (envelopeOpened) return;
            envelopeOpened = true;
            envelopeFlap.classList.add('open');
            invitationCard.classList.add('show');
        };

        const openMainWebsite = () => {
            if (websiteOpened) return;
            websiteOpened = true;
            openEnvelope();
            envelopeContainer.classList.add('hidden');
            mainWebsite.classList.remove('hidden');

            requestAnimationFrame(() => {
                mainWebsite.classList.add('visible');
                document.body.classList.add('invitation-opened');
            });

            startBackgroundMusic();
            setTimeout(() => revealVisibleSections(), 150);
        };

        envelope.addEventListener('click', openEnvelope);
        envelope.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openEnvelope();
            }
        });

        openBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            openMainWebsite();
        });

        setTimeout(openEnvelope, 1350);
    }

    function initMusic() {
        const audio = document.getElementById('background-music');
        const toggle = document.getElementById('music-toggle');
        if (!audio || !toggle) return;

        audio.volume = 0.48;

        const updateToggle = () => {
            const muted = audio.paused || audio.muted;
            toggle.classList.toggle('muted', muted);
            toggle.setAttribute('aria-pressed', String(!muted));
            toggle.setAttribute('aria-label', muted ? 'ሙዚቃ አጫውት' : 'ሙዚቃ አቁም');
        };

        toggle.addEventListener('click', async () => {
            try {
                if (audio.paused) {
                    await audio.play();
                } else {
                    audio.pause();
                }
            } catch (error) {
                showNotification('ሙዚቃውን ማጫወት አልተቻለም። እባክዎ እንደገና ይሞክሩ።', 'error');
            }
            updateToggle();
        });

        audio.addEventListener('play', updateToggle);
        audio.addEventListener('pause', updateToggle);
        updateToggle();
    }

    async function startBackgroundMusic() {
        const audio = document.getElementById('background-music');
        const toggle = document.getElementById('music-toggle');
        if (!audio || !toggle || state.musicStarted) return;

        state.musicStarted = true;
        toggle.classList.remove('hidden');

        try {
            await audio.play();
            toggle.classList.remove('muted');
        } catch (error) {
            toggle.classList.add('muted');
        }
    }

    function initCountdown() {
        const elements = {
            days: document.getElementById('days'),
            hours: document.getElementById('hours'),
            minutes: document.getElementById('minutes'),
            seconds: document.getElementById('seconds'),
            note: document.getElementById('countdown-note')
        };

        if (!elements.days || !elements.hours || !elements.minutes || !elements.seconds) return;

        const updateCountdown = () => {
            const distance = WEDDING_DATE.getTime() - Date.now();

            if (distance <= 0) {
                setCountdownValue(elements.days, 0);
                setCountdownValue(elements.hours, 0);
                setCountdownValue(elements.minutes, 0);
                setCountdownValue(elements.seconds, 0);
                if (elements.note) {
                    elements.note.textContent = 'የጋብቻው ቀን ደርሷል! እንኳን ደስ አላችሁ ቢንያም እና በእምነት።';
                }
                return;
            }

            const days = Math.floor(distance / 86400000);
            const hours = Math.floor((distance % 86400000) / 3600000);
            const minutes = Math.floor((distance % 3600000) / 60000);
            const seconds = Math.floor((distance % 60000) / 1000);

            setCountdownValue(elements.days, days);
            setCountdownValue(elements.hours, hours);
            setCountdownValue(elements.minutes, minutes);
            setCountdownValue(elements.seconds, seconds);
        };

        updateCountdown();
        setInterval(updateCountdown, 1000);
    }

    function setCountdownValue(element, value) {
        const nextValue = String(value).padStart(2, '0');
        if (element.textContent === nextValue) return;

        element.style.transform = 'scale(1.08)';
        element.textContent = nextValue;
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 170);
    }

    function initCarousel() {
        const track = document.getElementById('carousel-track');
        const viewport = document.getElementById('carousel-viewport');
        const dotsContainer = document.getElementById('carousel-dots');
        const prevBtn = document.getElementById('carousel-prev');
        const nextBtn = document.getElementById('carousel-next');

        if (!track || !viewport || !dotsContainer || !prevBtn || !nextBtn) return;

        carouselPhotos.forEach((photo, index) => {
            const slide = document.createElement('figure');
            slide.className = 'carousel-slide';
            slide.dataset.index = String(index);
            slide.style.setProperty('--photo-position', photo.position || 'center center');

            const image = document.createElement('img');
            image.src = photo.src;
            image.alt = `የቢንያም እና በእምነት ፎቶ ${index + 1}`;
            image.loading = index < 2 ? 'eager' : 'lazy';

            slide.appendChild(image);
            track.appendChild(slide);

            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'carousel-dot';
            dot.setAttribute('aria-label', `ፎቶ ${index + 1}`);
            dot.addEventListener('click', () => {
                goToSlide(index);
                restartCarouselAutoplay();
            });
            dotsContainer.appendChild(dot);
        });

        prevBtn.addEventListener('click', () => {
            goToSlide(state.currentSlide - 1);
            restartCarouselAutoplay();
        });

        nextBtn.addEventListener('click', () => {
            goToSlide(state.currentSlide + 1);
            restartCarouselAutoplay();
        });

        viewport.addEventListener('mouseenter', stopCarouselAutoplay);
        viewport.addEventListener('mouseleave', startCarouselAutoplay);

        let touchStartX = 0;
        let touchStartY = 0;

        viewport.addEventListener('touchstart', (event) => {
            touchStartX = event.changedTouches[0].screenX;
            touchStartY = event.changedTouches[0].screenY;
            stopCarouselAutoplay();
        }, { passive: true });

        viewport.addEventListener('touchend', (event) => {
            const touchEndX = event.changedTouches[0].screenX;
            const touchEndY = event.changedTouches[0].screenY;
            const deltaX = touchEndX - touchStartX;
            const deltaY = touchEndY - touchStartY;

            if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
                goToSlide(state.currentSlide + (deltaX < 0 ? 1 : -1));
            }
            startCarouselAutoplay();
        }, { passive: true });

        track.addEventListener('click', (event) => {
            const slide = event.target.closest('.carousel-slide');
            if (!slide) return;
            openLightbox(Number(slide.dataset.index));
        });

        updateCarousel();
        startCarouselAutoplay();
    }

    function goToSlide(index) {
        state.currentSlide = (index + carouselPhotos.length) % carouselPhotos.length;
        updateCarousel();
    }

    function updateCarousel() {
        const track = document.getElementById('carousel-track');
        const dots = document.querySelectorAll('.carousel-dot');
        if (!track) return;

        track.style.transform = `translateX(-${state.currentSlide * 100}%)`;
        dots.forEach((dot, index) => {
            dot.classList.toggle('active', index === state.currentSlide);
            dot.setAttribute('aria-current', index === state.currentSlide ? 'true' : 'false');
        });
    }

    function startCarouselAutoplay() {
        stopCarouselAutoplay();
        state.carouselTimer = setInterval(() => {
            goToSlide(state.currentSlide + 1);
        }, 4300);
    }

    function stopCarouselAutoplay() {
        if (state.carouselTimer) {
            clearInterval(state.carouselTimer);
            state.carouselTimer = null;
        }
    }

    function restartCarouselAutoplay() {
        stopCarouselAutoplay();
        startCarouselAutoplay();
    }

    function initLightbox() {
        const lightbox = document.getElementById('lightbox');
        const closeBtn = document.querySelector('.close-lightbox');
        const prevBtn = document.querySelector('.lightbox-prev');
        const nextBtn = document.querySelector('.lightbox-next');

        if (!lightbox || !closeBtn || !prevBtn || !nextBtn) return;

        closeBtn.addEventListener('click', closeLightbox);
        prevBtn.addEventListener('click', () => showLightboxImage(state.lightboxIndex - 1));
        nextBtn.addEventListener('click', () => showLightboxImage(state.lightboxIndex + 1));

        lightbox.addEventListener('click', (event) => {
            if (event.target === lightbox) closeLightbox();
        });

        document.addEventListener('keydown', (event) => {
            if (!lightbox.classList.contains('active')) return;

            if (event.key === 'Escape') closeLightbox();
            if (event.key === 'ArrowLeft') showLightboxImage(state.lightboxIndex - 1);
            if (event.key === 'ArrowRight') showLightboxImage(state.lightboxIndex + 1);
        });
    }

    function openLightbox(index) {
        const lightbox = document.getElementById('lightbox');
        if (!lightbox) return;

        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
        showLightboxImage(index);
    }

    function showLightboxImage(index) {
        const lightboxImage = document.getElementById('lightbox-image');
        if (!lightboxImage) return;

        state.lightboxIndex = (index + carouselPhotos.length) % carouselPhotos.length;
        lightboxImage.src = carouselPhotos[state.lightboxIndex].src;
        lightboxImage.alt = `የቢንያም እና በእምነት ፎቶ ${state.lightboxIndex + 1}`;
    }

    function closeLightbox() {
        const lightbox = document.getElementById('lightbox');
        if (!lightbox) return;

        lightbox.classList.remove('active');
        document.body.style.overflow = '';
    }

    function initRsvpForm() {
        const form = document.getElementById('rsvp-form');
        const status = document.getElementById('rsvp-status');
        if (!form) return;

        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const formData = new FormData(form);
            const payload = {
                id: createId(),
                name: cleanText(formData.get('name')),
                phone: cleanText(formData.get('phone')),
                attending: cleanText(formData.get('attending')),
                guests: cleanText(formData.get('guests')) || '1',
                message: cleanText(formData.get('message')),
                submittedAt: new Date().toISOString()
            };

            if (!payload.name || !payload.attending) {
                setFormStatus(status, 'እባክዎ ስም እና የመገኘት ሁኔታ ይሙሉ።', true);
                showNotification('እባክዎ አስፈላጊ መስኮችን ይሙሉ።', 'error');
                return;
            }

            const submitBtn = form.querySelector('.submit-btn');
            setButtonLoading(submitBtn, true, 'እየተላከ ነው...');
            setFormStatus(status, 'RSVP እየተላከ ነው...', false);

            const result = await submitPayload('rsvp', payload);

            if (!getGoogleScriptUrl()) {
                persistLocalItem(LOCAL_RSVP_KEY, payload);
                setFormStatus(status, 'RSVP በዚህ መሳሪያ ተመዝግቧል። Google Sheets ከተገናኘ በኋላ በስፕሬድሺቱ ይታያል።', false);
                showNotification('RSVP ተመዝግቧል። ምስጋና!', 'success');
            } else if (result.ok) {
                setFormStatus(status, 'RSVP በተሳካ ሁኔታ ተልኳል። ምስጋና!', false);
                showNotification('RSVP በተሳካ ሁኔታ ተልኳል።', 'success');
            } else {
                persistLocalItem(LOCAL_RSVP_KEY, payload);
                setFormStatus(status, 'የግንኙነት ችግር ነበር፣ ግን መረጃው በዚህ መሳሪያ ተቀምጧል።', true);
                showNotification('የግንኙነት ችግር ነበር። እባክዎ እንደገና ይሞክሩ።', 'error');
            }

            form.reset();
            setButtonLoading(submitBtn, false);
        });
    }

    function initWishForm() {
        const form = document.getElementById('wish-form');
        const status = document.getElementById('wish-status');
        const refreshBtn = document.getElementById('refresh-wishes');

        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => loadWishes());
        }

        if (!form) return;

        form.addEventListener('submit', async (event) => {
            event.preventDefault();

            const formData = new FormData(form);
            const wish = {
                id: createId(),
                name: cleanText(formData.get('wishName')),
                message: cleanText(formData.get('wishMessage')),
                submittedAt: new Date().toISOString()
            };

            if (!wish.name || !wish.message) {
                setFormStatus(status, 'እባክዎ ስም እና የምኞት መልእክት ይጻፉ።', true);
                showNotification('እባክዎ ስም እና መልእክት ይጻፉ።', 'error');
                return;
            }

            if (wish.message.length > 500) {
                setFormStatus(status, 'መልእክቱ ከ500 ፊደላት መብለጥ የለበትም።', true);
                return;
            }

            const submitBtn = form.querySelector('.submit-btn');
            setButtonLoading(submitBtn, true, 'እየተላከ ነው...');
            setFormStatus(status, 'ምኞትዎ እየተላከ ነው...', false);

            state.wishes = dedupeWishes([wish, ...state.wishes]);
            persistLocalWish(wish);
            renderWishes(state.wishes);

            const result = await submitPayload('wish', wish);

            if (!getGoogleScriptUrl() || result.ok) {
                setFormStatus(status, 'ምኞትዎ ተለጥፏል። ምስጋና!', false);
                showNotification('ምኞትዎ ተልኳል። ምስጋና!', 'success');
                form.reset();
            } else {
                setFormStatus(status, 'ምኞትዎ በዚህ ገጽ ታይቷል፣ ግን ወደ Google Sheets መላክ አልተሳካም።', true);
                showNotification('ምኞትዎ በገጹ ታይቷል፣ ግን የግንኙነት ችግር ነበር።', 'error');
            }

            setButtonLoading(submitBtn, false);

            if (getGoogleScriptUrl() && result.ok) {
                setTimeout(() => loadWishes({ silent: true }), 1800);
            }
        });
    }

    async function submitPayload(type, payload) {
        const endpoint = getGoogleScriptUrl();
        if (!endpoint) {
            return { ok: true, localOnly: true };
        }

        try {
            await fetch(endpoint, {
                method: 'POST',
                mode: 'no-cors',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8'
                },
                body: JSON.stringify({
                    type,
                    ...payload
                })
            });
            return { ok: true, localOnly: false };
        } catch (error) {
            console.error('Submission failed:', error);
            return { ok: false, localOnly: false, error };
        }
    }

    function getGoogleScriptUrl() {
        const configured = window.WEDDING_CONFIG && typeof window.WEDDING_CONFIG.googleScriptUrl === 'string'
            ? window.WEDDING_CONFIG.googleScriptUrl.trim()
            : '';

        return configured.startsWith('https://script.google.com/') ? configured : '';
    }

    async function loadWishes(options = {}) {
        const list = document.getElementById('wishes-list');
        if (!list) return;

        if (!options.silent) {
            list.innerHTML = '<div class="empty-wishes">ምኞቶች እየተጫኑ ነው...</div>';
        }

        const endpoint = getGoogleScriptUrl();

        try {
            let wishes = [];
            if (endpoint) {
                wishes = await fetchRemoteWishes(endpoint);
                wishes = mergeWishes(wishes, getLocalWishes());
            } else {
                wishes = getLocalWishes();
            }

            state.wishes = dedupeWishes(wishes);
            renderWishes(state.wishes);
        } catch (error) {
            console.warn('Could not load remote wishes:', error);
            state.wishes = dedupeWishes(getLocalWishes());
            renderWishes(state.wishes);
        }
    }

    function fetchRemoteWishes(endpoint) {
        return new Promise((resolve, reject) => {
            const callbackName = `weddingWishesJsonp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
            const script = document.createElement('script');
            const timeout = setTimeout(() => {
                cleanup();
                reject(new Error('Wishes request timed out'));
            }, 10000);

            const cleanup = () => {
                clearTimeout(timeout);
                delete window[callbackName];
                script.remove();
            };

            window[callbackName] = (response) => {
                cleanup();
                if (response && response.ok) {
                    resolve(Array.isArray(response.wishes) ? response.wishes : []);
                } else {
                    reject(new Error(response && response.error ? response.error : 'Invalid wishes response'));
                }
            };

            script.onerror = () => {
                cleanup();
                reject(new Error('Could not load wishes'));
            };

            const separator = endpoint.includes('?') ? '&' : '?';
            script.src = `${endpoint}${separator}action=wishes&callback=${encodeURIComponent(callbackName)}&t=${Date.now()}`;
            document.body.appendChild(script);
        });
    }

    function renderWishes(wishes) {
        const list = document.getElementById('wishes-list');
        if (!list) return;

        list.innerHTML = '';

        if (!wishes.length) {
            const empty = document.createElement('div');
            empty.className = 'empty-wishes';
            empty.textContent = 'ገና ምንም ምኞት አልተጻፈም። የመጀመሪያው ይሁኑ!';
            list.appendChild(empty);
            return;
        }

        wishes
            .slice()
            .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
            .forEach((wish) => {
                const card = document.createElement('article');
                card.className = 'wish-card';

                const name = document.createElement('strong');
                name.textContent = wish.name || 'እንግዳ';

                const message = document.createElement('p');
                message.textContent = wish.message || '';

                const time = document.createElement('time');
                time.textContent = formatWishDate(wish.submittedAt);

                card.append(name, message, time);
                list.appendChild(card);
            });
    }

    function mergeWishes(remoteWishes, localWishes) {
        return dedupeWishes([...localWishes, ...remoteWishes].map(normalizeWish));
    }

    function dedupeWishes(wishes) {
        const seen = new Set();
        return wishes
            .map(normalizeWish)
            .filter((wish) => {
                if (!wish.message) return false;
                const key = wish.id || `${wish.name}|${wish.message}|${wish.submittedAt}`;
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });
    }

    function normalizeWish(wish) {
        return {
            id: String(wish.id || ''),
            name: cleanText(wish.name || 'እንግዳ'),
            message: cleanText(wish.message || ''),
            submittedAt: wish.submittedAt || wish.createdAt || new Date().toISOString()
        };
    }

    function persistLocalWish(wish) {
        persistLocalItem(LOCAL_WISHES_KEY, wish);
    }

    function persistLocalItem(key, item) {
        try {
            const existing = JSON.parse(localStorage.getItem(key) || '[]');
            existing.unshift(item);
            localStorage.setItem(key, JSON.stringify(existing.slice(0, 200)));
        } catch (error) {
            console.warn('Could not save locally:', error);
        }
    }

    function getLocalWishes() {
        try {
            const wishes = JSON.parse(localStorage.getItem(LOCAL_WISHES_KEY) || '[]');
            return Array.isArray(wishes) ? wishes.map(normalizeWish) : [];
        } catch (error) {
            return [];
        }
    }

    function formatWishDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';

        try {
            return new Intl.DateTimeFormat('am-ET', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit'
            }).format(date);
        } catch (error) {
            return date.toLocaleString();
        }
    }

    function initScrollAnimations() {
        const sections = document.querySelectorAll('.main-website section:not(.hero)');
        if (!sections.length) return;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
            sections.forEach((section) => section.classList.add('animate-in'));
            return;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -40px 0px'
        });

        sections.forEach((section) => observer.observe(section));
    }

    function revealVisibleSections() {
        document.querySelectorAll('.main-website section:not(.hero)').forEach((section) => {
            const rect = section.getBoundingClientRect();
            if (rect.top < window.innerHeight && rect.bottom > 0) {
                section.classList.add('animate-in');
            }
        });
    }

    function initNavigationHighlight() {
        const links = Array.from(document.querySelectorAll('.site-nav a'));
        const sections = links
            .map((link) => document.querySelector(link.getAttribute('href')))
            .filter(Boolean);

        if (!links.length || !sections.length) return;

        let ticking = false;
        const updateActiveLink = () => {
            let activeId = '';
            sections.forEach((section) => {
                const rect = section.getBoundingClientRect();
                if (rect.top <= window.innerHeight * 0.42 && rect.bottom >= window.innerHeight * 0.28) {
                    activeId = section.id;
                }
            });

            links.forEach((link) => {
                link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`);
            });
            ticking = false;
        };

        window.addEventListener('scroll', () => {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(updateActiveLink);
            }
        }, { passive: true });

        updateActiveLink();
    }

    function initParallax() {
        const heroBackground = document.querySelector('.hero-background');
        if (!heroBackground || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                const scrolled = window.scrollY;
                heroBackground.style.transform = `translateY(${Math.min(scrolled * 0.16, 120)}px) scale(1.05)`;
                ticking = false;
            });
        }, { passive: true });
    }

    function setButtonLoading(button, loading, loadingText = 'እየተላከ ነው...') {
        if (!button) return;

        if (loading) {
            button.dataset.originalText = button.textContent;
            button.textContent = loadingText;
            button.disabled = true;
        } else {
            button.textContent = button.dataset.originalText || button.textContent;
            button.disabled = false;
        }
    }

    function setFormStatus(element, message, isError) {
        if (!element) return;
        element.textContent = message;
        element.style.color = isError ? '#8f3f2d' : '';
    }

    function showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);

        requestAnimationFrame(() => {
            notification.classList.add('show');
        });

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 320);
        }, 4400);
    }

    function cleanText(value) {
        return String(value || '').replace(/\s+/g, ' ').trim();
    }

    function createId() {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') {
            return window.crypto.randomUUID();
        }
        return `id_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    }
})();
