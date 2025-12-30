const API_BASE_URL = 'http://localhost:3000/api';

// ------------------------------
// Helpers
// ------------------------------
function $(id) {
  return document.getElementById(id);
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('tv_current_user') || 'null');
  } catch {
    return null;
  }
}

function setCurrentUser(user) {
  localStorage.setItem('tv_current_user', JSON.stringify(user));
}

function logout() {
  localStorage.removeItem('tv_current_user');
  window.location.href = 'login.html';
}

function requireLogin() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

function roleBadge(role) {
  if (role === 'wolontariusz') return '<span class="badge bg-success">Wolontariusz</span>';
  if (role === 'organizacja') return '<span class="badge bg-primary">Organizacja</span>';
  if (role === 'koordynator') return '<span class="badge bg-warning text-dark">Koordynator</span>';
  return `<span class="badge bg-secondary">${role}</span>`;
}

function projectStatusBadge(status) {
  const s = (status || '').toLowerCase();
  if (s === 'otwarty') return '<span class="badge bg-success">Otwarty</span>';
  if (s === 'w trakcie') return '<span class="badge bg-info text-dark">W trakcie</span>';
  if (s === 'zakończony') return '<span class="badge bg-secondary">Zakończony</span>';
  return `<span class="badge bg-light text-dark">${status}</span>`;
}

function taskStatusBadge(status) {
  const s = (status || '').toLowerCase();
  if (s === 'nowe') return '<span class="badge bg-secondary">Nowe</span>';
  if (s === 'w toku') return '<span class="badge bg-info text-dark">W toku</span>';
  if (s === 'zrobione') return '<span class="badge bg-success">Zrobione</span>';
  if (s === 'zablokowane') return '<span class="badge bg-danger">Zablokowane</span>';
  return `<span class="badge bg-light text-dark">${status}</span>`;
}

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function apiFetch(url, options = {}) {
  const resp = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  let data = null;
  const ct = resp.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    data = await resp.json();
  } else {
    data = await resp.text();
  }

  if (!resp.ok) {
    const message = (data && data.message) ? data.message : `Błąd HTTP: ${resp.status}`;
    throw new Error(message);
  }
  return data;
}

function renderNavUser() {
  const user = getCurrentUser();
  const navUser = $('navUser');
  const navRole = $('navRole');
  if (!navUser || !navRole) return;

  if (user) {
    navUser.textContent = user.name;
    navRole.innerHTML = roleBadge(user.role);
  } else {
    navUser.textContent = 'Gość';
    navRole.innerHTML = '';
  }
}

// ------------------------------
// LOGIN
// ------------------------------
function setupLoginPage() {
  const form = $('loginForm');
  if (!form) return;

  const logoutBtn = $('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  renderNavUser();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = ($('email')?.value || '').trim();

    if (!email) {
      alert('Podaj e-mail.');
      return;
    }

    try {
      const result = await apiFetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      setCurrentUser(result.user);
      alert('Zalogowano pomyślnie.');
      window.location.href = 'index.html';
    } catch (err) {
      alert('Błąd logowania: ' + err.message);
    }
  });

  const demoButtons = document.querySelectorAll('[data-demo-email]');
  demoButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-demo-email');
      try {
        const result = await apiFetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setCurrentUser(result.user);
        window.location.href = 'index.html';
      } catch (err) {
        alert('Błąd logowania: ' + err.message);
      }
    });
  });
}

