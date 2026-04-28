/* =============================================
   INKWELL — APP LOGIC
   Connects to Express + MongoDB backend API
   ============================================= */

// ─── CONFIG ────────────────────────────────────────
const API_BASE = ''; // Change this to your backend URL

// ─── STATE ─────────────────────────────────────────
let currentToken = localStorage.getItem('inkwell_token') || null;
let currentUser  = JSON.parse(localStorage.getItem('inkwell_user') || 'null');

// ─── DOM REFERENCES ────────────────────────────────
const heroPage     = document.getElementById('hero');
const feedPage     = document.getElementById('feed-page');
const postsGrid    = document.getElementById('posts-grid');
const postsEmpty   = document.getElementById('posts-empty');
const postsLoading = document.getElementById('posts-loading');

const navAuth   = document.getElementById('nav-auth');
const navUser   = document.getElementById('nav-user');
const navUsername = document.getElementById('nav-username');

const modalOverlay   = document.getElementById('modal-overlay');
const loginModal     = document.getElementById('login-modal');
const registerModal  = document.getElementById('register-modal');
const postModal      = document.getElementById('post-modal');

// ─── TOAST ─────────────────────────────────────────
let toastEl = document.createElement('div');
toastEl.id = 'toast';
document.body.appendChild(toastEl);

function showToast(msg, duration = 3000) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), duration);
}

// ─── NAVIGATION / PAGES ────────────────────────────
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  page.classList.remove('hidden');
  window.scrollTo(0, 0);
}

function updateAuthUI() {
  if (currentToken && currentUser) {
    navAuth.classList.add('hidden');
    navUser.classList.remove('hidden');
    navUsername.textContent = `Hi, ${currentUser.name.split(' ')[0]}`;
  } else {
    navAuth.classList.remove('hidden');
    navUser.classList.add('hidden');
  }
}

// ─── MODALS ────────────────────────────────────────
function openModal(modal) {
  closeModal();
  modalOverlay.classList.remove('hidden');
  modal.classList.remove('hidden');
}

function closeModal() {
  modalOverlay.classList.add('hidden');
  [loginModal, registerModal, postModal].forEach(m => m.classList.add('hidden'));
  clearErrors();
}

function clearErrors() {
  document.querySelectorAll('.form-error, .form-success').forEach(el => {
    el.classList.add('hidden');
    el.textContent = '';
  });
}

function showError(elId, msg) {
  const el = document.getElementById(elId);
  el.textContent = msg;
  el.classList.remove('hidden');
}

function showSuccess(elId, msg) {
  const el = document.getElementById(elId);
  el.textContent = msg;
  el.classList.remove('hidden');
}

// ─── API HELPERS ───────────────────────────────────
async function apiCall(endpoint, method = 'GET', body = null, auth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && currentToken) headers['Authorization'] = `Bearer ${currentToken}`;

  const config = { method, headers };
  if (body) config.body = JSON.stringify(body);

  const res = await fetch(`${API_BASE}${endpoint}`, config);
  const data = await res.json();

  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

// ─── AUTH: REGISTER ────────────────────────────────
document.getElementById('register-submit').addEventListener('click', async () => {
  const name     = document.getElementById('register-name').value.trim();
  const email    = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;

  clearErrors();

  if (!name || !email || !password) {
    showError('register-error', 'All fields are required.');
    return;
  }
  if (password.length < 6) {
    showError('register-error', 'Password must be at least 6 characters.');
    return;
  }

  const btn = document.getElementById('register-submit');
  btn.textContent = 'Creating account…';
  btn.disabled = true;

  try {
    await apiCall('/api/auth/register', 'POST', { name, email, password });
    showSuccess('register-success', '🎉 Account created! You can now sign in.');
    document.getElementById('register-name').value = '';
    document.getElementById('register-email').value = '';
    document.getElementById('register-password').value = '';
  } catch (err) {
    showError('register-error', err.message);
  } finally {
    btn.textContent = 'Create Account';
    btn.disabled = false;
  }
});

// ─── AUTH: LOGIN ───────────────────────────────────
document.getElementById('login-submit').addEventListener('click', async () => {
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  clearErrors();

  if (!email || !password) {
    showError('login-error', 'Please fill in all fields.');
    return;
  }

  const btn = document.getElementById('login-submit');
  btn.textContent = 'Signing in…';
  btn.disabled = true;

  try {
    const data = await apiCall('/api/auth/login', 'POST', { email, password });
    currentToken = data.token;
    currentUser  = data.user;
    localStorage.setItem('inkwell_token', currentToken);
    localStorage.setItem('inkwell_user', JSON.stringify(currentUser));
    updateAuthUI();
    closeModal();
    showToast(`Welcome back, ${currentUser.name.split(' ')[0]}! ✍️`);
    showPage(feedPage);
    loadPosts();
  } catch (err) {
    showError('login-error', err.message);
  } finally {
    btn.textContent = 'Sign In';
    btn.disabled = false;
  }
});

// ─── AUTH: LOGOUT ──────────────────────────────────
document.getElementById('nav-logout-btn').addEventListener('click', () => {
  currentToken = null;
  currentUser  = null;
  localStorage.removeItem('inkwell_token');
  localStorage.removeItem('inkwell_user');
  updateAuthUI();
  showToast('Signed out. See you soon!');
  showPage(heroPage);
});

