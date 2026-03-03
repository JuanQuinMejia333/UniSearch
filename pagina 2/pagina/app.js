// Initialize variables
let universities = [];
let currentUser = null;
let reviewUnsubscribers = {}; // Map to store active Firestore unsubscribers

// DOM elements
const $results = document.getElementById('results');
const $search = document.getElementById('search');
const $type = document.getElementById('filterType');
const $barrio = document.getElementById('filterBarrio');
const $city = document.getElementById('filterCity');

// Auth DOM elements
const $openLoginBtn = document.getElementById('open-login-btn');
const $signupBtn = document.getElementById('signup-btn');
const $logoutBtn = document.getElementById('logout-btn');
const $userInfo = document.getElementById('user-info');
const $authButtons = document.getElementById('auth-buttons');
const $userName = document.getElementById('user-name');
const $authModal = document.getElementById('auth-modal');
const $modalTitle = document.getElementById('modal-title');
// form might be named loginForm or login-form depending on markup
const $authForm = document.getElementById('loginForm') || document.getElementById('login-form');
const $nameField = document.getElementById('name-field');
const $authMessage = document.getElementById('auth-message');
const $modalClose = document.querySelector('.close');

// Utility functions
function formatCurrency(n){
  return new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(n);
}

function renderStars(r){
  const round = Math.round(r);
  const full = '★'.repeat(round);
  const empty = '☆'.repeat(5 - round);
  return `<span class="stars">${full}${empty}</span>`;
}

// feature: detect backend availability and enable STATIC_MODE when not available
let STATIC_MODE = false;

async function detectBackend() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const resp = await fetch('/api/universities', { signal: controller.signal, credentials: 'same-origin' });
    clearTimeout(timeout);
    const contentType = resp.headers.get('content-type') || '';
    if (!resp.ok || !contentType.includes('application/json')) throw new Error('no api');
    await resp.clone().json();
    STATIC_MODE = false;
    return false;
  } catch {
    STATIC_MODE = true;
    // attempt to load from cache or static data.json
    const stored = localStorage.getItem('universities');
    if (stored) {
      universities = JSON.parse(stored);
    } else {
      try {
        const r = await fetch('/data.json');
        if (r.ok) universities = await r.json();
      } catch {}
    }
    if (!universities || !universities.length) universities = [];
    if (!localStorage.getItem('users')) localStorage.setItem('users', JSON.stringify({}));
    return true;
  }
}  

async function loadUniversities() {
  if (STATIC_MODE || location.protocol === 'file:') {
    populateCities(); render(universities); return;
  }
  try {
    const r = await fetch('/api/universities');
    if (!r.ok) throw 0;
    universities = await r.json();
    try{localStorage.setItem('universities',JSON.stringify(universities));}catch{}
  } catch {
    STATIC_MODE = true;
    const stored = localStorage.getItem('universities');
    if (stored) universities = JSON.parse(stored);
    else {
      const r2 = await fetch('/data.json').catch(()=>null);
      if (r2 && r2.ok) universities = await r2.json();
    }
  }
  populateCities(); render(universities);
}

function populateCities(){
  const cities = Array.from(new Set(universities.map(u=>u.city).filter(Boolean))).sort();
  $city.innerHTML = '<option value="">Ciudad: Todas</option>';
  cities.forEach(c=>{
    const o = document.createElement('option');
    o.value = c; 
    o.textContent = c; 
    $city.appendChild(o);
  });
}

