(function () {
  const K = { accounts: "vm_cuentas_v2", residents: "vm_residentes_v2", requests: "vm_solicitudes_v2", incidents: "vm_incidentes_v2", audit: "vm_trazabilidad_v2", session: "vm_sesion_v2" };
  const CENTER_NAME = "Centro Casa de Otoño";
  const ROLE_LABELS = { admin: "Administrador", coordinadora: "Coordinadora", voluntario: "Voluntario" };
  const CATEGORY_INFO = {
    medicamentos: { label: "Medicamentos", icon: "✚", requiresPhoto: true },
    alimentos: { label: "Alimentos", icon: "◒", requiresPhoto: true },
    tramites: { label: "Trámites", icon: "▤", requiresPhoto: true },
    acompanamiento: { label: "Acompañamiento", icon: "♡", requiresPhoto: false }
  };

  const acc = (id, nombre, rol, telefono, correo, ubicacion, estado) => ({ id, nombre, rol, telefono, correo, ubicacion, fecha: "01/11/26", estado, motivoEstado: "" });
  const DEFAULTS = {
    accounts: [
      acc("ADM-001", "ADMIN SJL", "admin", "999000111", "admin@casadeotono.org", CENTER_NAME, "HABILITADO"),
      acc("COR-001", "ELENA MENDOZA", "coordinadora", "999112233", "elena@casadeotono.org", CENTER_NAME, "HABILITADO"),
      acc("VOL-001", "JUAN PÉREZ", "voluntario", "912345678", "juan@gmail.com", "SJL - Sector 3", "HABILITADO"),
      acc("VOL-002", "ANA GÓMEZ", "voluntario", "987654321", "ana@gmail.com", "SJL - Las Flores", "HABILITADO"),
      acc("VOL-003", "LUIS FLORES", "voluntario", "945612378", "luis@gmail.com", "SJL - Canto Grande", "PENDIENTE"),
      acc("COR-002", "ROSA TORRES", "coordinadora", "988776655", "rosa@casadeotono.org", CENTER_NAME, "PENDIENTE")
    ],
    residents: [
      { id: "RES-001", nombre: "Pedro Ramón", dni: "08451236", telefono: "987111222", direccion: "Centro Casa de Otoño - Pabellón A", necesidades: "Hipertensión, requiere medicamentos puntuales." },
      { id: "RES-002", nombre: "María Elena Cruz", dni: "07123498", telefono: "987333444", direccion: "Centro Casa de Otoño - Pabellón B", necesidades: "Movilidad reducida, dieta blanda." },
      { id: "RES-003", nombre: "Jorge Quispe", dni: "06987451", telefono: "987555666", direccion: "Centro Casa de Otoño - Pabellón A", necesidades: "Requiere acompañamiento en trámites." }
    ],
    requests: [
      req("SOL-001", "RES-001", "A", "medicamentos", "2026-11-01", "Tarde (2:00 PM - 6:00 PM)", "SJL - Sector 3", "Recojo y entrega de medicamentos autorizados.", "Presentar receta sellada en farmacia y entregar en recepción del centro.", "En curso", "VOL-001", "JUAN PÉREZ"),
      req("SOL-002", "RES-002", "B", "alimentos", "2026-11-02", "Mañana (9:00 AM - 12:00 PM)", "SJL - Las Flores", "Compra y traslado de productos básicos.", "Entregar bolsa sellada con boleta en portería.", "Pendiente"),
      req("SOL-003", "RES-003", "A", "tramites", "2026-11-03", "Tarde (2:00 PM - 6:00 PM)", "SJL - Canto Grande", "Gestión de documento y cita médica.", "Recoger sobre autorizado con la coordinadora.", "Pendiente"),
      req("SOL-004", "RES-001", "A", "acompanamiento", "2026-11-04", "Mañana (9:00 AM - 12:00 PM)", "SJL - Sector 3", "Acompañamiento en actividad recreativa.", "Registrarse en recepción 10 minutos antes.", "Pendiente"),
      req("SOL-005", "RES-002", "B", "alimentos", "2026-10-28", "Mañana (9:00 AM - 12:00 PM)", "SJL - Sector 3", "Abastecimiento de víveres semanales.", "Entregar en cocina central.", "Completada", "VOL-001", "JUAN PÉREZ", "entrega_sol005.jpg")
    ],
    incidents: [{
      id: "INC-001", solicitudId: "SOL-001", voluntarioId: "VOL-001", voluntarioNombre: "JUAN PÉREZ", reportadoPor: "ELENA MENDOZA (Coordinadora)",
      atencionAsistidaResidente: true, residenteNombre: "Pedro Ramón", categoria: "Retraso en entrega", fecha: "01/11/26", estado: "En revisión",
      descripcion: "El voluntario presentó retraso respecto a la ventana acordada para la entrega.", evidenciaNombre: "", resolucion: "", atendidoPor: "", fechaResolucion: ""
    }],
    audit: [
      { id: "AUD-001", fechaHora: "01/11/26 16:10", actor: "ELENA MENDOZA", rol: "Coordinadora", accion: "Registro de incidencia", referencia: "INC-001 / SOL-001", detalle: "Reporte asistido del residente Pedro Ramón." },
      { id: "AUD-002", fechaHora: "01/11/26 16:05", actor: "JUAN PÉREZ", rol: "Voluntario", accion: "Inicio de entrega", referencia: "SOL-001", detalle: "Estado actualizado a En curso." }
    ]
  };

  function req(id, residenteId, pab, categoria, fecha, ventanaHoraria, zona, detallePublico, instruccionesAutorizadas, estado, voluntarioId, voluntarioNombre, evidenciaNombre) {
    return { id, residenteId, residentePublico: `Residente (Pabellón ${pab})`, categoria, fecha, ventanaHoraria, zona, detallePublico, instruccionesAutorizadas,
      coordinadoraNombre: "Elena Mendoza", coordinadoraTelefono: "999112233", estado, voluntarioId: voluntarioId || null, voluntarioNombre: voluntarioNombre || "",
      motivoCancelacion: "", evidenciaNombre: evidenciaNombre || "", evidenciaDataUrl: "", evidenciaComentario: "", fechaActualizacion: "01/11/26 09:00" };
  }

  const load = (name) => {
    try { const raw = localStorage.getItem(K[name]); if (raw) return JSON.parse(raw); } catch (e) { /* sin almacenamiento */ }
    const copy = JSON.parse(JSON.stringify(DEFAULTS[name]));
    save(name, copy);
    return copy;
  };
  const save = (name, list) => { try { localStorage.setItem(K[name], JSON.stringify(list)); } catch (e) { /* cuota excedida */ } };
  const pad = (n) => String(n).padStart(2, "0");
  const now = () => { const d = new Date(); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(-2)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const nextId = (prefix, list) => `${prefix}-${pad(list.length + 1).padStart(3, "0")}`;
  const roleName = (a) => ROLE_LABELS[a?.rol] || "Sistema";
  const fail = (error) => ({ ok: false, error });

  function logAudit(actor, rol, accion, referencia, detalle) {
    const list = load("audit");
    list.unshift({ id: nextId("AUD", list), fechaHora: now(), actor: actor || "Usuario", rol, accion, referencia, detalle });
    save("audit", list);
  }

  function getSession(fallbackRole) {
    try {
      const saved = JSON.parse(localStorage.getItem(K.session));
      const live = load("accounts").find((a) => a.id === saved?.id);
      if (live && (!fallbackRole || live.rol === fallbackRole)) return live;
    } catch (e) { /* sin sesión */ }
    return load("accounts").find((a) => a.rol === (fallbackRole || "coordinadora") && a.estado === "HABILITADO");
  }

  function registerAccount(d) {
    const list = load("accounts");
    const email = d.correo.trim().toLowerCase();
    if (list.some((a) => a.correo.toLowerCase() === email)) return fail("Este correo ya cuenta con una solicitud registrada.");
    const created = { ...acc(nextId(d.rol === "coordinadora" ? "COR" : "VOL", list), d.nombre.trim().toUpperCase(), d.rol, d.telefono.trim(), email, d.ubicacion.trim(), "PENDIENTE"), fecha: now().split(" ")[0] };
    list.push(created);
    save("accounts", list);
    logAudit(created.nombre, ROLE_LABELS[created.rol], "Solicitud de registro", created.id, "Cuenta en estado PENDIENTE.");
    return { ok: true, account: created };
  }

  function updateAccountStatus(id, estado, motivo, actor) {
    const list = load("accounts");
    const i = list.findIndex((a) => a.id === id);
    if (i < 0) return fail("Cuenta no encontrada.");
    list[i] = { ...list[i], estado, motivoEstado: (motivo || "").trim() };
    save("accounts", list);
    logAudit(actor?.nombre, "Administrador", `Cuenta ${estado.toLowerCase()}`, id, motivo ? `Motivo: ${motivo.trim()}` : `Estado: ${estado}.`);
    return { ok: true, account: list[i] };
  }

  function addResident(d, actor) {
    const list = load("residents");
    if (list.some((r) => r.dni === d.dni.trim())) return fail("Ya existe un residente registrado con ese DNI.");
    const created = { id: nextId("RES", list), nombre: d.nombre.trim(), dni: d.dni.trim(), telefono: d.telefono.trim(), direccion: d.direccion.trim(), necesidades: d.necesidades.trim() };
    list.push(created);
    save("residents", list);
    logAudit(actor?.nombre, roleName(actor), "Registro de residente", created.id, `Residente ${created.nombre} registrado.`);
    return { ok: true, resident: created };
  }

  function createRequest(d, actor) {
    const resident = load("residents").find((r) => r.id === d.residenteId);
    if (!resident) return fail("Selecciona un residente registrado válido.");
    const list = load("requests");
    const pab = resident.direccion.split("Pabellón").pop().trim() || "Centro";
    const created = { ...req(nextId("SOL", list), resident.id, pab, d.categoria, d.fecha, d.ventanaHoraria, d.zona, d.detallePublico.trim(), d.instruccionesAutorizadas.trim(), "Pendiente"),
      coordinadoraNombre: actor?.nombre || "Elena Mendoza", coordinadoraTelefono: actor?.telefono || "999112233", fechaActualizacion: now() };
    list.unshift(created);
    save("requests", list);
    logAudit(actor?.nombre, roleName(actor), "Creación de encargo", created.id, `${CATEGORY_INFO[d.categoria].label} en ${d.zona}.`);
    return { ok: true, request: created };
  }

  // Cambia el estado solo si se cumple la condición, leyendo el almacenamiento justo antes (evita dobles asignaciones)
  function changeRequest(id, canChange, patch, audit) {
    const list = load("requests");
    const i = list.findIndex((r) => r.id === id);
    if (i < 0) return fail("Solicitud no encontrada.");
    const error = canChange(list[i]);
    if (error) return fail(error);
    list[i] = { ...list[i], ...patch, fechaActualizacion: now() };
    save("requests", list);
    logAudit(...audit);
    return { ok: true, request: list[i] };
  }

  function acceptRequestAtomic(id, volunteer) {
    const v = load("accounts").find((a) => a.id === volunteer?.id);
    if (!v || v.rol !== "voluntario" || v.estado !== "HABILITADO") return fail("Tu cuenta no está habilitada para aceptar solicitudes.");
    return changeRequest(id, (r) => (r.estado !== "Pendiente" || r.voluntarioId ? "Esta solicitud ya fue aceptada por otro voluntario o ya no está disponible." : ""),
      { estado: "Aceptada", voluntarioId: v.id, voluntarioNombre: v.nombre }, [v.nombre, "Voluntario", "Encargo aceptado", id, `Asignación exclusiva a ${v.id}.`]);
  }

  function startRequest(id, vol) {
    return changeRequest(id, (r) => (r.voluntarioId !== vol?.id ? "Solo el voluntario asignado puede iniciar este encargo." : r.estado !== "Aceptada" ? "El encargo debe estar Aceptada para iniciarse." : ""),
      { estado: "En curso" }, [vol?.nombre, "Voluntario", "Inicio de entrega", id, "Estado actualizado a En curso."]);
  }

  function completeRequest(id, ev, vol) {
    const needsPhoto = (r) => CATEGORY_INFO[r.categoria]?.requiresPhoto && !ev?.nombre;
    return changeRequest(id, (r) => (r.voluntarioId !== vol?.id ? "Solo el voluntario asignado puede cerrar este encargo." : r.estado !== "En curso" ? "Solo puedes completar encargos en curso." : needsPhoto(r) ? "Debes adjuntar una fotografía de respaldo para cerrar esta entrega." : ""),
      { estado: "Completada", evidenciaNombre: ev?.nombre || "", evidenciaDataUrl: ev?.dataUrl || "", evidenciaComentario: (ev?.comentario || "").trim() },
      [vol?.nombre, "Voluntario", "Entrega completada", id, ev?.nombre ? `Fotografía: ${ev.nombre}.` : "Cierre confirmado."]);
  }

  function cancelRequest(id, motivo, actor) {
    const reason = (motivo || "").trim();
    if (reason.length < 8) return fail("Ingresa un motivo breve de al menos 8 caracteres para cancelar.");
    return changeRequest(id, (r) => (["Completada", "Cancelada"].includes(r.estado) ? "No es posible cancelar un encargo ya completado o cancelado." : ""),
      { estado: "Cancelada", motivoCancelacion: reason }, [actor?.nombre, roleName(actor), "Encargo cancelado", id, `Motivo: ${reason}`]);
  }

  function createIncident(d, actor) {
    const r = load("requests").find((x) => x.id === d.solicitudId);
    const resident = load("residents").find((x) => x.id === d.residenteId);
    const list = load("incidents");
    const created = { id: nextId("INC", list), solicitudId: d.solicitudId || "Sin solicitud", voluntarioId: r?.voluntarioId || "", voluntarioNombre: r?.voluntarioNombre || "No asignado",
      reportadoPor: `${actor?.nombre || "Usuario"} (${roleName(actor)})`, atencionAsistidaResidente: Boolean(d.atencionAsistida), residenteNombre: resident?.nombre || "",
      categoria: d.categoria || "Incidencia en entrega", fecha: now().split(" ")[0], estado: "En revisión", descripcion: d.descripcion.trim(), evidenciaNombre: d.evidenciaNombre || "",
      resolucion: "", atendidoPor: "", fechaResolucion: "" };
    list.unshift(created);
    save("incidents", list);
    logAudit(actor?.nombre, roleName(actor), "Registro de incidencia", `${created.id} / ${created.solicitudId}`, created.atencionAsistidaResidente ? `${created.categoria} (atención asistida: ${created.residenteNombre})` : created.categoria);
    return { ok: true, incident: created };
  }

  function resolveIncident(id, resolucion, estado, actor) {
    const text = (resolucion || "").trim();
    if (text.length < 10) return fail("Registra la resolución adoptada (mínimo 10 caracteres).");
    const list = load("incidents");
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) return fail("Incidencia no encontrada.");
    list[i] = { ...list[i], estado: estado || "Atendido", resolucion: text, atendidoPor: actor?.nombre || "ADMIN SJL", fechaResolucion: now() };
    save("incidents", list);
    logAudit(actor?.nombre, "Administrador", `Incidencia ${list[i].estado}`, id, `Resolución: ${text}`);
    return { ok: true, incident: list[i] };
  }

  window.VMData = {
    CENTER_NAME, ROLE_LABELS, CATEGORY_INFO, logAudit, getSession, registerAccount, updateAccountStatus, addResident, createRequest,
    acceptRequestAtomic, startRequest, completeRequest, cancelRequest, createIncident, resolveIncident,
    getAccounts: () => load("accounts"), getResidents: () => load("residents"), getRequests: () => load("requests"),
    getIncidents: () => load("incidents"), getAudit: () => load("audit"),
    setSession: (a) => { try { localStorage.setItem(K.session, JSON.stringify(a)); } catch (e) { /* ignorar */ } },
    clearSession: () => { try { localStorage.removeItem(K.session); } catch (e) { /* ignorar */ } }
  };
})();
