/* ==========================================================================
   VeriQR Store - Capa de Datos, Seguridad y Auditoría en localStorage
   ========================================================================== */
const DB_KEY = 'veriqr_puce_db_v1';
const SESSION_KEY = 'veriqr_puce_session_v1';

// Avatares SVG nítidos precargados (funcionan 100% offline sin links rotos)
function makeAvatarSVG(initials, bgHex, shirtHex) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
        <rect width="240" height="240" fill="${bgHex}"/>
        <circle cx="120" cy="92" r="46" fill="#FDE68A"/>
        <path d="M40 235 C45 170 85 152 120 152 C155 152 195 170 200 235 Z" fill="${shirtHex}"/>
        <text x="120" y="106" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="#1E293B" text-anchor="middle">${initials}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function generateOpaqueToken() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const part = (n) => Array.from({length: n}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    return `VQR-${part(4)}-${part(4)}`;
}

function generateShortCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
}

function nowISO() {
    const d = new Date();
    return d.toLocaleDateString('es-EC') + ' ' + d.toLocaleTimeString('es-EC', {hour: '2-digit', minute: '2-digit', second: '2-digit'});
}

function getDefaultData() {
    return {
        users: [
            { email: 'admin@puce.edu.ec', pass: 'admin123', name: 'Brandon Reyes (Admin)', role: 'ADMINISTRADOR' },
            { email: 'soporte@puce.edu.ec', pass: 'soporte123', name: 'Jhayr Jácome (Soporte)', role: 'SOPORTE' }
        ],
        repartidores: [
            {
                id: 'REP-01',
                nombre: 'Carlos Mendoza',
                cedula: '1004521890',
                telefono: '0991234567',
                foto: makeAvatarSVG('CM', '#DBEAFE', '#1D4ED8'),
                estado: 'ACTIVO', // ACTIVO | SUSPENDIDO | BLOQUEADO
                qrToken: 'VQR-8F3A-91C2',
                codigoCorto: '4821',
                qrEmitido: '25/11/2026 08:30:00'
            },
            {
                id: 'REP-02',
                nombre: 'María Andrade',
                cedula: '1003987412',
                telefono: '0987654321',
                foto: makeAvatarSVG('MA', '#FCE7F3', '#BE185D'),
                estado: 'ACTIVO',
                qrToken: 'VQR-4D7E-20B8',
                codigoCorto: '9032',
                qrEmitido: '25/11/2026 09:00:00'
            },
            {
                id: 'REP-03',
                nombre: 'Luis Paredes',
                cedula: '1719845201',
                telefono: '0998877665',
                foto: makeAvatarSVG('LP', '#FEE2E2', '#991B1B'),
                estado: 'SUSPENDIDO',
                qrToken: 'VQR-1A9C-55F0',
                codigoCorto: '3310',
                qrEmitido: '20/11/2026 11:15:00'
            }
        ],
        vehiculos: [
            { id: 'VEH-01', repartidorId: 'REP-01', tipo: 'Moto', marca: 'Honda CB125', color: 'Roja', placa: 'IBA-4821', activo: true },
            { id: 'VEH-02', repartidorId: 'REP-02', tipo: 'Moto', marca: 'Yamaha FZ', color: 'Negra', placa: 'IBB-9032', activo: true },
            { id: 'VEH-03', repartidorId: 'REP-03', tipo: 'Automóvil', marca: 'Chevrolet Spark', color: 'Blanco', placa: 'PBC-3310', activo: true }
        ],
        qrRevocados: [
            { token: 'VQR-REV0-0001', codigoCorto: '0001', repartidorId: 'REP-01', motivo: 'Pérdida de casco anterior', fecha: '22/11/2026 14:10:00', usuario: 'Brandon Reyes (Admin)' }
        ],
        pedidos: [
            {
                id: 'PED-2026-01',
                cliente: 'Ana Morales',
                direccion: 'Av. Mariano Acosta y Fray Vacas Galindo, Ibarra',
                repartidorId: 'REP-01',
                vehiculoId: 'VEH-01',
                estado: 'EN_CAMINO', // EN_CAMINO | ENTREGADO | CANCELADO
                asignadoEn: '25/11/2026 16:40:00',
                verificado: false
            },
            {
                id: 'PED-2026-02',
                cliente: 'Diego Cevallos',
                direccion: 'Calle Bolívar y Oviedo, Parque Pedro Moncayo',
                repartidorId: 'REP-02',
                vehiculoId: 'VEH-02',
                estado: 'EN_CAMINO',
                asignadoEn: '25/11/2026 16:55:00',
                verificado: false
            },
            {
                id: 'PED-2026-03',
                cliente: 'Sofía Ruiz',
                direccion: 'San Antonio de Ibarra, Calle 27 de Noviembre',
                repartidorId: 'REP-01',
                vehiculoId: 'VEH-01',
                estado: 'ENTREGADO',
                asignadoEn: '25/11/2026 13:20:00',
                verificado: true
            }
        ],
        verificaciones: [
            {
                id: 'VER-001',
                fecha: '25/11/2026 13:42:10',
                pedidoId: 'PED-2026-03',
                repartidorNombre: 'Carlos Mendoza',
                metodo: 'Escáner QR',
                resultado: 'VERIFICADO',
                detalle: 'Identidad verificada y entrega confirmada por el cliente',
                ubicacion: 'Ibarra, Imbabura (Aprox.)'
            }
        ],
        incidentes: [
            {
                id: 'INC-001',
                fecha: '24/11/2026 19:15:00',
                pedidoId: 'PED-2026-00',
                repartidorId: 'REP-03',
                repartidorNombre: 'Luis Paredes',
                motivo: 'Placa del vehículo no coincide con la pantalla',
                comentario: 'Llegó en otra moto sin placa visible.',
                estado: 'CERRADO',
                resolucion: 'Repartidor suspendido preventivamente (HU-04).'
            }
        ]
    };
}

