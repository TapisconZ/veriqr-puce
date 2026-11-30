/* ==========================================================================
   VeriQR Cliente Móvil — Escáner QR, Contraste Visual y Alertas
   ========================================================================== */
let currentPedidoId = null;
let html5QrCode = null;

function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3500);
}

window.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    await VeriQRStore.syncFromServer();
    const db = VeriQRStore.getDB();

    currentPedidoId = params.get('pedido') || (db.pedidos[0] ? db.pedidos[0].id : null);
    renderPedido();

    // Sincronización en tiempo real con la PC (nuevos repartidores, nuevos pedidos, suspensiones)
    window.addEventListener('storage', () => renderPedido());
    VeriQRStore.startRealtimeSync(() => renderPedido(), 1500);
});

function cambiarPedidoDemo(pedidoId) {
    detenerCamaraQR();
    currentPedidoId = pedidoId;
    document.getElementById('resultSection').classList.add('hidden');
    document.getElementById('inputCodigoManual').value = '';
    renderPedido();
}

function renderPedido() {
    const db = VeriQRStore.getDB();
    const sel = document.getElementById('selectorPedidoDemo');
    if (sel) {
        sel.innerHTML = db.pedidos.map(p => `<option value="${p.id}">${p.id} (${p.estado})</option>`).join('');
    }
    let pedido = db.pedidos.find(p => p.id === currentPedidoId);
    if (!pedido && db.pedidos.length > 0) {
        pedido = db.pedidos[0];
        currentPedidoId = pedido.id;
    }
    if (sel && currentPedidoId) sel.value = currentPedidoId;
    if (!pedido) {
        document.getElementById('cliPedidoId').textContent = 'Sin pedidos';
        document.getElementById('cliDestino').textContent = 'No se encontró el pedido solicitado.';
        return;
    }

    const rep = db.repartidores.find(r => r.id === pedido.repartidorId);
    const veh = db.vehiculos.find(v => v.id === pedido.vehiculoId) || (rep ? VeriQRStore.getVehiculoActivo(rep.id) : null);

    document.getElementById('cliPedidoId').textContent = `Pedido #${pedido.id}`;
    const estBadge = document.getElementById('cliPedidoEstado');
    estBadge.textContent = pedido.estado.replace('_', ' ');
    estBadge.className = 'badge ' + (pedido.estado === 'EN_CAMINO' ? 'badge-warn' : (pedido.estado === 'ENTREGADO' ? 'badge-active' : 'badge-err'));

    document.getElementById('cliDestino').textContent = `Entrega para ${pedido.cliente} • ${pedido.direccion}`;

    if (rep) {
        // HU-11 / HU-25: Solo datos mínimos (nombre de pila + inicial, nunca cédula)
        const partes = rep.nombre.split(' ');
        const nombreMin = partes[0] + (partes[1] ? ' ' + partes[1][0] + '.' : '');
        document.getElementById('cliDriverFoto').src = rep.foto;
        document.getElementById('cliDriverNombre').textContent = nombreMin;
    }
    if (veh) {
        document.getElementById('cliVehiculoInfo').textContent = `${veh.tipo} ${veh.marca} • Color ${veh.color}`;
        document.getElementById('cliPlaca').textContent = `PLACA: ${veh.placa}`;
    }

    // Construir botones del Simulador con datos reales actuales
    const otroRep = db.repartidores.find(r => r.id !== pedido.repartidorId && r.estado === 'ACTIVO');
    const revocado = db.qrRevocados[0];
    const demoBox = document.getElementById('demoButtons');
    demoBox.innerHTML = `
        <button class="btn btn-success btn-sm" onclick="procesarLectura('${rep ? rep.qrToken : ''}', 'Simulación QR')">
            ✅ Escanear QR del repartidor asignado (${rep ? rep.nombre.split(' ')[0] : ''})
        </button>
        ${otroRep ? `
            <button class="btn btn-danger btn-sm" onclick="procesarLectura('${otroRep.qrToken}', 'Simulación QR')">
                🚨 Escanear QR de OTRO repartidor (${otroRep.nombre.split(' ')[0]} - Suplantación)
            </button>` : ''
        }
        <button class="btn btn-outline btn-sm" onclick="procesarLectura('${revocado ? revocado.token : 'VQR-REV0-0001'}', 'Simulación QR')">
            🚫 Escanear QR Revocado / Robado (HU-07)
        </button>
    `;
}

// HU-13: Escáner QR real con cámara web
function iniciarCamaraQR() {
    const readerEl = document.getElementById('qr-reader');
    const errBox = document.getElementById('cameraErrorBox');
    errBox.classList.add('hidden');

    if (typeof Html5Qrcode === 'undefined') {
        errBox.innerHTML = '<strong>Escáner sin conexión:</strong> No se pudo cargar el módulo de cámara. Usa el <strong>código corto de respaldo (HU-14)</strong> o el simulador de demostración abajo.';
        errBox.classList.remove('hidden');
        return;
    }

    readerEl.classList.remove('hidden');
    document.getElementById('btnIniciarCamara').classList.add('hidden');
    document.getElementById('btnDetenerCamara').classList.remove('hidden');

    html5QrCode = new Html5Qrcode('qr-reader');
    html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
            detenerCamaraQR();
            procesarLectura(decodedText, 'Cámara Web QR');
        },
        () => {}
    ).catch(() => {
        detenerCamaraQR();
        errBox.innerHTML = '<strong>Permiso de cámara denegado o no disponible (HU-13):</strong> Para usar la cámara, otorga permisos en tu navegador o abre el proyecto desde <code>http://localhost:8000</code>. Mientras tanto, pídele al repartidor su <strong>código corto de 4 dígitos (HU-14)</strong> e ingrésalo abajo.';
        errBox.classList.remove('hidden');
    });
}