function render(list){
  $results.innerHTML = '';
  if(!list.length){
    $results.innerHTML = '<div class="card">No se encontraron universidades con esos criterios.</div>';
    return;
  }
  const fragment = document.createDocumentFragment();
  list.forEach(u => {
    const el = document.createElement('article');
    el.className = 'uni-card card';
    const avg = (u.reviews && u.reviews.length) ? (u.reviews.reduce((s,rv)=>s+rv.rating,0)/u.reviews.length) : (u.rating || 0);
    
    // Mostrar información de matrícula si está disponible
    let tuitionInfo = '';
    if (u.tuition) {
      if (typeof u.tuition === 'string') {
        tuitionInfo = `<div class="meta">Matrícula: ${u.tuition}</div>`;
      } else if (typeof u.tuition === 'object') {
        const parts = Object.entries(u.tuition).map(([k,v]) => `${k}: ${v}`);
        tuitionInfo = `<div class="meta">Matrícula: ${parts.join(', ')}</div>`;
      }
    }

    // Renderizar carreras con precios (mostrar 3 y expandible)
    const allCareers = u.careers||[];
    const MAX_VISIBLE = 3;
    const careersToShow = allCareers.slice(0, MAX_VISIBLE);
    const remainingCareers = allCareers.slice(MAX_VISIBLE);
    
    const careersHTML = careersToShow.map(c => {
      const careerName = typeof c === 'string' ? c : c.name;
      const careerPrice = typeof c === 'object' ? c.price : null;
      let priceHTML = '';
      if (careerPrice) {
        if (typeof careerPrice === 'number') {
          priceHTML = `<span class="price">${formatCurrency(careerPrice)}</span>`;
        } else {
          // already a formatted string (range etc)
          priceHTML = `<span class="price">${careerPrice}</span>`;
        }
      }
      return `<div class="career-chip">
        <strong>${careerName}</strong>
        ${priceHTML}
      </div>`;
    }).join('');
    
    const remainingCareersHTML = remainingCareers.map(c => {
      const careerName = typeof c === 'string' ? c : c.name;
      const careerPrice = typeof c === 'object' ? c.price : null;
      let priceHTML = '';
      if (careerPrice) {
        if (typeof careerPrice === 'number') {
          priceHTML = `<span class="price">${formatCurrency(careerPrice)}</span>`;
        } else {
          priceHTML = `<span class="price">${careerPrice}</span>`;
        }
      }
      return `<div class="career-chip">
        <strong>${careerName}</strong>
        ${priceHTML}
      </div>`;
    }).join('');
    
    const expandButton = remainingCareers.length > 0 ? `<button class="btn expand-careers" data-id="${u.id}" style="cursor:pointer;margin-top:6px;">Mostrar más (${remainingCareers.length})</button>` : '';
    const hiddenCareersDiv = remainingCareers.length > 0 ? `<div class="hidden-careers" id="hidden-careers-${u.id}" style="display:none;">${remainingCareersHTML}</div>` : '';
    
    const inlineReviews = (u.reviews || []).slice(0,2).map(r=>`<div class="review"><strong>${r.author}</strong> <span class="rating">(${r.role} · ${'★'.repeat(r.rating)})</span><div style="margin-top:6px">${r.text}</div></div>`).join('');
    el.innerHTML = `
      <h3>${u.name} <small class="rating">${renderStars(avg)} ${avg?avg.toFixed(1):'N/A'}</small></h3>
      <div class="meta">${u.type} · ${u.barrio} · ${u.address}</div>
      <div class="meta">Tel: ${u.phone}</div>
      ${u.email?`<div class="meta">Email: <a href="mailto:${u.email}">${u.email}</a></div>`:''}
      ${tuitionInfo}
      <div class="careers-section">
        <p class="careers-title">Carreras disponibles:</p>
        <div class="careers-list">${careersHTML}</div>
        ${expandButton}
        ${hiddenCareersDiv}
      </div>
      <div class="actions">
        <a class="btn view" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(u.name + ' ' + (u.city || ''))}">Ver en mapa</a>
        <a class="btn info" target="_blank" rel="noopener" href="${u.website}">Sitio web</a>
        <button class="btn info" data-id="${u.id}" style="cursor:pointer">Ver reseñas</button>
      </div>
      <div class="reviews" id="reviews-${u.id}">${inlineReviews}</div>
      <div class="add-review-form" id="form-${u.id}" style="margin-top:10px;">
        ${currentUser ?
          `<div>Se enviará como <strong>${currentUser.name}</strong></div>` :
          `<div style="color:#c62828;font-weight:600;margin-bottom:6px">Debes iniciar sesión para enviar reseñas</div>`
        }
        <input type="text" placeholder="Rol (estudiante/profesor...)" class="rev-role" style="width:100%;margin-bottom:4px" />
        <select class="rev-rating" style="margin-bottom:4px">
          <option value="1">1</option>
          <option value="2">2</option>
          <option value="3">3</option>
          <option value="4">4</option>
          <option value="5" selected>5</option>
        </select>
        <textarea class="rev-text" placeholder="Comentario" style="width:100%;height:60px;margin-bottom:4px"></textarea>
        <button class="btn submit-review" data-id="${u.id}" style="cursor:pointer" ${currentUser ? '' : 'disabled'}>Enviar reseña</button>
      </div>
    `;
    fragment.appendChild(el);
  });
  $results.appendChild(fragment);
  
  // attach toggle handlers that fetch reviews on demand
  document.querySelectorAll('.actions button[data-id]').forEach(btn=>{
    btn.addEventListener('click', async e=>{
      const id = btn.getAttribute('data-id');
      const box = document.getElementById('reviews-'+id);
      if(!box) return;
      
      if(!box.classList.contains('show')) {
        // Opening reviews for the first time
        if (firebaseReady) {
          // Set up real-time Firebase listener
          const { collection, query, where, onSnapshot } = firebase.firestore;
          const q = query(
            collection(db, 'reviews'),
            where('universityId', '==', id)
          );
          
          const unsubscribe = onSnapshot(q, (snapshot) => {
            const reviews = snapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data()
            }));
            // Sort by createdAt descending
            reviews.sort((a, b) => {
              const timeA = a.createdAt?.toMillis?.() || 0;
              const timeB = b.createdAt?.toMillis?.() || 0;
              return timeB - timeA;
            });
            renderReviewPage(box, reviews);
            // Update average rating
            const card = box.closest('.uni-card');
            if(card && reviews.length > 0) {
              const avg = reviews.reduce((s,r)=>s+r.rating,0)/reviews.length;
              const ratingSpan = card.querySelector('.rating');
              if(ratingSpan) ratingSpan.innerHTML = `${renderStars(avg)} ${avg.toFixed(1)}`;
            }
          });
          
          // Store unsubscriber to clean up when box closes
          box.dataset.firebaseUnsubscribe = true;
          box.firebaseUnsubscribe = unsubscribe;
        } else {
          // Fallback to backend
          const reviews = await loadReviews(id);
          renderReviewPage(box, reviews);
        }
      } else {
        // Closing reviews - clean up Firebase listener
        if (box.firebaseUnsubscribe) {
          box.firebaseUnsubscribe();
          delete box.firebaseUnsubscribe;
        }
      }
      
      box.classList.toggle('show');
      btn.textContent = box.classList.contains('show') ? 'Ocultar reseñas' : 'Ver reseñas';
    });
  });

  // attach handlers to expand careers lists
  document.querySelectorAll('.expand-careers').forEach(btn=>{
    btn.addEventListener('click', e=>{
      const id = btn.getAttribute('data-id');
      const hiddenDiv = document.getElementById('hidden-careers-'+id);
      if(!hiddenDiv) return;
      if(hiddenDiv.style.display === 'none') {
        hiddenDiv.style.display = 'block';
        btn.textContent = 'Mostrar menos';
      } else {
        hiddenDiv.style.display = 'none';
        const remaining = hiddenDiv.querySelectorAll('.career-chip').length;
        btn.textContent = `Mostrar más (${remaining})`;
      }
    });
  });

  // attach review submission handlers
  document.querySelectorAll('.submit-review').forEach(btn=>{
    btn.addEventListener('click', async e=>{
      const id = btn.getAttribute('data-id');
      const form = document.getElementById('form-'+id);
      if(!form) return;
      // require login to submit
      if (!currentUser) {
        promptLogin('Debes iniciar sesión para enviar una reseña');
        return;
      }
      const author = currentUser ? currentUser.name : form.querySelector('.rev-author').value.trim();
      const role = form.querySelector('.rev-role').value.trim();
      const rating = parseInt(form.querySelector('.rev-rating').value,10);
      const text = form.querySelector('.rev-text').value.trim();
      if(!text) return alert('Escribe un comentario');
      try {
        // If Firebase is available, use it (real-time sync)
        if (firebaseReady) {
          const { collection, addDoc, serverTimestamp } = firebase.firestore;
          await addDoc(collection(db, 'reviews'), {
            universityId: id,
            author,
            role,
            rating,
            text,
            createdAt: serverTimestamp()
          });
          // Clear form
          form.querySelector('.rev-role').value='';
          form.querySelector('.rev-rating').value='5';
          form.querySelector('.rev-text').value='';
          // Firebase listener will update reviews automatically
          return;
        }
        // Fallback to backend or localStorage
        if (location.protocol === 'file:' || STATIC_MODE) {
          // no backend, update in-memory and persist to localStorage
          const u = universities.find(x=>x.id == id);
          if (u) {
            u.reviews = u.reviews || [];
            u.reviews.push({author, role, rating, text});
          }
          try { localStorage.setItem('universities', JSON.stringify(universities)); } catch(e){}
          form.querySelector('.rev-author').value='';
          form.querySelector('.rev-role').value='';
          form.querySelector('.rev-text').value='';
          const box = document.getElementById('reviews-'+id);
          if(box && box.classList.contains('show')) {
            const reviews = await loadReviews(id);
            renderReviewPage(box, reviews);
            const card = box.closest('.uni-card');
            if(card) {
              const avg = reviews.reduce((s,r)=>s+r.rating,0)/reviews.length;
              const span = card.querySelector('.rating');
              if(span) span.innerHTML = `${renderStars(avg)} ${avg.toFixed(1)}`;
            }
          }
          return;
        }
        const resp = await fetch(`/api/universities/${id}/reviews`, {
          method: 'POST',
          credentials: 'same-origin',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({author, role, rating, text})
        });
        const data = await resp.json();
        if(resp.ok) {
          // clear form and refresh reviews if visible
          form.querySelector('.rev-author').value='';
          form.querySelector('.rev-role').value='';
          form.querySelector('.rev-text').value='';
          const box = document.getElementById('reviews-'+id);
          if(box && box.classList.contains('show')) {
            const reviews = await loadReviews(id);
            box.innerHTML = (reviews||[]).map(r=>`<div class="review"><strong>${r.author}</strong> <span class="rating">(${r.role} · ${'★'.repeat(r.rating)})</span><div style="margin-top:6px">${r.text}</div></div>`).join('');
            // update average rating display in card header
            const card = box.closest('.uni-card');
            if(card) {
              const avg = reviews.reduce((s,r)=>s+r.rating,0)/reviews.length;
              const span = card.querySelector('.rating');
              if(span) span.innerHTML = `${renderStars(avg)} ${avg.toFixed(1)}`;
            }
          }
        } else {
          alert(data.message || 'Error enviando reseña');
        }
      } catch(err) {
        console.error(err);
        alert('Error de red');
      }
    });
  });
}

