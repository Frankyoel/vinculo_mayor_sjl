(function () {
  const VM = window.VMData;
  if (!VM) return;
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const param = (name) => new URLSearchParams(location.search).get(name);
  const modal = (id) => bootstrap.Modal.getOrCreateInstance($(id));
  const cat = (key) => VM.CATEGORY_INFO[key] || { label: key, icon: "•", requiresPhoto: true };
  const ROUTES = { admin: "pages/admin/inicio.html", coordinadora: "pages/coordinadora/inicio.html", voluntario: "pages/voluntario/catalogo.html" };
  const STATUS_CLASS = { Pendiente: "pending", PENDIENTE: "pending", Aceptada: "accepted", "En curso": "in-progress", Completada: "completed", HABILITADO: "completed", Atendido: "completed", Cancelada: "cancelled", RECHAZADO: "incomplete", SUSPENDIDO: "incomplete" };
  const badge = (estado) => `<span class="status ${STATUS_CLASS[estado] || "review"}">${esc(estado)}</span>`;
  const NAME_RE = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s.]{2,}$/, PHONE_RE = /^(?:\+?51\s?)?9\d{8}$/, EMAIL_RE = /^\S+@\S+\.\S+$/;

  // Marca un campo como válido/inválido (conserva lo ya escrito)
  function check(input, ok, msg) {
    if (!input) return ok;
    input.classList.toggle("is-invalid", !ok);
    input.classList.toggle("is-valid", ok);
    const fb = input.parentElement?.querySelector(".invalid-feedback");
    if (msg && fb) fb.textContent = msg;
    return ok;
  }
  const allOk = (checks) => !checks.includes(false);
  const long = (input, min) => check(input, input.value.trim().length >= min);
  const clearForm = (form) => { form.reset(); form.querySelectorAll(".is-valid,.is-invalid").forEach((e) => e.classList.remove("is-valid", "is-invalid")); };
  function alertBox(el, text, type) { if (el) { el.className = `alert alert-${type || "warning"} py-2 px-3 small`; el.textContent = text; el.hidden = !text; } }
  const bind = (id, event, fn) => $(id)?.addEventListener(event, fn);
  const listen = (render) => { render(); addEventListener("storage", render); };

  const pageRole = ["admin", "coordinadora", "voluntario"].find((r) => location.pathname.includes(`/pages/${r}/`));
  const me = pageRole ? VM.getSession(pageRole) : null;
  if (me) { if ($("session-user-badge")) $("session-user-badge").textContent = me.nombre[0]; if ($("session-user-name")) $("session-user-name").textContent = me.nombre; }
  bind("confirmar-logout-btn", "click", VM.clearSession);

  // Ajustes de accesibilidad (tamaño de letra y alto contraste persistentes)
  const A11Y_KEY = "vm_a11y_v1";
  let a11y = { size: 100, contrast: false };
  try { a11y = { ...a11y, ...JSON.parse(localStorage.getItem(A11Y_KEY) || "{}") }; } catch (e) { /* ignorar */ }
  function applyA11y() {
    document.documentElement.style.fontSize = `${a11y.size}%`;
    document.documentElement.classList.toggle("high-contrast", Boolean(a11y.contrast));
    document.querySelectorAll('[data-a11y="contrast"]').forEach((b) => b.setAttribute("aria-pressed", String(Boolean(a11y.contrast))));
    document.querySelectorAll(".a11y-size-label").forEach((el) => (el.textContent = `${a11y.size}%`));
    try { localStorage.setItem(A11Y_KEY, JSON.stringify(a11y)); } catch (e) { /* ignorar */ }
  }
  document.addEventListener("click", (e) => {
    const action = e.target.closest("[data-a11y]")?.dataset.a11y;
    if (!action) return;
    if (action === "inc") a11y.size = Math.min(150, a11y.size + 10);
    else if (action === "dec") a11y.size = Math.max(85, a11y.size - 10);
    else if (action === "reset") a11y.size = 100;
    else if (action === "contrast") a11y.contrast = !a11y.contrast;
    applyA11y();
  });
  applyA11y();

  // Formulario con modal de confirmación: valida, muestra resumen y guarda al confirmar
  function confirmForm({ form, modalId, bodyId, confirmId, alertId, validate, summary, save, onSaved }) {
    let pending = null;
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      alertBox($(alertId), "");
      pending = validate();
      if (!pending) return;
      if (bodyId) $(bodyId).innerHTML = summary(pending);
      modal(modalId).show();
    });
    bind(confirmId, "click", () => {
      if (!pending) return;
      const res = save(pending);
      if (!res.ok) return alertBox($(alertId), res.error, "danger");
      alertBox($(alertId), res.message, "success");
      pending = null;
      clearForm(form);
      onSaved?.(res);
    });
  }

  // 1. Acceso y registro (index.html)
  if ($("login-form")) {
    $("login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      alertBox($("login-alert"), "");
      const email = $("login-correo").value.trim().toLowerCase();
      if (!allOk([check($("login-correo"), EMAIL_RE.test(email)), check($("login-clave"), $("login-clave").value.trim().length >= 6)])) return;
      const account = VM.getAccounts().find((a) => a.correo.toLowerCase() === email);
      if (account && account.estado !== "HABILITADO") {
        const msgs = { RECHAZADO: "Tu solicitud de cuenta fue rechazada por el Administrador.", SUSPENDIDO: `Tu cuenta está suspendida preventivamente. ${account.motivoEstado}` };
        return alertBox($("login-alert"), msgs[account.estado] || "Tu cuenta está PENDIENTE de habilitación por un Administrador.");
      }
      const role = account ? account.rol : $("login-rol").value;
      const user = account || VM.getAccounts().find((a) => a.rol === role && a.estado === "HABILITADO");
      if (user) VM.setSession(user);
      location.href = ROUTES[role];
    });
  }
  if ($("register-form")) {
    const f = (id) => $(id);
    confirmForm({
      form: $("register-form"), modalId: "registroModal", bodyId: "registro-modal-body", confirmId: "confirmar-registro-btn", alertId: "register-alert",
      validate: () => {
        const email = f("correo").value.trim().toLowerCase();
        const exists = VM.getAccounts().some((a) => a.correo.toLowerCase() === email);
        const ok = allOk([
          check(f("nombre"), NAME_RE.test(f("nombre").value.trim())), check(f("apellido"), NAME_RE.test(f("apellido").value.trim())),
          check(f("correo"), EMAIL_RE.test(email) && !exists, exists ? "Este correo ya tiene una solicitud registrada." : "Ingresa un correo electrónico válido."),
          check(f("telefono"), PHONE_RE.test(f("telefono").value.trim())), check(f("rol-registro"), Boolean(f("rol-registro").value)),
          long(f("ubicacion"), 4), long(f("registro-clave"), 6)
        ]);
        return ok && { nombre: `${f("nombre").value.trim()} ${f("apellido").value.trim()}`, correo: email, telefono: f("telefono").value.trim(), rol: f("rol-registro").value, ubicacion: f("ubicacion").value.trim() };
      },
      summary: (d) => `¿Confirmas el registro de <strong>${esc(d.nombre.toUpperCase())}</strong> como <strong>${esc(VM.ROLE_LABELS[d.rol])}</strong>?<br><small class="helper">Contacto: ${esc(d.telefono)} · ${esc(d.correo)}. La cuenta quedará PENDIENTE hasta que el Administrador la habilite.</small>`,
      save: (d) => { const r = VM.registerAccount(d); return r.ok ? { ok: true, message: `Solicitud ${r.account.id} registrada. Queda pendiente de habilitación por el Administrador.` } : r; }
    });
  }

  // 2. Registrar residente
  if ($("resident-form")) {
    const renderResidents = () => { $("residentes-registrados-tbody").innerHTML = VM.getResidents().map((r) => `<tr><td><strong>${esc(r.id)}</strong></td><td>${esc(r.nombre)}</td><td>${esc(r.dni)}</td><td>${esc(r.telefono)}</td><td>${esc(r.direccion)}</td><td>${esc(r.necesidades)}</td></tr>`).join(""); };
    confirmForm({
      form: $("resident-form"), modalId: "guardarResidenteModal", bodyId: "residente-modal-body", confirmId: "confirmar-residente-btn", alertId: "resident-alert",
      validate: () => {
        const dni = $("dni").value.trim();
        const exists = VM.getResidents().some((r) => r.dni === dni);
        const ok = allOk([
          check($("nombre"), /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s.]{3,}$/.test($("nombre").value.trim())),
          check($("dni"), /^\d{8}$/.test(dni) && !exists, exists ? "Ya existe un residente con ese DNI." : "Ingresa un DNI válido de 8 dígitos."),
          check($("telefono"), PHONE_RE.test($("telefono").value.trim())), long($("direccion"), 4), long($("necesidades"), 5)
        ]);
        return ok && { nombre: $("nombre").value, dni, telefono: $("telefono").value, direccion: $("direccion").value, necesidades: $("necesidades").value };
      },
      summary: (d) => `¿Confirmas el registro de <strong>${esc(d.nombre.trim())}</strong> (DNI ${esc(d.dni)}) en ${esc(VM.CENTER_NAME)}?`,
      save: (d) => { const r = VM.addResident(d, me); return r.ok ? { ok: true, message: `Residente ${r.resident.nombre} (${r.resident.id}) registrado correctamente.` } : r; },
      onSaved: renderResidents
    });
    renderResidents();
  }

  // 3. Crear solicitud
  if ($("request-form")) {
    $("residente").innerHTML += VM.getResidents().map((r) => `<option value="${esc(r.id)}">${esc(r.nombre)} (${esc(r.id)})</option>`).join("");
    confirmForm({
      form: $("request-form"), modalId: "enviarSolicitudModal", bodyId: "solicitud-modal-body", confirmId: "confirmar-solicitud-btn", alertId: "request-alert",
      validate: () => {
        const category = $("request-form").querySelector('input[name="categoria"]:checked')?.value || "";
        $("categoria-feedback").style.display = category ? "none" : "block";
        const ok = allOk(["residente", "fecha-sol", "ventana-horaria", "zona-sol"].map((id) => check($(id), Boolean($(id).value))).concat(long($("descripcion"), 8), long($("instrucciones"), 8)));
        return ok && category && { residenteId: $("residente").value, categoria: category, fecha: $("fecha-sol").value, ventanaHoraria: $("ventana-horaria").value, zona: $("zona-sol").value, detallePublico: $("descripcion").value, instruccionesAutorizadas: $("instrucciones").value };
      },
      summary: (d) => `¿Confirmas publicar el encargo de <strong>${esc(cat(d.categoria).label)}</strong> para el <strong>${esc(d.fecha)}</strong> (${esc(d.ventanaHoraria)}) en <strong>${esc(d.zona)}</strong>?<br><small class="helper">Los datos sensibles del residente no se mostrarán en el catálogo.</small>`,
      save: (d) => { const r = VM.createRequest(d, me); return r.ok ? { ok: true, message: `Encargo ${r.request.id} creado en estado Pendiente.` } : r; }
    });
  }

  // 4. Panel de inicio (coordinadora y administrador)
  if ($("dashboard-recent-list")) {
    listen(() => {
      const reqs = VM.getRequests();
      const count = (estado) => reqs.filter((r) => r.estado === estado).length;
      const stats = { "stat-pendientes": count("Pendiente"), "stat-aceptadas": count("Aceptada"), "stat-encurso": count("En curso"), "stat-completadas": count("Completada"),
        "stat-cuentas": VM.getAccounts().filter((a) => a.estado === "PENDIENTE").length, "stat-incidentes": VM.getIncidents().filter((i) => i.estado === "En revisión").length };
      Object.entries(stats).forEach(([id, n]) => { if ($(id)) $(id).textContent = n; });
      $("dashboard-recent-list").innerHTML = reqs.slice(0, 4).map((r) => `<a class="recent" href="detalle.html?id=${esc(r.id)}"><div><span class="request-id">${esc(r.id)} · ${esc(r.fechaActualizacion)}</span><h3>${esc(cat(r.categoria).label)}</h3><p>${esc(r.voluntarioNombre ? "Voluntario: " + r.voluntarioNombre : "Sin voluntario")} · ${esc(r.zona)}</p></div>${badge(r.estado)}</a>`).join("");
    });
  }

  // Tarjeta de solicitud reutilizable
  const card = (r, { meta, actions }) => `<article class="request-card"><div class="card-top"><span class="request-id">${esc(r.id)}</span>${badge(r.estado)}</div><span class="request-icon" aria-hidden="true">${cat(r.categoria).icon}</span><h3>${esc(cat(r.categoria).label)}</h3><p>${esc(r.detallePublico)}</p><div class="request-meta">${meta}</div><div class="card-actions">${actions}</div></article>`;
  const empty = (text) => `<div class="panel"><p class="mb-0">${text}</p></div>`;

  // 5. Catálogo del voluntario
  if ($("voluntario-disponibles-grid")) {
    let acceptId = null;
    const render = () => {
      const vol = VM.getSession("voluntario");
      const blocked = vol?.estado !== "HABILITADO";
      alertBox($("vol-catalog-alert"), blocked ? `Tu cuenta está ${vol?.estado}. No puedes aceptar nuevas solicitudes.` : "", "danger");
      const [tipo, dia, vent, zona] = ["tipo", "dia", "ventana", "zona"].map((id) => $(id).value);
      const open = VM.getRequests().filter((r) => r.estado === "Pendiente" && (tipo === "todos" || r.categoria === tipo) && (!dia || r.fecha === dia) && (vent === "todas" || r.ventanaHoraria.includes(vent)) && (zona === "todas" || r.zona === zona));
      $("disponibles-count").textContent = `${open.length} solicitudes`;
      // Solo datos públicos: sin nombre, DNI, teléfono ni instrucciones del residente
      $("voluntario-disponibles-grid").innerHTML = open.length ? open.map((r) => card(r, {
        meta: `Referencia: ${esc(r.residentePublico)}<br>Zona: ${esc(r.zona)}<br>Horario: ${esc(r.fecha)} · ${esc(r.ventanaHoraria)}`,
        actions: `<button class="button primary" type="button" data-accept-id="${esc(r.id)}" ${blocked ? "disabled" : ""}>Aceptar encargo</button>`
      })).join("") : empty("No hay encargos pendientes con los filtros seleccionados.");
      const mine = VM.getRequests().filter((r) => r.voluntarioId === vol?.id);
      $("asumidos-count").textContent = `${mine.length} encargos`;
      $("voluntario-asumidos-grid").innerHTML = mine.length ? mine.map((r) => card(r, {
        meta: `Zona: ${esc(r.zona)}<br>Horario: ${esc(r.fecha)} · ${esc(r.ventanaHoraria)}`,
        actions: `<a class="button secondary" href="detalle-tarea.html?id=${esc(r.id)}">Ver detalle</a>${r.estado === "En curso" ? `<a class="button primary" href="evidencia.html?id=${esc(r.id)}">Subir evidencia</a>` : ""}`
      })).join("") : empty("Aún no has asumido ningún encargo.");
    };
    $("voluntario-disponibles-grid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-accept-id]");
      if (!btn) return;
      acceptId = btn.dataset.acceptId;
      const r = VM.getRequests().find((x) => x.id === acceptId);
      $("aceptar-modal-body").innerHTML = `¿Confirmas asumir el encargo <strong>${esc(r.id)} (${esc(cat(r.categoria).label)})</strong> del ${esc(r.fecha)} (${esc(r.ventanaHoraria)})?`;
      modal("aceptarModal").show();
    });
    bind("confirmar-aceptar-btn", "click", () => {
      const res = VM.acceptRequestAtomic(acceptId, VM.getSession("voluntario"));
      if (res.ok) return (location.href = `detalle-tarea.html?id=${res.request.id}`);
      alertBox($("vol-catalog-alert"), res.error, "danger");
      render();
    });
    ["tipo", "dia", "ventana", "zona"].forEach((id) => bind(id, "change", render));
    bind("limpiar-filtros-btn", "click", () => { ["tipo", "ventana", "zona"].forEach((id) => ($(id).selectedIndex = 0)); $("dia").value = ""; render(); });
    listen(render);
  }

  // Línea de tiempo con los estados del encargo
  function timeline(r) {
    if (r.estado === "Cancelada") return `<div class="alert alert-secondary mt-3 mb-0"><strong>Encargo cancelado:</strong> ${esc(r.motivoCancelacion)}</div>`;
    const order = ["Pendiente", "Aceptada", "En curso", "Completada"];
    const at = order.indexOf(r.estado);
    return `<ol class="h-timeline">${order.map((name, i) => `<li class="${i < at || (i === 3 && at === 3) ? "done" : i === at ? "current" : ""}"><span class="h-step-state">${i < at || at === 3 ? "Listo" : i === at ? "Actual" : "Por hacer"}</span><span class="h-step-dot">${i < at || at === 3 ? "✓" : i + 1}</span><span class="h-step-label">${name}</span></li>`).join("")}</ol>`;
  }

  // 6. Detalle de tarea del voluntario
  if ($("voluntario-tarea-root")) {
    const vol = VM.getSession("voluntario");
    const current = () => { const all = VM.getRequests(); return param("id") ? all.find((r) => r.id === param("id")) : all.find((r) => r.voluntarioId === vol?.id && ["Aceptada", "En curso"].includes(r.estado)) || all.find((r) => r.voluntarioId === vol?.id); };
    const render = () => {
      const r = current();
      if (!r) { $("voluntario-tarea-root").innerHTML = `<section class="panel"><p>No tienes tareas asignadas.</p><a class="button primary" href="catalogo.html">Ir al catálogo</a></section>`; return; }
      $("tarea-titulo").textContent = `Detalle de Tarea Asignada - ${r.id}`;
      $("tarea-estado-badge").outerHTML = `<span id="tarea-estado-badge" class="status ${STATUS_CLASS[r.estado]}">${esc(r.estado)}</span>`;
      if (r.voluntarioId !== vol?.id) { $("voluntario-tarea-root").innerHTML = `<section class="panel"><div class="alert alert-warning">Por privacidad, el contacto de la coordinadora y las instrucciones solo se muestran al voluntario asignado.</div><a class="button primary" href="catalogo.html">Volver al catálogo</a></section>`; return; }
      const action = r.estado === "Aceptada" ? `<button class="button primary" type="button" data-bs-toggle="modal" data-bs-target="#iniciarTareaModal">Marcar en curso</button>` : r.estado === "En curso" ? `<a class="button primary" href="evidencia.html?id=${esc(r.id)}">Subir evidencia y completar</a>` : "";
      $("voluntario-tarea-root").innerHTML = `<section class="panel"><div class="info-grid">
        <div class="info-block"><h3>Beneficiario y ubicación</h3><p><strong>Referencia:</strong> ${esc(r.residentePublico)}</p><p><strong>Zona:</strong> ${esc(r.zona)}</p></div>
        <div class="info-block"><h3>Instrucciones autorizadas</h3><p><strong>Apoyo:</strong> ${esc(cat(r.categoria).label)} — ${esc(r.detallePublico)}</p><p><strong>Instrucciones:</strong> ${esc(r.instruccionesAutorizadas)}</p><p><strong>Horario:</strong> ${esc(r.fecha)} · ${esc(r.ventanaHoraria)}</p></div>
        <div class="info-block"><h3>Coordinadora responsable</h3><p><strong>Nombre:</strong> ${esc(r.coordinadoraNombre)}</p><p><strong>Teléfono:</strong> ${esc(r.coordinadoraTelefono)}</p></div>
        <div><h3>Estado del encargo</h3>${timeline(r)}</div></div>
        <div class="form-actions justify-content-between"><div>${action}</div><div class="page-actions"><a class="button secondary" href="catalogo.html">Volver al catálogo</a><button class="button danger" type="button" data-bs-toggle="modal" data-bs-target="#problemaModal">Reportar incidencia</button></div></div></section>`;
    };
    bind("confirmar-inicio-btn", "click", () => { const res = VM.startRequest(current()?.id, vol); alertBox($("tarea-alert"), res.ok ? "El encargo pasó a En curso." : res.error, res.ok ? "success" : "danger"); render(); });
    $("problema-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!long($("motivo-cancelacion"), 8)) return;
      const res = VM.createIncident({ solicitudId: current()?.id, categoria: "Reporte de voluntario", descripcion: $("motivo-cancelacion").value }, vol);
      modal("problemaModal").hide();
      clearForm($("problema-form"));
      alertBox($("tarea-alert"), `Incidencia ${res.incident.id} registrada para revisión del Administrador.`, "success");
    });
    render();
  }

  // 7. Subir evidencia y completar
  if ($("evidence-form")) {
    const vol = VM.getSession("voluntario");
    const target = VM.getRequests().find((r) => r.id === param("id") && r.voluntarioId === vol?.id) || VM.getRequests().find((r) => r.voluntarioId === vol?.id && r.estado === "En curso");
    let photo = null;
    if (!target) alertBox($("evidencia-alert"), "No tienes un encargo En curso seleccionado para cerrar.");
    else {
      $("evidencia-subtitle").textContent = `${target.id} | ${cat(target.categoria).label} · ${target.residentePublico}`;
      $("evidencia-regla").textContent = cat(target.categoria).requiresPhoto ? "Fotografía obligatoria (JPG o PNG) para cerrar entregas de medicamentos, alimentos o documentos." : "Fotografía opcional para acompañamiento.";
    }
    $("foto-evidencia").addEventListener("change", () => {
      const file = $("foto-evidencia").files[0];
      photo = null;
      $("evidence-preview-box").innerHTML = "";
      if (!file || !check($("foto-evidencia"), /\.(jpe?g|png)$/i.test(file.name), "Formato no válido. Adjunta una imagen JPG o PNG.")) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => { // miniatura liviana para no saturar el almacenamiento local
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, 420 / img.width);
          canvas.width = img.width * scale; canvas.height = img.height * scale;
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          photo = { nombre: file.name, dataUrl: canvas.toDataURL("image/jpeg", 0.65) };
          $("evidence-preview-box").innerHTML = `<p class="mb-2"><strong>Vista previa:</strong> ${esc(file.name)}</p><img class="evidence-preview" src="${photo.dataUrl}" alt="Vista previa de la evidencia">`;
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
    $("evidence-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!target) return;
      if (check($("foto-evidencia"), !cat(target.categoria).requiresPhoto || Boolean(photo), "Debes adjuntar una fotografía JPG o PNG para cerrar esta entrega.")) modal("finalizarModal").show();
    });
    bind("confirmar-finalizar-btn", "click", () => {
      const res = VM.completeRequest(target.id, { ...photo, comentario: $("comentario-entrega").value }, vol);
      if (res.ok) location.href = "catalogo.html"; else alertBox($("evidencia-alert"), res.error, "danger");
    });
  }

  // 8. Historial de solicitudes (coordinadora y administrador)
  const historyGrid = $("coordinadora-catalogo-grid") || $("admin-catalogo-grid");
  if (historyGrid) {
    const isCoord = historyGrid.id.startsWith("coord");
    let cancelId = null;
    const render = () => {
      const [tipo, fecha, zona, estado] = ["tipo", "fecha", "zona", "estado"].map((id) => $(id).value);
      const list = VM.getRequests().filter((r) => (tipo === "todos" || r.categoria === tipo) && (!fecha || r.fecha === fecha) && (zona === "todas" || r.zona === zona) && (estado === "todos" || r.estado === estado));
      $("catalogo-count").textContent = `${list.length} solicitudes`;
      historyGrid.innerHTML = list.length ? list.map((r) => card(r, {
        meta: `Residente: ${esc(VM.getResidents().find((x) => x.id === r.residenteId)?.nombre || r.residentePublico)}<br>Voluntario: ${esc(r.voluntarioNombre || "Por asignar")}<br>${esc(r.zona)} · ${esc(r.fecha)}`,
        actions: `<a class="button secondary" href="detalle.html?id=${esc(r.id)}">Ver detalle</a>${isCoord && !["Completada", "Cancelada"].includes(r.estado) ? `<button class="button danger" type="button" data-cancel-id="${esc(r.id)}">Cancelar</button>` : ""}`
      })).join("") : empty("No hay solicitudes con los filtros seleccionados.");
    };
    historyGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cancel-id]");
      if (!btn) return;
      cancelId = btn.dataset.cancelId;
      $("cancelar-modal-body").textContent = `Indica un motivo breve para cancelar la solicitud ${cancelId}:`;
      clearForm($("cancelar-encargo-form"));
      modal("cancelarEncargoModal").show();
    });
    $("cancelar-encargo-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!long($("motivo-cancelacion-coord"), 8)) return;
      const res = VM.cancelRequest(cancelId, $("motivo-cancelacion-coord").value, me);
      modal("cancelarEncargoModal").hide();
      alertBox($("catalogo-alert"), res.ok ? `Solicitud ${cancelId} cancelada correctamente.` : res.error, res.ok ? "success" : "danger");
      render();
    });
    ["tipo", "fecha", "zona", "estado"].forEach((id) => bind(id, "change", render));
    listen(render);
  }

  // 9. Detalle de encargo (coordinadora y administrador)
  if ($("detalle-encargo-root")) {
    const current = () => VM.getRequests().find((r) => r.id === (param("id") || "SOL-001")) || VM.getRequests()[0];
    const render = () => {
      const r = current();
      const resident = VM.getResidents().find((x) => x.id === r.residenteId);
      const events = VM.getAudit().filter((a) => a.referencia.includes(r.id));
      $("detalle-titulo").textContent = `${r.id} | ${cat(r.categoria).label}`;
      const evidence = r.evidenciaNombre ? `${r.evidenciaDataUrl ? `<img class="evidence-preview mb-2" src="${r.evidenciaDataUrl}" alt="Evidencia de entrega">` : ""}<strong>${esc(r.evidenciaNombre)}</strong><p class="mb-0">${esc(r.evidenciaComentario)}</p>` : "Aún no se adjuntó fotografía de entrega.";
      $("detalle-encargo-root").innerHTML = `<section class="panel"><div class="section-title"><div><h2>Información del encargo</h2><p>Actualizado: ${esc(r.fechaActualizacion)}</p></div>${badge(r.estado)}</div>
        <dl class="details"><div><dt>Residente</dt><dd>${esc(resident?.nombre || r.residentePublico)}</dd></div><div><dt>Voluntario</dt><dd>${esc(r.voluntarioNombre || "Sin asignar")}</dd></div><div><dt>Horario y zona</dt><dd>${esc(r.fecha)} · ${esc(r.ventanaHoraria)} (${esc(r.zona)})</dd></div><div><dt>Detalle</dt><dd>${esc(r.detallePublico)}</dd></div><div><dt>Instrucciones</dt><dd>${esc(r.instruccionesAutorizadas)}</dd></div></dl>
        <h2>Línea de tiempo</h2>${timeline(r)}
        ${pageRole === "coordinadora" && !["Completada", "Cancelada"].includes(r.estado) ? `<div class="form-actions"><button class="button danger" type="button" data-bs-toggle="modal" data-bs-target="#cancelarEncargoModal">Cancelar encargo</button></div>` : ""}</section>
        <div class="detail-layout mt-4"><section class="panel"><div class="section-title"><h2>Evidencia de entrega</h2></div><div class="evidence-box"><div>${evidence}</div></div></section>
        <section class="panel"><div class="section-title"><h2>Trazabilidad</h2></div><ul class="audit-list">${events.map((a) => `<li><strong>${esc(a.accion)}</strong> · ${esc(a.actor)} (${esc(a.rol)})<br><small class="helper">${esc(a.fechaHora)} — ${esc(a.detalle)}</small></li>`).join("") || "<li>Sin eventos registrados.</li>"}</ul></section></div>`;
    };
    $("detalle-cancelar-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!long($("detalle-motivo-cancelacion"), 8)) return;
      const res = VM.cancelRequest(current().id, $("detalle-motivo-cancelacion").value, me);
      modal("cancelarEncargoModal").hide();
      alertBox($("detalle-alert"), res.ok ? "Encargo cancelado correctamente." : res.error, res.ok ? "success" : "danger");
      render();
    });
    listen(render);
  }

  // 10. Registrar incidencia (coordinadora)
  if ($("coord-incidente-form")) {
    $("inc-solicitud").innerHTML = VM.getRequests().map((r) => `<option value="${esc(r.id)}" ${r.id === param("solicitud") ? "selected" : ""}>${esc(r.id)} — ${esc(cat(r.categoria).label)} (${esc(r.estado)})</option>`).join("");
    $("inc-residente").innerHTML = '<option value="">Selecciona un residente</option>' + VM.getResidents().map((r) => `<option value="${esc(r.id)}">${esc(r.nombre)}</option>`).join("");
    bind("inc-asistida", "change", () => { $("inc-residente-group").hidden = !$("inc-asistida").checked; });
    const renderList = () => { $("coord-incidentes-list").innerHTML = VM.getIncidents().map((i) => `<article class="panel mb-3"><div class="section-title mb-2"><div><strong>${esc(i.id)} · ${esc(i.categoria)}</strong><p>Solicitud ${esc(i.solicitudId)} · ${esc(i.fecha)}</p></div>${badge(i.estado)}</div><p class="mb-1">${esc(i.descripcion)}</p>${i.atencionAsistidaResidente ? `<p class="helper">Atención asistida del residente: <strong>${esc(i.residenteNombre)}</strong></p>` : ""}${i.resolucion ? `<div class="alert alert-success py-2 px-3 small mb-0"><strong>Resolución (${esc(i.atendidoPor)}):</strong> ${esc(i.resolucion)}</div>` : ""}</article>`).join(""); };
    confirmForm({
      form: $("coord-incidente-form"), modalId: "guardarReporteModal", confirmId: "confirmar-reporte-btn", alertId: "incidente-alert",
      validate: () => {
        const assisted = $("inc-asistida").checked;
        const ok = allOk([check($("inc-solicitud"), Boolean($("inc-solicitud").value)), long($("nuevo-reporte"), 10), assisted ? check($("inc-residente"), Boolean($("inc-residente").value)) : true]);
        return ok && { solicitudId: $("inc-solicitud").value, categoria: $("inc-categoria").value, atencionAsistida: assisted, residenteId: assisted ? $("inc-residente").value : "", descripcion: $("nuevo-reporte").value, evidenciaNombre: $("inc-evidencia").files[0]?.name || "" };
      },
      save: (d) => { const r = VM.createIncident(d, me); return { ok: true, message: `Incidencia ${r.incident.id} registrada correctamente.` }; },
      onSaved: () => { $("inc-residente-group").hidden = true; renderList(); }
    });
    renderList();
  }

  // 11. Inspección de incidencias y trazabilidad (administrador)
  if ($("admin-incidentes-tbody")) {
    let selected = VM.getIncidents()[0]?.id;
    const render = () => {
      const list = VM.getIncidents();
      const inc = list.find((i) => i.id === selected) || list[0];
      selected = inc?.id;
      $("admin-incidentes-tbody").innerHTML = list.map((i) => `<tr><td><strong>${esc(i.id)}</strong></td><td>${esc(i.solicitudId)}</td><td>${esc(i.reportadoPor)}</td><td>${esc(i.voluntarioNombre)}</td><td>${esc(i.fecha)}</td><td>${badge(i.estado)}</td><td><button class="button secondary btn-sm" type="button" data-inc="${esc(i.id)}">Inspeccionar</button></td></tr>`).join("");
      if (inc) $("admin-incidente-detalle").innerHTML = `<dl class="details"><div><dt>Código</dt><dd>${esc(inc.id)} (${esc(inc.categoria)})</dd></div><div><dt>Reportado por</dt><dd>${esc(inc.reportadoPor)}${inc.atencionAsistidaResidente ? ` · atención asistida de ${esc(inc.residenteNombre)}` : ""}</dd></div><div><dt>Solicitud</dt><dd>${esc(inc.solicitudId)}</dd></div><div><dt>Voluntario</dt><dd>${esc(inc.voluntarioNombre)}</dd></div><div><dt>Estado</dt><dd>${badge(inc.estado)}</dd></div><div><dt>Descripción</dt><dd>${esc(inc.descripcion)}</dd></div>${inc.resolucion ? `<div><dt>Resolución</dt><dd>${esc(inc.resolucion)} (${esc(inc.atendidoPor)} · ${esc(inc.fechaResolucion)})</dd></div>` : ""}</dl>${inc.voluntarioId ? `<a class="button danger btn-sm" href="verificacion.html?suspender=${esc(inc.voluntarioId)}">Ir a suspender cuenta ${esc(inc.voluntarioId)}</a>` : ""}`;
      $("audit-tbody").innerHTML = VM.getAudit().slice(0, 12).map((a) => `<tr><td>${esc(a.fechaHora)}</td><td><strong>${esc(a.actor)}</strong><br><small class="helper">${esc(a.rol)}</small></td><td>${esc(a.accion)}</td><td>${esc(a.referencia)}</td><td>${esc(a.detalle)}</td></tr>`).join("");
    };
    $("admin-incidentes-tbody").addEventListener("click", (e) => { const b = e.target.closest("[data-inc]"); if (b) { selected = b.dataset.inc; render(); } });
    $("admin-resolucion-form").addEventListener("submit", (e) => { e.preventDefault(); if (long($("respuesta"), 10)) modal("atendidoModal").show(); });
    bind("confirmar-atendido-btn", "click", () => {
      const res = VM.resolveIncident(selected, $("respuesta").value, $("inc-estado-resolucion").value, me);
      alertBox($("admin-incidente-alert"), res.ok ? `Resolución guardada para ${selected} y registrada en la trazabilidad.` : res.error, res.ok ? "success" : "danger");
      if (res.ok) clearForm($("admin-resolucion-form"));
      render();
    });
    render();
  }

  // 12. Verificación y suspensión de cuentas (administrador)
  if ($("verificacion-tbody")) {
    let selected = param("suspender");
    const label = (a) => `${a.nombre} (${VM.ROLE_LABELS[a.rol]})`;
    const render = () => {
      const [rol, estado] = [$("filtro-rol").value, $("filtro-estado").value];
      const list = VM.getAccounts().filter((a) => a.rol !== "admin" && (rol === "todos" || a.rol === rol) && (estado === "todos" || a.estado === estado));
      $("cuentas-count").textContent = `${list.length} cuentas`;
      const btn = (action, cls, text, target) => `<button class="button ${cls} btn-sm" type="button" data-action="${action}" data-bs-toggle="modal" data-bs-target="#${target}">${text}</button>`;
      $("verificacion-tbody").innerHTML = list.map((a) => `<tr data-id="${esc(a.id)}"><td><strong>${esc(a.nombre)}</strong></td><td>${esc(VM.ROLE_LABELS[a.rol])}</td><td>${esc(a.telefono)}<br><small class="helper">${esc(a.correo)}</small></td><td>${esc(a.fecha)}</td><td>${badge(a.estado)}${a.motivoEstado ? `<br><small class="helper">${esc(a.motivoEstado)}</small>` : ""}</td><td><div class="table-actions">${btn("habilitar", "primary", "Habilitar", "habilitarModal")}${btn("rechazar", "secondary", "Rechazar", "rechazarModal")}${btn("suspender", "danger", "Suspender", "suspenderModal")}</div></td></tr>`).join("") || '<tr><td colspan="6" class="text-center py-4">No hay cuentas con ese filtro.</td></tr>';
    };
    const describe = (action, a) => {
      const text = { habilitar: ["habilitar-modal-body", `¿Confirmas habilitar la cuenta de <strong>${esc(label(a))}</strong>?`], rechazar: ["rechazar-modal-body", `¿Seguro que deseas rechazar la solicitud de <strong>${esc(label(a))}</strong>?`], suspender: ["suspender-modal-body", `Suspensión preventiva de <strong>${esc(label(a))}</strong> por reporte verificado:`] }[action];
      $(text[0]).innerHTML = text[1];
    };
    $("verificacion-tbody").addEventListener("click", (e) => {
      const b = e.target.closest("[data-action]");
      if (!b) return;
      selected = b.closest("tr").dataset.id;
      describe(b.dataset.action, VM.getAccounts().find((a) => a.id === selected));
      if (b.dataset.action === "suspender") clearForm($("suspender-form"));
    });
    const apply = (estado, motivo) => {
      const res = VM.updateAccountStatus(selected, estado, motivo, me);
      alertBox($("verificacion-alert"), res.ok ? `Cuenta ${selected} actualizada a ${estado} y registrada en la trazabilidad.` : res.error, res.ok ? "success" : "danger");
      render();
    };
    bind("confirmar-habilitar-btn", "click", () => apply("HABILITADO", ""));
    bind("confirmar-rechazar-btn", "click", () => apply("RECHAZADO", "Solicitud rechazada en verificación"));
    $("suspender-form").addEventListener("submit", (e) => { e.preventDefault(); if (!long($("motivo-suspension"), 8)) return; modal("suspenderModal").hide(); apply("SUSPENDIDO", $("motivo-suspension").value.trim()); });
    ["filtro-rol", "filtro-estado"].forEach((id) => bind(id, "change", render));
    render();
    const target = selected && VM.getAccounts().find((a) => a.id === selected);
    if (target) { describe("suspender", target); modal("suspenderModal").show(); }
  }
})();
