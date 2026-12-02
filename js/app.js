const STORAGE_KEY = "vm_cuentas_v1";

const ROLE_LABELS = {
  voluntario: "Voluntario",
  coordinadora: "Personal autorizado (Coordinadora)"
};

const ROLE_ROUTES = {
  admin: "pages/admin/inicio.html",
  coordinadora: "pages/coordinadora/inicio.html",
  voluntario: "pages/voluntario/catalogo.html"
};

const DEFAULT_ACCOUNTS = [
  {
    id: "VOL-001",
    nombre: "JUAN P.",
    rol: "voluntario",
    telefono: "912345678",
    correo: "juan@gmail.com",
    ubicacion: "SJL - Sector 3",
    fecha: "01/11/26",
    estado: "PENDIENTE"
  },
  {
    id: "COR-002",
    nombre: "ELENA M.",
    rol: "coordinadora",
    telefono: "999112233",
    correo: "elena@asilosjl.org",
    ubicacion: "Asilo San Vicente - SJL",
    fecha: "01/11/26",
    estado: "PENDIENTE"
  },
  {
    id: "VOL-003",
    nombre: "ANA G.",
    rol: "voluntario",
    telefono: "987654321",
    correo: "ana@gmail.com",
    ubicacion: "SJL - Las Flores",
    fecha: "01/11/26",
    estado: "PENDIENTE"
  }
];

function getAccounts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    // Fallback si el navegador restringe localStorage
  }
  saveAccounts(DEFAULT_ACCOUNTS);
  return [...DEFAULT_ACCOUNTS];
}

function saveAccounts(accounts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  } catch (e) {
    // Ignorar error de almacenamiento en entornos restringidos
  }
}

function setFieldState(input, isValid, message) {
  if (!input) return isValid;
  input.classList.toggle("is-invalid", !isValid);
  input.classList.toggle("is-valid", isValid);
  if (message) {
    const feedback = input.parentElement?.querySelector(".invalid-feedback");
    if (feedback) feedback.textContent = message;
  }
  return isValid;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// --- Lógica de Login y Registro (index.html) ---
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

if (loginForm) {
  const loginCorreo = document.getElementById("login-correo");
  const loginClave = document.getElementById("login-clave");
  const loginRol = document.getElementById("login-rol");
  const loginAlert = document.getElementById("login-alert");

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    loginAlert.hidden = true;

    const emailVal = loginCorreo.value.trim().toLowerCase();
    const emailOk = setFieldState(loginCorreo, /^\S+@\S+\.\S+$/.test(emailVal));
    const passOk = setFieldState(loginClave, loginClave.value.trim().length >= 6);
    if (!emailOk || !passOk) return;

    const account = getAccounts().find((acc) => acc.correo.toLowerCase() === emailVal);
    if (account && account.estado !== "HABILITADO") {
      loginAlert.textContent =
        account.estado === "RECHAZADO"
          ? "Tu solicitud de cuenta fue rechazada por el Administrador."
          : "Tu cuenta está PENDIENTE de habilitación por un Administrador.";
      loginAlert.hidden = false;
      return;
    }

    const targetRole = account ? account.rol : loginRol.value;
    window.location.href = ROLE_ROUTES[targetRole] || ROLE_ROUTES.coordinadora;
  });
}

