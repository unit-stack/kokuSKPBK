/**
 * =========================================================================
 * ADAPTER CLOUDFLARE WORKER + D1 DATABASE (REST API) UNTUK GITHUB PAGES
 * Menggantikan Firebase Realtime Database & `google.script.run`.
 * =========================================================================
 */

// TUKAR URL INI kepada URL Cloudflare Worker anda!
// Pastikan bermula dengan 'https://' dan berakhir dengan '/' (tanpa tanda '?')
const CF_API_CONFIG = {
  baseUrl: 'https://skbukoku-api.wanfaizsp16.workers.dev/'
};/**
 * =========================================================================
 * BACKEND CLOUDFLARE WORKER + D1 DATABASE (SQL)
 * Binding D1 yang diperlukan pada Cloudflare Worker: DB
 *
 * SQL untuk cipta jadual di D1 Console:
 * CREATE TABLE IF NOT EXISTS records (
 *   collection TEXT NOT NULL,
 *   id TEXT NOT NULL,
 *   data TEXT NOT NULL,
 *   updated_at TEXT NOT NULL,
 *   PRIMARY KEY (collection, id)
 * );
 * =========================================================================
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const parts = url.pathname.split('/').filter(Boolean); // ['api', collection, id?]

    if (parts[0] !== 'api' || !parts[1]) {
      return jsonResponse({ status: 'ok', message: 'Cloudflare D1 Kokurikulum API aktif.' });
    }

    // --- SYNC VERSION: GET /api/sync-version ---
    if (request.method === 'GET' && parts[1] === 'sync-version') {
      try {
        const row = await env.DB.prepare(
          'SELECT MAX(updated_at) AS last_updated, COUNT(*) AS total FROM records'
        ).first();
        return jsonResponse({
          status: 'success',
          version: `${row?.last_updated || ''}_${row?.total || 0}`
        });
      } catch (err) {
        return jsonResponse({ status: 'error', message: err.message }, 500);
      }
    }

    const collection = decodeURIComponent(parts[1]);
    const docId = parts[2] ? decodeURIComponent(parts[2]) : null;
    const now = new Date().toISOString();

    try {
      // --- BULK INSERT: POST /api/:collection/bulk ---
      if (request.method === 'POST' && docId === 'bulk') {
        const items = await request.json();
        if (!Array.isArray(items) || items.length === 0) {
          return jsonResponse({ status: 'error', message: 'Array kosong.' }, 400);
        }
        const stmt = env.DB.prepare(
          'INSERT OR REPLACE INTO records (collection, id, data, updated_at) VALUES (?, ?, ?, ?)'
        );
        const batch = items.map(item => {
          const id = item.firebase_id || crypto.randomUUID().replace(/-/g, '');
          return stmt.bind(collection, id, JSON.stringify({ ...item, firebase_id: id }), now);
        });
        await env.DB.batch(batch);
        return jsonResponse({ status: 'success', count: items.length });
      }

      // --- GET ALL: GET /api/:collection ---
      if (request.method === 'GET' && !docId) {
        const { results } = await env.DB.prepare(
          'SELECT id, data FROM records WHERE collection = ?'
        ).bind(collection).all();
        const list = (results || []).map(row => ({
          ...JSON.parse(row.data),
          firebase_id: row.id
        }));
        return jsonResponse({ status: 'success', data: list });
      }

      // --- GET ONE: GET /api/:collection/:id ---
      if (request.method === 'GET' && docId) {
        const row = await env.DB.prepare(
          'SELECT id, data FROM records WHERE collection = ? AND id = ?'
        ).bind(collection, docId).first();
        if (!row) return jsonResponse({ status: 'success', data: null });
        return jsonResponse({ status: 'success', data: { ...JSON.parse(row.data), firebase_id: row.id } });
      }

      // --- CREATE: POST /api/:collection ---
      if (request.method === 'POST' && !docId) {
        const body = await request.json();
        const id = body.firebase_id || crypto.randomUUID().replace(/-/g, '');
        const record = { ...body, firebase_id: id };
        await env.DB.prepare(
          'INSERT OR REPLACE INTO records (collection, id, data, updated_at) VALUES (?, ?, ?, ?)'
        ).bind(collection, id, JSON.stringify(record), now).run();
        return jsonResponse({ status: 'success', id, data: record }, 201);
      }

      // --- REPLACE / UPSERT: PUT /api/:collection/:id ---
      if (request.method === 'PUT' && docId) {
        const body = await request.json();
        const record = { ...body, firebase_id: docId };
        await env.DB.prepare(
          'INSERT OR REPLACE INTO records (collection, id, data, updated_at) VALUES (?, ?, ?, ?)'
        ).bind(collection, docId, JSON.stringify(record), now).run();
        return jsonResponse({ status: 'success', id: docId, data: record });
      }

      // --- PARTIAL UPDATE: PATCH /api/:collection/:id ---
      if (request.method === 'PATCH' && docId) {
        const body = await request.json();
        const existingRow = await env.DB.prepare(
          'SELECT data FROM records WHERE collection = ? AND id = ?'
        ).bind(collection, docId).first();
        const existingData = existingRow ? JSON.parse(existingRow.data) : {};
        const merged = { ...existingData, ...body, firebase_id: docId };
        await env.DB.prepare(
          'INSERT OR REPLACE INTO records (collection, id, data, updated_at) VALUES (?, ?, ?, ?)'
        ).bind(collection, docId, JSON.stringify(merged), now).run();
        return jsonResponse({ status: 'success', id: docId, data: merged });
      }

      // --- DELETE ONE: DELETE /api/:collection/:id ---
      if (request.method === 'DELETE' && docId) {
        await env.DB.prepare(
          'DELETE FROM records WHERE collection = ? AND id = ?'
        ).bind(collection, docId).run();
        return jsonResponse({ status: 'success' });
      }

      // --- DELETE ALL: DELETE /api/:collection ---
      if (request.method === 'DELETE' && !docId) {
        await env.DB.prepare(
          'DELETE FROM records WHERE collection = ?'
        ).bind(collection).run();
        return jsonResponse({ status: 'success' });
      }

      return jsonResponse({ status: 'error', message: 'Method tidak disokong.' }, 405);
    } catch (err) {
      return jsonResponse({ status: 'error', message: err.message }, 500);
    }
  }
};

function generateUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
}

// Fungsi susunan konsisten
const SORT_MURID = (a, b) => (a.nama || '').localeCompare(b.nama || '');
const SORT_GURU = (a, b) => (a.nama || '').localeCompare(b.nama || '');
const SORT_BY_TARIKH_DESC = (a, b) => (b.tarikh || b.timestamp || '').localeCompare(a.tarikh || a.timestamp || '');
const SORT_CARTA = (a, b) => (a.unit || '').localeCompare(b.unit || '');

// Helper: Bina URL API Cloudflare
function cfUrl(collectionName, docId) {
  const cleanBase = CF_API_CONFIG.baseUrl.trim().replace(/\?+$/, '');
  const base = cleanBase.endsWith('/') ? cleanBase : cleanBase + '/';
  if (docId) {
    return `${base}api/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`;
  }
  return `${base}api/${encodeURIComponent(collectionName)}`;
}

// Helper: Tukar respons JSON ({ data: [...] } atau Array) kepada Array seragam
function normalizeList(json) {
  if (Array.isArray(json)) return json;
  if (json && Array.isArray(json.data)) return json.data;
  return [];
}

// ==================== API CLOUDFLARE D1 ====================
const FirestoreAPI = {
  /**
   * Ambil satu dokumen terus daripada Cloudflare Worker.
   */
  async getDoc(collectionName, docId) {
    if (!docId) return null;
    const res = await fetch(cfUrl(collectionName, docId));
    if (!res.ok) return null;
    const json = await res.json();
    const data = json && json.data !== undefined ? json.data : json;
    if (!data) return null;
    return { ...data, firebase_id: data.firebase_id || docId };
  },

  async deleteAllInCollection(collectionName) {
    const res = await fetch(cfUrl(collectionName), { method: 'DELETE' });
    if (!res.ok) throw new Error('Gagal memadam dokumen pukal.');
    return 'Semua';
  },

  async deleteDoc(collectionName, docId) {
    if (!docId) return { status: 'error', message: 'ID dokumen tidak sah.' };
    const res = await fetch(cfUrl(collectionName, docId), {
      method: 'DELETE'
    });
    if (res.ok) {
      return { status: 'success', message: 'Rekod berjaya dipadam!' };
    }
    return { status: 'error', message: 'Gagal memadam rekod.' };
  },

  // --- UNIT KOKURIKULUM ---
  async addUnitKoku(data) {
    const record = { ...data, firebase_id: generateUuid(), timestamp: new Date().toISOString() };
    const res = await fetch(cfUrl('unit_koku'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    if (res.ok) {
      return { status: 'success', message: 'Unit Kokurikulum berjaya didaftarkan!' };
    }
    return { status: 'error', message: 'Ralat menyimpan unit.' };
  },

  async getUnitKokuList() {
    const res = await fetch(cfUrl('unit_koku'));
    if (!res.ok) return { status: 'error', message: 'Gagal memuat turun data unit.' };
    const json = await res.json();
    return { status: 'success', data: normalizeList(json) };
  },

  deleteUnitKoku(id) { return this.deleteDoc('unit_koku', id); },
  async deleteAllUnitKoku() {
    await this.deleteAllInCollection('unit_koku');
    return { status: 'success', message: 'Semua rekod unit kokurikulum berjaya dipadam sepenuhnya.' };
  },

  // --- MURID ---
  async addMurid(data) {
    const record = { ...data, firebase_id: generateUuid(), timestamp: new Date().toISOString() };
    const res = await fetch(cfUrl('murid'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    if (res.ok) {
      return { status: 'success', message: 'Rekod murid berjaya didaftarkan!' };
    }
    return { status: 'error', message: 'Ralat menyimpan murid.' };
  },

  async updateMurid(docId, data) {
    const payload = { ...data, updated_at: new Date().toISOString() };
    const res = await fetch(cfUrl('murid', docId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      return { status: 'success', message: 'Rekod murid berjaya dikemaskini!' };
    }
    return { status: 'error', message: 'Ralat kemaskini murid.' };
  },

  async addMuridBulk(dataArray) {
    const timestamp = new Date().toISOString();
    const items = dataArray.slice(0, 2000).map(item => ({
      ...item,
      firebase_id: generateUuid(),
      timestamp
    }));

    const res = await fetch(cfUrl('murid') + '/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(items)
    });
    if (!res.ok) return { status: 'error', message: 'Ralat muat naik pukal murid.' };
    return { status: 'success', message: `${items.length} rekod berjaya dimuat naik!` };
  },

  async getMuridList() {
    const res = await fetch(cfUrl('murid'));
    if (!res.ok) return { status: 'error', message: 'Gagal memuat turun data murid.' };
    const json = await res.json();
    const list = normalizeList(json).sort(SORT_MURID);
    return { status: 'success', data: list };
  },

  deleteMurid(id) { return this.deleteDoc('murid', id); },
  async deleteAllMurid() {
    await this.deleteAllInCollection('murid');
    return { status: 'success', message: 'Semua rekod murid berjaya dipadam sepenuhnya.' };
  },

  // --- GURU ---
  async addGuru(data) {
    const record = { ...data, firebase_id: generateUuid(), timestamp: new Date().toISOString() };
    const res = await fetch(cfUrl('guru'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    if (res.ok) {
      return { status: 'success', message: 'Rekod guru berjaya didaftarkan!' };
    }
    return { status: 'error', message: 'Ralat menyimpan guru.' };
  },

  async addGuruBulk(dataArray) {
    const timestamp = new Date().toISOString();
    const items = dataArray.map(item => ({
      ...item,
      firebase_id: generateUuid(),
      timestamp
    }));
    const res = await fetch(cfUrl('guru') + '/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(items)
    });
    if (res.ok) {
      return { status: 'success', message: `${items.length} rekod guru dimuat naik!` };
    }
    return { status: 'error', message: 'Ralat muat naik pukal guru.' };
  },

  async getGuruList() {
    const res = await fetch(cfUrl('guru'));
    if (!res.ok) return { status: 'error', message: 'Gagal memuat turun data guru.' };
    const json = await res.json();
    const list = normalizeList(json).sort(SORT_GURU);
    return { status: 'success', data: list };
  },

  deleteGuru(id) { return this.deleteDoc('guru', id); },
  async deleteAllGuru() {
    await this.deleteAllInCollection('guru');
    return { status: 'success', message: 'Semua rekod guru berjaya dipadam sepenuhnya.' };
  },

  async deleteAllMuridAndGuru() {
    await this.deleteAllInCollection('murid');
    await this.deleteAllInCollection('guru');
    return { status: 'success', message: 'Berjaya mengosongkan data tahun baharu: Semua murid & guru telah dipadam.' };
  },

  // --- KEHADIRAN ---
  async saveKehadiran(data) {
    const safeUnitId = String(data.unit || '').replace(/[^a-zA-Z0-9]/g, '_');
    const safePerjId = String(data.perjumpaan || '').trim().replace(/[^a-zA-Z0-9]/g, '_');
    const safeTahunId = String(data.tahun || '').trim().replace(/[^a-zA-Z0-9]/g, '_');
    const docId = safePerjId ? `P${safePerjId}_${safeUnitId}${safeTahunId ? '_' + safeTahunId : ''}` : `${data.tarikh}_${safeUnitId}`;

    let currentRekod = {};
    const existing = await this.getDoc('kehadiran', docId);
    if (existing && existing.rekod) {
      currentRekod = { ...existing.rekod };
    }
    for (const k in data.rekod) currentRekod[k] = data.rekod[k];

    const payloadObj = {
      firebase_id: docId,
      tarikh: data.tarikh,
      unit: data.unit,
      perjumpaan: String(data.perjumpaan || ''),
      tahun: String(data.tahun || ''),
      rekod: currentRekod,
      timestamp: new Date().toISOString()
    };

    const patchRes = await fetch(cfUrl('kehadiran', docId), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payloadObj)
    });
    if (patchRes.ok) {
      return { status: 'success', message: 'Rekod kehadiran berjaya disimpan!' };
    }
    return { status: 'error', message: 'Ralat menyimpan kehadiran.' };
  },

  async getKehadiranList() {
    const res = await fetch(cfUrl('kehadiran'));
    if (!res.ok) return { status: 'error', message: 'Gagal memuat turun senarai kehadiran.' };
    const json = await res.json();
    const list = normalizeList(json).sort(SORT_BY_TARIKH_DESC);
    return { status: 'success', data: list };
  },

  deleteKehadiran(id) { return this.deleteDoc('kehadiran', id); },
  async deleteAllKehadiran() {
    await this.deleteAllInCollection('kehadiran');
    return { status: 'success', message: 'Semua rekod kehadiran berjaya dipadam sepenuhnya.' };
  },

  async findKehadiranForUnitPerjumpaan(unit, perjumpaan, tarikh) {
    const listRes = await this.getKehadiranList();
    if (listRes.status !== 'success') throw new Error('Gagal menyemak rekod kehadiran.');
    const items = listRes.data || [];
    const targetP = String(perjumpaan || '').trim();
    const mergedRekod = {};
    let latestTarikh = '';
    let foundAny = false;
    let fallbackMatch = null;
    const filledYears = [];

    for (const item of items) {
      const rekod = item.rekod || {};
      const keys = Object.keys(rekod);
      if (keys.length === 0) continue;

      if (item.unit === unit && String(item.perjumpaan || '').trim() === targetP) {
        foundAny = true;
        if (item.tahun && !filledYears.includes(item.tahun)) filledYears.push(item.tahun);
        for (const k of keys) mergedRekod[k] = rekod[k];
        if ((item.tarikh || '') > latestTarikh) latestTarikh = item.tarikh || '';
      }
      if (!foundAny && tarikh && item.unit === unit && item.tarikh === tarikh && !item.perjumpaan) {
        fallbackMatch = { exists: true, data: rekod, tarikh: item.tarikh || '', filledYears: item.tahun ? [item.tahun] : [] };
      }
    }
    if (foundAny) return { exists: true, data: mergedRekod, tarikh: latestTarikh, filledYears };
    if (fallbackMatch) return fallbackMatch;
    return { exists: false, data: {}, tarikh: '', filledYears: [] };
  },

  async hasExistingLaporan(unit, perjumpaan) {
    const listRes = await this.getLaporanList();
    if (listRes.status !== 'success') throw new Error('Gagal menyemak rekod laporan.');
    const items = listRes.data || [];
    const targetP = String(perjumpaan || '').trim();
    return items.some(item => item.unit === unit && String(item.perjumpaan || '').trim() === targetP);
  },

  async checkLaporanEligibility(unit, perjumpaan, tarikh) {
    if (!unit || !perjumpaan) return { status: 'error', message: 'Sila pilih Unit dan Perjumpaan Ke- terlebih dahulu.' };
    const reportExists = await this.hasExistingLaporan(unit, perjumpaan);
    const attCheck = await this.findKehadiranForUnitPerjumpaan(unit, perjumpaan, tarikh);
    return {
      status: 'success',
      reportExists,
      attendanceExists: attCheck.exists,
      attendanceData: attCheck.data || {},
      attendanceTarikh: attCheck.tarikh || '',
      filledYears: attCheck.filledYears || []
    };
  },

  // --- LAPORAN ---
  async addLaporan(data) {
    if (!data.unit || !data.perjumpaan) return { status: 'error', message: 'Sila lengkapkan Unit Kokurikulum dan Perjumpaan Ke-.' };
    if (await this.hasExistingLaporan(data.unit, data.perjumpaan)) {
      return { status: 'error', message: `Laporan bagi ${data.unit} (Perjumpaan Ke-${data.perjumpaan}) telah pun dibuat.` };
    }
    const attCheck = await this.findKehadiranForUnitPerjumpaan(data.unit, data.perjumpaan, data.tarikh);
    if (!attCheck.exists) {
      return { status: 'error', message: `Kehadiran bagi ${data.unit} (Perjumpaan Ke-${data.perjumpaan}) belum diisi.` };
    }
    const record = { ...data, firebase_id: generateUuid(), timestamp: new Date().toISOString() };
    const res = await fetch(cfUrl('laporan'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    if (res.ok) {
      return { status: 'success', message: 'Laporan perjumpaan berjaya disimpan!' };
    }
    return { status: 'error', message: 'Ralat menyimpan laporan.' };
  },

  async getLaporanList() {
    const res = await fetch(cfUrl('laporan'));
    if (!res.ok) return { status: 'error', message: 'Gagal memuat turun senarai laporan.' };
    const json = await res.json();
    const list = normalizeList(json).sort(SORT_BY_TARIKH_DESC);
    return { status: 'success', data: list };
  },

  async updateLaporan(docId, data) {
    const payload = { ...data, updated_at: new Date().toISOString() };
    const res = await fetch(cfUrl('laporan', docId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      return { status: 'success', message: 'Laporan perjumpaan berjaya dikemaskini!' };
    }
    return { status: 'error', message: 'Ralat kemaskini laporan.' };
  },

  deleteLaporan(id) { return this.deleteDoc('laporan', id); },
  async deleteAllLaporan() {
    await this.deleteAllInCollection('laporan');
    return { status: 'success', message: 'Semua rekod laporan perjumpaan berjaya dipadam sepenuhnya.' };
  },

  // --- PAJSK ---
  async addPenglibatanPencapaianBulk(dataArray) {
    if (!Array.isArray(dataArray) || dataArray.length === 0) {
      return { status: 'error', message: 'Tiada rekod murid untuk disimpan.' };
    }
    const timestamp = new Date().toISOString();
    const items = dataArray.map(item => ({
      ...item,
      firebase_id: generateUuid(),
      timestamp
    }));
    const res = await fetch(cfUrl('penglibatan_pencapaian') + '/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(items)
    });
    if (res.ok) {
      return { status: 'success', message: `${items.length} rekod pelibatan & pencapaian berjaya disimpan!` };
    }
    return { status: 'error', message: 'Ralat Pukal Cloudflare Database.' };
  },

  async getPenglibatanPencapaianList() {
    const res = await fetch(cfUrl('penglibatan_pencapaian'));
    if (!res.ok) return { status: 'error', message: 'Gagal memuat turun rekod pelibatan & pencapaian.' };
    const json = await res.json();
    const list = normalizeList(json).sort(SORT_BY_TARIKH_DESC);
    return { status: 'success', data: list };
  },

  deletePenglibatanPencapaian(id) { return this.deleteDoc('penglibatan_pencapaian', id); },
  async deleteAllPenglibatanPencapaian() {
    await this.deleteAllInCollection('penglibatan_pencapaian');
    return { status: 'success', message: 'Semua rekod pelibatan & pencapaian berjaya dipadam sepenuhnya.' };
  },

  // Alias bagi panggilan frontend yang menggunakan ejaan "Pelibatan"
  addPelibatanPencapaianBulk(dataArray) { return this.addPenglibatanPencapaianBulk(dataArray); },
  getPelibatanPencapaianList() { return this.getPenglibatanPencapaianList(); },
  deletePelibatanPencapaian(id) { return this.deletePenglibatanPencapaian(id); },
  deleteAllPelibatanPencapaian() { return this.deleteAllPenglibatanPencapaian(); },

  // --- TETAPAN ---
  async getAppSettings() {
    const defaultSettings = {
      nama_sekolah: 'Sistem Kokurikulum Sekolah',
      masa_perjumpaan: '2:00 - 4:00 Petang',
      logo_base64: '',
      bg_base64: '',
      admin_id: 'admin',
      admin_pass: 'admin123'
    };
    const data = await this.getDoc('tetapan', 'app_config');
    if (data) {
      return { status: 'success', data: { ...defaultSettings, ...data } };
    }
    return { status: 'success', data: defaultSettings };
  },

  async saveAppSettings(data) {
    const payloadObj = { ...data, firebase_id: 'app_config', timestamp: new Date().toISOString() };
    const res = await fetch(cfUrl('tetapan', 'app_config'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payloadObj)
    });
    if (res.ok) {
      return { status: 'success', message: 'Tetapan aplikasi berjaya disimpan!' };
    }
    return { status: 'error', message: 'Ralat Cloudflare Database.' };
  },

  // --- CARTA ORGANISASI ---
  async saveCartaOrganisasi(data) {
    if (!data || !data.kategori || !data.unit) return { status: 'error', message: 'Sila pilih Kategori dan Unit.' };
    const safeUnitId = String(data.unit).replace(/[^a-zA-Z0-9]/g, '_');
    const safeKatId = String(data.kategori).replace(/[^a-zA-Z0-9]/g, '_');
    const docId = `${safeKatId}_${safeUnitId}`;
    const record = { ...data, firebase_id: docId, timestamp: new Date().toISOString() };
    const res = await fetch(cfUrl('carta_organisasi', docId), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
    if (res.ok) {
      return { status: 'success', message: `Carta Organisasi bagi ${data.unit} berjaya disimpan!` };
    }
    return { status: 'error', message: 'Ralat Cloudflare Database.' };
  },

  async getCartaOrganisasiList() {
    const res = await fetch(cfUrl('carta_organisasi'));
    if (!res.ok) return { status: 'error', message: 'Gagal memuat turun senarai carta organisasi.' };
    const json = await res.json();
    const list = normalizeList(json).sort(SORT_CARTA);
    return { status: 'success', data: list };
  },

  deleteCartaOrganisasi(id) { return this.deleteDoc('carta_organisasi', id); }
};

// ==================== POLYFILL: google.script.run ====================
function createScriptRunner() {
  let successHandler = null;
  let failureHandler = null;

  const runner = {
    withSuccessHandler(fn) {
      successHandler = fn;
      return proxy;
    },
    withFailureHandler(fn) {
      failureHandler = fn;
      return proxy;
    }
  };

  const proxy = new Proxy(runner, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof FirestoreAPI[prop] === 'function') {
        return function(...args) {
          Promise.resolve()
            .then(() => FirestoreAPI[prop](...args))
            .then(result => {
              if (typeof successHandler === 'function') successHandler(result);
            })
            .catch(err => {
              console.error(`Ralat panggilan ${String(prop)}:`, err);
              if (typeof failureHandler === 'function') failureHandler(err);
            });
        };
      }
      return undefined;
    }
  });

  return proxy;
}

window.google = window.google || {};
window.google.script = window.google.script || {};
Object.defineProperty(window.google.script, 'run', {
  get() {
    return createScriptRunner();
  }
});

// ==================== AUTO-SYNC ANTARA PERANTI (TANPA REFRESH) ====================
(function initAutoSync() {
  let lastVersion = null;
  let isChecking = false;

  async function checkRemoteChanges() {
    if (isChecking || document.hidden) return;
    isChecking = true;
    try {
      const cleanBase = CF_API_CONFIG.baseUrl.trim().replace(/\?+$/, '');
      const base = cleanBase.endsWith('/') ? cleanBase : cleanBase + '/';
      const res = await fetch(`${base}api/sync-version`, { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      const newVersion = json && json.version ? String(json.version) : '';

      if (lastVersion === null) {
        lastVersion = newVersion;
      } else if (newVersion && newVersion !== lastVersion) {
        lastVersion = newVersion;
        // Muat semula semua data di latar belakang tanpa refresh halaman
        if (typeof loadAllInitialData === 'function') loadAllInitialData();
        if (typeof loadAppSettings === 'function') loadAppSettings();
        if (typeof showToast === 'function') {
          showToast('Data baharu diterima daripada peranti lain.');
        }
      }
    } catch (e) {
      // Abaikan ralat rangkaian sementara
    } finally {
      isChecking = false;
    }
  }

  // Semak setiap 5 saat & segera apabila pengguna kembali ke tab aplikasi
  setInterval(checkRemoteChanges, 5000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkRemoteChanges();
  });
})();
