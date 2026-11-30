/* ==========================================================================
   VeriQR Admin & Soporte Logic
   ========================================================================== */
let currentSession = null;
let selectedQRRepId = null;

function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3500);
}

// Verificar sesión al cargar (HU-23)
window.addEventListener('DOMContentLoaded', async () => {
    currentSession = VeriQRStore.getSession();
    if (!currentSession) {
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('sessionUser').textContent = currentSession.name;
    document.getElementById('sessionRole').textContent = 'Rol: ' + currentSession.role;

    // Si es Soporte, resaltar Incidentes y ocultar creación de repartidores
    if (currentSession.role === 'SOPORTE') {
        document.getElementById('formRepartidorCard').classList.add('hidden');
        switchTab('incidentes');
    }

    // Navegación por pestañas
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    await VeriQRStore.syncFromServer();
    setupForms();
    renderAll();

    // Sincronización en tiempo real entre PC y Teléfono (server.py + localStorage)
    window.addEventListener('storage', () => renderAll());
    VeriQRStore.startRealtimeSync(() => renderAll(), 1500);
});

function switchTab(tabName) {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
    const target = document.getElementById('tab-' + tabName);
    if (target) target.classList.remove('hidden');

    const labels = {
        repartidores: 'Repartidores y Estados',
        vehiculos: 'Gestión de Vehículos',
        pedidos: 'Pedidos y Enlaces Únicos',
        incidentes: 'Alertas e Incidentes de Soporte',
        auditoria: 'Auditoría y Cumplimiento'
    };
    document.getElementById('breadcrumbs').innerHTML = `Inicio &gt; <strong>${labels[tabName] || tabName}</strong>`;
}

function cerrarSesion() {
    VeriQRStore.logout();
    window.location.href = 'index.html';
}

function resetDemo() {
    if (confirm('¿Deseas restablecer todos los datos de demostración a su estado inicial?')) {
        VeriQRStore.resetDemo();
        renderAll();
        showToast('Datos de demostración restablecidos.');
    }
}

function setupForms() {
    // HU-01: Registrar repartidor
    document.getElementById('formRepartidor').addEventListener('submit', function(e) {
        e.preventDefault();
        const nombre = document.getElementById('repNombre').value;
        const cedula = document.getElementById('repCedula').value;
        const telefono = document.getElementById('repTelefono').value;
        const fileInput = document.getElementById('repFoto');
        const usarDemo = document.getElementById('usarAvatarDemo').checked;

        const saveRep = (fotoData) => {
            const res = VeriQRStore.addRepartidor({ nombre, cedula, telefono, foto: fotoData });
            if (!res.ok) {
                alert(res.error);
                return;
            }
            this.reset();
            document.getElementById('usarAvatarDemo').checked = true;
            renderAll();
            showToast(`Repartidor ${res.data.nombre} registrado con QR ${res.data.qrToken}`);
        };

        if (fileInput.files && fileInput.files[0]) {
            const reader = new FileReader();
            reader.onload = (ev) => saveRep(ev.target.result);
            reader.readAsDataURL(fileInput.files[0]);
        } else if (usarDemo) {
            const initials = nombre.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'RP';
            saveRep(makeAvatarSVG(initials, '#E0E7FF', '#4338CA'));
        } else {
            alert('Debes subir una fotografía facial del repartidor (HU-01).');
        }
    });

    // HU-02: Registrar vehículo
    document.getElementById('formVehiculo').addEventListener('submit', function(e) {
        e.preventDefault();
        const res = VeriQRStore.addVehiculo({
            repartidorId: document.getElementById('vehRepartidor').value,
            tipo: document.getElementById('vehTipo').value,
            marca: document.getElementById('vehMarca').value,
            color: document.getElementById('vehColor').value,
            placa: document.getElementById('vehPlaca').value
        });
        if (!res.ok) { alert(res.error); return; }
        this.reset();
        renderAll();
        showToast(`Vehículo ${res.data.placa} registrado y activado.`);
    });

    // HU-09: Crear pedido
    document.getElementById('formPedido').addEventListener('submit', function(e) {
        e.preventDefault();
        const res = VeriQRStore.createPedido({
            cliente: document.getElementById('pedCliente').value,
            direccion: document.getElementById('pedDireccion').value,
            repartidorId: document.getElementById('pedRepartidor').value
        });
        if (!res.ok) { alert(res.error); return; }
        this.reset();
        renderAll();
        showToast(`Pedido ${res.data.id} creado y listo para verificación del cliente.`);
    });
}

function renderAll() {
    const db = VeriQRStore.getDB();

    // KPIs
    const activos = db.repartidores.filter(r => r.estado === 'ACTIVO').length;
    const pedCamino = db.pedidos.filter(p => p.estado === 'EN_CAMINO').length;
    const incAbiertos = db.incidentes.filter(i => i.estado === 'ABIERTO').length;
    const totalVer = db.verificaciones.length;
    const okVer = db.verificaciones.filter(v => v.resultado === 'VERIFICADO' || v.resultado === 'ENTREGADO').length;
    const tasa = totalVer ? Math.round((okVer / totalVer) * 100) : 100;

    document.getElementById('kpiGrid').innerHTML = `
        <div class="kpi-card">
            <div class="kpi-label">Repartidores Activos</div>
            <div class="kpi-value">${activos} / ${db.repartidores.length}</div>
        </div>
        <div class="kpi-card gold">
            <div class="kpi-label">Pedidos en Camino</div>
            <div class="kpi-value">${pedCamino}</div>
        </div>
        <div class="kpi-card green">
            <div class="kpi-label">Cumplimiento Verificación</div>
            <div class="kpi-value">${tasa}%</div>
        </div>
        <div class="kpi-card red">
            <div class="kpi-label">Alertas Abiertas</div>
            <div class="kpi-value">${incAbiertos}</div>
        </div>
    `;

    const badgeInc = document.getElementById('badgeIncidentes');
    if (incAbiertos > 0) {
        badgeInc.textContent = incAbiertos;
        badgeInc.classList.remove('hidden');
    } else {
        badgeInc.classList.add('hidden');
    }

    // Selectores de repartidores (preservando selección actual si existe)
    const vehSel = document.getElementById('vehRepartidor');
    const pedSel = document.getElementById('pedRepartidor');
    const prevVeh = vehSel.value;
    const prevPed = pedSel.value;

    vehSel.innerHTML = db.repartidores.map(r => `<option value="${r.id}">${r.nombre} (${r.cedula})</option>`).join('');
    pedSel.innerHTML = db.repartidores.map(r => {
        const disabled = r.estado !== 'ACTIVO' ? 'disabled' : '';
        return `<option value="${r.id}" ${disabled}>${r.nombre} — [${r.estado}]</option>`;
    }).join('');

    if (prevVeh) vehSel.value = prevVeh;
    if (prevPed) pedSel.value = prevPed;

    // Tabla Repartidores
    document.getElementById('tablaRepartidores').innerHTML = db.repartidores.map(r => {
        const veh = db.vehiculos.find(v => v.repartidorId === r.id && v.activo) || db.vehiculos.find(v => v.repartidorId === r.id);
        const badgeClass = r.estado === 'ACTIVO' ? 'badge-active' : (r.estado === 'SUSPENDIDO' ? 'badge-suspended' : 'badge-blocked');
        return `
            <tr>
                <td>
                    <div style="display:flex; align-items:center; gap:0.75rem;">
                        <img class="avatar-sm" src="${r.foto}" alt="${r.nombre}">
                        <div><strong>${r.nombre}</strong><div class="text-muted">${r.id}</div></div>
                    </div>
                </td>
                <td>${r.cedula}<div class="text-muted">${r.telefono}</div></td>
                <td>${veh ? `${veh.tipo} ${veh.marca} (${veh.color})<br><span class="plate-pill">${veh.placa}</span>` : '<span class="text-muted">Sin vehículo</span>'}</td>
                <td>
                    <div class="token-code">${r.qrToken}</div>
                    <div class="text-muted mt-1">Respaldo: <strong>${r.codigoCorto}</strong></div>
                </td>
                <td><span class="badge ${badgeClass}">${r.estado}</span></td>
                <td>
                    <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                        <button class="btn btn-gold btn-sm" onclick="abrirModalQR('${r.id}')">Ver QR</button>
                        ${r.estado === 'ACTIVO'
                            ? `<button class="btn btn-danger btn-sm" onclick="cambiarEstado('${r.id}', 'SUSPENDIDO')">Suspender</button>`
                            : `<button class="btn btn-success btn-sm" onclick="cambiarEstado('${r.id}', 'ACTIVO')">Activar</button>`
                        }
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    // Tabla Vehículos
    document.getElementById('tablaVehiculos').innerHTML = db.vehiculos.map(v => {
        const rep = db.repartidores.find(r => r.id === v.repartidorId);
        return `
            <tr>
                <td><span class="plate-pill">${v.placa}</span></td>
                <td><strong>${v.tipo}</strong> — ${v.marca} (${v.color})</td>
                <td>${rep ? rep.nombre : 'N/A'}</td>
                <td>${v.activo ? '<span class="badge badge-active">Vehículo Activo</span>' : '<span class="badge badge-info">Secundario</span>'}</td>
                <td>
                    ${!v.activo ? `<button class="btn btn-outline btn-sm" onclick="activarVehiculo('${v.id}')">Marcar como Activo</button>` : '<span class="text-muted">En uso</span>'}
                </td>
            </tr>
        `;
    }).join('');

    // Tabla Pedidos
    const activosOpts = db.repartidores.filter(r => r.estado === 'ACTIVO');
    document.getElementById('tablaPedidos').innerHTML = db.pedidos.map(p => {
        const rep = db.repartidores.find(r => r.id === p.repartidorId);
        const veh = db.vehiculos.find(v => v.id === p.vehiculoId);
        const badgeP = p.estado === 'EN_CAMINO' ? 'badge-info' : (p.estado === 'ENTREGADO' ? 'badge-active' : 'badge-err');
        const link = `cliente.html?pedido=${p.id}`;
        return `
            <tr>
                <td><strong>${p.id}</strong><div class="text-muted">${p.asignadoEn}</div></td>
                <td><strong>${p.cliente}</strong><div class="text-muted">${p.direccion}</div></td>
                <td>
                    ${rep ? rep.nombre : 'N/A'}
                    ${rep && rep.estado !== 'ACTIVO' ? ` <span class="badge badge-suspended">${rep.estado}</span>` : ''}
                    <br>${veh ? `<span class="plate-pill">${veh.placa}</span>` : ''}
                </td>
                <td><span class="badge ${badgeP}">${p.estado.replace('_', ' ')}</span></td>
                <td>
                    <div style="display:flex; gap:0.4rem; flex-wrap:wrap; align-items:center;">
                        <a href="${link}" target="_blank" class="btn btn-gold btn-sm">📱 Abrir Cliente</a>
                        ${p.estado === 'EN_CAMINO' ? `
                            <select class="form-control" style="width:auto; padding:0.35rem; font-size:0.8rem;" onchange="if(this.value) reasignar('${p.id}', this.value)">
                                <option value="">Reasignar (HU-10)...</option>
                                ${activosOpts.map(a => `<option value="${a.id}">${a.nombre}</option>`).join('')}
                            </select>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    // Tabla Incidentes (HU-19)
    document.getElementById('tablaIncidentes').innerHTML = db.incidentes.length === 0
        ? `<tr><td colspan="6" class="text-center text-muted">No hay incidentes registrados.</td></tr>`
        : db.incidentes.map(inc => `
            <tr>
                <td><strong>${inc.id}</strong><div class="text-muted">${inc.fecha}</div></td>
                <td>${inc.pedidoId}</td>
                <td>${inc.repartidorNombre}</td>
                <td><strong>${inc.motivo}</strong><div class="text-muted">${inc.comentario}</div>${inc.resolucion ? `<div style="color:var(--ok-text); font-size:0.8rem; margin-top:0.2rem;">Resolución: ${inc.resolucion}</div>` : ''}</td>
                <td><span class="badge ${inc.estado === 'ABIERTO' ? 'badge-err' : 'badge-active'}">${inc.estado}</span></td>
                <td>
                    ${inc.estado === 'ABIERTO' ? `
                        <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                            <button class="btn btn-danger btn-sm" onclick="atenderIncidente('${inc.id}', true)">Suspender y Cerrar</button>
                            <button class="btn btn-outline btn-sm" onclick="atenderIncidente('${inc.id}', false)">Solo Cerrar</button>
                        </div>
                    ` : '<span class="text-muted">Cerrado</span>'}
                </td>
            </tr>
        `).join('');

    // Tabla Auditoría (HU-21)
    const filtro = document.getElementById('filtroResultado').value;
    const listVer = filtro === 'TODOS' ? db.verificaciones : db.verificaciones.filter(v => v.resultado === filtro);
    document.getElementById('tablaAuditoria').innerHTML = listVer.map(v => {
        const bClass = (v.resultado === 'VERIFICADO' || v.resultado === 'ENTREGADO') ? 'badge-ok' : 'badge-err';
        return `
            <tr>
                <td>${v.fecha}</td>
                <td><strong>${v.pedidoId}</strong></td>
                <td>${v.repartidorNombre}</td>
                <td>${v.metodo}</td>
                <td><span class="badge ${bClass}">${v.resultado}</span></td>
                <td>${v.detalle}<div class="text-muted">${v.ubicacion}</div></td>
            </tr>
        `;
    }).join('');
}

function cambiarEstado(repId, estado) {
    VeriQRStore.setRepartidorStatus(repId, estado);
    renderAll();
    showToast(`Estado actualizado a ${estado}. Efecto inmediato en verificaciones.`);
}

function activarVehiculo(vehId) {
    VeriQRStore.setVehiculoActivo(vehId);
    renderAll();
    showToast('Vehículo activo actualizado.');
}

function reasignar(pedidoId, nuevoRepId) {
    const res = VeriQRStore.reassignPedido(pedidoId, nuevoRepId);
    if (!res.ok) { alert(res.error); return; }
    renderAll();
    showToast(`Pedido ${pedidoId} reasignado. El repartidor anterior ya no es válido.`);
}

function atenderIncidente(incId, suspender) {
    const resText = suspender
        ? 'Repartidor suspendido preventivamente por Soporte y cliente contactado.'
        : 'Incidente verificado y cerrado por Soporte.';
    VeriQRStore.resolveIncidente(incId, resText, suspender);
    renderAll();
    showToast(suspender ? 'Repartidor suspendido e incidente cerrado.' : 'Incidente cerrado.');
}

// MODAL QR (HU-05, HU-06, HU-07)
function abrirModalQR(repId) {
    selectedQRRepId = repId;
    const db = VeriQRStore.getDB();
    const rep = db.repartidores.find(r => r.id === repId);
    const veh = VeriQRStore.getVehiculoActivo(repId);
    if (!rep) return;

    document.getElementById('qrModalFoto').src = rep.foto;
    document.getElementById('qrModalNombre').textContent = rep.nombre;
    document.getElementById('qrModalPlaca').textContent = veh ? veh.placa : 'SIN PLACA';
    document.getElementById('qrModalToken').textContent = rep.qrToken;
    document.getElementById('qrModalCorto').textContent = rep.codigoCorto;

    renderQRToElement(document.getElementById('qrCanvasContainer'), rep.qrToken);
    document.getElementById('modalQR').classList.add('active');
}

function cerrarModalQR() {
    document.getElementById('modalQR').classList.remove('active');
}

function descargarPNG() {
    const container = document.getElementById('qrCanvasContainer');
    const canvas = container.querySelector('canvas');
    const img = container.querySelector('img');
    const url = canvas ? canvas.toDataURL('image/png') : (img ? img.src : null);
    if (!url) { alert('No se pudo exportar el QR.'); return; }
    const a = document.createElement('a');
    a.href = url;
    a.download = `VeriQR_${document.getElementById('qrModalToken').textContent}.png`;
    a.click();
    showToast('QR descargado en formato PNG.');
}

function revocarQRActual() {
    if (!selectedQRRepId) return;
    const motivo = document.getElementById('motivoRevocar').value || 'Pérdida o sospecha de clonación';
    if (!confirm('¿Confirmas revocar el QR actual? Dejará de funcionar de inmediato y se emitirá un nuevo token.')) return;
    const res = VeriQRStore.revokeAndReissueQR(selectedQRRepId, motivo, currentSession.name);
    if (res.ok) {
        document.getElementById('motivoRevocar').value = '';
        renderAll();
        abrirModalQR(selectedQRRepId);
        showToast(`QR anterior revocado. Nuevo token activo: ${res.data.qrToken}`);
    }
}

function exportarCSV() {
    const db = VeriQRStore.getDB();
    const rows = [['ID', 'Fecha', 'Pedido', 'Repartidor', 'Metodo', 'Resultado', 'Detalle']];
    db.verificaciones.forEach(v => rows.push([v.id, v.fecha, v.pedidoId, v.repartidorNombre, v.metodo, v.resultado, v.detalle]));
    const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Reporte_Cumplimiento_VeriQR.csv';
    a.click();
    showToast('Reporte exportado en CSV (compatible con Excel).');
}
