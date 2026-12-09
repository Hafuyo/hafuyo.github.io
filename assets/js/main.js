/* ===== Flexarion — animations (version allégée) ===== */
(() => {
    const html = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    html.classList.add('js');

    /* ---------- 1. Hexagone glissant dans le menu + navigation active + menu hamburger ---------- */
    const menu = document.querySelector('header nav ul');
    // Page courante déduite de l'URL (le HTML marque « Accueil » comme actif sur toutes les pages)
    const pageName = (p) => (p.split('/').pop() || 'index').replace(/\.html?$/i, '') || 'index';
    const currentPage = pageName(location.pathname);
    let activeLink = null;
    if (menu) {
        const links = [...menu.querySelectorAll('a')];
        activeLink = links.find((a) => pageName((a.getAttribute('href') || '').split(/[?#]/)[0]) === currentPage) || null;
        links.forEach((a) => {
            const on = a === activeLink;
            a.classList.toggle('active', on);
            if (on) a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
        });
    }
    if (menu) {
        const hex = document.createElement('span');
        hex.className = 'nav-hex no-anim';
        hex.setAttribute('aria-hidden', 'true');
        menu.append(hex);
        if (!activeLink) hex.style.display = 'none';

        const moveTo = (link) => {
            if (!link || !activeLink) return;
            const x = link.offsetLeft + link.offsetWidth / 2 - 4;
            const y = link.offsetTop + link.offsetHeight + 2;
            hex.style.transform = `translate(${x}px, ${y}px)`;
            hex.classList.toggle('is-away', link !== activeLink);
        };

        const setActiveLink = (link) => {
            if (!link) return;
            menu.querySelectorAll('a').forEach((a) => {
                const isTarget = a === link;
                a.classList.toggle('active', isTarget);
                if (isTarget) a.setAttribute('aria-current', 'page');
                else a.removeAttribute('aria-current');
            });
            activeLink = link;
            moveTo(activeLink);
        };

        if (activeLink) {
            moveTo(activeLink);
            requestAnimationFrame(() => hex.classList.remove('no-anim'));
        }

        menu.querySelectorAll('a').forEach((link) => {
            link.addEventListener('mouseenter', () => moveTo(link));
            link.addEventListener('focus', () => moveTo(link));
            link.addEventListener('click', () => setActiveLink(link));
        });

        menu.addEventListener('mouseleave', () => moveTo(activeLink));
        menu.addEventListener('focusout', (e) => {
            if (!menu.contains(e.relatedTarget)) moveTo(activeLink);
        });
        window.addEventListener('resize', () => moveTo(activeLink));
        window.addEventListener('load', () => moveTo(activeLink));
    }

    const navToggle = document.querySelector('.nav-toggle');
    if (navToggle && menu) {
        const setMenuOpen = (open) => {
            navToggle.setAttribute('aria-expanded', String(open));
            navToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
            menu.classList.toggle('is-open', open);
        };

        navToggle.addEventListener('click', () => {
            const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
            setMenuOpen(!isOpen);
        });

        menu.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => setMenuOpen(false));
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') setMenuOpen(false);
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('header nav')) setMenuOpen(false);
        });
    }

    /* ---------- Ciel étoilé (léger) ----------
       Les étoiles sont dessinées UNE seule fois (et à chaque redimensionnement).
       Le scintillement est fait en CSS sur une douzaine d'étoiles seulement,
       et le canvas des étoiles filantes ne tourne que pendant leur passage. */
    const makeLayer = (cls) => {
        const c = document.createElement('canvas');
        c.className = `sky-layer ${cls}`;
        c.setAttribute('aria-hidden', 'true');
        document.body.prepend(c);
        return c;
    };
    const meteorCanvas = makeLayer('sky-meteors');
    const starCanvas = makeLayer('sky-stars');
    const twinkles = document.createElement('div');
    twinkles.className = 'sky-twinkles';
    twinkles.setAttribute('aria-hidden', 'true');
    document.body.prepend(twinkles);
    html.classList.add('js-stars');

    const sctx = starCanvas.getContext('2d');
    const mctx = meteorCanvas.getContext('2d');
    let w = 0, h = 0, dpr = 1;

    function drawSky() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = window.innerWidth;
        h = window.innerHeight;
        for (const [c, ctx] of [[starCanvas, sctx], [meteorCanvas, mctx]]) {
            c.width = Math.round(w * dpr);
            c.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        const count = Math.min(200, Math.round((w * h) / 8000));
        for (let i = 0; i < count; i++) {
            const r = Math.random();
            sctx.fillStyle = r < 0.1 ? '#7dd3fc' : r < 0.2 ? '#c4b5fd' : '#ffffff';
            sctx.globalAlpha = 0.25 + Math.random() * 0.6;
            sctx.beginPath();
            sctx.arc(Math.random() * w, Math.random() * h, Math.random() * 1.2 + 0.3, 0, Math.PI * 2);
            sctx.fill();
        }
        sctx.globalAlpha = 1;

        // Quelques étoiles plus brillantes qui scintillent (animation CSS)
        twinkles.textContent = '';
        for (let i = 0; i < 12; i++) {
            const s = document.createElement('span');
            s.style.left = `${Math.random() * 100}%`;
            s.style.top = `${Math.random() * 100}%`;
            s.style.animationDuration = `${3 + Math.random() * 3}s`;
            s.style.animationDelay = `${-Math.random() * 6}s`;
            twinkles.append(s);
        }
    }

    drawSky();
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            // Sur mobile, la barre d'adresse ne change que la hauteur : inutile de tout redessiner
            if (window.innerWidth === w && Math.abs(window.innerHeight - h) < 150) return;
            drawSky();
        }, 200);
    });

    /* Étoiles filantes : la boucle d'animation ne tourne que pendant le passage */
    function launchMeteor() {
        if (document.hidden) return scheduleMeteor();
        const m = {
            x: w * (0.3 + Math.random() * 0.7),
            y: Math.random() * h * 0.4,
            vx: -(6 + Math.random() * 4),
            vy: 2.5 + Math.random() * 2,
            life: 1
        };
        let last = 0;
        (function fly(time) {
            const dt = last ? Math.min((time - last) / 16.667, 3) : 1;
            last = time;
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.life -= 0.018 * dt;
            mctx.clearRect(0, 0, w, h);
            if (m.life <= 0) return scheduleMeteor();
            const tx = m.x - m.vx * 16, ty = m.y - m.vy * 16;
            const grad = mctx.createLinearGradient(m.x, m.y, tx, ty);
            grad.addColorStop(0, `rgba(255, 255, 255, ${m.life})`);
            grad.addColorStop(0.3, `rgba(167, 139, 250, ${m.life * 0.6})`);
            grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            mctx.strokeStyle = grad;
            mctx.lineWidth = 1.6;
            mctx.beginPath();
            mctx.moveTo(m.x, m.y);
            mctx.lineTo(tx, ty);
            mctx.stroke();
            requestAnimationFrame(fly);
        })(performance.now());
    }

    function scheduleMeteor() {
        setTimeout(launchMeteor, 3000 + Math.random() * 5000);
    }

    if (!reduce) scheduleMeteor();

    if (reduce) return;

    /* ---------- Scène spatiale : vaisseau, astéroïdes, tirs et explosions ----------
       Une seule boucle légère : le vaisseau et les astéroïdes sont des éléments
       déplacés avec transform (géré par la carte graphique), et les lasers et
       explosions sont dessinés sur un canvas qui ne travaille que s'il y a
       quelque chose à afficher. */
    const scene = document.createElement('div');
    scene.className = 'space-scene';
    scene.setAttribute('aria-hidden', 'true');
    twinkles.after(scene);

    const fxCanvas = document.createElement('canvas');
    fxCanvas.className = 'sky-layer sky-fx';
    fxCanvas.setAttribute('aria-hidden', 'true');
    scene.after(fxCanvas);
    const fx = fxCanvas.getContext('2d');

    function sizeFx() {
        const d = Math.min(window.devicePixelRatio || 1, 1.5);
        fxCanvas.width = Math.round(window.innerWidth * d);
        fxCanvas.height = Math.round(window.innerHeight * d);
        fx.setTransform(d, 0, 0, d, 0, 0);
    }
    sizeFx();

    /* --- Le vaisseau (Design furtif Flexarion) --- */
    const shipTrack = document.createElement('div');
    shipTrack.className = 'ship-track';
    shipTrack.innerHTML = `
        <div class="ship">
            <span class="ship-flame ship-flame-top"></span>
            <span class="ship-flame ship-flame-bottom"></span>
            <span class="ship-shield"></span>
            <svg viewBox="0 0 180 70" fill="none">
                <defs>
                    <linearGradient id="hull-grad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stop-color="#0f172a"/>
                        <stop offset="0.6" stop-color="#1e293b"/>
                        <stop offset="1" stop-color="#334155"/>
                    </linearGradient>
                    <linearGradient id="neon-trim" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0" stop-color="#a78bfa"/>
                        <stop offset="0.5" stop-color="#38bdf8"/>
                        <stop offset="1" stop-color="#7dd3fc"/>
                    </linearGradient>
                    <linearGradient id="cockpit-glass" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stop-color="#7dd3fc"/>
                        <stop offset="0.5" stop-color="#38bdf8"/>
                        <stop offset="1" stop-color="#4c3a9a"/>
                    </linearGradient>
                    <filter id="ship-glow" filterUnits="userSpaceOnUse" x="0" y="0" width="180" height="70">
                        <feGaussianBlur stdDeviation="2" result="blur"/>
                        <feMerge>
                            <feMergeNode in="blur"/>
                            <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                    </filter>
                </defs>

                <!-- Ailes principales biseautées (arrière-plan) -->
                <polygon points="48,24 88,4 114,12 94,27" fill="#151b26" stroke="#38bdf8" stroke-width="1" stroke-opacity="0.6"/>
                <polygon points="48,46 88,66 114,58 94,43" fill="#151b26" stroke="#a78bfa" stroke-width="1" stroke-opacity="0.6"/>

                <!-- Liserés lumineux sur le bord d'attaque des ailes -->
                <line x1="88" y1="4" x2="114" y2="12" stroke="#7dd3fc" stroke-width="1.8" filter="url(#ship-glow)"/>
                <line x1="88" y1="66" x2="114" y2="58" stroke="#a78bfa" stroke-width="1.8" filter="url(#ship-glow)"/>

                <!-- Double tuyère arrière -->
                <polygon points="24,23 36,21 36,31 24,29" fill="#0b0e14" stroke="#64748b" stroke-width="1"/>
                <polygon points="24,41 36,39 36,49 24,47" fill="#0b0e14" stroke="#64748b" stroke-width="1"/>

                <!-- Fuselage central anguleux -->
                <polygon points="34,20 112,22 172,35 112,48 34,50 42,35" fill="url(#hull-grad)" stroke="#475569" stroke-width="1.2"/>

                <!-- Plaques de blindage internes -->
                <polygon points="52,26 105,27 125,35 105,43 52,44 58,35" fill="#0b0e14" opacity="0.65"/>

                <!-- Verrière du cockpit (dégradé cyan/violet) -->
                <polygon points="106,29 144,33 152,35 144,37 106,41 112,35" fill="url(#cockpit-glass)" stroke="#e0f2fe" stroke-width="0.8"/>

                <!-- Ligne d'énergie centrale -->
                <line x1="46" y1="35" x2="104" y2="35" stroke="url(#neon-trim)" stroke-width="2" stroke-linecap="round" filter="url(#ship-glow)"/>

                <!-- Canons laser latéraux -->
                <line x1="114" y1="14" x2="132" y2="14" stroke="#38bdf8" stroke-width="1.5"/>
                <line x1="114" y1="56" x2="132" y2="56" stroke="#38bdf8" stroke-width="1.5"/>
            </svg>
        </div>`;
    scene.append(shipTrack);
    const shield = shipTrack.querySelector('.ship-shield');

    const ship = { x: 0, y: 0, w: 170, h: 66, angle: 0, speed: 90, targetSpeed: 90, cooldown: 1,
                   tx: 0, ty: 0, retarget: 0, phase: Math.random() * 10 };
    function shipSize() {
        ship.w = window.innerWidth <= 700 ? 105 : 170;
        ship.h = ship.w * 70 / 180;
    }
    // Choisit un nouveau point de passage au hasard, dans la zone visible
    function newWaypoint() {
        const W = window.innerWidth, H = window.innerHeight;
        ship.tx = W * (0.1 + Math.random() * 0.8);
        ship.ty = H * (0.12 + Math.random() * 0.7);
        ship.retarget = 4 + Math.random() * 5;
        ship.targetSpeed = 60 + Math.random() * 80;
    }
    shipSize();
    ship.x = window.innerWidth * (0.15 + Math.random() * 0.3);
    ship.y = window.innerHeight * (0.2 + Math.random() * 0.4);
    ship.angle = (Math.random() - 0.5) * 1.2;
    newWaypoint();

    /* --- Les astéroïdes (densité augmentée pour multiplier les collisions) --- */
    const SHAPES = [
        '50,4 74,10 92,30 96,56 84,82 58,96 30,92 10,74 4,48 14,22 32,8',
        '46,6 70,4 90,20 94,46 88,70 70,90 42,96 18,84 6,60 10,32 26,14',
        '54,2 80,14 98,38 90,66 76,88 48,98 22,90 6,66 2,38 20,14'
    ];
    const asteroids = [];
    const maxAsteroids = () => (window.innerWidth < 700 ? 10 : 18);
    let spawnTimer = 0.7;

    function createAsteroid(x, y, vx, vy, r, immune = 0) {
        const el = document.createElement('div');
        el.className = 'asteroid';
        el.style.width = el.style.height = `${r * 2}px`;
        el.innerHTML = `<svg viewBox="0 0 100 100">
            <polygon points="${SHAPES[Math.floor(Math.random() * SHAPES.length)]}" fill="#334155" stroke="rgba(167,139,250,.45)" stroke-width="2"/>
            <circle cx="38" cy="40" r="9" fill="#1e293b"/>
            <circle cx="64" cy="62" r="6" fill="#1e293b"/>
            <circle cx="60" cy="30" r="4" fill="#1e293b"/>
        </svg>`;
        scene.append(el);
        asteroids.push({
            el, x, y, vx, vy, r,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.8,
            immune
        });
    }

    function overlaps(x, y, r) {
        return asteroids.some((a) => Math.hypot(a.x - x, a.y - y) < a.r + r + 8);
    }

    // Arrive depuis un bord de l'écran, souvent vers une zone peuplée pour favoriser les collisions
    function spawnFromEdge() {
        const W = window.innerWidth, H = window.innerHeight;
        const r = 12 + Math.random() * 22;
        for (let tries = 0; tries < 8; tries++) {
            const side = Math.floor(Math.random() * 4);
            const x = side === 0 ? -r - 20 : side === 1 ? W + r + 20 : Math.random() * W;
            const y = side === 2 ? -r - 20 : side === 3 ? H + r + 20 : Math.random() * H;
            if (overlaps(x, y, r)) continue;
            let tx = W * (0.25 + Math.random() * 0.5);
            let ty = H * (0.25 + Math.random() * 0.5);
            if (asteroids.length > 0 && Math.random() < 0.65) {
                const ref = asteroids[Math.floor(Math.random() * asteroids.length)];
                tx = ref.x + ref.vx * 1.5;
                ty = ref.y + ref.vy * 1.5;
            }
            const speed = 26 + Math.random() * 38;
            const d = Math.hypot(tx - x, ty - y) || 1;
            createAsteroid(x, y, (tx - x) / d * speed, (ty - y) / d * speed, r);
            return;
        }
    }

    // Au chargement, un essaim d'astéroïdes est déjà présent à l'écran
    const initialCount = maxAsteroids() - 2;
    for (let i = 0; i < initialCount; i++) {
        const r = 12 + Math.random() * 22;
        const x = Math.random() * window.innerWidth, y = Math.random() * window.innerHeight;
        if (overlaps(x, y, r)) continue;
        const angle = Math.random() * Math.PI * 2, speed = 22 + Math.random() * 36;
        createAsteroid(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, r);
    }

    /* --- Effets : lasers, débris, ondes de choc --- */
    const bullets = [];
    const particles = [];
    const rings = [];
    const DEBRIS = ['#94a3b8', '#64748b', '#a78bfa', '#7dd3fc', '#ffffff'];

    function explode(a, big) {
        const n = Math.min(10 + Math.round(a.r / 2), 24);
        for (let i = 0; i < n && particles.length < 160; i++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = 30 + Math.random() * (big ? 160 : 110);
            particles.push({
                x: a.x, y: a.y,
                vx: Math.cos(ang) * sp + a.vx, vy: Math.sin(ang) * sp + a.vy,
                life: 1, decay: 0.8 + Math.random() * 0.9,
                size: 1 + Math.random() * 2.5,
                color: DEBRIS[Math.floor(Math.random() * DEBRIS.length)]
            });
        }
        rings.push({ x: a.x, y: a.y, r: a.r * 0.5, max: a.r * (big ? 3.2 : 2.4), life: 1 });
    }

    function destroy(a, { split = false, big = false } = {}) {
        if (a.dead) return;
        a.dead = true;
        a.el.remove();
        explode(a, big);
        // Un gros astéroïde touché par un laser se brise en deux morceaux
        if (split && a.r > 22) {
            const r = a.r * 0.5;
            for (const s of [-1, 1]) {
                const ang = Math.atan2(a.vy, a.vx) + s * (0.9 + Math.random() * 0.5);
                const sp = 40 + Math.random() * 25;
                createAsteroid(a.x + s * r, a.y + s * r * 0.5, Math.cos(ang) * sp, Math.sin(ang) * sp, r, 1.2);
            }
        }
    }

    function fire(target) {
        const nx = ship.x + Math.cos(ship.angle) * ship.w / 2;
        const ny = ship.y + Math.sin(ship.angle) * ship.w / 2;
        const speed = 650;
        // On vise là où l'astéroïde sera quand le tir l'atteindra
        const t = Math.hypot(target.x - nx, target.y - ny) / speed;
        const ax = target.x + target.vx * t, ay = target.y + target.vy * t;
        const d = Math.hypot(ax - nx, ay - ny) || 1;
        bullets.push({ x: nx, y: ny, vx: (ax - nx) / d * speed, vy: (ay - ny) / d * speed, life: 1.2 });
        rings.push({ x: nx, y: ny, r: 2, max: 10, life: 1, flash: true });
    }

    /* --- Boucle principale --- */
    let sceneRaf = null, sceneLast = 0, fxDirty = false;

    function step(time) {
        const dt = sceneLast ? Math.min((time - sceneLast) / 1000, 0.05) : 0.016;
        sceneLast = time;
        const W = window.innerWidth, H = window.innerHeight;

        // Vaisseau : vol libre vers des points de passage aléatoires
        ship.retarget -= dt;
        if (ship.retarget <= 0 || Math.hypot(ship.tx - ship.x, ship.ty - ship.y) < 90) newWaypoint();
        let desired = Math.atan2(ship.ty - ship.y, ship.tx - ship.x);
        desired += Math.sin(time * 0.0011 + ship.phase) * 0.45;          // zigzag naturel
        let diff = desired - ship.angle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));              // chemin de rotation le plus court
        const turnRate = 1.1;                                            // radians par seconde
        ship.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));
        ship.speed += (ship.targetSpeed - ship.speed) * Math.min(1, dt * 0.8);
        ship.x += Math.cos(ship.angle) * ship.speed * dt;
        ship.y += Math.sin(ship.angle) * ship.speed * dt;
        const scx = ship.x, scy = ship.y;
        const cosA = Math.cos(ship.angle), sinA = Math.sin(ship.angle);
        const shipR = ship.w * 0.36;

        // Tir automatique sur l'astéroïde le plus proche devant le vaisseau
        ship.cooldown -= dt;
        if (ship.cooldown <= 0) {
            let best = null, bestD = Infinity;
            for (const a of asteroids) {
                const dx = a.x - scx, dy = a.y - scy;
                const forward = dx * cosA + dy * sinA;        // distance devant le nez
                const side = -dx * sinA + dy * cosA;          // écart sur le côté
                if (forward > ship.w * 0.4 && forward < 520 && Math.abs(side) < 150 && forward < bestD) {
                    best = a; bestD = forward;
                }
            }
            if (best) {
                fire(best);
                ship.cooldown = 0.45 + Math.random() * 0.35;
            }
        }

        // Astéroïdes : déplacement et sortie d'écran
        for (const a of asteroids) {
            a.x += a.vx * dt;
            a.y += a.vy * dt;
            a.rot += a.vr * dt;
            if (a.immune > 0) a.immune -= dt;
            const m = a.r + 60;
            if ((a.x < -m && a.vx < 0) || (a.x > W + m && a.vx > 0) ||
                (a.y < -m && a.vy < 0) || (a.y > H + m && a.vy > 0)) {
                a.dead = true;
                a.el.remove();
            }
        }

        // Collisions entre astéroïdes : les deux sont détruits
        for (let i = 0; i < asteroids.length; i++) {
            const a = asteroids[i];
            if (a.dead || a.immune > 0) continue;
            for (let j = i + 1; j < asteroids.length; j++) {
                const b = asteroids[j];
                if (b.dead || b.immune > 0) continue;
                if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.85) {
                    destroy(a, { big: true });
                    destroy(b, { big: true });
                    break;
                }
            }
        }

        // Collision avec le vaisseau : le bouclier s'active
        for (const a of asteroids) {
            if (!a.dead && Math.hypot(a.x - scx, a.y - scy) < a.r + shipR) {
                destroy(a, { big: true });
                shield.animate(
                    [{ opacity: 0.9, transform: 'scale(0.9)' }, { opacity: 0, transform: 'scale(1.25)' }],
                    { duration: 500, easing: 'ease-out' }
                );
            }
        }

        // Lasers
        for (const b of bullets) {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;
            for (const a of asteroids) {
                if (!a.dead && Math.hypot(a.x - b.x, a.y - b.y) < a.r) {
                    destroy(a, { split: true });
                    b.life = 0;
                    break;
                }
            }
        }

        // Nettoyage
        for (let i = asteroids.length - 1; i >= 0; i--) if (asteroids[i].dead) asteroids.splice(i, 1);
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            if (b.life <= 0 || b.x > W + 50 || b.x < -50 || b.y < -50 || b.y > H + 50) bullets.splice(i, 1);
        }

        // Nouveaux astéroïdes (cadence soutenue pour garder l'essaim actif)
        spawnTimer -= dt;
        if (spawnTimer <= 0 && asteroids.length < maxAsteroids()) {
            spawnFromEdge();
            spawnTimer = 0.65 + Math.random() * 1.1;
        }

        // Rendu des éléments : uniquement des transform
        shipTrack.style.transform = `translate3d(${(ship.x - ship.w / 2).toFixed(1)}px, ${(ship.y - ship.h / 2).toFixed(1)}px, 0) rotate(${ship.angle.toFixed(3)}rad)`;
        for (const a of asteroids) {
            a.el.style.transform = `translate3d(${(a.x - a.r).toFixed(1)}px, ${(a.y - a.r).toFixed(1)}px, 0) rotate(${a.rot.toFixed(3)}rad)`;
        }

        drawFx(dt);
        sceneRaf = requestAnimationFrame(step);
    }

    function drawFx(dt) {
        const busy = bullets.length || particles.length || rings.length;
        if (!busy && !fxDirty) return;   // rien à dessiner : le canvas se repose
        fx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        fxDirty = busy > 0;

        // Lasers : un trait large et pâle + un trait fin et brillant
        for (const b of bullets) {
            const sp = Math.hypot(b.vx, b.vy);
            const tx = b.x - b.vx / sp * 22, ty = b.y - b.vy / sp * 22;
            fx.lineCap = 'round';
            fx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
            fx.lineWidth = 5;
            fx.beginPath(); fx.moveTo(b.x, b.y); fx.lineTo(tx, ty); fx.stroke();
            fx.strokeStyle = '#e0f2fe';
            fx.lineWidth = 1.8;
            fx.beginPath(); fx.moveTo(b.x, b.y); fx.lineTo(tx, ty); fx.stroke();
        }

        // Débris
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.985;
            p.vy *= 0.985;
            p.life -= p.decay * dt;
            if (p.life <= 0) { particles.splice(i, 1); continue; }
            fx.globalAlpha = p.life;
            fx.fillStyle = p.color;
            fx.fillRect(p.x, p.y, p.size, p.size);
        }
        fx.globalAlpha = 1;

        // Ondes de choc et éclairs de tir
        for (let i = rings.length - 1; i >= 0; i--) {
            const r = rings[i];
            r.life -= dt * (r.flash ? 6 : 2.2);
            if (r.life <= 0) { rings.splice(i, 1); continue; }
            r.r += (r.max - r.r) * 0.15;
            if (r.flash) {
                fx.fillStyle = `rgba(224, 242, 254, ${r.life})`;
                fx.beginPath(); fx.arc(r.x, r.y, r.r, 0, Math.PI * 2); fx.fill();
            } else {
                fx.strokeStyle = `rgba(167, 139, 250, ${r.life * 0.8})`;
                fx.lineWidth = 2;
                fx.beginPath(); fx.arc(r.x, r.y, r.r, 0, Math.PI * 2); fx.stroke();
                fx.fillStyle = `rgba(255, 255, 255, ${r.life * r.life * 0.35})`;
                fx.beginPath(); fx.arc(r.x, r.y, r.r * 0.5, 0, Math.PI * 2); fx.fill();
            }
        }
    }

    sceneRaf = requestAnimationFrame(step);
    // Pause complète quand l'onglet n'est pas visible
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { cancelAnimationFrame(sceneRaf); sceneLast = 0; }
        else sceneRaf = requestAnimationFrame(step);
    });
    window.addEventListener('resize', () => {
        clearTimeout(sizeFx._t);
        sizeFx._t = setTimeout(() => { sizeFx(); shipSize(); fxDirty = true; }, 200);
    });

    /* ---------- 2. Onde hexagonale au clic ---------- */
    document.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const ripple = document.createElement('span');
        ripple.className = 'hex-ripple';
        ripple.style.left = `${e.clientX}px`;
        ripple.style.top = `${e.clientY}px`;
        document.body.append(ripple);
        ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    });

    /* ---------- 3. Titre en « transmission » (une seule fois, au chargement) ---------- */
    const title = document.querySelector('main h1');
    if (title) {
        const finalText = title.textContent.trim();
        const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const lower = 'abcdefghijklmnopqrstuvwxyz0123456789';
        const fixed = /[\s:'’\-—&.,!?]/;
        const duration = 900, swapEvery = 60;
        const box = title.getBoundingClientRect();
        title.style.width = `${box.width}px`;
        title.style.minHeight = `${box.height}px`;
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
            else {
                title.textContent = finalText;
                title.removeAttribute('aria-label');
                title.style.width = '';
                title.style.minHeight = '';
            }
        })(start);
    }

    /* ---------- 4. Apparition des sections au défilement ---------- */
    const items = [...document.querySelectorAll('main section:not(#hero), .grid-cards .card')];
    document.querySelectorAll('.grid-cards').forEach((grid) => {
        grid.querySelectorAll('.card').forEach((card, i) => {
            card.style.transitionDelay = `${0.1 + i * 0.1}s`;
        });
    });
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.15 });
    items.forEach((el) => {
        el.classList.add('reveal');
        observer.observe(el);
    });
})();