// helper to request reviews from server or fallback to local copy
async function loadReviews(id) {
  if (STATIC_MODE || location.protocol === 'file:' || !firebaseReady) {
    // fallback to backend or local storage
    if (STATIC_MODE || location.protocol === 'file:') {
      const u = universities.find(x=>x.id == id);
      return u ? (u.reviews||[]) : [];
    }
    try {
      const resp = await fetch(`/api/universities/${id}/reviews`, { credentials: 'same-origin' });
      if (!resp.ok) throw new Error('Error fetching reviews');
      return await resp.json();
    } catch (err) {
      console.error('loadReviews error', err);
      return [];
    }
  }
  
  // Use Firebase Firestore in real-time mode
  return new Promise((resolve) => {
    const { collection, query, where, onSnapshot } = firebase.firestore;
    const q = query(
      collection(db, 'reviews'),
      where('universityId', '==', id)
    );
    
    // Set up real-time listener
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reviews = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      resolve(reviews);
    }, (err) => {
      console.error('Firebase error loading reviews:', err);
      resolve([]);
    });
    
    // Store unsubscriber to clean up later
    reviewUnsubscribers[id] = unsubscribe;
  });
}

// render only a page of reviews inside box, adding "Mostrar más" if needed
function renderReviewPage(box, reviews, page = 0) {
  const per = 5;
  const start = page * per;
  const slice = reviews.slice(start, start + per);
  const html = slice.map(r=>`<div class="review"><strong>${r.author}</strong> <span class="rating">(${r.role} · ${'★'.repeat(r.rating)})</span><div style="margin-top:6px">${r.text}</div></div>`).join('');
  if (page === 0) {
    box.innerHTML = html;
  } else {
    box.innerHTML += html;
  }
  // remove existing more button to avoid duplicates
  const existing = box.querySelector('.load-more');
  if (existing) existing.remove();
  if ((page + 1) * per < reviews.length) {
    const more = document.createElement('button');
    more.textContent = 'Mostrar más';
    more.className = 'btn load-more';
    more.style.marginTop = '6px';
    more.addEventListener('click', () => renderReviewPage(box, reviews, page + 1));
    box.appendChild(more);
  }
}