// ─── POSTS: LOAD ───────────────────────────────────
async function loadPosts() {
  postsGrid.innerHTML = '';
  postsEmpty.classList.add('hidden');
  postsLoading.classList.remove('hidden');

  try {
    const posts = await apiCall('/api/posts');
    postsLoading.classList.add('hidden');

    if (!posts.length) {
      postsEmpty.classList.remove('hidden');
      return;
    }

    posts.reverse().forEach((post, i) => {
      const card = buildPostCard(post, i);
      postsGrid.appendChild(card);
    });
  } catch (err) {
    postsLoading.classList.add('hidden');
    postsGrid.innerHTML = `<div class="empty-state"><p>⚠️ Could not load posts. Is the backend running?<br/><small>${err.message}</small></p></div>`;
  }
}

function buildPostCard(post, index) {
  const authorName = post.author?.name || 'Anonymous';
  const initial    = authorName.charAt(0).toUpperCase();
  const excerpt    = post.content.length > 200 ? post.content.slice(0, 200) + '…' : post.content;
  const dateStr    = new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const isOwner    = currentToken && currentUser && post.author?._id &&
                     /* We can only delete our own posts — matched server-side, btn shown for logged-in users */
                     currentUser.email !== undefined; // show delete for logged-in; server enforces ownership

  const card = document.createElement('article');
  card.className = 'post-card';
  card.style.animationDelay = `${index * 0.07}s`;
  card.innerHTML = `
    <div class="post-card-author">
      <div class="author-avatar">${initial}</div>
      <span class="author-name">${escHtml(authorName)}</span>
      <span class="post-date">${dateStr}</span>
    </div>
    <h2 class="post-card-title">${escHtml(post.title)}</h2>
    <p class="post-card-excerpt">${escHtml(excerpt)}</p>
    ${currentToken ? `
    <div class="post-card-footer">
      <button class="btn-delete" data-id="${post._id}">Delete</button>
    </div>` : ''}
  `;

  if (currentToken) {
    card.querySelector('.btn-delete').addEventListener('click', () => deletePost(post._id, card));
  }

  return card;
}

// ─── POSTS: CREATE ─────────────────────────────────
document.getElementById('post-submit').addEventListener('click', async () => {
  const title   = document.getElementById('post-title').value.trim();
  const content = document.getElementById('post-content').value.trim();

  clearErrors();

  if (!title || !content) {
    showError('post-error', 'Both title and content are required.');
    return;
  }

  const btn = document.getElementById('post-submit');
  btn.textContent = 'Publishing…';
  btn.disabled = true;

  try {
    await apiCall('/api/posts', 'POST', { title, content }, true);
    closeModal();
    document.getElementById('post-title').value = '';
    document.getElementById('post-content').value = '';
    showToast('Story published! 🎉');
    loadPosts();
  } catch (err) {
    showError('post-error', err.message);
  } finally {
    btn.textContent = 'Publish Story';
    btn.disabled = false;
  }
});

// ─── POSTS: DELETE ─────────────────────────────────
async function deletePost(id, cardEl) {
  if (!confirm('Delete this story? This cannot be undone.')) return;

  cardEl.style.opacity = '0.4';
  cardEl.style.pointerEvents = 'none';

  try {
    await apiCall(`/api/posts/${id}`, 'DELETE', null, true);
    cardEl.style.transition = 'all 0.4s ease';
    cardEl.style.transform = 'scale(0.9)';
    cardEl.style.opacity = '0';
    setTimeout(() => {
      cardEl.remove();
      if (!postsGrid.children.length) postsEmpty.classList.remove('hidden');
    }, 400);
    showToast('Story deleted.');
  } catch (err) {
    showToast(`Error: ${err.message}`);
    cardEl.style.opacity = '1';
    cardEl.style.pointerEvents = '';
  }
}

// ─── BUTTON WIRING ─────────────────────────────────
document.getElementById('nav-login-btn').addEventListener('click', () => openModal(loginModal));
document.getElementById('nav-register-btn').addEventListener('click', () => openModal(registerModal));
document.getElementById('hero-signup-btn').addEventListener('click', () => openModal(registerModal));
document.getElementById('hero-read-btn').addEventListener('click', () => {
  showPage(feedPage);
  loadPosts();
});
document.getElementById('new-post-btn').addEventListener('click', () => {
  if (!currentToken) { openModal(loginModal); return; }
  openModal(postModal);
});
document.getElementById('empty-new-btn').addEventListener('click', () => {
  if (!currentToken) { openModal(loginModal); return; }
  openModal(postModal);
});
document.getElementById('switch-to-register').addEventListener('click', (e) => {
  e.preventDefault(); closeModal(); openModal(registerModal);
});
document.getElementById('switch-to-login').addEventListener('click', (e) => {
  e.preventDefault(); closeModal(); openModal(loginModal);
});

// Close modal on Escape
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// Logo click
document.querySelector('.logo').addEventListener('click', () => {
  showPage(heroPage);
});

// ─── UTILITIES ─────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── INIT ──────────────────────────────────────────
document.getElementById('footer-year').textContent = new Date().getFullYear();

updateAuthUI();

// If already logged in, go directly to feed
if (currentToken && currentUser) {
  showPage(feedPage);
  loadPosts();
} else {
  showPage(heroPage);
}