// ------------------------------
// INDEX (lista projektów + filtry)
// ------------------------------
async function fetchAndRenderProjects() {
  const list = $('projectsList');
  if (!list) return;

  list.innerHTML = '<p class="small-muted">Ładowanie projektów...</p>';

  const params = new URLSearchParams();

  const q = ($('q')?.value || '').trim();
  const category = ($('category')?.value || '').trim();
  const locationType = ($('locationType')?.value || '').trim();
  const status = ($('status')?.value || '').trim();

  if (q) params.append('q', q);
  if (category) params.append('category', category);
  if (locationType) params.append('location_type', locationType);
  if (status) params.append('status', status);

  const url = `${API_BASE_URL}/projects/${params.toString() ? `?${params.toString()}` : ''}`;

  try {
    const projects = await apiFetch(url);

    if (!Array.isArray(projects) || projects.length === 0) {
      list.innerHTML = '<p>Brak projektów spełniających kryteria.</p>';
      return;
    }

    list.innerHTML = '';
    projects.forEach((p) => {
      const orgName = p.organization?.name ? escapeHtml(p.organization.name) : `ID: ${p.org_id}`;
      const card = `
        <div class="col">
          <div class="card shadow-sm h-100">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-start">
                <h5 class="card-title mb-1">${escapeHtml(p.title)}</h5>
                ${projectStatusBadge(p.status)}
              </div>
              <div class="small-muted mb-2">
                Organizacja: <strong>${orgName}</strong>
              </div>
              <div class="mb-2">
                <span class="badge bg-dark">${escapeHtml(p.category)}</span>
                <span class="badge bg-light text-dark">${escapeHtml(p.location_type)}</span>
              </div>
              <p class="card-text">${escapeHtml(p.description).slice(0, 160)}${p.description.length > 160 ? '…' : ''}</p>
              <a class="btn btn-sm btn-primary" href="project_detail.html?id=${p.id}">
                Szczegóły projektu
              </a>
            </div>
          </div>
        </div>
      `;
      list.innerHTML += card;
    });
  } catch (err) {
    list.innerHTML = `<p class="text-danger">Błąd ładowania projektów: ${escapeHtml(err.message)}</p>`;
  }
}

function setupProjectsFilters() {
  const form = $('projectFilterForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    fetchAndRenderProjects();
  });

  fetchAndRenderProjects();
}

function setupIndexPage() {
  if (!$('projectsList')) return;
  const user = requireLogin();
  if (!user) return;

  renderNavUser();

  const logoutBtn = $('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  const createProjectLink = $('createProjectLink');
  if (createProjectLink) {
    createProjectLink.style.display = (user.role === 'organizacja' || user.role === 'koordynator') ? 'inline-block' : 'none';
  }

  setupProjectsFilters();
}

// ------------------------------
// CREATE PROJECT
// ------------------------------
function setupCreateProjectPage() {
  const form = $('createProjectForm');
  if (!form) return;

  const user = requireLogin();
  if (!user) return;

  renderNavUser();

  const logoutBtn = $('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  if (!(user.role === 'organizacja' || user.role === 'koordynator')) {
    $('createProjectContainer').innerHTML = `
      <div class="alert alert-danger">
        Brak uprawnień. Tylko organizacja lub koordynator mogą tworzyć projekty.
      </div>
      <a href="index.html" class="btn btn-sm btn-outline-primary">Powrót</a>
    `;
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
      org_id: user.role === 'organizacja' ? user.id : parseInt(($('orgId')?.value || '').trim(), 10),
      title: ($('title')?.value || '').trim(),
      description: ($('description')?.value || '').trim(),
      category: ($('category')?.value || 'Inne').trim(),
      location_type: ($('locationType')?.value || 'zdalnie').trim(),
    };

    if (!payload.org_id || Number.isNaN(payload.org_id)) {
      alert('Podaj poprawne org_id.');
      return;
    }
    if (!payload.title || !payload.description) {
      alert('Uzupełnij tytuł i opis.');
      return;
    }

    try {
      const created = await apiFetch(`${API_BASE_URL}/projects/`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      alert('Projekt został utworzony.');
      window.location.href = `project_detail.html?id=${created.id}`;
    } catch (err) {
      alert('Błąd: ' + err.message);
    }
  });
}