let _veriqrPendingSaves = 0;

const VeriQRStore = {
    getDB() {
        const raw = localStorage.getItem(DB_KEY);
        if (!raw) {
            const def = getDefaultData();
            def._version = Date.now();
            localStorage.setItem(DB_KEY, JSON.stringify(def));
            return def;
        }
        try {
            return JSON.parse(raw);
        } catch (e) {
            const def = getDefaultData();
            def._version = Date.now();
            localStorage.setItem(DB_KEY, JSON.stringify(def));
            return def;
        }
    },

    saveDB(db) {
        db._version = Date.now();
        const serialized = JSON.stringify(db);
        localStorage.setItem(DB_KEY, serialized);
        this.pushToServer(serialized);
    },

    async pushToServer(serializedJson) {
        _veriqrPendingSaves++;
        try {
            await fetch('/api/db', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'ngrok-skip-browser-warning': 'true'
                },
                body: serializedJson
            });
        } catch (e) {
            // Si corre sin server.py, continúa funcionando con localStorage local
        } finally {
            _veriqrPendingSaves = Math.max(0, _veriqrPendingSaves - 1);
        }
    },

    async syncFromServer() {
        if (_veriqrPendingSaves > 0) return false;
        try {
            const resp = await fetch('/api/db?t=' + Date.now(), {
                cache: 'no-store',
                headers: { 'ngrok-skip-browser-warning': 'true' }
            });
            if (resp.status === 404) {
                const localDb = this.getDB();
                await this.pushToServer(JSON.stringify(localDb));
                return false;
            }
            if (!resp.ok) return false;
            const serverDb = await resp.json();
            if (!serverDb || !Array.isArray(serverDb.repartidores)) return false;

            const currentRaw = localStorage.getItem(DB_KEY);
            const serverRaw = JSON.stringify(serverDb);
            if (currentRaw !== serverRaw) {
                localStorage.setItem(DB_KEY, serverRaw);
                return true;
            }
            return false;
        } catch (e) {
            return false;
        }
    },

    startRealtimeSync(onChange, intervalMs = 1500) {
        return setInterval(async () => {
            const changed = await this.syncFromServer();
            if (changed && typeof onChange === 'function') {
                onChange();
            }
        }, intervalMs);
    },

    resetDemo() {
        const def = getDefaultData();
        this.saveDB(def);
        return def;
    },

    // HU-23: Sesión y Roles
    login(email, pass) {
        const db = this.getDB();
        const user = db.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.pass === pass);
        if (!user) return null;
        const session = { email: user.email, name: user.name, role: user.role, loginAt: nowISO() };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        return session;
    },

    getSession() {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
    },

    logout() {
        localStorage.removeItem(SESSION_KEY);
    },

    // HU-01: Registrar repartidor (cédula única + foto obligatoria)
    addRepartidor({ nombre, cedula, telefono, foto }) {
        const db = this.getDB();
        const cleanCed = cedula.trim();
        if (!/^\d{10}$/.test(cleanCed)) {
            return { ok: false, error: 'La cédula debe contener exactamente 10 dígitos numéricos.' };
        }
        if (db.repartidores.some(r => r.cedula === cleanCed)) {
            return { ok: false, error: `Ya existe un repartidor registrado con la cédula ${cleanCed}.` };
        }
        if (!foto) {
            return { ok: false, error: 'La fotografía del rostro es obligatoria (HU-01).' };
        }

        const newRep = {
            id: 'REP-' + String(db.repartidores.length + 1).padStart(2, '0'),
            nombre: nombre.trim(),
            cedula: cleanCed,
            telefono: telefono.trim(),
            foto: foto,
            estado: 'ACTIVO',
            qrToken: generateOpaqueToken(),
            codigoCorto: generateShortCode(),
            qrEmitido: nowISO()
        };
        db.repartidores.push(newRep);
        this.saveDB(db);
        return { ok: true, data: newRep };
    },

    // HU-04: Gestión de estados
    setRepartidorStatus(repId, nuevoEstado) {
        const db = this.getDB();
        const rep = db.repartidores.find(r => r.id === repId);
        if (!rep) return { ok: false, error: 'Repartidor no encontrado.' };
        rep.estado = nuevoEstado;
        this.saveDB(db);
        return { ok: true, data: rep };
    },

    // HU-02: Registrar vehículo (placa única y formato Ecuador)
    addVehiculo({ repartidorId, tipo, marca, color, placa }) {
        const db = this.getDB();
        const cleanPlaca = placa.trim().toUpperCase();
        if (!/^[A-Z]{2,3}-\d{3,4}$/.test(cleanPlaca)) {
            return { ok: false, error: 'Formato de placa inválido. Usa formato Ecuador ej: IBA-4821 o AA-123.' };
        }
        if (db.vehiculos.some(v => v.placa === cleanPlaca)) {
            return { ok: false, error: `La placa ${cleanPlaca} ya está registrada en el sistema.` };
        }

        // Desactivar vehículos anteriores de ese repartidor para activar el nuevo
        db.vehiculos.forEach(v => {
            if (v.repartidorId === repartidorId) v.activo = false;
        });

        const newVeh = {
            id: 'VEH-' + String(db.vehiculos.length + 1).padStart(2, '0'),
            repartidorId,
            tipo,
            marca: marca.trim(),
            color: color.trim(),
            placa: cleanPlaca,
            activo: true
        };
        db.vehiculos.push(newVeh);
        this.saveDB(db);
        return { ok: true, data: newVeh };
    },

    setVehiculoActivo(vehId) {
        const db = this.getDB();
        const target = db.vehiculos.find(v => v.id === vehId);
        if (!target) return;
        db.vehiculos.forEach(v => {
            if (v.repartidorId === target.repartidorId) v.activo = (v.id === vehId);
        });
        this.saveDB(db);
    },

    getVehiculoActivo(repId) {
        const db = this.getDB();
        return db.vehiculos.find(v => v.repartidorId === repId && v.activo) ||
               db.vehiculos.find(v => v.repartidorId === repId) || null;
    },

    // HU-07: Revocar y reemitir QR
    revokeAndReissueQR(repId, motivo, usuario) {
        const db = this.getDB();
        const rep = db.repartidores.find(r => r.id === repId);
        if (!rep) return { ok: false, error: 'Repartidor no encontrado.' };

        db.qrRevocados.unshift({
            token: rep.qrToken,
            codigoCorto: rep.codigoCorto,
            repartidorId: rep.id,
            motivo: motivo.trim() || 'Revocación preventiva por seguridad',
            fecha: nowISO(),
            usuario: usuario || 'Administrador'
        });

        rep.qrToken = generateOpaqueToken();
        rep.codigoCorto = generateShortCode();
        rep.qrEmitido = nowISO();

        this.saveDB(db);
        return { ok: true, data: rep };
    },

    // HU-09: Crear / Asignar pedido (bloquea suspendidos)
    createPedido({ cliente, direccion, repartidorId }) {
        const db = this.getDB();
        const rep = db.repartidores.find(r => r.id === repartidorId);
        if (!rep) return { ok: false, error: 'Selecciona un repartidor válido.' };
        if (rep.estado !== 'ACTIVO') {
            return { ok: false, error: `No se puede asignar el pedido: ${rep.nombre} se encuentra ${rep.estado} (HU-09).` };
        }
        const veh = this.getVehiculoActivo(rep.id);
        if (!veh) {
            return { ok: false, error: `El repartidor ${rep.nombre} no tiene un vehículo registrado (HU-02).` };
        }

        const num = String(db.pedidos.length + 1).padStart(2, '0');
        const pedido = {
            id: `PED-2026-${num}`,
            cliente: cliente.trim(),
            direccion: direccion.trim(),
            repartidorId: rep.id,
            vehiculoId: veh.id,
            estado: 'EN_CAMINO',
            asignadoEn: nowISO(),
            verificado: false
        };
        db.pedidos.unshift(pedido);
        this.saveDB(db);
        return { ok: true, data: pedido };
    },

    // HU-10: Reasignar pedido a otro repartidor
    reassignPedido(pedidoId, nuevoRepId) {
        const db = this.getDB();
        const pedido = db.pedidos.find(p => p.id === pedidoId);
        const rep = db.repartidores.find(r => r.id === nuevoRepId);
        if (!pedido || !rep) return { ok: false, error: 'Pedido o repartidor inválido.' };
        if (rep.estado !== 'ACTIVO') return { ok: false, error: `El repartidor ${rep.nombre} no está ACTIVO.` };
        const veh = this.getVehiculoActivo(rep.id);
        if (!veh) return { ok: false, error: `${rep.nombre} no tiene vehículo registrado.` };

        pedido.repartidorId = rep.id;
        pedido.vehiculoId = veh.id;
        pedido.asignadoEn = nowISO();
        pedido.verificado = false;
        this.saveDB(db);
        return { ok: true, data: pedido };
    },

    // HU-15: Motor de Verificación Cruzada (Token/Código + Estado + Pedido)
    verifyQR(pedidoId, inputCode, metodo = 'Escáner QR') {
        const db = this.getDB();
        const code = (inputCode || '').trim().toUpperCase();
        const pedido = db.pedidos.find(p => p.id === pedidoId);

        const logAudit = (repName, resultado, detalle) => {
            db.verificaciones.unshift({
                id: 'VER-' + String(db.verificaciones.length + 1).padStart(3, '0'),
                fecha: nowISO(),
                pedidoId: pedidoId || 'N/A',
                repartidorNombre: repName || 'Desconocido',
                metodo,
                resultado,
                detalle,
                ubicacion: 'Ibarra, Imbabura (Aprox.)'
            });
            this.saveDB(db);
        };

        if (!pedido) {
            logAudit('N/A', 'FALLIDO', 'Pedido inexistente');
            return { status: 'ERR', title: 'Pedido no encontrado', message: 'El enlace de pedido no es válido en el sistema.' };
        }

        // 1. Verificar si el pedido ya fue entregado o cancelado (HU-15)
        if (pedido.estado === 'ENTREGADO') {
            logAudit('N/A', 'PEDIDO_CERRADO', 'Intento de verificación sobre pedido ya entregado');
            return { status: 'WARN', title: 'Pedido ya entregado', message: `El pedido ${pedido.id} ya figura como ENTREGADO y verificado anteriormente.` };
        }
        if (pedido.estado === 'CANCELADO') {
            logAudit('N/A', 'PEDIDO_CERRADO', 'Intento de verificación sobre pedido cancelado');
            return { status: 'WARN', title: 'Pedido cancelado', message: `El pedido ${pedido.id} fue cancelado y no requiere recepción.` };
        }

        // 2. Verificar si el QR fue revocado (HU-07 / HU-15)
        const revocado = db.qrRevocados.find(r => r.token === code || r.codigoCorto === code);
        if (revocado) {
            const repRev = db.repartidores.find(r => r.id === revocado.repartidorId);
            logAudit(repRev ? repRev.nombre : 'Desconocido', 'QR_REVOCADO', `QR revocado (${revocado.motivo})`);
            return {
                status: 'ERR',
                title: 'QR Revocado / Inválido',
                message: `Este código QR fue anulado el ${revocado.fecha} (Motivo: ${revocado.motivo}). NO recibas ni entregues el pedido.`
            };
        }

        // 3. Buscar repartidor por token opaco o código corto de respaldo (HU-14)
        const repEscaneado = db.repartidores.find(r => r.qrToken === code || r.codigoCorto === code);
        if (!repEscaneado) {
            logAudit('Desconocido', 'QR_INVALIDO', `Código no reconocido: ${code}`);
            return {
                status: 'ERR',
                title: 'Código QR Inválido',
                message: 'El código escaneado no pertenece a ningún repartidor oficial registrado. NO recibas el pedido.'
            };
        }

        // 4. Verificar estado del repartidor (HU-04 / HU-15)
        if (repEscaneado.estado !== 'ACTIVO') {
            logAudit(repEscaneado.nombre, 'REPARTIDOR_SUSPENDIDO', `Repartidor con estado ${repEscaneado.estado}`);
            return {
                status: 'ERR',
                title: `Repartidor ${repEscaneado.estado}`,
                message: `ALERTA: ${repEscaneado.nombre} está actualmente ${repEscaneado.estado} y NO tiene autorización para realizar entregas.`
            };
        }

        // 5. Contraste cruzado contra el pedido específico (Nota de diseño anti-copia / HU-15)
        if (repEscaneado.id !== pedido.repartidorId) {
            const repEsperado = db.repartidores.find(r => r.id === pedido.repartidorId);
            logAudit(repEscaneado.nombre, 'NO_COINCIDE', `Escaneado ${repEscaneado.nombre}, pero pedido asignado a ${repEsperado ? repEsperado.nombre : 'otro'}`);
            return {
                status: 'ERR',
                title: '¡ALERTA! El repartidor NO coincide',
                message: `El QR pertenece a otro repartidor (${repEscaneado.nombre.split(' ')[0]}), pero NO es la persona asignada a tu pedido ${pedido.id}. Posible suplantación o error de entrega. No recibas ni entregues el pedido.`
            };
        }

        // 6. ¡IDENTIDAD VERIFICADA! (VERDE - HU-15 y HU-16)
        const veh = db.vehiculos.find(v => v.id === pedido.vehiculoId) || this.getVehiculoActivo(repEscaneado.id);
        logAudit(repEscaneado.nombre, 'VERIFICADO', `Verificación exitosa para ${pedido.id}`);
        return {
            status: 'OK',
            title: 'Identidad Verificada',
            message: 'El código QR del casco coincide exactamente con el repartidor autorizado para tu pedido.',
            repartidor: {
                nombreCorto: repEscaneado.nombre.split(' ')[0] + ' ' + (repEscaneado.nombre.split(' ')[1]?.[0] || '') + '.',
                foto: repEscaneado.foto
            },
            vehiculo: veh
        };
    },

    // HU-17: Confirmar entrega segura
    confirmEntrega(pedidoId) {
        const db = this.getDB();
        const pedido = db.pedidos.find(p => p.id === pedidoId);
        if (!pedido) return false;
        pedido.estado = 'ENTREGADO';
        pedido.verificado = true;
        const rep = db.repartidores.find(r => r.id === pedido.repartidorId);
        db.verificaciones.unshift({
            id: 'VER-' + String(db.verificaciones.length + 1).padStart(3, '0'),
            fecha: nowISO(),
            pedidoId,
            repartidorNombre: rep ? rep.nombre : 'N/A',
            metodo: 'Confirmación Cliente',
            resultado: 'ENTREGADO',
            detalle: 'Cliente confirmó recepción segura tras verificación (HU-17)',
            ubicacion: 'Ibarra, Imbabura (Aprox.)'
        });
        this.saveDB(db);
        return true;
    },

    // HU-18: Reportar repartidor sospechoso
    reportIncidente({ pedidoId, motivo, comentario }) {
        const db = this.getDB();
        const pedido = db.pedidos.find(p => p.id === pedidoId);
        const rep = pedido ? db.repartidores.find(r => r.id === pedido.repartidorId) : null;
        const inc = {
            id: 'INC-' + String(db.incidentes.length + 1).padStart(3, '0'),
            fecha: nowISO(),
            pedidoId: pedidoId || 'N/A',
            repartidorId: rep ? rep.id : null,
            repartidorNombre: rep ? rep.nombre : 'No identificado',
            motivo,
            comentario: (comentario || '').trim() || 'Sin comentario adicional.',
            estado: 'ABIERTO',
            resolucion: ''
        };
        db.incidentes.unshift(inc);
        this.saveDB(db);
        return inc;
    },

    // HU-19: Resolver incidente (con opción de suspender repartidor al instante)
    resolveIncidente(incId, resolucion, suspenderRep = false) {
        const db = this.getDB();
        const inc = db.incidentes.find(i => i.id === incId);
        if (!inc) return;
        inc.estado = 'CERRADO';
        inc.resolucion = resolucion || 'Incidente atendido y cerrado por Soporte.';
        if (suspenderRep && inc.repartidorId) {
            const rep = db.repartidores.find(r => r.id === inc.repartidorId);
            if (rep) rep.estado = 'SUSPENDIDO';
        }
        this.saveDB(db);
    }
};

