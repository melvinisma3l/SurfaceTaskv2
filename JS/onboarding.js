// ============================================================
// SurfaceTask — onboarding.js  (FIXED)
// Muestra el modal de bienvenida solo la primera vez.
// Usa safeStorage con fallback para Tracking Prevention.
// ============================================================

(function () {
    // Storage seguro — funciona antes de que app.js defina safeStorage
    var _mem = {};
    var _store = {
        get: function (k) { try { return localStorage.getItem(k); } catch (e) { return _mem[k] || null; } },
        set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { _mem[k] = v; } }
    };

    // Guardia: salir si ya completó el onboarding O ya se mostró en esta pestaña
    if (_store.get('st_ob_done') || window._stObShown) {
        document.body.style.overflow = '';
        return;
    }
    window._stObShown = true;

    // Estilos
    var style = document.createElement('style');
    style.textContent = '#st-ob-overlay{position:fixed;inset:0;z-index:9999;background:rgba(26,26,46,.78);backdrop-filter:blur(18px);display:flex;align-items:center;justify-content:center;padding:1rem;animation:st-fadein .35s ease}@keyframes st-fadein{from{opacity:0}to{opacity:1}}#st-ob-modal{background:#fff;border-radius:2rem;width:100%;max-width:440px;box-shadow:0 30px 80px rgba(0,0,0,.18);overflow:hidden;animation:st-slidein .4s cubic-bezier(.34,1.56,.64,1)}@keyframes st-slidein{from{opacity:0;transform:translateY(40px) scale(.95)}to{opacity:1;transform:none}}.st-ob-dots{display:flex;gap:6px;justify-content:center;padding:1.5rem 2rem .5rem}.st-ob-dot{height:5px;border-radius:99px;background:#e5e7eb;width:8px;transition:all .35s}.st-ob-dot.active{background:#00B4D8;width:24px}.st-ob-dot.done{background:#00B4D8;opacity:.35}.st-ob-body{padding:1.5rem 2rem 1rem;min-height:260px}.st-ob-emoji{font-size:3rem;margin-bottom:.75rem}.st-ob-title{font-family:"Space Grotesk",sans-serif;font-weight:700;font-size:1.35rem;color:#1A1A2E;margin-bottom:.5rem}.st-ob-desc{font-family:"Inter",sans-serif;font-size:.875rem;color:#5E6472;line-height:1.65;margin-bottom:1.25rem}.st-ob-opts{display:flex;flex-direction:column;gap:.5rem}.st-ob-opt{padding:.75rem 1rem;border-radius:.875rem;border:2px solid #e5e7eb;background:#F4F4F6;cursor:pointer;font-family:"Inter",sans-serif;font-weight:600;font-size:.875rem;color:#5E6472;transition:all .2s;text-align:left;width:100%}.st-ob-opt:hover{border-color:rgba(0,180,216,.4)}.st-ob-opt.selected{border-color:#00B4D8;background:#E8F8FC;color:#1A1A2E}.st-ob-trust{background:#E8F8FC;border:1px solid rgba(0,180,216,.25);border-radius:1rem;padding:1.25rem;display:flex;flex-direction:column;gap:.75rem}.st-ob-trust-row{display:flex;gap:.75rem;align-items:flex-start}.st-ob-trust-pct{font-family:"Space Grotesk",sans-serif;font-weight:700;font-size:1rem;color:#00B4D8;min-width:2.5rem}.st-ob-trust-txt{font-family:"Inter",sans-serif;font-size:.85rem;color:#1A1A2E;line-height:1.5}.st-ob-divider{height:1px;background:rgba(0,180,216,.15)}.st-ob-footer{padding:1rem 2rem 2rem;display:flex;gap:.75rem}.st-ob-back{padding:.875rem 1.25rem;border-radius:.875rem;border:1.5px solid #e5e7eb;background:#F4F4F6;font-family:"Inter",sans-serif;font-weight:600;font-size:.875rem;color:#5E6472;cursor:pointer;transition:all .2s}.st-ob-back:hover{background:#e5e7eb}.st-ob-next{flex:1;padding:.875rem;border-radius:.875rem;border:none;font-family:"Inter",sans-serif;font-weight:700;font-size:.875rem;color:#fff;cursor:pointer;transition:all .25s}.st-ob-next.enabled{background:#1A1A2E;box-shadow:0 6px 18px rgba(0,0,0,.14)}.st-ob-next.enabled:hover{background:#00B4D8;box-shadow:0 6px 22px rgba(0,180,216,.35);transform:translateY(-1px)}.st-ob-next.disabled{background:#e5e7eb;color:#9ca3af;cursor:not-allowed}';
    document.head.appendChild(style);

    // Slides
    var slides = [
        { emoji:'👋', title:'¡Bienvenido a SurfaceTask!', desc:'Nos encargamos de tus presentaciones, documentos, videos y páginas web con calidad profesional. Antes de continuar, cuéntanos sobre ti.', key:null },
        { emoji:'🙋', title:'¿Quién eres?', desc:'Esto nos ayuda a personalizar tu experiencia.', key:'role', opts:['Estudiante','Emprendedor','Profesional','Freelancer'] },
        { emoji:'📡', title:'¿Cómo nos encontraste?', desc:'Nos ayuda a saber dónde estamos llegando.', key:'source', opts:['Instagram','TikTok','Google','Un amigo','Otro'] },
        { emoji:'🔒', title:'Paga con total confianza', desc:'Con nuestro modelo 25/75 tu dinero siempre está protegido.', key:null, trust:true }
    ];

    var step = 0;
    var answers = { role:'', source:'' };

    function render() {
        var s = slides[step];
        var isLast = step === slides.length - 1;
        var hasOpts = !!s.key;
        var selected = s.key ? answers[s.key] : null;
        var canNext = !hasOpts || (selected && selected !== '');

        var dotsHtml = slides.map(function(_, i) {
            return '<div class="st-ob-dot ' + (i===step?'active':i<step?'done':'') + '"></div>';
        }).join('');

        var bodyHtml = '';
        if (hasOpts) {
            bodyHtml = '<div class="st-ob-opts">' + s.opts.map(function(o) {
                return '<button class="st-ob-opt' + (o===selected?' selected':'') + '" data-val="' + o + '">' + o + '</button>';
            }).join('') + '</div>';
        } else if (s.trust) {
            bodyHtml = '<div class="st-ob-trust"><div class="st-ob-trust-row"><span class="st-ob-trust-pct">25%</span><p class="st-ob-trust-txt">Pagas al <strong>arrancar</strong> el proyecto.</p></div><div class="st-ob-divider"></div><div class="st-ob-trust-row"><span class="st-ob-trust-pct">75%</span><p class="st-ob-trust-txt">Pagas el resto <strong>solo cuando apruebes</strong> el resultado.</p></div></div>';
        }

        document.getElementById('st-ob-overlay').innerHTML =
            '<div id="st-ob-modal">' +
                '<div class="st-ob-dots">' + dotsHtml + '</div>' +
                '<div class="st-ob-body">' +
                    '<div class="st-ob-emoji">' + s.emoji + '</div>' +
                    '<div class="st-ob-title">' + s.title + '</div>' +
                    '<div class="st-ob-desc">' + s.desc + '</div>' +
                    bodyHtml +
                '</div>' +
                '<div class="st-ob-footer">' +
                    (step > 0 ? '<button class="st-ob-back" id="st-ob-back">← Atrás</button>' : '') +
                    '<button class="st-ob-next ' + (canNext?'enabled':'disabled') + '" id="st-ob-next">' + (isLast?'¡Comenzar! →':'Siguiente →') + '</button>' +
                '</div>' +
            '</div>';

        // Eventos opciones
        document.querySelectorAll('.st-ob-opt').forEach(function(btn) {
            btn.addEventListener('click', function() {
                answers[s.key] = this.getAttribute('data-val');
                render();
            });
        });

        // Atrás
        var backBtn = document.getElementById('st-ob-back');
        if (backBtn) backBtn.addEventListener('click', function() { step--; render(); });

        // Siguiente / Finalizar
        document.getElementById('st-ob-next').addEventListener('click', function() {
            if (!canNext) return;
            if (isLast) { closeOb(); } else { step++; render(); }
        });
    }

    function closeOb() {
        var overlay = document.getElementById('st-ob-overlay');
        if (overlay) overlay.remove();
        document.body.style.overflow = '';
        _store.set('st_ob_done', JSON.stringify(answers));
        // Sincronizar con safeStorage si ya está listo
        if (window.safeStorage) window.safeStorage.setItem('st_ob_done', JSON.stringify(answers));
    }

    function mount() {
        var overlay = document.createElement('div');
        overlay.id = 'st-ob-overlay';
        document.body.appendChild(overlay);
        document.body.style.overflow = 'hidden';
        overlay.addEventListener('click', function(e) { if (e.target === overlay) closeOb(); });
        render();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() { setTimeout(mount, 500); });
    } else {
        setTimeout(mount, 500);
    }

})();
