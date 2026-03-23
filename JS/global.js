// ============================================================
// SURFACETASK — global.js  (Firebase Auth + Firestore)
// ============================================================

// Storage seguro
var _mem = {};
var safeStorage = {
    getItem:    function(k){ try{ return localStorage.getItem(k); }    catch(e){ return _mem[k]||null; } },
    setItem:    function(k,v){ try{ localStorage.setItem(k,v); }       catch(e){ _mem[k]=v; } },
    removeItem: function(k){ try{ localStorage.removeItem(k); }        catch(e){ delete _mem[k]; } }
};
window.safeStorage = safeStorage;

// Firebase
var ST_FB=null, ST_AUTH=null, ST_DB=null, _fbReady=false;

function _initFirebase() {
    try {
        if (!window.ST_CONFIG || window.ST_CONFIG.firebase.apiKey==='TU_API_KEY') {
            console.warn('SurfaceTask: Firebase no configurado, usando localStorage.');
            return;
        }
        ST_FB   = firebase.apps.length ? firebase.apps[0] : firebase.initializeApp(window.ST_CONFIG.firebase);
        ST_AUTH = firebase.auth();
        ST_DB   = firebase.firestore();
        _fbReady = true;
        console.log('SurfaceTask: Firebase OK ✓');
    } catch(e) { console.warn('Firebase error:', e.message); }
}

// Onboarding stub (deshabilitado)
function ST_Onboarding() {
    return { show:false, init(){}, slides:[], step:0, answers:{}, get canNext(){return true;}, next(){}, back(){} };
}

// Auth
function ST_Auth() {
    return {
        showAuth:false, authTab:'login', authLoading:false, authError:'', authSuccess:'',
        loginForm:{ email:'', password:'' },
        regForm:  { name:'', email:'', password:'', confirm:'' },
        user: null,

        init() {
            const cached = safeStorage.getItem('st_user');
            if (cached) { try{ this.user=JSON.parse(cached); }catch(e){} }
            if (_fbReady && ST_AUTH) {
                ST_AUTH.onAuthStateChanged(fbUser => {
                    if (fbUser) { this._loadProfile(fbUser); }
                    else        { this.user=null; safeStorage.removeItem('st_user'); updateNavAuth(); }
                });
            }
        },

        async _loadProfile(fbUser) {
            let p={ uid:fbUser.uid, name:fbUser.displayName||'', email:fbUser.email };
            if (_fbReady && ST_DB) {
                try {
                    const doc=await ST_DB.collection('users').doc(fbUser.uid).get();
                    if(doc.exists){ const d=doc.data(); p.name=d.name||p.name; p.phone=d.phone||''; p.address=d.address||''; }
                } catch(e){}
            }
            this.user=p;
            safeStorage.setItem('st_user', JSON.stringify(p));
            updateNavAuth();
        },

        openAuth(tab)  { this.authTab=tab||'login'; this.authError=''; this.authSuccess=''; this.showAuth=true; document.body.style.overflow='hidden'; },
        closeAuth()    { this.showAuth=false; document.body.style.overflow=''; updateNavAuth(); },

        async doLogin() {
            this.authError='';
            const {email,password}=this.loginForm;
            if (!email||!password){ this.authError='Completa todos los campos.'; return; }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ this.authError='Correo inválido.'; return; }
            this.authLoading=true;
            if (_fbReady && ST_AUTH) {
                try{ await ST_AUTH.signInWithEmailAndPassword(email,password); this.authLoading=false; this.closeAuth(); }
                catch(e){ this.authError=_fbError(e.code); this.authLoading=false; }
                return;
            }
            // Fallback localStorage
            await _delay(900);
            const users=JSON.parse(safeStorage.getItem('st_users')||'[]');
            const found=users.find(u=>u.email===email&&u.password===btoa(password));
            if (!found){ this.authError='Correo o contraseña incorrectos.'; this.authLoading=false; return; }
            this.user={ uid:found.email, name:found.name, email:found.email };
            safeStorage.setItem('st_user', JSON.stringify(this.user));
            this.authLoading=false;
            this.closeAuth();
        },

        async doRegister() {
            this.authError='';
            const {name,email,password,confirm}=this.regForm;
            if (!name.trim()||!email||!password||!confirm){ this.authError='Completa todos los campos.'; return; }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ this.authError='Correo inválido.'; return; }
            if (password.length<6){ this.authError='Mínimo 6 caracteres.'; return; }
            if (password!==confirm){ this.authError='Las contraseñas no coinciden.'; return; }
            this.authLoading=true;
            if (_fbReady && ST_AUTH) {
                try{
                    const cred=await ST_AUTH.createUserWithEmailAndPassword(email,password);
                    await cred.user.updateProfile({displayName:name.trim()});
                    if (ST_DB) await ST_DB.collection('users').doc(cred.user.uid).set({name:name.trim(),email,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
                    this.authSuccess='¡Cuenta creada! Bienvenido, '+name.trim().split(' ')[0]+' 🎉';
                    this.authLoading=false;
                    setTimeout(()=>this.closeAuth(), 1800);
                }catch(e){ this.authError=_fbError(e.code); this.authLoading=false; }
                return;
            }
            // Fallback localStorage
            await _delay(1000);
            const users=JSON.parse(safeStorage.getItem('st_users')||'[]');
            if (users.find(u=>u.email===email)){ this.authError='Ya existe una cuenta con ese correo.'; this.authLoading=false; return; }
            users.push({name:name.trim(), email, password:btoa(password)});
            safeStorage.setItem('st_users', JSON.stringify(users));
            this.user={uid:email, name:name.trim(), email};
            safeStorage.setItem('st_user', JSON.stringify(this.user));
            this.authSuccess='¡Cuenta creada! Bienvenido, '+name.trim().split(' ')[0]+' 🎉';
            this.authLoading=false;
            setTimeout(()=>this.closeAuth(), 1800);
        },

        logout() {
            if (_fbReady&&ST_AUTH) ST_AUTH.signOut();
            safeStorage.removeItem('st_user');
            this.user=null;
            updateNavAuth();
            window.location.href='index.html';
        },

        get firstName(){ return this.user ? this.user.name.split(' ')[0] : ''; }
    };
}