/* ===== Formulaire de contact : envoi via Web3Forms sans quitter la page =====
   Sans JavaScript, le formulaire reste fonctionnel (envoi classique vers Web3Forms). */
(() => {
    const form = document.querySelector('.contact-form');
    if (!form) return;
    const status = form.querySelector('.form-status');
    const button = form.querySelector('button[type="submit"]');
    const mail = 'flexarion-aix@protonmail.com';

    const show = (text, kind) => {
        status.className = `form-status is-${kind}`;
        status.textContent = text;
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;
        button.disabled = true;
        status.className = 'form-status';
        status.textContent = 'Envoi en cours…';
        try {
            const res = await fetch(form.action, {
                method: 'POST',
                headers: { Accept: 'application/json' },
                body: new FormData(form)
            });
            const data = await res.json();
            if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || 'Échec');
            form.reset();
            show('Merci ! Votre message a bien été envoyé, nous vous répondrons rapidement.', 'ok');
        } catch (err) {
            console.error('Formulaire de contact :', err);
            status.className = 'form-status is-error';
            status.textContent = "L'envoi a échoué. Écrivez-nous directement à ";
            const a = document.createElement('a');
            a.href = `mailto:${mail}`;
            a.textContent = mail;
            status.append(a, '.');
        } finally {
            button.disabled = false;
        }
    });
})();