if (registerForm) {
  const nombreInput = document.getElementById("nombre");
  const apellidoInput = document.getElementById("apellido");
  const correoInput = document.getElementById("correo");
  const telefonoInput = document.getElementById("telefono");
  const rolInput = document.getElementById("rol-registro");
  const ubicacionInput = document.getElementById("ubicacion");
  const claveInput = document.getElementById("registro-clave");
  const registerAlert = document.getElementById("register-alert");
  const modalEl = document.getElementById("registroModal");
  const modalBody = document.getElementById("registro-modal-body");
  const confirmBtn = document.getElementById("confirmar-registro-btn");

  let pendingAccount = null;

  registerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    registerAlert.hidden = true;

    const nameRegex = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]{2,}$/;
    const phoneRegex = /^(?:\+?51\s?)?9\d{8}$/;
    const emailVal = correoInput.value.trim().toLowerCase();
    const alreadyExists = getAccounts().some((acc) => acc.correo.toLowerCase() === emailVal);

    const validChecks = [
      setFieldState(nombreInput, nameRegex.test(nombreInput.value.trim())),
      setFieldState(apellidoInput, nameRegex.test(apellidoInput.value.trim())),
      setFieldState(
        correoInput,
        /^\S+@\S+\.\S+$/.test(emailVal) && !alreadyExists,
        alreadyExists
          ? "Este correo ya tiene una solicitud registrada."
          : "Ingresa un correo electrónico válido (ej. nombre@dominio.com)."
      ),
      setFieldState(telefonoInput, phoneRegex.test(telefonoInput.value.trim())),
      setFieldState(rolInput, Boolean(rolInput.value)),
      setFieldState(ubicacionInput, ubicacionInput.value.trim().length >= 4),
      setFieldState(claveInput, claveInput.value.trim().length >= 6)
    ];

    if (validChecks.includes(false)) return;

    const now = new Date();
    const fecha = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${String(now.getFullYear()).slice(-2)}`;
    const prefix = rolInput.value === "coordinadora" ? "COR" : "VOL";
    const nextNum = String(getAccounts().length + 1).padStart(3, "0");

    pendingAccount = {
      id: `${prefix}-${nextNum}`,
      nombre: `${nombreInput.value.trim()} ${apellidoInput.value.trim()}`.toUpperCase(),
      rol: rolInput.value,
      telefono: telefonoInput.value.trim(),
      correo: emailVal,
      ubicacion: ubicacionInput.value.trim(),
      fecha,
      estado: "PENDIENTE"
    };

    modalBody.innerHTML =
      `¿Deseas enviar la solicitud para <strong>${escapeHtml(pendingAccount.nombre)}</strong> ` +
      `con el rol de <strong>${escapeHtml(ROLE_LABELS[pendingAccount.rol])}</strong>?<br>` +
      `<small class="text-muted">Contacto: ${escapeHtml(pendingAccount.telefono)} · ${escapeHtml(pendingAccount.correo)}<br>` +
      `Estado inicial: <strong>PENDIENTE</strong> de habilitación por el Administrador.</small>`;

    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  });

  if (confirmBtn) {
    confirmBtn.addEventListener("click", () => {
      if (!pendingAccount) return;
      const accounts = getAccounts();
      accounts.push(pendingAccount);
      saveAccounts(accounts);

      registerAlert.textContent = `Registro ${pendingAccount.id} enviado (${ROLE_LABELS[pendingAccount.rol]}). Queda pendiente de habilitación por el Administrador.`;
      registerAlert.hidden = false;
      pendingAccount = null;

      registerForm.reset();
      registerForm.querySelectorAll(".is-valid, .is-invalid").forEach((el) => {
        el.classList.remove("is-valid", "is-invalid");
      });
    });
  }
}

// --- Lógica de Verificación y Habilitación (pages/admin/verificacion.html) ---
const verifyTbody = document.getElementById("verificacion-tbody");

if (verifyTbody) {
  const filtroRol = document.getElementById("filtro-rol");
  const filtroEstado = document.getElementById("filtro-estado");
  const cuentasCount = document.getElementById("cuentas-count");
  const habilitarBody = document.getElementById("habilitar-modal-body");
  const rechazarBody = document.getElementById("rechazar-modal-body");
  const confirmarHabilitar = document.getElementById("confirmar-habilitar-btn");
  const confirmarRechazar = document.getElementById("confirmar-rechazar-btn");

  let selectedId = null;

  function statusClass(estado) {
    if (estado === "HABILITADO") return "completed";
    if (estado === "RECHAZADO") return "incomplete";
    return "pending";
  }

  function renderAccounts() {
    const rolVal = filtroRol ? filtroRol.value : "todos";
    const estadoVal = filtroEstado ? filtroEstado.value : "todos";
    const filtered = getAccounts().filter((acc) => {
      const okRol = rolVal === "todos" || acc.rol === rolVal;
      const okEstado = estadoVal === "todos" || acc.estado === estadoVal;
      return okRol && okEstado;
    });

    if (cuentasCount) {
      cuentasCount.textContent = `${filtered.length} cuenta${filtered.length === 1 ? "" : "s"}`;
    }

    if (filtered.length === 0) {
      verifyTbody.innerHTML =
        '<tr><td colspan="8" class="text-center text-muted py-4">No hay cuentas que coincidan con el filtro seleccionado.</td></tr>';
      return;
    }

    verifyTbody.innerHTML = filtered
      .map(
        (acc) => `
        <tr>
          <td><strong>${escapeHtml(acc.id)}</strong></td>
          <td>${escapeHtml(acc.nombre)}</td>
          <td>${escapeHtml(ROLE_LABELS[acc.rol] || acc.rol)}</td>
          <td>${escapeHtml(acc.telefono)}<br><small class="text-muted">${escapeHtml(acc.correo)}</small></td>
          <td>${escapeHtml(acc.ubicacion)}</td>
          <td>${escapeHtml(acc.fecha)}</td>
          <td><span class="status ${statusClass(acc.estado)}">${escapeHtml(acc.estado)}</span></td>
          <td>
            <div class="table-actions">
              <button class="button primary btn-sm" type="button" data-action="habilitar" data-id="${escapeHtml(acc.id)}" data-bs-toggle="modal" data-bs-target="#habilitarModal">Habilitar</button>
              <button class="button danger btn-sm" type="button" data-action="rechazar" data-id="${escapeHtml(acc.id)}" data-bs-toggle="modal" data-bs-target="#rechazarModal">Rechazar</button>
            </div>
          </td>
        </tr>`
      )
      .join("");
  }

  verifyTbody.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-id]");
    if (!btn) return;
    selectedId = btn.getAttribute("data-id");
    const acc = getAccounts().find((item) => item.id === selectedId);
    if (!acc) return;

    const label = `${acc.nombre} (${ROLE_LABELS[acc.rol] || acc.rol})`;
    if (btn.getAttribute("data-action") === "habilitar" && habilitarBody) {
      habilitarBody.innerHTML = `¿Confirmas que deseas habilitar la cuenta de <strong>${escapeHtml(label)}</strong>?`;
    } else if (rechazarBody) {
      rechazarBody.innerHTML = `¿Estás seguro de que deseas rechazar la solicitud de <strong>${escapeHtml(label)}</strong>?`;
    }
  });

  function updateAccountStatus(nuevoEstado) {
    if (!selectedId) return;
    const accounts = getAccounts().map((acc) =>
      acc.id === selectedId ? { ...acc, estado: nuevoEstado } : acc
    );
    saveAccounts(accounts);
    selectedId = null;
    renderAccounts();
  }

  confirmarHabilitar?.addEventListener("click", () => updateAccountStatus("HABILITADO"));
  confirmarRechazar?.addEventListener("click", () => updateAccountStatus("RECHAZADO"));
  filtroRol?.addEventListener("change", renderAccounts);
  filtroEstado?.addEventListener("change", renderAccounts);

  renderAccounts();
}
