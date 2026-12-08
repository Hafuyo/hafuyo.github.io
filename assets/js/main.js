/* ===== Flexarion — animations ===== */
(() => {
    const html = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    html.classList.add('js');

    /* ---------- 1. Champ d'étoiles vivant ---------- */
    const canvas = document.createElement('canvas');
    canvas.className = 'star-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    html.classList.add('js-stars');

    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, stars = [];
    const target = { x: 0, y: 0 };  // position souris visée (-1 à 1)
    const cur = { x: 0, y: 0 };     // position lissée

    function createStars() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = Math.min(260, Math.round((w * h) / 7000));
        stars = Array.from({ length: count }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            r: Math.random() * 1.3 + 0.3,
            depth: Math.random() * 0.8 + 0.2,          // les plus proches bougent plus
            phase: Math.random() * Math.PI * 2,
            speed: Math.random() * 0.002 + 0.0006,
            color: Math.random() < 0.15 ? '125, 211, 252' : '255, 255, 255'
        }));
        if (reduce) drawStars(0);
    }

    function drawStars(time) {
        ctx.clearRect(0, 0, w, h);
        for (const s of stars) {
            const twinkle = reduce ? 0.7 : 0.55 + 0.45 * Math.sin(time * s.speed + s.phase);
            const x = s.x - cur.x * s.depth * 18;
            const y = s.y - cur.y * s.depth * 18;
            ctx.globalAlpha = twinkle * (0.35 + s.depth * 0.65);
            ctx.fillStyle = `rgb(${s.color})`;
            ctx.beginPath();
            ctx.arc(x, y, s.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    /* ---------- 2. Planète du hero en parallaxe ---------- */
    const hero = document.getElementById('hero');

    function updateHero() {
        if (!hero) return;
        const rise = Math.min(window.scrollY * 0.2, 60);   // la planète monte au défilement
        hero.style.setProperty('--px', (-cur.x * 14).toFixed(2));
        hero.style.setProperty('--py', (-cur.y * 10 - rise).toFixed(2));
    }

    /* Boucle d'animation commune */
    let rafId = null;
    function frame(time) {
        cur.x += (target.x - cur.x) * 0.05;
        cur.y += (target.y - cur.y) * 0.05;
        drawStars(time);
        updateHero();
        rafId = requestAnimationFrame(frame);
    }

    createStars();
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(createStars, 150);
    });

    if (!reduce) {
        window.addEventListener('pointermove', (e) => {
            target.x = (e.clientX / w) * 2 - 1;
            target.y = (e.clientY / h) * 2 - 1;
        }, { passive: true });

        // Pause quand l'onglet est caché, pour économiser la batterie
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                cancelAnimationFrame(rafId);
            } else {
                rafId = requestAnimationFrame(frame);
            }
        });
        rafId = requestAnimationFrame(frame);
    }

    /* ---------- 3. Titre en « transmission » ---------- */
    const title = document.querySelector('main h1');
    if (title && !reduce) {
        const finalText = title.textContent.trim();
        const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const lower = 'abcdefghijklmnopqrstuvwxyz0123456789';
        const fixed = /[\s:'’\-—&.,!?]/;    // ces caractères ne clignotent pas
        const duration = 1100;
        const swapEvery = 45;

        // Les lecteurs d'écran lisent directement le titre final
        title.setAttribute('aria-label', finalText);
        const span = document.createElement('span');
        span.setAttribute('aria-hidden', 'true');
        title.textContent = '';
        title.append(span);

        const start = performance.now();
        let lastSwap = 0;

        function decode(now) {
            const progress = Math.min((now - start) / duration, 1);
            if (now - lastSwap > swapEvery || progress === 1) {
                lastSwap = now;
                const revealed = Math.floor(progress * finalText.length);
                let out = '';
                for (let i = 0; i < finalText.length; i++) {
                    const ch = finalText[i];
                    if (i < revealed || fixed.test(ch)) {
                        out += ch;
                    } else {
                        const set = ch === ch.toLowerCase() ? lower : upper;
                        out += set[Math.floor(Math.random() * set.length)];
                    }
                }
                span.textContent = out;
            }
            if (progress < 1) {
                requestAnimationFrame(decode);
            } else {
                title.textContent = finalText;
                title.removeAttribute('aria-label');
            }
        }
        requestAnimationFrame(decode);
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
            hex.style.transform = `translate(${x}px, ${y}px)`;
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
})();