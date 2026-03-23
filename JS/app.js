document.addEventListener('alpine:init', () => {
    
    // 0. Estado Global de Carga (Loader)
    Alpine.store('app', {
        isLoading: true
    });

    // ✅ FIX: Flag de sesión para el onboarding (evita bloqueo de scroll si localStorage falla)
    if (!window._stObSession) window._stObSession = false;

    let isCatalogReady = false;
    let isWindowReady = document.readyState === 'complete';

    const checkAppReady = () => {
        if (isCatalogReady && isWindowReady) {
            // Pequeño retraso para un efecto de transición visual suave
            setTimeout(() => {
                Alpine.store('app').isLoading = false;
            }, 400);
        }
    };

    window.addEventListener('load', () => {
        isWindowReady = true;
        checkAppReady();
    });

    document.addEventListener('catalog-loaded', () => {
        isCatalogReady = true;
        checkAppReady();
    });

    if (isWindowReady) checkAppReady();

    // 1. Catálogo Global (Alimenta todos los HTMLs automáticamente)
    // ✅ FIX: JSON embebido directamente para evitar errores de fetch en file://
    const CATALOG_DATA = {
        "servicios": [
            {
                "id": "diapositivas",
                "nombre": "Diapositivas",
                "icono": "📊",
                "descripcion": "Diseño de presentaciones persuasivas, visualmente atractivas y estructuradas para captar la atención. Ideal para pitch decks y exposiciones.",
                "precio_base": 500,
                "precio_complejo": 1200,
                "tiempo_estimado": "24 – 48 horas",
                "imagen": "../ASSETS/Diapositiva.jpg"
            },
            {
                "id": "documentos",
                "nombre": "Edición de Documentos",
                "icono": "📝",
                "descripcion": "Corrección de estilo, formato profesional y estructuración visual de textos extensos o reportes ejecutivos.",
                "precio_base": 300,
                "precio_complejo": 800,
                "tiempo_estimado": "12 – 24 horas",
                "imagen": "../ASSETS/Documento.jpg"
            },
            {
                "id": "video",
                "nombre": "Edición de Video",
                "icono": "🎬",
                "descripcion": "Montaje dinámico, corrección de color y subtitulado para redes sociales, YouTube o material corporativo.",
                "precio_base": 800,
                "precio_complejo": 2000,
                "tiempo_estimado": "48 – 72 horas",
                "imagen": "../ASSETS/Edicion.jpg"
            },
            {
                "id": "software",
                "nombre": "Soporte de Software",
                "icono": "💻",
                "descripcion": "Asistencia técnica remota para instalación, configuración y resolución de errores en programas esenciales.",
                "precio_base": 400,
                "precio_complejo": 900,
                "tiempo_estimado": "Mismo día",
                "imagen": "../ASSETS/Soporte.jpg"
            },
            {
                "id": "web",
                "nombre": "Página Web",
                "icono": "🌐",
                "descripcion": "Desarrollo de sitios web modernos, responsivos y optimizados para carga rápida y conversión.",
                "precio_base": 3000,
                "precio_complejo": 8000,
                "tiempo_estimado": "5 – 10 días",
                "imagen": "../ASSETS/Desarrollo.jpg"
            }
        ],
        "bundles": [
            {
                "id": "bundle_estudiante",
                "nombre": "Bundle Estudiante",
                "descripcion": "Diapositivas (hasta 10 slides) + Documento (hasta 5 páginas)",
                "precio": 900,
                "tiempo_estimado": "24 horas",
                "ahorro": 200
            }
        ]
    };

    // ✅ FIX: localStorage seguro con fallback en memoria (para file:// con Tracking Prevention)
    const memoryStorage = {};
    const safeStorage = {
        getItem(key) {
            try { return safeStorage.getItem(key); }
            catch(e) { return memoryStorage[key] ?? null; }
        },
        setItem(key, val) {
            try { safeStorage.setItem(key, val); }
            catch(e) { memoryStorage[key] = val; }
        },
        removeItem(key) {
            try { safeStorage.removeItem(key); }
            catch(e) { delete memoryStorage[key]; }
        }
    };
    window.safeStorage = safeStorage;

    Alpine.store('catalog', {
        servicios: CATALOG_DATA.servicios,
        bundles: CATALOG_DATA.bundles,
        init() {
            // Datos ya cargados, solo disparar el evento
            document.dispatchEvent(new CustomEvent('catalog-loaded'));
        }
    });

    // Lógica Global de la Aplicación
    Alpine.data('appLogic', () => ({
        // ── Onboarding ──
        ob: { show: false, step: 0, role: '', source: '' },

        // ── Auth ──
        user: null,
        auth: {
            show: false, tab: 'login', loading: false, error: '', success: '',
            lEmail: '', lPass: '',
            rName: '', rEmail: '', rPass: '', rConfirm: ''
        },

        showWelcomePopup: false,
        observer: null,

        init() {
            // Onboarding primera visita
            if (!safeStorage.getItem('st_ob_done') && !window._stObSession) {
                window._stObSession = true;
                setTimeout(() => {
                    this.ob.show = true;
                    document.body.style.overflow = 'hidden';
                }, 500);
            }

            // Cargar usuario guardado
            const u = safeStorage.getItem('st_user');
            if (u) this.user = JSON.parse(u);

            // Animaciones por scroll
            this.initScrollAnimations();
            window.addEventListener('catalog-loaded', () => {
                setTimeout(() => { this.initScrollAnimations(); }, 50);
            });
        },

        // Onboarding navigation
        obNext() {
            if (this.ob.step < 2) { this.ob.step++; return; }
            this.ob.show = false;
            document.body.style.overflow = '';
            safeStorage.setItem('st_ob_done', JSON.stringify({ role: this.ob.role, source: this.ob.source }));
        },

        // Auth helpers
        openAuth(tab) {
            this.auth.tab = tab;
            this.auth.error = '';
            this.auth.success = '';
            this.auth.show = true;
            document.body.style.overflow = 'hidden';
        },

        doLogin() {
            this.auth.error = '';
            if (!this.auth.lEmail || !this.auth.lPass) { this.auth.error = 'Completa todos los campos.'; return; }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.auth.lEmail)) { this.auth.error = 'Correo inválido.'; return; }
            this.auth.loading = true;
            setTimeout(() => {
                const users = JSON.parse(safeStorage.getItem('st_users') || '[]');
                const found = users.find(u => u.email === this.auth.lEmail && u.pass === btoa(this.auth.lPass));
                if (!found) { this.auth.error = 'Correo o contraseña incorrectos.'; this.auth.loading = false; return; }
                this.user = { name: found.name, email: found.email };
                safeStorage.setItem('st_user', JSON.stringify(this.user));
                this.auth.loading = false;
                this.auth.show = false;
                document.body.style.overflow = '';
            }, 1400);
        },

        doRegister() {
            this.auth.error = '';
            const { rName, rEmail, rPass, rConfirm } = this.auth;
            if (!rName.trim() || !rEmail || !rPass || !rConfirm) { this.auth.error = 'Completa todos los campos.'; return; }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rEmail)) { this.auth.error = 'Correo inválido.'; return; }
            if (rPass.length < 6) { this.auth.error = 'Contraseña mínimo 6 caracteres.'; return; }
            if (rPass !== rConfirm) { this.auth.error = 'Las contraseñas no coinciden.'; return; }
            this.auth.loading = true;
            setTimeout(() => {
                const users = JSON.parse(safeStorage.getItem('st_users') || '[]');
                if (users.find(u => u.email === rEmail)) { this.auth.error = 'Ya existe una cuenta con ese correo.'; this.auth.loading = false; return; }
                users.push({ name: rName.trim(), email: rEmail, pass: btoa(rPass) });
                safeStorage.setItem('st_users', JSON.stringify(users));
                this.user = { name: rName.trim(), email: rEmail };
                safeStorage.setItem('st_user', JSON.stringify(this.user));
                this.auth.loading = false;
                this.auth.success = '¡Cuenta creada! Bienvenido, ' + rName.trim().split(' ')[0] + ' 🎉';
                setTimeout(() => { this.auth.show = false; document.body.style.overflow = ''; }, 1800);
            }, 1500);
        },

        doLogout() {
            safeStorage.removeItem('st_user');
            this.user = null;
        },

        closePopup() {
            this.ob.show = false;
            document.body.style.overflow = '';
            safeStorage.setItem('st_ob_done', '1');
        },
        
        initScrollAnimations() {
            const observerOptions = { root: null, rootMargin: '0px', threshold: 0.15 };
            
            // Si el observer no existe, crearlo. Si existe, lo reusamos para el DOM nuevo.
            if (!this.observer) {
                this.observer = new IntersectionObserver((entries, observer) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            const el = entry.target;
                            el.classList.remove('opacity-0', 'translate-y-10');
                            el.classList.add('opacity-100', 'translate-y-0');
                            
                            if (el.classList.contains('counter-trigger') && !el.dataset.counted) {
                                const counters = el.querySelectorAll('.counter-value');
                                counters.forEach(counter => {
                                    const target = +counter.getAttribute('data-target');
                                    this.animateCounter(counter, target, 2000);
                                });
                                el.dataset.counted = true;
                            }
                            observer.unobserve(el);
                        }
                    });
                }, observerOptions);
            }

            // Solo observar elementos que no han sido observados antes (evita duplicados)
            document.querySelectorAll('.animate-on-scroll:not(.observed)').forEach(el => {
                el.classList.add('observed', 'opacity-0', 'translate-y-10', 'transition-all', 'duration-700', 'ease-out');
                
                // Accesibilidad: Set to 0 if JS acts, preventing a flash of completion since they start full in HTML
                if (el.classList.contains('counter-trigger')) {
                    el.querySelectorAll('.counter-value').forEach(counter => {
                        counter.innerText = '0';
                    });
                }
                
                this.observer.observe(el);
            });
        },
        
        animateCounter(counter, target, duration) {
            let startTime = null;
            const updateCounter = (currentTime) => {
                if (!startTime) startTime = currentTime;
                const progress = Math.min((currentTime - startTime) / duration, 1);
                
                // Easing (easeOutQuad) para suavizar la animación progresivamente
                const easeOutProgress = progress * (2 - progress);
                counter.innerText = Math.ceil(easeOutProgress * target);
                
                if (progress < 1) requestAnimationFrame(updateCounter);
                else counter.innerText = target;
            };
            requestAnimationFrame(updateCounter);
        }
    }));

    // ==========================================
    // SISTEMA DE RESEÑAS DINÁMICO
    // ==========================================
    Alpine.store('reviews', {
        isModalOpen: false,
        list: [
            { name: "Carlos M.", role: "Estudiante Univ.", text: "Me salvaron con una presentación urgente para mi tesis. El diseño quedó increíble, súper estructurado y la entrega fue incluso antes del tiempo estimado.", avatar: "https://randomuser.me/api/portraits/men/32.jpg", rating: 5 },
            { name: "Laura G.", role: "Emprendedora", text: "Encargué el rediseño de mis documentos corporativos y el resultado superó mis expectativas. La imagen de mi negocio ahora proyecta muchísima confianza.", avatar: "https://randomuser.me/api/portraits/women/68.jpg", rating: 5 },
            { name: "David R.", role: "Creador de Contenido", text: "La edición de video es impecable. Entienden exactamente el ritmo que necesitan mis redes sociales para retener a mi audiencia. 100% recomendados.", avatar: "https://randomuser.me/api/portraits/men/46.jpg", rating: 5 }
        ],
        openModal() {
            this.isModalOpen = true;
            document.body.style.overflow = 'hidden';
        },
        closeModal() {
            this.isModalOpen = false;
            document.body.style.overflow = 'auto';
        },
        addReview(review) {
            // Generar avatar automático usando el nombre
            review.avatar = "https://ui-avatars.com/api/?name=" + encodeURIComponent(review.name) + "&background=00B4D8&color=fff";
            this.list.unshift(review); // Agregar al principio de la lista
        }
    });

    Alpine.data('reviewFormLogic', () => ({
        form: { name: '', role: '', text: '', rating: 5 },
        status: 'idle', // idle, loading, success
        setRating(val) { this.form.rating = val; },
        get isValid() { return this.form.name.trim() !== '' && this.form.text.trim() !== ''; },
        submit() {
            if (!this.isValid) return;
            this.status = 'loading';
            setTimeout(() => {
                Alpine.store('reviews').addReview({ ...this.form });
                this.status = 'success';
                setTimeout(() => { Alpine.store('reviews').closeModal(); this.reset(); }, 2500);
            }, 1200);
        },
        reset() { this.form = { name: '', role: '', text: '', rating: 5 }; this.status = 'idle'; }
    }));
});