function applyFilters(){
  const q = $search.value.trim().toLowerCase();
  const t = $type.value;
  const b = $barrio.value;
  const c = $city.value;
  let filtered = universities;
  if(t) filtered = filtered.filter(u => u.type === t);
  if(b) filtered = filtered.filter(u => u.barrio === b);
  if(c) filtered = filtered.filter(u => u.city === c);
  if(q) filtered = filtered.filter(u => (u.name + ' ' + u.address + ' ' + u.barrio + ' ' + u.city + ' ' + (u.careers||[]).join(' ')).toLowerCase().includes(q));
  render(filtered);
}

// Event listeners for search and filters
$search.addEventListener('input', applyFilters);
$type.addEventListener('change', applyFilters);
$barrio.addEventListener('change', applyFilters);
$city.addEventListener('change', applyFilters);

// Authentication functions
async function checkAuthStatus() {
  try {
    // En modo archivo no hay backend de autenticación
    if (location.protocol === 'file:' || STATIC_MODE) {
      const sess = localStorage.getItem('session');
      if (sess) {
        try { currentUser = JSON.parse(sess); } catch(e){ currentUser = null; }
        if (currentUser) showLoggedInState(currentUser.name);
        else showLoggedOutState();
      } else {
        currentUser = null;
        showLoggedOutState();
      }
      return;
    }
    const response = await fetch('/api/user', { credentials: 'same-origin' });
    if (!response.ok) throw new Error('Error checking auth status');
    const data = await response.json();
    if (data.logged_in) {
      currentUser = data;
      showLoggedInState(data.name);
    } else {
      currentUser = null;
      showLoggedOutState();
    }
  } catch (error) {
    console.error('Error checking auth status:', error);
    showLoggedOutState();
  }
}

