/* ===== Flexarion — animations (version optimisée) ===== */
(() => {
    const html = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    html.classList.add('js');

    /* Lissage indépendant de la fréquence de l'écran (60 Hz, 120 Hz, 144 Hz…) */
    const ease = (factor, dt) => 1 - Math.pow(1 - factor, dt);

    /* ---------- 1. Ciel : étoiles, étoiles filantes, hyperespace ---------- */
    const canvas = document.createElement('canvas');
    canvas.className = 'star-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    html.classList.add('js-stars');

    const ctx = canvas.getContext('2d', { alpha: true });
    const COLORS = ['125, 211, 252', '196, 181, 253', '255, 255, 255'];

    // Chaque couleur d'étoile est dessinée une seule fois dans une petite image,
    // puis simplement recopiée : bien plus rapide que de tracer un cercle par étoile.
    const SPRITE = 16;
    const sprites = COLORS.map((c) => {
        const s = document.createElement('canvas');
        s.width = s.height = SPRITE;
        const g = s.getContext('2d');
        const grad = g.createRadialGradient(SPRITE / 2, SPRITE / 2, 0, SPRITE / 2, SPRITE / 2, SPRITE / 2);
        grad.addColorStop(0, `rgba(${c}, 1)`);
        grad.addColorStop(0.4, `rgba(${c}, 0.8)`);
        grad.addColorStop(1, `rgba(${c}, 0)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, SPRITE, SPRITE);
        return s;
    });

    let w = 0, h = 0, stars = [];
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let warp = reduce ? 0 : 0.7;
    let warpTarget = 0;
    const meteors = [];
    let nextMeteor = 1500;

    function createStars() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.min(180, Math.round((w * h) / 9000));
        stars = Array.from({ length: count }, () => {
            const r = Math.random();
            return {
                x: Math.random() * w,
                y: Math.random() * h,
                size: (Math.random() * 1.3 + 0.3) * 3,   // taille de l'image recopiée
                depth: Math.random() * 0.8 + 0.2,
                phase: Math.random() * Math.PI * 2,
                speed: Math.random() * 0.002 + 0.0006,
                color: r < 0.1 ? 0 : r < 0.2 ? 1 : 2
            };
        });
        if (reduce) drawStars(0);
    }

    function drawStars(time) {
        ctx.clearRect(0, 0, w, h);
        const ox = -cur.x * 18, oy = -cur.y * 18;

        if (warp > 0.02) {
            // Hyperespace : un seul tracé par couleur au lieu d'un par étoile
            const cx = w / 2, cy = h / 2;
            ctx.lineWidth = 1.4;
            for (let c = 0; c < COLORS.length; c++) {
                ctx.strokeStyle = `rgba(${COLORS[c]}, ${0.5 + warp * 0.5})`;
                ctx.beginPath();
                for (const s of stars) {
                    if (s.color !== c) continue;
                    const x = s.x + ox * s.depth, y = s.y + oy * s.depth;
                    const dx = x - cx, dy = y - cy;
                    const k1 = warp * 0.1 * s.depth, k2 = warp * 0.7 * s.depth;
                    ctx.moveTo(x + dx * k1, y + dy * k1);
                    ctx.lineTo(x + dx * k2, y + dy * k2);
                }
                ctx.stroke();
            }
            return;
        }

        for (const s of stars) {
            const twinkle = reduce ? 0.7 : 0.55 + 0.45 * Math.sin(time * s.speed + s.phase);
            ctx.globalAlpha = twinkle * (0.35 + s.depth * 0.65);
            const half = s.size / 2;
            ctx.drawImage(sprites[s.color], s.x + ox * s.depth - half, s.y + oy * s.depth - half, s.size, s.size);
        }
        ctx.globalAlpha = 1;
    }

    function updateMeteors(time, dt) {
        if (time > nextMeteor) {
            meteors.push({
                x: w * (0.3 + Math.random() * 0.7),
                y: Math.random() * h * 0.4,
                vx: -(6 + Math.random() * 4),
                vy: 2.5 + Math.random() * 2,
                life: 1
            });
            nextMeteor = time + 2500 + Math.random() * 5000;
        }
        for (let i = meteors.length - 1; i >= 0; i--) {
            const m = meteors[i];
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.life -= 0.016 * dt;
            if (m.life <= 0) { meteors.splice(i, 1); continue; }
            const tx = m.x - m.vx * 16, ty = m.y - m.vy * 16;
            const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
            grad.addColorStop(0, `rgba(255, 255, 255, ${m.life})`);
            grad.addColorStop(0.3, `rgba(167, 139, 250, ${m.life * 0.6})`);
            grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(tx, ty);
            ctx.stroke();
        }
    }

    /* ---------- 2. Planète du hero en parallaxe + lune en orbite ---------- */
    const hero = document.getElementById('hero');
    let orbit = null, moon = null, angle = 0, orbitRadius = 95;
    let heroVisible = !!hero;
    let lastPx = null, lastPy = null;
    let scrollY = window.scrollY;
    window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

    if (hero && !reduce) {
        orbit = document.createElement('span');
        orbit.className = 'hero-orbit';
        orbit.setAttribute('aria-hidden', 'true');
        moon = document.createElement('span');
        moon.className = 'hero-moon';
        orbit.append(moon);
        hero.prepend(orbit);
        // On n'anime le hero que lorsqu'il est à l'écran
        new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; }).observe(hero);
    }

    function measure() {
        if (hero) orbitRadius = hero.offsetWidth < 600 ? 55 : 95;   // mesuré une fois, pas à chaque image
    }

    function updateHero(dt) {
        if (!hero || !heroVisible) return;
        const rise = Math.min(scrollY * 0.2, 60);
        const px = Math.round(-cur.x * 14 * 10) / 10;
        const py = Math.round((-cur.y * 10 - rise) * 10) / 10;
        // On ne touche au style que si la position a vraiment changé
        if (px !== lastPx || py !== lastPy) {
            hero.style.setProperty('--px', px);
            hero.style.setProperty('--py', py);
            lastPx = px; lastPy = py;
        }
        if (orbit) {
            angle += 0.008 * dt;
            const ox = Math.cos(angle) * orbitRadius;
            const oy = Math.sin(angle) * orbitRadius * 0.28;
            const c = 0.951, s = -0.309;   // cos et sin de -18°
            const x = ox * c - oy * s;
            const y = ox * s + oy * c;
            const behind = Math.sin(angle) < 0;
            orbit.style.transform = `translate3d(${px}px, ${py}px, 0)`;
            moon.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${behind ? 0.75 : 1})`;
            if (behind !== orbit._behind) {
                orbit.classList.toggle('is-behind', behind);
                orbit._behind = behind;
            }
        }
    }

    /* Boucle d'animation unique */
    let rafId = null, last = 0;
    function frame(time) {
        const dt = last ? Math.min((time - last) / 16.667, 3) : 1;   // 1 = une image à 60 Hz
        last = time;
        cur.x += (target.x - cur.x) * ease(0.06, dt);
        cur.y += (target.y - cur.y) * ease(0.06, dt);
        warp += (warpTarget - warp) * ease(warpTarget > warp ? 0.08 : 0.045, dt);
        drawStars(time);
        updateMeteors(time, dt);
        updateHero(dt);
        rafId = requestAnimationFrame(frame);
    }

    createStars();
    measure();
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => { createStars(); measure(); }, 150);
    });

    if (!reduce) {
        window.addEventListener('pointermove', (e) => {
            target.x = (e.clientX / w) * 2 - 1;
            target.y = (e.clientY / h) * 2 - 1;
        }, { passive: true });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) { cancelAnimationFrame(rafId); last = 0; }
            else rafId = requestAnimationFrame(frame);
        });
        rafId = requestAnimationFrame(frame);
    }

    /* ---------- 3. Titre en « transmission » ---------- */
    const title = document.querySelector('main h1');
    if (title && !reduce) {
        const finalText = title.textContent.trim();
        const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const lower = 'abcdefghijklmnopqrstuvwxyz0123456789';
        const fixed = /[\s:'’\-—&.,!?]/;
        const duration = 1100, swapEvery = 50;
        title.setAttribute('aria-label', finalText);
        const span = document.createElement('span');
        span.setAttribute('aria-hidden', 'true');
        title.textContent = '';
        title.append(span);
        const start = performance.now();
        let lastSwap = 0;
        (function decode(now) {
            const progress = Math.min((now - start) / duration, 1);
            if (now - lastSwap > swapEvery || progress === 1) {
                lastSwap = now;
                const revealed = Math.floor(progress * finalText.length);
                let out = '';
                for (let i = 0; i < finalText.length; i++) {
                    const ch = finalText[i];
                    if (i < revealed || fixed.test(ch)) out += ch;
                    else {
                        const set = ch === ch.toLowerCase() ? lower : upper;
                        out += set[Math.floor(Math.random() * set.length)];
                    }
                }
                span.textContent = out;
            }
            if (progress < 1) requestAnimationFrame(decode);
            else { title.textContent = finalText; title.removeAttribute('aria-label'); }
        })(start);
    }

    /* ---------- 4. Hexagone glissant dans le menu ---------- */
    const menu = document.querySelector('header nav ul');
    const activeLink = menu && menu.querySelector('a.active');
    if (menu && activeLink) {
        const hex = document.createElement('span');
        hex.className = 'nav-hex no-anim';
        hex.setAttribute('aria-hidden', 'true');
        menu.append(hex);
        const moveTo = (link) => {
            const x = link.offsetLeft + link.offsetWidth / 2 - 4;
            const y = link.offsetTop + link.offsetHeight + 2;
            hex.style.transform = `translate3d(${x}px, ${y}px, 0)`;
            hex.classList.toggle('is-away', link !== activeLink);
        };
        moveTo(activeLink);
        requestAnimationFrame(() => hex.classList.remove('no-anim'));
        menu.querySelectorAll('a').forEach((link) => {
            link.addEventListener('mouseenter', () => moveTo(link));
            link.addEventListener('focus', () => moveTo(link));
        });
        menu.addEventListener('mouseleave', () => moveTo(activeLink));
        menu.addEventListener('focusout', (e) => {
            if (!menu.contains(e.relatedTarget)) moveTo(activeLink);
        });
        window.addEventListener('resize', () => moveTo(activeLink));
    }

    if (reduce) return;

    /* ---------- 5. Apparition des sections (balayage scanner) ---------- */
    const revealItems = [];
    document.querySelectorAll('main section:not(#hero)').forEach((s) => {
        s.classList.add('reveal', 'reveal-scan');
        revealItems.push(s);
    });
    document.querySelectorAll('.grid-cards').forEach((grid) => {
        grid.querySelectorAll('.card').forEach((card, i) => {
            card.classList.add('reveal');
            card.style.transitionDelay = `${0.15 + i * 0.12}s`;
            card.addEventListener('transitionend', () => { card.style.transitionDelay = ''; }, { once: true });
            revealItems.push(card);
        });
    });
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            // La ligne du scanner glisse avec translate (fluide) au lieu de « top » (saccadé)
            if (el.classList.contains('reveal-scan')) el.style.setProperty('--scan-h', `${el.offsetHeight}px`);
            el.classList.add('is-visible');
            observer.unobserve(el);
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealItems.forEach((el) => observer.observe(el));

    /* ---------- 6. Cartes holographiques ---------- */
    if (canHover) {
        document.querySelectorAll('.card').forEach((card) => {
            let rect = null, px = 0.5, py = 0.5, pending = false;
            const apply = () => {
                pending = false;
                card.style.setProperty('--gx', `${px * 100}%`);
                card.style.setProperty('--gy', `${py * 100}%`);
                card.style.transform = `perspective(800px) rotateX(${((0.5 - py) * 8).toFixed(2)}deg) rotateY(${((px - 0.5) * 8).toFixed(2)}deg)`;
            };
            card.addEventListener('pointerenter', () => {
                rect = card.getBoundingClientRect();   // mesuré une fois à l'entrée
                card.classList.add('is-tilting');
            });
            card.addEventListener('pointermove', (e) => {
                if (!rect) return;
                px = (e.clientX - rect.left) / rect.width;
                py = (e.clientY - rect.top) / rect.height;
                if (!pending) { pending = true; requestAnimationFrame(apply); }   // une mise à jour par image max
            });
            card.addEventListener('pointerleave', () => {
                rect = null;
                card.classList.remove('is-tilting');
                card.style.transform = '';
            });
        });
    }

    /* ---------- 7. Onde hexagonale au clic ---------- */
    document.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const ripple = document.createElement('span');
        ripple.className = 'hex-ripple';
        ripple.style.left = `${e.clientX}px`;
        ripple.style.top = `${e.clientY}px`;
        document.body.append(ripple);
        ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    });

    /* ---------- 8. Saut en hyperespace entre les pages ---------- */
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href]');
        if (!link || e.defaultPrevented || e.button !== 0) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (link.target === '_blank' || link.hasAttribute('download')) return;
        const url = new URL(link.href, location.href);
        if (url.origin !== location.origin || !/\.html?$|\/$/.test(url.pathname)) return;
        if (url.pathname === location.pathname && url.hash) return;
        e.preventDefault();
        warpTarget = 1;
        html.classList.add('is-warping');
        setTimeout(() => { location.href = url.href; }, 550);
    });
    window.addEventListener('pageshow', (e) => {
        if (e.persisted) {
            html.classList.remove('is-warping');
            warpTarget = 0;
            warp = 0;
        }
    });
})();