function detenerCamaraQR() {
    if (html5QrCode) {
        html5QrCode.stop().then(() => html5QrCode.clear()).catch(() => {});
        html5QrCode = null;
    }
    document.getElementById('qr-reader').classList.add('hidden');
    document.getElementById('btnIniciarCamara').classList.remove('hidden');
    document.getElementById('btnDetenerCamara').classList.add('hidden');
}

// HU-14: Validación por código corto de respaldo
function validarManual() {
    const code = document.getElementById('inputCodigoManual').value.trim();
    if (!code) {
        alert('Ingresa el código corto de 4 dígitos o el token impreso en el casco.');
        return;
    }
    procesarLectura(code, 'Código Manual (HU-14)');
}

// HU-15 & HU-16: Mostrar resultado claro (Verde / Rojo / Amarillo)
function procesarLectura(tokenOrCode, metodo) {
    const res = VeriQRStore.verifyQR(currentPedidoId, tokenOrCode, metodo);
    const sec = document.getElementById('resultSection');
    sec.classList.remove('hidden');

    if (res.status === 'OK') {
        sec.innerHTML = `
            <div class="result-banner status-ok">
                <div class="result-head">
                    <div style="font-size:1.5rem; font-weight:900;">✅ ${res.title.toUpperCase()}</div>
                    <p style="font-size:0.88rem; margin-top:0.25rem;">${res.message}</p>
                </div>

                <img src="${res.repartidor.foto}" class="driver-photo-xl" alt="Foto verificada">
                <h2 style="font-size:1.45rem;">${res.repartidor.nombreCorto}</h2>
                <p class="text-muted" style="font-weight:600;">${res.vehiculo ? `${res.vehiculo.tipo} ${res.vehiculo.marca} (${res.vehiculo.color})` : ''}</p>
                <div class="plate-xl">${res.vehiculo ? res.vehiculo.placa : 'N/A'}</div>

                <div class="contrast-callout">
                    👀 CONTRASTE VISUAL (HU-16): Compara esta foto y la placa con la persona y el vehículo que están frente a ti antes de recibir tu pedido.
                </div>

                <button class="btn btn-success btn-block" onclick="confirmarEntregaSegura()">
                    ✔ CONFIRMAR ENTREGA SEGURA (HU-17)
                </button>
            </div>
        `;
    } else if (res.status === 'WARN') {
        sec.innerHTML = `
            <div class="result-banner status-warn">
                <div class="result-head">
                    <div style="font-size:1.3rem; font-weight:900;">⚠️ ${res.title.toUpperCase()}</div>
                    <p style="font-size:0.9rem; margin-top:0.35rem;">${res.message}</p>
                </div>
            </div>
        `;
    } else {
        sec.innerHTML = `
            <div class="result-banner status-err">
                <div class="result-head">
                    <div style="font-size:1.35rem; font-weight:900;">🚨 ${res.title.toUpperCase()}</div>
                    <p style="font-size:0.9rem; margin-top:0.35rem; font-weight:600;">${res.message}</p>
                </div>

                <div style="text-align:left; background:var(--bg-subtle); padding:1rem; border-radius:8px; border:1px solid var(--border-color);">
                    <h4 style="color:var(--err-text); margin-bottom:0.5rem;">Reportar Repartidor Sospechoso (HU-18)</h4>
                    <div class="form-group">
                        <label for="repMotivo">Motivo de la alerta</label>
                        <select id="repMotivo" class="form-control">
                            <option value="El repartidor no coincide con el pedido">El repartidor no coincide con el pedido</option>
                            <option value="Foto o placa no coincide con la persona presente">Foto o placa no coincide con la persona presente</option>
                            <option value="QR inválido, dañado o revocado">QR inválido, dañado o revocado</option>
                            <option value="Comportamiento sospechoso">Comportamiento sospechoso</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="repComentario">Comentario opcional</label>
                        <input type="text" id="repComentario" class="form-control" placeholder="Describe brevemente lo ocurrido...">
                    </div>
                    <button class="btn btn-danger btn-block" onclick="enviarAlertaSoporte()">
                        🚨 ENVIAR ALERTA A SOPORTE / SEGURIDAD
                    </button>
                </div>
            </div>
        `;
    }

    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function confirmarEntregaSegura() {
    VeriQRStore.confirmEntrega(currentPedidoId);
    renderPedido();
    document.getElementById('resultSection').innerHTML = `
        <div class="result-banner status-ok">
            <div class="result-head">
                <div style="font-size:1.35rem; font-weight:900;">🎉 ¡ENTREGA CONFIRMADA!</div>
                <p style="font-size:0.9rem; margin-top:0.25rem;">Tu verificación y recepción del pedido ${currentPedidoId} quedaron registradas con éxito.</p>
            </div>
        </div>
    `;
    showToast('Entrega confirmada y registrada en auditoría.');
}

function enviarAlertaSoporte() {
    const motivo = document.getElementById('repMotivo').value;
    const comentario = document.getElementById('repComentario').value;
    const inc = VeriQRStore.reportIncidente({ pedidoId: currentPedidoId, motivo, comentario });
    document.getElementById('resultSection').innerHTML = `
        <div class="result-banner status-err">
            <div class="result-head">
                <div style="font-size:1.25rem; font-weight:900;">🛡️ ALERTA ENVIADA (${inc.id})</div>
                <p style="font-size:0.9rem; margin-top:0.25rem;">El equipo de Soporte/Seguridad fue notificado de inmediato. No recibas el pedido hasta recibir indicaciones.</p>
            </div>
        </div>
    `;
    showToast('Alerta enviada al Panel de Soporte en tiempo real.');
}
