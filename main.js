/* ===== THREE.JS PARTICLE NETWORK ===== */
(function () {
    const canvas = document.getElementById('threatCanvas');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    camera.position.set(0, 0, 50);

    const mouse = { x: 0, y: 0, target: { x: 0, y: 0 } };
    const PARTICLE_COUNT = 220;
    const CONNECTION_DISTANCE = 12;
    const THREAT_COUNT = 15;

    // Particle system
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = [];
    const threatIndices = new Set();
    const particleSizes = new Float32Array(PARTICLE_COUNT);
    const particleColors = new Float32Array(PARTICLE_COUNT * 3);

    // Pick random threat nodes
    while (threatIndices.size < THREAT_COUNT) {
        threatIndices.add(Math.floor(Math.random() * PARTICLE_COUNT));
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        positions[i3] = (Math.random() - 0.5) * 80;
        positions[i3 + 1] = (Math.random() - 0.5) * 60;
        positions[i3 + 2] = (Math.random() - 0.5) * 40;

        velocities.push({
            x: (Math.random() - 0.5) * 0.02,
            y: (Math.random() - 0.5) * 0.02,
            z: (Math.random() - 0.5) * 0.01,
        });

        if (threatIndices.has(i)) {
            particleSizes[i] = 3.5;
            particleColors[i3] = 1.0;
            particleColors[i3 + 1] = 0.3;
            particleColors[i3 + 2] = 0.16;
        } else {
            particleSizes[i] = 1.5 + Math.random() * 1.5;
            particleColors[i3] = 0.35;
            particleColors[i3 + 1] = 0.33;
            particleColors[i3 + 2] = 0.3;
        }
    }

    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute('size', new THREE.BufferAttribute(particleSizes, 1));
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));

    const particleMaterial = new THREE.ShaderMaterial({
        vertexShader: `
            attribute float size;
            attribute vec3 color;
            varying vec3 vColor;
            void main() {
                vColor = color;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * (200.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            void main() {
                float d = length(gl_PointCoord - vec2(0.5));
                if (d > 0.5) discard;
                float alpha = smoothstep(0.5, 0.15, d);
                gl_FragColor = vec4(vColor, alpha * 0.8);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // Connection lines
    const MAX_CONNECTIONS = 800;
    const linePositions = new Float32Array(MAX_CONNECTIONS * 6);
    const lineColors = new Float32Array(MAX_CONNECTIONS * 6);
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

    const lineMaterial = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });

    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);

    // Rings around threat nodes
    const ringGroup = new THREE.Group();
    const ringGeom = new THREE.RingGeometry(0.8, 1.0, 32);
    threatIndices.forEach((idx) => {
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xff4d2a,
            transparent: true,
            opacity: 0.2,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
        });
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.userData.particleIndex = idx;
        ringGroup.add(ring);
    });
    scene.add(ringGroup);

    // Animate
    let time = 0;
    function animate() {
        requestAnimationFrame(animate);
        time += 0.005;

        // Smooth mouse
        mouse.x += (mouse.target.x - mouse.x) * 0.05;
        mouse.y += (mouse.target.y - mouse.y) * 0.05;

        // Update particles
        const pos = particleGeometry.attributes.position.array;
        const sizes = particleGeometry.attributes.size.array;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            const i3 = i * 3;
            pos[i3] += velocities[i].x;
            pos[i3 + 1] += velocities[i].y;
            pos[i3 + 2] += velocities[i].z;

            // Mouse influence
            pos[i3] += mouse.x * 0.003;
            pos[i3 + 1] += mouse.y * 0.003;

            // Bounds
            if (Math.abs(pos[i3]) > 45) velocities[i].x *= -1;
            if (Math.abs(pos[i3 + 1]) > 35) velocities[i].y *= -1;
            if (Math.abs(pos[i3 + 2]) > 25) velocities[i].z *= -1;

            // Pulse threats
            if (threatIndices.has(i)) {
                sizes[i] = 3.5 + Math.sin(time * 3 + i) * 1.2;
            }
        }

        particleGeometry.attributes.position.needsUpdate = true;
        particleGeometry.attributes.size.needsUpdate = true;

        // Update connections
        let lineIdx = 0;
        for (let i = 0; i < PARTICLE_COUNT && lineIdx < MAX_CONNECTIONS; i++) {
            for (let j = i + 1; j < PARTICLE_COUNT && lineIdx < MAX_CONNECTIONS; j++) {
                const i3 = i * 3;
                const j3 = j * 3;
                const dx = pos[i3] - pos[j3];
                const dy = pos[i3 + 1] - pos[j3 + 1];
                const dz = pos[i3 + 2] - pos[j3 + 2];
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

                if (dist < CONNECTION_DISTANCE) {
                    const li = lineIdx * 6;
                    linePositions[li] = pos[i3];
                    linePositions[li + 1] = pos[i3 + 1];
                    linePositions[li + 2] = pos[i3 + 2];
                    linePositions[li + 3] = pos[j3];
                    linePositions[li + 4] = pos[j3 + 1];
                    linePositions[li + 5] = pos[j3 + 2];

                    const alpha = 1 - dist / CONNECTION_DISTANCE;
                    const isThreat = threatIndices.has(i) || threatIndices.has(j);

                    if (isThreat) {
                        lineColors[li] = 1.0 * alpha;
                        lineColors[li + 1] = 0.3 * alpha;
                        lineColors[li + 2] = 0.16 * alpha;
                        lineColors[li + 3] = 1.0 * alpha;
                        lineColors[li + 4] = 0.3 * alpha;
                        lineColors[li + 5] = 0.16 * alpha;
                    } else {
                        lineColors[li] = 0.3 * alpha;
                        lineColors[li + 1] = 0.28 * alpha;
                        lineColors[li + 2] = 0.25 * alpha;
                        lineColors[li + 3] = 0.3 * alpha;
                        lineColors[li + 4] = 0.28 * alpha;
                        lineColors[li + 5] = 0.25 * alpha;
                    }
                    lineIdx++;
                }
            }
        }

        // Zero out remaining
        for (let i = lineIdx * 6; i < MAX_CONNECTIONS * 6; i++) {
            linePositions[i] = 0;
            lineColors[i] = 0;
        }

        lineGeometry.attributes.position.needsUpdate = true;
        lineGeometry.attributes.color.needsUpdate = true;
        lineGeometry.setDrawRange(0, lineIdx * 2);

        // Update rings
        ringGroup.children.forEach((ring) => {
            const idx = ring.userData.particleIndex;
            const i3 = idx * 3;
            ring.position.set(pos[i3], pos[i3 + 1], pos[i3 + 2]);
            ring.lookAt(camera.position);
            ring.scale.setScalar(1 + Math.sin(time * 2 + idx) * 0.3);
            ring.material.opacity = 0.12 + Math.sin(time * 3 + idx) * 0.08;
        });

        // Gentle camera sway
        camera.position.x = Math.sin(time * 0.3) * 2 + mouse.x * 3;
        camera.position.y = Math.cos(time * 0.2) * 1.5 + mouse.y * 2;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
    }

    animate();

    // Events
    window.addEventListener('mousemove', (e) => {
        mouse.target.x = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.target.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    });

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
})();

/* ===== CURSOR GLOW ===== */
const cursorGlow = document.getElementById('cursorGlow');
if (window.innerWidth > 768) {
    document.addEventListener('mousemove', (e) => {
        cursorGlow.style.left = e.clientX + 'px';
        cursorGlow.style.top = e.clientY + 'px';
    });
}

/* ===== NAV SCROLL ===== */
const nav = document.getElementById('mainNav');
let lastScroll = 0;
window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    nav.classList.toggle('nav--scrolled', scrollY > 80);
    lastScroll = scrollY;
});

/* ===== MOBILE MENU ===== */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');

hamburger.addEventListener('click', () => {
    mobileMenu.classList.toggle('mobile-menu--open');
    hamburger.classList.toggle('active');
});

mobileMenu.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('click', () => {
        mobileMenu.classList.remove('mobile-menu--open');
        hamburger.classList.remove('active');
    });
});

/* ===== SCROLL REVEAL ===== */
const revealElements = document.querySelectorAll(
    '.about, .services__header, .service-panel, .threatfeed__header, .testimonial__content, .contact__left, .contact__right, .metrics__item'
);

revealElements.forEach((el) => el.classList.add('reveal'));

const revealObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('reveal--visible');
            }
        });
    },
    { threshold: 0.15, rootMargin: '0px 0px -50px 0px' }
);

revealElements.forEach((el) => revealObserver.observe(el));

/* ===== COUNTER ANIMATION ===== */
const counterElements = document.querySelectorAll('[data-target]');
const counterObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const target = parseInt(el.dataset.target);
                let current = 0;
                const increment = target / 60;
                const timer = setInterval(() => {
                    current += increment;
                    if (current >= target) {
                        el.textContent = target.toLocaleString();
                        clearInterval(timer);
                    } else {
                        el.textContent = Math.floor(current).toLocaleString();
                    }
                }, 25);
                counterObserver.unobserve(el);
            }
        });
    },
    { threshold: 0.5 }
);

counterElements.forEach((el) => counterObserver.observe(el));

/* ===== LIVE THREAT FEED ===== */
const threatData = {
    types: [
        'Brute force attempt on SSH endpoint',
        'Suspicious lateral movement detected',
        'C2 beacon identified (Cobalt Strike)',
        'SQL injection attempt blocked',
        'Credential stuffing — 4,200 attempts/min',
        'Ransomware payload intercepted (LockBit 4.0)',
        'DNS tunneling activity flagged',
        'Zero-day exploit attempt — CVE-2026-3187',
        'Phishing campaign targeting exec team',
        'Anomalous data exfiltration pattern',
        'Kerberoasting activity on DC-PROD-01',
        'Malicious PowerShell execution blocked',
        'Port scan from known APT infrastructure',
        'Unauthorized API key usage detected',
        'Living-off-the-land binary abuse (LOLBin)',
        'SSL certificate impersonation attempt',
        'Memory-resident malware detected',
        'NTLM relay attack intercepted',
        'Watering hole redirect blocked',
        'Cloud IAM privilege escalation attempt',
    ],
    sources: [
        'Sensor NA-East',
        'Sensor EU-West',
        'Sensor APAC-01',
        'Honeypot Alpha',
        'Endpoint Agent',
        'Network TAP',
        'Cloud Monitor',
        'SIEM Correlator',
        'DNS Sinkhole',
        'IDS Cluster',
    ],
    severities: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
    severityWeights: [0.12, 0.35, 0.35, 0.18],
};

function getWeightedSeverity() {
    const r = Math.random();
    let cumulative = 0;
    for (let i = 0; i < threatData.severityWeights.length; i++) {
        cumulative += threatData.severityWeights[i];
        if (r <= cumulative) return threatData.severities[i];
    }
    return 'MEDIUM';
}

function generateThreatId() {
    const chars = 'ABCDEF0123456789';
    let id = 'VTX-';
    for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)];
    return id;
}

function formatTime(date) {
    return date.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
}

function createThreatEntry() {
    const entry = document.createElement('div');
    entry.className = 'threat-entry';

    const severity = getWeightedSeverity();
    const now = new Date();
    now.setSeconds(now.getSeconds() - Math.floor(Math.random() * 5));

    entry.innerHTML = `
        <span class="threat-entry__time">${formatTime(now)}</span>
        <span class="threat-entry__severity threat-entry__severity--${severity.toLowerCase()}">${severity}</span>
        <span class="threat-entry__desc">${threatData.types[Math.floor(Math.random() * threatData.types.length)]}</span>
        <span class="threat-entry__source">${threatData.sources[Math.floor(Math.random() * threatData.sources.length)]}</span>
        <span class="threat-entry__id">${generateThreatId()}</span>
    `;

    return entry;
}

const feedContainer = document.getElementById('threatFeedContainer');

// Initial entries
for (let i = 0; i < 30; i++) {
    feedContainer.appendChild(createThreatEntry());
}

// Add new entries periodically
setInterval(() => {
    const newEntry = createThreatEntry();
    newEntry.style.opacity = '0';
    newEntry.style.transform = 'translateY(-10px)';
    feedContainer.insertBefore(newEntry, feedContainer.firstChild);

    requestAnimationFrame(() => {
        newEntry.style.transition = 'all 0.4s ease';
        newEntry.style.opacity = '1';
        newEntry.style.transform = 'translateY(0)';
    });

    // Remove old entries to keep DOM clean
    if (feedContainer.children.length > 50) {
        feedContainer.removeChild(feedContainer.lastChild);
    }
}, 2500);

/* ===== FORM HANDLING ===== */
document.getElementById('contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = document.getElementById('contactSubmit');
    btn.textContent = 'Inquiry Submitted';
    btn.style.background = '#2a6b2a';
    btn.disabled = true;
    setTimeout(() => {
        btn.textContent = 'Submit Inquiry';
        btn.style.background = '';
        btn.disabled = false;
        e.target.reset();
    }, 3000);
});

/* ===== SMOOTH SCROLL ===== */
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});