// ------------------------------
// WorkLogs UI
// ------------------------------
function renderWorklogRow(wl) {
  return `
    <tr>
      <td>${escapeHtml(wl.date)}</td>
      <td>${wl.hours}</td>
      <td>${escapeHtml(wl.note || '')}</td>
      <td class="text-muted">${new Date(wl.created_at).toLocaleString()}</td>
      <td>${wl.volunteer_id}</td>
    </tr>
  `;
}

// ------------------------------
// PROJECT DETAIL (zgłoszenia + taski + worklogi)
// ------------------------------
async function renderProjectDetail() {
  const container = $('projectDetailContainer');
  if (!container) return;

  const user = requireLogin();
  if (!user) return;

  renderNavUser();

  const logoutBtn = $('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  const urlParams = new URLSearchParams(window.location.search);
  const projectId = urlParams.get('id');

  if (!projectId) {
    container.innerHTML = `<div class="alert alert-danger">Brak parametru id w adresie URL.</div>`;
    return;
  }

  container.innerHTML = '<p class="small-muted">Ładowanie szczegółów projektu...</p>';

  try {
    const project = await apiFetch(`${API_BASE_URL}/projects/${projectId}`);

    const orgName = project.organization?.name ? escapeHtml(project.organization.name) : `ID: ${project.org_id}`;
    const isOwnerOrg = (user.role === 'organizacja' && user.id === project.org_id);
    const isCoord = (user.role === 'koordynator');
    const canManage = isOwnerOrg || isCoord;

    let applyHtml = '';
    if (user.role === 'wolontariusz') {
      applyHtml = `
        <div class="card shadow-sm mt-3">
          <div class="card-body">
            <h5 class="card-title">Zgłoś się do projektu</h5>
            <form id="applyForm">
              <div class="mb-2">
                <label class="form-label">Motywacja (opcjonalnie)</label>
                <textarea id="motivation" class="form-control" rows="3" placeholder="Napisz kilka zdań..."></textarea>
              </div>
              <button type="submit" class="btn btn-success btn-sm">Wyślij zgłoszenie</button>
              <small class="d-block mt-2 text-muted">
                Uwaga: w prototypie jedno zgłoszenie na projekt.
              </small>
            </form>
          </div>
        </div>
      `;
    }

    const applications = Array.isArray(project.applications) ? project.applications : [];
    let appsHtml = '';
    if (canManage) {
      if (applications.length === 0) {
        appsHtml = '<p>Brak zgłoszeń.</p>';
      } else {
        appsHtml = `
          <div class="table-responsive">
            <table class="table table-sm align-middle">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Volunteer ID</th>
                  <th>Status</th>
                  <th>Akcje</th>
                </tr>
              </thead>
              <tbody>
                ${applications.map(a => `
                  <tr>
                    <td>${a.id}</td>
                    <td>${a.volunteer_id}</td>
                    <td><span class="badge bg-light text-dark">${escapeHtml(a.status)}</span></td>
                    <td>
                      <button class="btn btn-sm btn-outline-success" data-app-action="zaakceptowana" data-app-id="${a.id}">
                        Zaakceptuj
                      </button>
                      <button class="btn btn-sm btn-outline-danger" data-app-action="odrzucona" data-app-id="${a.id}">
                        Odrzuć
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    } else {
      appsHtml = '<p class="text-muted">Tylko organizacja/koordynator widzi listę zgłoszeń.</p>';
    }

    const tasks = Array.isArray(project.tasks) ? project.tasks : [];
    let tasksHtml = '';
    if (tasks.length === 0) {
      tasksHtml = '<p>Brak zadań w projekcie.</p>';
    } else {
      tasksHtml = `
        <div class="table-responsive">
          <table class="table table-sm align-middle">
            <thead>
              <tr>
                <th>Tytuł</th>
                <th>Status</th>
                <th>Priorytet</th>
                <th>Termin</th>
                <th>Assignee</th>
              </tr>
            </thead>
            <tbody>
              ${tasks.map(t => `
                <tr>
                  <td>${escapeHtml(t.title)}</td>
                  <td>${taskStatusBadge(t.status)}</td>
                  <td>${t.priority}</td>
                  <td>${escapeHtml(t.due_date || '')}</td>
                  <td>${t.assignee ? escapeHtml(t.assignee.name) : (t.assignee_id ? `ID: ${t.assignee_id}` : '-')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    let createTaskHtml = '';
    if (canManage) {
      createTaskHtml = `
        <div class="card shadow-sm mt-3">
          <div class="card-body">
            <h5 class="card-title">Dodaj zadanie</h5>
            <form id="createTaskForm" class="row g-2">
              <div class="col-md-6">
                <label class="form-label">Tytuł</label>
                <input id="taskTitle" class="form-control" required>
              </div>
              <div class="col-md-6">
                <label class="form-label">Assignee ID (opcjonalnie)</label>
                <input id="taskAssigneeId" class="form-control" placeholder="np. 1">
              </div>
              <div class="col-md-12">
                <label class="form-label">Opis (opcjonalnie)</label>
                <textarea id="taskDescription" class="form-control" rows="2"></textarea>
              </div>
              <div class="col-md-4">
                <label class="form-label">Status</label>
                <select id="taskStatus" class="form-select">
                  <option value="nowe" selected>Nowe</option>
                  <option value="w toku">W toku</option>
                  <option value="zrobione">Zrobione</option>
                  <option value="zablokowane">Zablokowane</option>
                </select>
              </div>
              <div class="col-md-4">
                <label class="form-label">Priorytet (1-5)</label>
                <input id="taskPriority" type="number" min="1" max="5" value="3" class="form-control">
              </div>
              <div class="col-md-4">
                <label class="form-label">Termin (YYYY-MM-DD)</label>
                <input id="taskDueDate" class="form-control" placeholder="2025-11-10">
              </div>
              <div class="col-12 mt-2">
                <button class="btn btn-sm btn-success" type="submit">Utwórz zadanie</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="card shadow-sm">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <h3 class="mb-1">${escapeHtml(project.title)}</h3>
              <div class="small-muted">
                Organizacja: <strong>${orgName}</strong>
              </div>
              <div class="mt-2">
                <span class="badge bg-dark">${escapeHtml(project.category)}</span>
                <span class="badge bg-light text-dark">${escapeHtml(project.location_type)}</span>
                ${projectStatusBadge(project.status)}
              </div>
            </div>
            <div>${roleBadge(user.role)}</div>
          </div>
          <hr>
          <p>${escapeHtml(project.description)}</p>
          <div class="mt-3">
            <a href="index.html">&larr; Powrót do listy projektów</a>
          </div>
        </div>
      </div>

      ${applyHtml}

      <div class="card shadow-sm mt-3">
        <div class="card-body">
          <h5 class="card-title">Zgłoszenia</h5>
          ${appsHtml}
        </div>
      </div>

      <div class="card shadow-sm mt-3">
        <div class="card-body">
          <h5 class="card-title">Zadania</h5>
          ${tasksHtml}
        </div>
      </div>

      ${createTaskHtml}

      <div id="worklogSection"></div>
    `;

    const applyForm = $('applyForm');
    if (applyForm) {
      applyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const motivation = ($('motivation')?.value || '').trim();
        try {
          await apiFetch(`${API_BASE_URL}/projects/${projectId}/apply`, {
            method: 'POST',
            body: JSON.stringify({
              volunteer_id: user.id,
              motivation,
            }),
          });
          alert('Zgłoszenie zostało wysłane.');
          window.location.reload();
        } catch (err) {
          alert('Błąd: ' + err.message);
        }
      });
    }

    document.querySelectorAll('[data-app-id][data-app-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const appId = btn.getAttribute('data-app-id');
        const newStatus = btn.getAttribute('data-app-action');
        try {
          await apiFetch(`${API_BASE_URL}/projects/applications/${appId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ actor_id: user.id, status: newStatus }),
          });
          alert('Status zgłoszenia został zaktualizowany.');
          window.location.reload();
        } catch (err) {
          alert('Błąd: ' + err.message);
        }
      });
    });

    const createTaskForm = $('createTaskForm');
    if (createTaskForm) {
      createTaskForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const assigneeRaw = ($('taskAssigneeId')?.value || '').trim();
        const assigneeId = assigneeRaw ? parseInt(assigneeRaw, 10) : null;

        const payload = {
          actor_id: user.id,
          project_id: parseInt(projectId, 10),
          title: ($('taskTitle')?.value || '').trim(),
          description: ($('taskDescription')?.value || '').trim(),
          priority: parseInt(($('taskPriority')?.value || '3'), 10),
          due_date: ($('taskDueDate')?.value || '').trim(),
          assignee_id: assigneeId
        };

        if (!payload.title) {
          alert('Podaj tytuł zadania.');
          return;
        }

        try {
          await apiFetch(`${API_BASE_URL}/tasks/`, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          alert('Zadanie zostało utworzone.');
          window.location.reload();
        } catch (err) {
          alert('Błąd: ' + err.message);
        }
      });
    }

    // WorkLog section
    const worklogSection = $('worklogSection');
    if (worklogSection) {
      try {
        const wlData = await apiFetch(`${API_BASE_URL}/worklogs/project/${projectId}`);
        const totalHours = wlData.total_hours ?? 0;
        const logs = Array.isArray(wlData.worklogs) ? wlData.worklogs : [];

        const canAddSelf = user.role === 'wolontariusz';
        const canAddForOthers = canManage;

        let addFormHtml = '';
        if (canAddSelf || canAddForOthers) {
          addFormHtml = `
            <form id="worklogForm" class="row g-2 mt-2">
              ${canAddForOthers ? `
                <div class="col-md-3">
                  <label class="form-label">Volunteer ID</label>
                  <input id="wlVolunteerId" class="form-control" placeholder="np. 1" value="${canAddSelf ? user.id : ''}">
                </div>
              ` : `<input type="hidden" id="wlVolunteerId" value="${user.id}">`}

              <div class="col-md-3">
                <label class="form-label">Data (YYYY-MM-DD)</label>
                <input id="wlDate" class="form-control" placeholder="2025-11-10" required>
              </div>

              <div class="col-md-2">
                <label class="form-label">Godziny</label>
                <input id="wlHours" type="number" step="0.5" min="0.5" max="24" class="form-control" required>
              </div>

              <div class="col-md-4">
                <label class="form-label">Notatka</label>
                <input id="wlNote" class="form-control" placeholder="np. Prace nad UI">
              </div>

              <div class="col-12">
                <button class="btn btn-sm btn-success" type="submit">Dodaj wpis</button>
              </div>
            </form>
          `;
        }

        const tableHtml = logs.length === 0 ? `
          <p>Brak wpisów godzinowych dla tego projektu.</p>
        ` : `
          <div class="table-responsive mt-2">
            <table class="table table-sm align-middle">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Godziny</th>
                  <th>Notatka</th>
                  <th>Dodano</th>
                  <th>Volunteer ID</th>
                </tr>
              </thead>
              <tbody>
                ${logs.map(renderWorklogRow).join('')}
              </tbody>
            </table>
          </div>
        `;

        worklogSection.innerHTML = `
          <div class="card shadow-sm mt-3">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center">
                <h5 class="card-title mb-0">Rejestr godzin (WorkLog)</h5>
                <span class="badge bg-dark">Suma: ${totalHours} h</span>
              </div>
              ${addFormHtml}
              <hr>
              ${tableHtml}
            </div>
          </div>
        `;

        const wlForm = $('worklogForm');
        if (wlForm) {
          wlForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const volunteerIdRaw = ($('wlVolunteerId')?.value || '').trim();
            const date = ($('wlDate')?.value || '').trim();
            const hoursRaw = ($('wlHours')?.value || '').trim();
            const note = ($('wlNote')?.value || '').trim();

            const payload = {
              actor_id: user.id,
              project_id: parseInt(projectId, 10),
              volunteer_id: parseInt(volunteerIdRaw, 10),
              date,
              hours: parseFloat(hoursRaw),
              note
            };

            if (!payload.volunteer_id || Number.isNaN(payload.volunteer_id)) {
              alert('Podaj poprawny Volunteer ID.');
              return;
            }

            try {
              await apiFetch(`${API_BASE_URL}/worklogs/`, {
                method: 'POST',
                body: JSON.stringify(payload),
              });
              alert('Wpis godzinowy został dodany.');
              window.location.reload();
            } catch (err) {
              alert('Błąd: ' + err.message);
            }
          });
        }

      } catch (err) {
        worklogSection.innerHTML = `
          <div class="alert alert-danger mt-3">
            Błąd ładowania WorkLog: ${escapeHtml(err.message)}
          </div>
        `;
      }
    }

  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">Błąd: ${escapeHtml(err.message)}</div>`;
  }
}

// ------------------------------
// DASHBOARD
// ------------------------------
async function renderDashboard() {
  const container = $('dashboardContainer');
  if (!container) return;

  const user = requireLogin();
  if (!user) return;

  renderNavUser();

  const logoutBtn = $('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  container.innerHTML = '<p class="small-muted">Ładowanie danych...</p>';

  try {
    const data = await apiFetch(`${API_BASE_URL}/analytics/summary`);

    const usersByRole = (data.users_by_role || []).map(x =>
      `<li class="list-group-item d-flex justify-content-between align-items-center">
        ${escapeHtml(x.role)}
        <span class="badge bg-primary rounded-pill">${x.count}</span>
      </li>`
    ).join('');

    const projectsByStatus = (data.projects_by_status || []).map(x =>
      `<li class="list-group-item d-flex justify-content-between align-items-center">
        ${escapeHtml(x.status)}
        <span class="badge bg-success rounded-pill">${x.count}</span>
      </li>`
    ).join('');

    const topProjects = (data.top_projects_by_hours || []).map(x =>
      `<li class="list-group-item d-flex justify-content-between align-items-center">
        <span>${escapeHtml(x.project_title)} <span class="text-muted">(ID: ${x.project_id})</span></span>
        <span class="badge bg-dark rounded-pill">${x.hours} h</span>
      </li>`
    ).join('');

    const topVolunteers = (data.top_volunteers_by_hours || []).map(x =>
      `<li class="list-group-item d-flex justify-content-between align-items-center">
        <span>${escapeHtml(x.volunteer_name)} <span class="text-muted">(ID: ${x.volunteer_id})</span></span>
        <span class="badge bg-dark rounded-pill">${x.hours} h</span>
      </li>`
    ).join('');

    container.innerHTML = `
      <div class="row g-3">
        <div class="col-md-6">
          <div class="card shadow-sm">
            <div class="card-body">
              <h5 class="card-title">Podsumowanie</h5>
              <p><strong>Użytkownicy:</strong> ${data.total_users}</p>
              <p><strong>Projekty:</strong> ${data.total_projects}</p>
              <p><strong>Zgłoszenia:</strong> ${data.total_applications}</p>
              <p><strong>Zadania:</strong> ${data.total_tasks}</p>
              <p><strong>Łączna liczba godzin:</strong> ${data.total_hours ?? 0} h</p>
            </div>
          </div>
        </div>

        <div class="col-md-6">
          <div class="card shadow-sm">
            <div class="card-body">
              <h5 class="card-title">Użytkownicy wg roli</h5>
              <ul class="list-group">
                ${usersByRole || '<li class="list-group-item">Brak danych</li>'}
              </ul>
            </div>
          </div>
        </div>

        <div class="col-md-6">
          <div class="card shadow-sm">
            <div class="card-body">
              <h5 class="card-title">Top projekty wg godzin</h5>
              <ul class="list-group">
                ${topProjects || '<li class="list-group-item">Brak danych</li>'}
              </ul>
            </div>
          </div>
        </div>

        <div class="col-md-6">
          <div class="card shadow-sm">
            <div class="card-body">
              <h5 class="card-title">Top wolontariusze wg godzin</h5>
              <ul class="list-group">
                ${topVolunteers || '<li class="list-group-item">Brak danych</li>'}
              </ul>
            </div>
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">Błąd: ${escapeHtml(err.message)}</div>`;
  }
}

// ------------------------------
// PANEL (Mój panel) — уведомления + мои данные
// ------------------------------
async function renderPanel() {
  const container = $('panelContainer');
  if (!container) return;

  const user = requireLogin();
  if (!user) return;

  renderNavUser();

  container.innerHTML = '<p class="small-muted">Ładowanie panelu...</p>';

  try {
    const overview = await apiFetch(`${API_BASE_URL}/users/${user.id}/overview`);
    const notifs = await apiFetch(`${API_BASE_URL}/notifications/user/${user.id}?only_unread=false`);

    const unreadCount = notifs.filter(n => !n.is_read).length;

    const notifHtml = notifs.length === 0
      ? '<p>Brak powiadomień.</p>'
      : `
        <div class="table-responsive">
          <table class="table table-sm align-middle">
            <thead>
              <tr>
                <th>Status</th>
                <th>Tytuł</th>
                <th>Treść</th>
                <th>Data</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${notifs.map(n => `
                <tr>
                  <td>${n.is_read ? '<span class="badge bg-secondary">Przeczytane</span>' : '<span class="badge bg-success">Nowe</span>'}</td>
                  <td>${escapeHtml(n.title)}</td>
                  <td>${escapeHtml(n.message)}</td>
                  <td class="text-muted">${new Date(n.created_at).toLocaleString()}</td>
                  <td>
                    ${n.is_read ? '' : `<button class="btn btn-sm btn-outline-primary" data-mark-read="${n.id}">Oznacz</button>`}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

    // секция данных по ролям
    let roleSection = '';

    if (user.role === 'wolontariusz') {
      const apps = overview.my_applications || [];
      const tasks = overview.my_tasks || [];
      const hours = overview.my_total_hours ?? 0;

      roleSection = `
        <div class="row g-3 mt-1">
          <div class="col-md-6">
            <div class="card shadow-sm">
              <div class="card-body">
                <h5 class="card-title">Moje zgłoszenia</h5>
                ${apps.length === 0 ? '<p>Brak zgłoszeń.</p>' : `
                  <ul class="list-group">
                    ${apps.map(a => `
                      <li class="list-group-item d-flex justify-content-between align-items-center">
                        <span>Projekt ID: ${a.project_id}</span>
                        <span class="badge bg-light text-dark">${escapeHtml(a.status)}</span>
                      </li>
                    `).join('')}
                  </ul>
                `}
              </div>
            </div>
          </div>

          <div class="col-md-6">
            <div class="card shadow-sm">
              <div class="card-body">
                <h5 class="card-title">Moje zadania</h5>
                ${tasks.length === 0 ? '<p>Brak przypisanych zadań.</p>' : `
                  <ul class="list-group">
                    ${tasks.map(t => `
                      <li class="list-group-item d-flex justify-content-between align-items-center">
                        <span>${escapeHtml(t.title)} <span class="text-muted">(Projekt ID: ${t.project_id})</span></span>
                        ${taskStatusBadge(t.status)}
                      </li>
                    `).join('')}
                  </ul>
                `}
              </div>
            </div>
          </div>

          <div class="col-md-12">
            <div class="card shadow-sm">
              <div class="card-body">
                <h5 class="card-title">Moje godziny</h5>
                <p><strong>Łącznie:</strong> ${hours} h</p>
                <a class="btn btn-sm btn-outline-primary" href="index.html">Przejdź do projektów</a>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (user.role === 'organizacja') {
      const projects = overview.my_projects || [];
      const incoming = overview.incoming_applications || [];

      roleSection = `
        <div class="row g-3 mt-1">
          <div class="col-md-6">
            <div class="card shadow-sm">
              <div class="card-body">
                <h5 class="card-title">Moje projekty</h5>
                ${projects.length === 0 ? '<p>Brak projektów.</p>' : `
                  <ul class="list-group">
                    ${projects.map(p => `
                      <li class="list-group-item d-flex justify-content-between align-items-center">
                        <a href="project_detail.html?id=${p.id}">${escapeHtml(p.title)}</a>
                        ${projectStatusBadge(p.status)}
                      </li>
                    `).join('')}
                  </ul>
                `}
              </div>
            </div>
          </div>

          <div class="col-md-6">
            <div class="card shadow-sm">
              <div class="card-body">
                <h5 class="card-title">Zgłoszenia do moich projektów</h5>
                ${incoming.length === 0 ? '<p>Brak zgłoszeń.</p>' : `
                  <ul class="list-group">
                    ${incoming.map(a => `
                      <li class="list-group-item d-flex justify-content-between align-items-center">
                        <span>Projekt ID: ${a.project_id}, Wolontariusz ID: ${a.volunteer_id}</span>
                        <span class="badge bg-light text-dark">${escapeHtml(a.status)}</span>
                      </li>
                    `).join('')}
                  </ul>
                `}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (user.role === 'koordynator') {
      roleSection = `
        <div class="alert alert-info mt-3">
          Jako koordynator możesz zarządzać projektami i zgłoszeniami. W tym prototypie główne akcje wykonujesz w widoku projektu.
        </div>
      `;
    }

    container.innerHTML = `
      <div class="card shadow-sm">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <h4 class="mb-1">${escapeHtml(user.name)}</h4>
              <div class="text-muted">${escapeHtml(user.email)}</div>
              <div class="mt-2">${roleBadge(user.role)}</div>
            </div>
            <div class="text-end">
              <div class="badge bg-dark">Nowe powiadomienia: ${unreadCount}</div>
              <div class="mt-2">
                <button id="markAllReadBtn" class="btn btn-sm btn-outline-primary">Oznacz wszystkie jako przeczytane</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card shadow-sm mt-3">
        <div class="card-body">
          <h5 class="card-title">Powiadomienia</h5>
          ${notifHtml}
        </div>
      </div>

      ${roleSection}
    `;

    // mark single
    document.querySelectorAll('[data-mark-read]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-mark-read');
        try {
          await apiFetch(`${API_BASE_URL}/notifications/${id}/read`, { method: 'PATCH' });
          window.location.reload();
        } catch (err) {
          alert('Błąd: ' + err.message);
        }
      });
    });

    // mark all
    const markAllBtn = $('markAllReadBtn');
    if (markAllBtn) {
      markAllBtn.addEventListener('click', async () => {
        try {
          await apiFetch(`${API_BASE_URL}/notifications/user/${user.id}/read_all`, { method: 'PATCH' });
          window.location.reload();
        } catch (err) {
          alert('Błąd: ' + err.message);
        }
      });
    }

  } catch (err) {
    container.innerHTML = `<div class="alert alert-danger">Błąd: ${escapeHtml(err.message)}</div>`;
  }
}

// ------------------------------
// Entry point
// ------------------------------
document.addEventListener('DOMContentLoaded', () => {
  const logoutBtn = $('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  renderNavUser();

  setupLoginPage();
  setupIndexPage();
  setupCreateProjectPage();
  renderProjectDetail();
  renderDashboard();
  renderPanel();
});