function _delay(ms){ return new Promise(r=>setTimeout(r,ms)); }
function _fbError(code){
    return ({
        'auth/user-not-found':       'No existe una cuenta con ese correo.',
        'auth/wrong-password':       'Contraseña incorrecta.',
        'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
        'auth/weak-password':        'Mínimo 6 caracteres.',
        'auth/invalid-email':        'Correo inválido.',
        'auth/too-many-requests':    'Demasiados intentos. Espera un momento.',
        'auth/network-request-failed':'Sin conexión. Revisa tu internet.',
        'auth/invalid-credential':   'Correo o contraseña incorrectos.',
    }[code])||'Error inesperado. Intenta de nuevo.';
}

// ── Inyectar modal de auth ────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {
    _initFirebase();
    var tpl=document.createElement('div');
    tpl.id='st-global-ui';
    tpl.setAttribute('x-data','ST_GlobalUI()');
    tpl.setAttribute('x-init','init()');
    tpl.innerHTML=AUTH_MODAL_HTML;
    document.body.insertBefore(tpl, document.body.firstChild);
    // Actualizar nav sin esperar Alpine (por si el usuario ya tiene sesión)
    updateNavAuth();
});

var AUTH_MODAL_HTML=`
<div x-show="auth.showAuth" x-cloak
     style="position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:1rem;background:rgba(26,26,46,.75);backdrop-filter:blur(16px)"
     @click.self="auth.closeAuth()">
  <div class="bg-white rounded-[2rem] w-full shadow-[0_30px_80px_rgba(0,0,0,0.18)] overflow-hidden" style="max-width:420px"
       x-transition:enter="transition duration-300" x-transition:enter-start="opacity-0 scale-90 translate-y-4" x-transition:enter-end="opacity-100 scale-100 translate-y-0">
    <div class="flex border-b border-gray-100">
      <button @click="auth.authTab='login';auth.authError=''" class="flex-1 py-4 font-space font-bold text-sm transition-all" :class="auth.authTab==='login'?'text-dark border-b-2 border-primary':'text-textMain hover:text-dark'">Iniciar sesión</button>
      <button @click="auth.authTab='register';auth.authError=''" class="flex-1 py-4 font-space font-bold text-sm transition-all" :class="auth.authTab==='register'?'text-dark border-b-2 border-primary':'text-textMain hover:text-dark'">Crear cuenta</button>
    </div>
    <div class="p-8">
      <div class="flex items-center gap-2 justify-center mb-6">
        <img src="../ASSETS/Icon.jpg" alt="" class="w-8 h-8 rounded-lg object-cover" onerror="this.style.display='none'">
        <span class="font-space font-bold text-xl text-dark">Surface<span class="text-primary">Task</span></span>
      </div>
      <div x-show="auth.authError" class="mb-4 bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 font-inter text-xs" x-text="auth.authError"></div>
      <div x-show="auth.authSuccess" class="mb-4 bg-green-50 border border-green-200 rounded-xl p-3 text-green-700 font-inter text-xs" x-text="auth.authSuccess"></div>
      <div x-show="auth.authTab==='login'" class="space-y-4">
        <div><label class="block font-inter font-semibold text-sm text-dark mb-1.5">Correo electrónico</label>
        <input x-model="auth.loginForm.email" type="email" placeholder="tu@correo.com" @keydown.enter="auth.doLogin()" class="w-full border border-gray-200 p-3.5 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-neutral/50 focus:bg-white font-inter text-sm"></div>
        <div><label class="block font-inter font-semibold text-sm text-dark mb-1.5">Contraseña</label>
        <input x-model="auth.loginForm.password" type="password" placeholder="••••••••" @keydown.enter="auth.doLogin()" class="w-full border border-gray-200 p-3.5 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-neutral/50 focus:bg-white font-inter text-sm"></div>
        <button @click="auth.doLogin()" :disabled="auth.authLoading" class="w-full py-4 rounded-2xl font-inter font-semibold text-base text-white transition-all duration-300 flex items-center justify-center gap-2" :class="auth.authLoading?'bg-primary/60 cursor-not-allowed':'bg-dark hover:bg-primary shadow-[0_8px_20px_rgba(0,0,0,0.1)] hover:-translate-y-0.5'">
          <span x-show="!auth.authLoading">Entrar →</span>
          <span x-show="auth.authLoading" class="flex items-center gap-2"><svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>Verificando...</span>
        </button>
        <p class="text-center font-inter text-xs text-textMain">¿No tienes cuenta? <button @click="auth.authTab='register';auth.authError=''" class="text-primary font-semibold hover:text-primaryHover transition">Créala gratis</button></p>
      </div>
      <div x-show="auth.authTab==='register'" class="space-y-4">
        <div><label class="block font-inter font-semibold text-sm text-dark mb-1.5">Nombre completo</label>
        <input x-model="auth.regForm.name" type="text" placeholder="Ej. María García" class="w-full border border-gray-200 p-3.5 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-neutral/50 focus:bg-white font-inter text-sm"></div>
        <div><label class="block font-inter font-semibold text-sm text-dark mb-1.5">Correo electrónico</label>
        <input x-model="auth.regForm.email" type="email" placeholder="tu@correo.com" class="w-full border border-gray-200 p-3.5 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-neutral/50 focus:bg-white font-inter text-sm"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-inter font-semibold text-sm text-dark mb-1.5">Contraseña</label>
          <input x-model="auth.regForm.password" type="password" placeholder="Mín. 6" class="w-full border border-gray-200 p-3.5 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-neutral/50 focus:bg-white font-inter text-sm"></div>
          <div><label class="block font-inter font-semibold text-sm text-dark mb-1.5">Confirmar</label>
          <input x-model="auth.regForm.confirm" type="password" placeholder="Repite" @keydown.enter="auth.doRegister()" class="w-full border border-gray-200 p-3.5 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition bg-neutral/50 focus:bg-white font-inter text-sm"></div>
        </div>
        <button @click="auth.doRegister()" :disabled="auth.authLoading" class="w-full py-4 rounded-2xl font-inter font-semibold text-base text-white transition-all duration-300 flex items-center justify-center gap-2" :class="auth.authLoading?'bg-primary/60 cursor-not-allowed':'bg-dark hover:bg-primary shadow-[0_8px_20px_rgba(0,0,0,0.1)] hover:-translate-y-0.5'">
          <span x-show="!auth.authLoading">Crear cuenta →</span>
          <span x-show="auth.authLoading" class="flex items-center gap-2"><svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>Creando...</span>
        </button>
        <p class="text-center font-inter text-xs text-textMain">¿Ya tienes cuenta? <button @click="auth.authTab='login';auth.authError=''" class="text-primary font-semibold hover:text-primaryHover transition">Inicia sesión</button></p>
      </div>
    </div>
  </div>
</div>`;