function showLoggedInState(name) {
  $userInfo.style.display = 'flex';
  $authButtons.style.display = 'none';
  $userName.textContent = `Hola, ${name}`;
  // re-render forms so review author field updates
  applyFilters();
}

function showLoggedOutState() {
  $userInfo.style.display = 'none';
  $authButtons.style.display = 'flex';
  applyFilters();
}

async function login(email, password) {
  if (location.protocol === 'file:' || STATIC_MODE) {
    // client-side auth for static hosting
    const users = JSON.parse(localStorage.getItem('users') || '{}');
    const u = users[email];
    if (u && u.password === password) {
      const session = { email, name: u.name };
      localStorage.setItem('session', JSON.stringify(session));
      currentUser = session;
      $authModal.style.display = 'none';
      $authForm.reset();
      showLoggedInState(u.name);
    } else {
      $authMessage.textContent = 'Credenciales inválidas (modo estático)';
    }
    return;
  }
  // trim inputs to avoid accidental spaces
  email = (email||'').trim();
  password = (password||'').trim();
  // fallback if empty
  if (!email && document.getElementById('user')) email = document.getElementById('user').value.trim();
  if (!password && document.getElementById('pass')) password = document.getElementById('pass').value.trim();

  if (!email || !password) {
    alert('Por favor ingresa correo y contraseña antes de iniciar sesión.');
    return;
  }
  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    if (data.success) {
      $authModal.style.display = 'none';
      $authForm.reset();
      await checkAuthStatus();
    } else {
      $authMessage.textContent = data.message || 'Error de autenticación';
    }
  } catch (error) {
    $authMessage.textContent = 'Error de conexión';
    console.error('Error login:', error);
  }
}

async function signup(name, email, password) {
  if (location.protocol === 'file:' || STATIC_MODE) {
    // client-side signup: store user in localStorage (note: password stored plainly in static mode)
    const users = JSON.parse(localStorage.getItem('users') || '{}');
    if (users[email]) {
      $authMessage.textContent = 'El email ya está registrado (modo estático)';
      return;
    }
    users[email] = { name, password };
    localStorage.setItem('users', JSON.stringify(users));
    const session = { email, name };
    localStorage.setItem('session', JSON.stringify(session));
    currentUser = session;
    $authModal.style.display = 'none';
    $authForm.reset();
    showLoggedInState(name);
    return;
  }
  try {
    const response = await fetch('/api/signup', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ name, email, password }),
    });
    const data = await response.json();
    if (data.success) {
      $authModal.style.display = 'none';
      $authForm.reset();
      await checkAuthStatus();
    } else {
      $authMessage.textContent = data.message || 'Error en el registro';
    }
  } catch (error) {
    $authMessage.textContent = 'Error de conexión';
    console.error('Error signup:', error);
  }
}