// ==========================================================================
// GENERADOR DE QR CON FALLBACK OFFLINE DETERMINÍSTICO
// (Usa QRCode.js si hay internet; si no hay internet dibuja una matriz QR en Canvas)
// ==========================================================================
function renderQRToElement(containerEl, text) {
    containerEl.innerHTML = '';
    if (typeof QRCode !== 'undefined') {
        new QRCode(containerEl, {
            text: text,
            width: 170,
            height: 170,
            colorDark: '#000000',
            colorLight: '#FFFFFF',
            correctLevel: QRCode.CorrectLevel.H
        });
        return;
    }
    // Fallback offline limpio en Canvas (simula matriz de alto contraste para demo sin internet)
    const canvas = document.createElement('canvas');
    canvas.width = 170;
    canvas.height = 170;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 170, 170);
    ctx.fillStyle = '#000000';

    const size = 21;
    const cell = Math.floor(150 / size);
    const offset = 10;

    const drawFinder = (r, c) => {
        ctx.fillRect(offset + c * cell, offset + r * cell, 7 * cell, 7 * cell);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(offset + (c + 1) * cell, offset + (r + 1) * cell, 5 * cell, 5 * cell);
        ctx.fillStyle = '#000000';
        ctx.fillRect(offset + (c + 2) * cell, offset + (r + 2) * cell, 3 * cell, 3 * cell);
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            const inFinder = (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
            if (!inFinder) {
                const bit = ((hash >>> ((r * 3 + c * 7) % 24)) ^ (r * 13 + c * 17)) & 1;
                if (bit) ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
            }
        }
    }
    containerEl.appendChild(canvas);
}