document.addEventListener('alpine:init', function() {
    Alpine.data('ST_GlobalUI', function(){ return {
        ob:null, auth:null,
        init() {
            this.ob=ST_Onboarding(); this.auth=ST_Auth();
            this.ob.init(); this.auth.init();
            window.__stAuth=this.auth;
            updateNavAuth();
        }
    };});
});

// ── Helpers globales ──────────────────────────────────────────
function openLogin()    { if(window.__stAuth) window.__stAuth.openAuth('login'); }
function openRegister() { if(window.__stAuth) window.__stAuth.openAuth('register'); }

function updateNavAuth() {
    var btns=document.getElementById('nav-auth-btns');
    if (!btns) return;
    var raw=safeStorage.getItem('st_user');
    if (!raw) return; // sin sesión: dejar botones Entrar/Registrarse por defecto
    try {
        var user=JSON.parse(raw);
        var first=(user.name||user.email).split(' ')[0];
        var ini=first.charAt(0).toUpperCase();
        btns.innerHTML=
            '<a href="perfil.html" style="font-family:Inter,sans-serif;font-size:.85rem;color:rgba(255,255,255,.85);display:flex;align-items:center;gap:.5rem;text-decoration:none;padding:.35rem .75rem;border-radius:50px;border:1px solid rgba(255,255,255,.2);transition:background .2s" onmouseover="this.style.background=\'rgba(255,255,255,.1)\'" onmouseout="this.style.background=\'transparent\'">'+
            '<span style="width:26px;height:26px;border-radius:50%;background:#00B4D8;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:.7rem;color:#fff;flex-shrink:0">'+ini+'</span>'+first+'</a>'+
            '<button onclick="goToCheckout()" style="font-family:Inter,sans-serif;font-weight:600;font-size:.85rem;background:#00B4D8;color:#fff;padding:.5rem 1.1rem;border-radius:50px;border:none;cursor:pointer;transition:background .2s" onmouseover="this.style.background=\'#0077A8\'" onmouseout="this.style.background=\'#00B4D8\'">Ordenar</button>'+
            '<button onclick="(function(){if(window.__stAuth){window.__stAuth.logout();}else{window.safeStorage.removeItem(\'st_user\');window.location.href=\'index.html\';}})();" style="font-family:Inter,sans-serif;font-size:.8rem;color:rgba(255,255,255,.5);background:none;border:1px solid rgba(255,255,255,.2);padding:.35rem .85rem;border-radius:50px;cursor:pointer">Salir</button>';
    } catch(e) {}
}

// goToCheckout — sin parches, flujo limpio
function goToCheckout(serviceId) {
    var raw=safeStorage.getItem('st_user');
    if (raw) {
        // Hay sesión → ir directo
        window.location.href='checkout.html'+(serviceId?'?s='+serviceId:'');
    } else {
        // Sin sesión → abrir login; después el usuario hace clic en Ordenar de nuevo
        if (window.__stAuth) window.__stAuth.openAuth('login');
        else openLogin();
    }
}