async function logout() {
  if (location.protocol === 'file:' || STATIC_MODE) {
    // client-side logout
    localStorage.removeItem('session');
    currentUser = null;
    showLoggedOutState();
    return;
  }
  try {
    const response = await fetch('/api/logout', { credentials: 'same-origin' });
    // Always check auth status, don't just rely on response.ok
    await checkAuthStatus();
  } catch (error) {
    console.error('Error logging out:', error);
    await checkAuthStatus();
  }
}

// Event listeners for auth - wrapped to ensure DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  // Re-grab the elements to ensure they exist at this point
  const openLoginBtn = document.getElementById('open-login-btn');
  const signupBtn = document.getElementById('signup-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const authModal = document.getElementById('auth-modal');
  const modalTitle = document.getElementById('modal-title');
  const authForm = document.getElementById('login-form');
  const nameField = document.getElementById('name-field');
  const authMessage = document.getElementById('auth-message');
  const modalClose = document.querySelector('.close');

  if (openLoginBtn) {
    openLoginBtn.addEventListener('click', () => {
      if (!authForm) return;
      modalTitle.textContent = 'Iniciar sesión';
      nameField.style.display = 'none';
      authForm.querySelector('button').textContent = 'Iniciar sesión';
      authForm.dataset.mode = 'login';
      authModal.style.display = 'block';
      authMessage.textContent = '';
    });
  }

  if (signupBtn) {
    signupBtn.addEventListener('click', () => {
      if (!authForm) return;
      modalTitle.textContent = 'Registrarse';
      nameField.style.display = 'block';
      authForm.querySelector('button').textContent = 'Registrarse';
      authForm.dataset.mode = 'signup';
      authModal.style.display = 'block';
      authMessage.textContent = '';
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }

  if (modalClose) {
    modalClose.addEventListener('click', () => {
      authModal.style.display = 'none';
      authForm.reset();
    });
  }

  window.addEventListener('click', (event) => {
    if (event.target === authModal) {
      authModal.style.display = 'none';
      authForm.reset();
    }
  });

  if (authForm) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(authForm);
      const name = formData.get('name');
      let email = (formData.get('email') || '').trim();
      let password = (formData.get('password') || '').trim();

      if (!email && document.getElementById('user')) {
        email = document.getElementById('user').value.trim();
      }
      if (!password && document.getElementById('pass')) {
        password = document.getElementById('pass').value.trim();
      }

      if (authForm.dataset.mode === 'login') {
        await login(email, password);
      } else {
        await signup(name, email, password);
      }
    });
  }
});

// helper to display login modal with custom message
function promptLogin(message) {
  const authModal = document.getElementById('auth-modal');
  const modalTitle = document.getElementById('modal-title');
  const nameField = document.getElementById('name-field');
  const authForm = document.getElementById('login-form');
  const authMessage = document.getElementById('auth-message');
  
  modalTitle.textContent = 'Iniciar sesión';
  nameField.style.display = 'none';
  authForm.querySelector('button').textContent = 'Iniciar sesión';
  authForm.dataset.mode = 'login';
  authModal.style.display = 'block';
  authMessage.textContent = message || '';
}

// Initialize the app
window.addEventListener('DOMContentLoaded', async () => {
  // detect backend availability (for Netlify static hosting)
  await detectBackend();
  if (location.protocol === 'file:') {
    // show big warning banner
    const banner = document.createElement('div');
    banner.textContent = '⚠️ Estás abriendo la página desde el sistema de archivos. Para usar el inicio de sesión ejecuta "python server.py" y navega a http://localhost:5000';
    banner.style.cssText = 'background:#ffdddd;color:#900;padding:8px;text-align:center;font-weight:bold;';
    document.body.insertBefore(banner, document.body.firstChild);
    alert('Advertencia: estás abriendo la página desde el sistema de archivos. Para usar inicio de sesión debes abrir mediante el servidor ejecutando python server.py y navegando a http://localhost:5000');
  }
  await checkAuthStatus();
  await loadUniversities();
});
