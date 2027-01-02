// ==================== MODUL PELIBATAN & PENCAPAIAN PAJSK KPM (script3)====================
  let currentPajskTahunTab = 'Tahun 4';
  const selectedPajskMuridIds = new Set();

  function togglePajskFieldsLock() {
    const katEl = document.getElementById('pajsk_kategori');
    const perkaraEl = document.getElementById('pajsk_perkara');
    const fieldset = document.getElementById('pajskFieldsFieldset');
    const submitBtn = document.getElementById('btnSubmitPajsk');

    const isUnlocked = Boolean(katEl && katEl.value && perkaraEl && perkaraEl.value);
    if (fieldset) fieldset.disabled = !isUnlocked;
    if (submitBtn) submitBtn.disabled = !isUnlocked;
  }

  function openPajskMuridModal(tahun) {
    currentPajskTahunTab = tahun;
    const titleEl = document.getElementById('pajskMuridModalTitle');
    if (titleEl) {
      titleEl.innerHTML = `<i class="ph-fill ph-users-three text-accent"></i> Senarai Murid ${escapeHtml(tahun)}`;
    }
    const searchEl = document.getElementById('pajsk_murid_search');
    if (searchEl) searchEl.value = '';
    renderPajskMuridChecklist();
    const modal = document.getElementById('pajskMuridModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  function closePajskMuridModal() {
    const modal = document.getElementById('pajskMuridModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function switchPajskTahunTab(tahun) {
    openPajskMuridModal(tahun);
  }

  function togglePajskMuridSelection(muridKey) {
    if (selectedPajskMuridIds.has(muridKey)) {
      selectedPajskMuridIds.delete(muridKey);
    } else {
      selectedPajskMuridIds.add(muridKey);
    }
    updatePajskSelectedCounters();
    renderPajskMuridChecklist();
  }

  function clearPajskSelectedMurid() {
    selectedPajskMuridIds.clear();
    updatePajskSelectedCounters();
    renderPajskMuridChecklist();
  }

  function renderSelectedPajskMuridList() {
    const listEl = document.getElementById('pajskSelectedMuridList');
    if (!listEl) return;

    if (selectedPajskMuridIds.size === 0) {
      listEl.innerHTML = '<span class="text-[11px] text-slate-400 italic px-1 py-0.5">Belum ada murid dipilih.</span>';
      return;
    }

    const selectedStudents = globalMuridList
      .filter(m => selectedPajskMuridIds.has(m.firebase_id || m.nama))
      .sort((a, b) => (a.nama || '').localeCompare((b.nama || ''), 'ms', { sensitivity: 'base' }));

    if (selectedStudents.length === 0) {
      listEl.innerHTML = '<span class="text-[11px] text-slate-400 italic px-1 py-0.5">Belum ada murid dipilih.</span>';
      return;
    }

    listEl.innerHTML = selectedStudents.map(m => {
      const key = m.firebase_id || m.nama;
      const safeKey = escapeHtml(key).replace(/'/g, "\\'");
      return `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-semibold border border-primary/20">
          <span class="truncate max-w-[180px]">${escapeHtml(m.nama)}${m.tahun ? ' (' + escapeHtml(m.tahun) + ')' : ''}</span>
          <button type="button" onclick="togglePajskMuridSelection('${safeKey}')" title="Buang murid" class="text-primary/70 hover:text-red-600 transition-colors">
            <i class="ph-bold ph-x text-xs"></i>
          </button>
        </span>
      `;
    }).join('');
  }

  function updatePajskSelectedCounters() {
    const totalBadge = document.getElementById('pajskSelectedCountBadge');
    if (totalBadge) totalBadge.textContent = `${selectedPajskMuridIds.size} dipilih`;
    const modalInfo = document.getElementById('pajskModalSelectedInfo');
    if (modalInfo) modalInfo.textContent = `${selectedPajskMuridIds.size} murid dipilih keseluruhan`;

    const selectedListBox = document.getElementById('pajskSelectedMuridList');
    if (selectedListBox) {
      if (selectedPajskMuridIds.size === 0) {
        selectedListBox.classList.add('field-required-empty');
        selectedListBox.classList.remove('field-required-filled');
      } else {
        selectedListBox.classList.remove('field-required-empty');
        selectedListBox.classList.add('field-required-filled');
      }
    }

    ['Tahun 4', 'Tahun 5', 'Tahun 6'].forEach(thn => {
      const countEl = document.getElementById('count-tab-' + thn);
      if (!countEl) return;
      let count = 0;
      globalMuridList.forEach(m => {
        const key = m.firebase_id || m.nama;
        if (m.tahun === thn && selectedPajskMuridIds.has(key)) count++;
      });
      countEl.textContent = count;
    });

    renderSelectedPajskMuridList();
  }

  function renderPajskMuridChecklist() {
    const container = document.getElementById('pajskMuridChecklistContainer');
    if (!container) return;

    togglePajskFieldsLock();
    updatePajskSelectedCounters();

    const searchInput = document.getElementById('pajsk_murid_search');
    const keyword = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const targetTahun = String(currentPajskTahunTab || '').trim().toLowerCase();

    const matched = globalMuridList
      .filter(m => {
        const mTahun = String(m.tahun || '').trim().toLowerCase();
        if (mTahun !== targetTahun && !mTahun.includes(targetTahun.replace('tahun ', ''))) return false;
        if (keyword) {
          const hay = `${m.nama || ''} ${m.kelas || ''}`.toLowerCase();
          if (!hay.includes(keyword)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.nama || '').localeCompare((b.nama || ''), 'ms', { sensitivity: 'base' }));

    if (matched.length === 0) {
      container.innerHTML = `<p class="py-6 text-center text-xs text-slate-400">Tiada murid ditemui bagi ${escapeHtml(currentPajskTahunTab)}.</p>`;
      return;
    }

    container.innerHTML = matched.map(m => {
      const key = m.firebase_id || m.nama;
      const isChecked = selectedPajskMuridIds.has(key);
      const safeKey = escapeHtml(key).replace(/'/g, "\\'");
      return `
        <label class="flex items-center justify-between gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${isChecked ? 'bg-blue-50/80' : 'hover:bg-slate-50'}">
          <div class="flex items-center gap-2.5 min-w-0">
            <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="togglePajskMuridSelection('${safeKey}')" class="w-4 h-4 accent-primary rounded cursor-pointer shrink-0">
            <div class="min-w-0">
              <div class="text-xs font-semibold text-primary truncate">${escapeHtml(m.nama)}</div>
              <div class="text-[11px] text-slate-500">${escapeHtml(m.kelas || '-')}</div>
            </div>
          </div>
          ${isChecked ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white shrink-0">Dipilih</span>' : ''}
        </label>
      `;
    }).join('');
  }

  function togglePajskAnugerahField() {
    togglePajskFieldsLock();
    const perkaraEl = document.getElementById('pajsk_perkara');
    const container = document.getElementById('pajskAnugerahContainer');
    const input = document.getElementById('pajsk_anugerah');
    const pencapaianWrapper = document.getElementById('pajskPencapaianWrapper');
    const pencapaianSelect = document.getElementById('pajsk_pencapaian');
    const markahContainer = document.getElementById('pajskMarkahContainer');
    if (!perkaraEl || !container || !input) return;

    if (perkaraEl.value === 'Anugerah Khas') {
      container.classList.remove('hidden');
      input.required = true;

      if (pencapaianWrapper) pencapaianWrapper.classList.add('hidden');
      if (pencapaianSelect) pencapaianSelect.required = false;
      if (markahContainer) markahContainer.classList.add('hidden');

      document.getElementById('pajsk_markah_pelibatan').value = 0;
      document.getElementById('pajsk_markah_pencapaian').value = 0;
      document.getElementById('pajsk_markah_jumlah').value = 0;
    } else {
      container.classList.add('hidden');
      input.required = false;
      input.value = '';

      if (pencapaianWrapper) pencapaianWrapper.classList.remove('hidden');
      if (pencapaianSelect) pencapaianSelect.required = true;
      if (markahContainer) markahContainer.classList.remove('hidden');

      calculatePajskScores();
    }
  }

  function calculatePajskScores() {
    const perkaraEl = document.getElementById('pajsk_perkara');
    if (perkaraEl && perkaraEl.value === 'Anugerah Khas') {
      document.getElementById('pajsk_markah_pelibatan').value = 0;
      document.getElementById('pajsk_markah_pencapaian').value = 0;
      document.getElementById('pajsk_markah_jumlah').value = 0;
      return;
    }

    const peringkatEl = document.getElementById('pajsk_peringkat');
    if (!peringkatEl) return;
    const peringkat = peringkatEl.value;
    const jenisEl = document.getElementById('pajsk_jenis_pelibatan');
    const pencapaianEl = document.getElementById('pajsk_pencapaian');
    const jenis = jenisEl ? jenisEl.value : 'Peserta';
    const pencapaian = pencapaianEl ? pencapaianEl.value : 'Penyertaan';

    // Skema Markah Pelibatan PAJSK KPM (Maksimum 20)
    const basePelibatan = {
      'Sekolah': 8,
      'Zon / Daerah': 11,
      'Negeri': 14,
      'Kebangsaan': 17,
      'Antarabangsa': 20
    };

    let markahPelibatan = basePelibatan[peringkat] || 8;
    if (jenis.includes('Jawatankuasa') || jenis.includes('Pelibatan II')) {
      markahPelibatan = Math.max(0, markahPelibatan - 2);
    } else if (jenis.includes('Penyokong') || jenis.includes('Pelibatan III')) {
      markahPelibatan = Math.max(0, markahPelibatan - 4);
    }

    // Skema Markah Pencapaian PAJSK KPM (Maksimum 20)
    const skemaPencapaian = {
      'Sekolah':      { 'Johan': 8,  'Naib Johan': 7,  'Ketiga': 6,  'Keempat': 5,  'Penyertaan': 0 },
      'Zon / Daerah': { 'Johan': 11, 'Naib Johan': 10, 'Ketiga': 9,  'Keempat': 8,  'Penyertaan': 0 },
      'Negeri':       { 'Johan': 14, 'Naib Johan': 13, 'Ketiga': 12, 'Keempat': 11, 'Penyertaan': 0 },
      'Kebangsaan':   { 'Johan': 17, 'Naib Johan': 16, 'Ketiga': 15, 'Keempat': 14, 'Penyertaan': 0 },
      'Antarabangsa': { 'Johan': 20, 'Naib Johan': 19, 'Ketiga': 18, 'Keempat': 17, 'Penyertaan': 0 }
    };

    const markahPencapaian = (skemaPencapaian[peringkat] && skemaPencapaian[peringkat][pencapaian] !== undefined)
      ? skemaPencapaian[peringkat][pencapaian]
      : 0;

    document.getElementById('pajsk_markah_pelibatan').value = markahPelibatan;
    document.getElementById('pajsk_markah_pencapaian').value = markahPencapaian;
    updatePajskTotal();
  }

  function updatePajskTotal() {
    const p1 = parseInt(document.getElementById('pajsk_markah_pelibatan').value || 0, 10);
    const p2 = parseInt(document.getElementById('pajsk_markah_pencapaian').value || 0, 10);
    document.getElementById('pajsk_markah_jumlah').value = p1 + p2;
  }

  function submitFormPencapaian(e) {
    e.preventDefault();

    if (selectedPajskMuridIds.size === 0) {
      showToast('Sila pilih sekurang-kurangnya seorang murid yang terlibat.', 'error');
      return;
    }

    const isAnugerahKhas = document.getElementById('pajsk_perkara').value === 'Anugerah Khas';
    const markahPelibatan = isAnugerahKhas ? 0 : parseInt(document.getElementById('pajsk_markah_pelibatan').value || 0, 10);
    const markahPencapaian = isAnugerahKhas ? 0 : parseInt(document.getElementById('pajsk_markah_pencapaian').value || 0, 10);

    const selectedStudents = globalMuridList.filter(m => selectedPajskMuridIds.has(m.firebase_id || m.nama));
    if (selectedStudents.length === 0) {
      showToast('Rekod murid yang dipilih tidak ditemui.', 'error');
      return;
    }

    const basePayload = {
      kategori: document.getElementById('pajsk_kategori').value,
      perkara: document.getElementById('pajsk_perkara').value,
      anugerah: isAnugerahKhas
        ? (document.getElementById('pajsk_anugerah').value || '').trim()
        : '',
      penganjur: document.getElementById('pajsk_penganjur').value,
      program: document.getElementById('pajsk_program').value.trim(),
      tarikh: document.getElementById('pajsk_tarikh').value,
      peringkat: document.getElementById('pajsk_peringkat').value,
      jenis_pelibatan: document.getElementById('pajsk_jenis_pelibatan').value,
      pencapaian: isAnugerahKhas ? '-' : document.getElementById('pajsk_pencapaian').value,
      markah_pelibatan: markahPelibatan,
      markah_pencapaian: markahPencapaian,
      jumlah_markah: markahPelibatan + markahPencapaian
    };

    const recordsToSave = selectedStudents.map(m => ({
      ...basePayload,
      murid_id: m.firebase_id || m.nama,
      nama_murid: m.nama,
      tahun: m.tahun || '',
      kelas: m.kelas || ''
    }));

    showLoading(`Menyimpan ${recordsToSave.length} rekod pelibatan & pencapaian...`);
    google.script.run
      .withSuccessHandler(function(res) {
        hideLoading();
        if (res && res.status === 'success') {
          showToast(res.message);
          const savedRecords = [...recordsToSave];
          document.getElementById('formPencapaian').reset();
          const today = new Date().toISOString().split('T')[0];
          document.getElementById('pajsk_tarikh').value = today;
          togglePajskAnugerahField();
          selectedPajskMuridIds.clear();
          updatePajskSelectedCounters();
          calculatePajskScores();
          loadPajskData();
          // Buka pratonton PDF secara automatik selepas berjaya simpan
          generatePajskPDF(savedRecords);
        } else {
          showToast((res && res.message) || 'Gagal menyimpan rekod PAJSK.', 'error');
        }
      })
      .withFailureHandler(function(err) {
        hideLoading();
        showToast('Ralat: ' + err.message, 'error');
      })
      .addPelibatanPencapaianBulk(recordsToSave);
  }

  function generatePajskPDF(records) {
    if (!records || records.length === 0) return;
    const first = records[0];
    const logoBlock = appSettings.logo_base64
      ? `<img src="${appSettings.logo_base64}" style="height:54px;width:54px;object-fit:contain;margin-right:12px;">`
      : '';
    const isAnugerah = first.perkara === 'Anugerah Khas';
    const rowsHtml = records.map((rec, i) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${i + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;font-weight:bold;color:#0f2557;">${escapeHtml(rec.nama_murid || '-')}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${escapeHtml(rec.kelas || '-')}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${escapeHtml(isAnugerah ? (rec.anugerah || 'Anugerah Khas') : (rec.pencapaian || '-'))}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-weight:bold;color:#b45309;">${isAnugerah ? '-' : (rec.jumlah_markah || 0)}</td>
      </tr>
    `).join('');

    const htmlContent = `
      <div style="font-family:Inter,Arial,sans-serif;color:#1e293b;padding:16px 20px;margin:0;line-height:1.4;background:#ffffff;">
        <div style="display:flex;align-items:center;border-bottom:3px solid #0f2557;padding-bottom:8px;margin-bottom:14px;">
          ${logoBlock}
          <div>
            <div style="font-size:15px;font-weight:800;color:#0f2557;text-transform:uppercase;">${escapeHtml(appSettings.nama_sekolah)}</div>
            <div style="font-size:12px;font-weight:700;color:#b49020;">REKOD PELIBATAN &amp; PENCAPAIAN PAJSK</div>
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:14px;">
          <tr>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;background:#f8fafc;font-weight:bold;width:22%;">Program / Pertandingan</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;font-weight:bold;color:#0f2557;">${escapeHtml(first.program || '-')}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;background:#f8fafc;font-weight:bold;width:16%;">Tarikh</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;width:18%;">${escapeHtml(formatTarikhMY(first.tarikh))}</td>
          </tr>
          <tr>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;background:#f8fafc;font-weight:bold;">Kategori / Perkara</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;">${escapeHtml(first.kategori || '-')} &bull; ${escapeHtml(first.perkara || '-')}</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;background:#f8fafc;font-weight:bold;">Peringkat</td>
            <td style="border:1px solid #cbd5e1;padding:6px 8px;font-weight:bold;">${escapeHtml(first.peringkat || '-')}</td>
          </tr>
        </table>
        <h4 style="background:#0f2557;color:#ffffff;padding:5px 10px;font-size:11px;font-weight:bold;border-radius:4px;margin-bottom:6px;">SENARAI MURID TERLIBAT (${records.length} ORANG)</h4>
        <table style="width:100%;border-collapse:collapse;font-size:11px;">
          <tr style="background:#f1f5f9;font-weight:bold;text-align:center;">
            <td style="border:1px solid #cbd5e1;padding:6px;width:8%;">Bil</td>
            <td style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Nama Murid</td>
            <td style="border:1px solid #cbd5e1;padding:6px;width:20%;">Kelas</td>
            <td style="border:1px solid #cbd5e1;padding:6px;width:20%;">${isAnugerah ? 'Anugerah' : 'Pencapaian'}</td>
            <td style="border:1px solid #cbd5e1;padding:6px;width:14%;">Markah</td>
          </tr>
          ${rowsHtml}
        </table>
      </div>
    `;

    const fileName = `PAJSK_${(first.program || 'Program').replace(/\s+/g, '_')}.pdf`;
    const opt = {
      margin: [8, 8, 8, 8],
      filename: fileName,
      image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, scrollY: 0, scrollX: 0 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    if (typeof openPdfPreviewModal === 'function') {
      openPdfPreviewModal(`Pratonton PAJSK: ${first.program}`, htmlContent, opt);
    }
  }

  let currentPajskGroups = [];

  function loadPajskData() {
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.status === 'success') {
          globalPajskList = res.data || [];
          renderPajskTable();
        }
      })
      .withFailureHandler(function(err) {
        const tbody = document.getElementById('tablePajskBody');
        if (tbody) tbody.innerHTML = `<tr><td colspan="3" class="py-6 text-center text-red-500">Ralat memuatkan rekod: ${escapeHtml(err.message)}</td></tr>`;
      })
      .getPelibatanPencapaianList();
  }

  function resetPajskPageAndRender() {
    paginationState.pajsk = 1;
    renderPajskTable();
  }

  function goToPajskPage(page) {
    paginationState.pajsk = page;
    renderPajskTable();
  }

  function openPajskListModal() {
    renderPajskTable();
    const modal = document.getElementById('pajskListModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  function closePajskListModal() {
    const modal = document.getElementById('pajskListModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function renderPajskTable() {
    const tbody = document.getElementById('tablePajskBody');
    if (!tbody) return;

    const kat = (document.getElementById('filterPajskKategori') || {}).value || '';
    const per = (document.getElementById('filterPajskPeringkat') || {}).value || '';
    const search = ((document.getElementById('filterPajskSearch') || {}).value || '').trim().toLowerCase();

    const filtered = globalPajskList.filter(item => {
      if (kat && !isSameText(item.kategori, kat)) return false;
      if (per && !isSameText(item.peringkat, per)) return false;
      if (search) {
        const hay = `${item.nama_murid || ''} ${item.program || ''} ${item.anugerah || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    // Himpunkan rekod mengikut Tarikh + Program + Peringkat + Kategori + Perkara + Anugerah + Penganjur
    const groupMap = new Map();
    filtered.forEach(item => {
      const key = `${item.tarikh || ''}||${(item.program || '').trim()}||${item.peringkat || ''}||${item.kategori || ''}||${item.perkara || ''}||${item.anugerah || ''}||${item.penganjur || ''}`;
      if (!groupMap.has(key)) {
        groupMap.set(key, {
          tarikh: item.tarikh || '-',
          program: item.program || '-',
          peringkat: item.peringkat || '-',
          kategori: item.kategori || '',
          perkara: item.perkara || '',
          anugerah: item.anugerah || '',
          penganjur: item.penganjur || '',
          latestTimestamp: item.timestamp || '',
          records: []
        });
      }
      groupMap.get(key).records.push(item);
    });

    currentPajskGroups = Array.from(groupMap.values());
    const pajskBadge = document.getElementById('pajskCountBadge');
    const pajskModalBadge = document.getElementById('pajskModalCountBadge');
    if (pajskBadge) pajskBadge.textContent = currentPajskGroups.length;
    if (pajskModalBadge) pajskModalBadge.textContent = `${currentPajskGroups.length} Program (${filtered.length} Rekod)`;

    if (currentPajskGroups.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" class="py-8 text-center text-slate-400">Tiada rekod pelibatan &amp; pencapaian ditemui.</td></tr>';
      renderPaginationControls('paginationPajsk', 0, 1, 'goToPajskPage');
      renderPajskChart();
      return;
    }

    const totalPages = Math.max(1, Math.ceil(currentPajskGroups.length / ROWS_PER_PAGE));
    if (paginationState.pajsk > totalPages) paginationState.pajsk = totalPages;
    const startIndex = (paginationState.pajsk - 1) * ROWS_PER_PAGE;
    const pageItems = currentPajskGroups.slice(startIndex, startIndex + ROWS_PER_PAGE);

    tbody.innerHTML = pageItems.map((grp, idx) => {
      const groupIndex = startIndex + idx;
      const safeTitle = escapeHtml(`${grp.program} (${formatTarikhMY(grp.tarikh)})`).replace(/'/g, "\\'");
      return `
        <tr onclick="openPajskDetailModal(${groupIndex})" class="hover:bg-blue-50/60 cursor-pointer transition-colors group">
          <td class="py-3.5 px-3 text-xs font-semibold text-slate-600 whitespace-nowrap align-top text-center">
            ${escapeHtml(formatTarikhMY(grp.tarikh))}
          </td>
          <td class="py-3.5 px-3">
            <div class="font-bold text-primary group-hover:text-primaryLight flex items-center gap-1.5">
              <span>${escapeHtml(grp.program)}</span>
              <i class="ph ph-arrow-square-out text-slate-400 group-hover:text-primary text-sm"></i>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 mt-1">
              <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700">${escapeHtml(grp.peringkat)}</span>
            </div>
          </td>
          <td class="py-3.5 px-3 text-center align-top whitespace-nowrap" onclick="event.stopPropagation()">
            <div class="inline-flex items-center justify-center gap-1.5">
              <button type="button" onclick="generatePajskPDF(currentPajskGroups[${groupIndex}].records)" title="Jana PDF" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primaryLight text-white text-xs font-semibold shadow-xs transition-colors">
                <i class="ph-fill ph-file-pdf text-accent"></i> PDF
              </button>
              <button type="button" onclick="confirmDeletePajskGroup(${groupIndex}, '${safeTitle}')" title="Padam" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors">
                <i class="ph ph-trash"></i> Padam
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    renderPaginationControls('paginationPajsk', currentPajskGroups.length, paginationState.pajsk, 'goToPajskPage');
    renderPajskChart();
  }

  let chartPajskStatsInstance = null;
  function renderPajskChart() {
    const canvas = document.getElementById('chartPajskStats');
    const emptyEl = document.getElementById('emptyChartPajsk');
    const filterType = (document.getElementById('filterPajskGrafType') || {}).value || 'semua';
    const statTotalEl = document.getElementById('statPajskJumlahRekod');
    const statKebEl = document.getElementById('statPajskKebangsaan');

    // Kemaskini kad Jumlah Rekod & Kebangsaan
    if (statTotalEl) statTotalEl.textContent = globalPajskList.length;
    if (statKebEl) {
      const kebCount = globalPajskList.filter(r => isSameText(r.peringkat, 'Kebangsaan')).length;
      statKebEl.textContent = kebCount;
    }

    if (!canvas) return;

    if (chartPajskStatsInstance) {
      chartPajskStatsInstance.destroy();
      chartPajskStatsInstance = null;
    }

    const hasData = globalPajskList.length > 0;
    const thead = document.getElementById('theadPajskGrafTable');
    const tbody = document.getElementById('tbodyPajskGrafTable');
    const subtitle = document.getElementById('tablePajskGrafSubtitle');

    if (!hasData) {
      canvas.parentElement.classList.add('hidden');
      if (emptyEl) emptyEl.classList.remove('hidden');
      if (thead) thead.innerHTML = '';
      if (tbody) tbody.innerHTML = '<tr><td class="py-8 text-center text-slate-400">Tiada data pelibatan &amp; pencapaian untuk dipaparkan.</td></tr>';
      return;
    }
    canvas.parentElement.classList.remove('hidden');
    if (emptyEl) emptyEl.classList.add('hidden');

    const levels = ['Sekolah', 'Zon / Daerah', 'Negeri', 'Kebangsaan', 'Antarabangsa'];
    let labels = levels;
    let datasets = [];

    if (filterType === 'pencapaian') {
      // Graf Pencapaian: Johan, Naib Johan, Ke-3, Ke-4 bagi setiap peringkat
      const isRankMatch = (item, rankKey) => {
        if (item.perkara === 'Anugerah Khas') return false;
        if (rankKey === 'Johan') return isSameText(item.pencapaian, 'Johan');
        if (rankKey === 'Naib Johan') return isSameText(item.pencapaian, 'Naib Johan');
        if (rankKey === 'Ke-3') return isSameText(item.pencapaian, 'Ketiga') || isSameText(item.pencapaian, 'Ke-3');
        if (rankKey === 'Ke-4') return isSameText(item.pencapaian, 'Keempat') || isSameText(item.pencapaian, 'Ke-4');
        return false;
      };

      const ranks = [
        { key: 'Johan', label: 'Johan', color: '#f59e0b' },
        { key: 'Naib Johan', label: 'Naib Johan', color: '#94a3b8' },
        { key: 'Ke-3', label: 'Ke-3', color: '#b45309' },
        { key: 'Ke-4', label: 'Ke-4', color: '#3b82f6' }
      ];

      datasets = ranks.map(rk => ({
        label: rk.label,
        data: levels.map(lvl =>
          globalPajskList.filter(r => isSameText(r.peringkat, lvl) && isRankMatch(r, rk.key)).length
        ),
        backgroundColor: rk.color,
        borderRadius: 6,
        maxBarThickness: 32
      }));

      if (subtitle) subtitle.textContent = 'Pecahan bilangan pencapaian (Johan, Naib Johan, Ke-3 & Ke-4) bagi setiap peringkat.';
      if (thead) {
        thead.innerHTML = `
          <tr class="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200 text-center">
            <th class="py-3 px-3 text-center">Peringkat</th>
            <th class="py-3 px-3 text-center">Johan</th>
            <th class="py-3 px-3 text-center">Naib Johan</th>
            <th class="py-3 px-3 text-center">Ke-3</th>
            <th class="py-3 px-3 text-center">Ke-4</th>
            <th class="py-3 px-3 text-center">Jumlah</th>
          </tr>
        `;
      }
      if (tbody) {
        tbody.innerHTML = levels.map((lvl, idx) => {
          const j = datasets[0].data[idx];
          const nj = datasets[1].data[idx];
          const k3 = datasets[2].data[idx];
          const k4 = datasets[3].data[idx];
          const tot = j + nj + k3 + k4;
          return `
            <tr class="hover:bg-slate-50/80 text-center">
              <td class="py-3 px-3 font-bold text-primary text-center">${escapeHtml(lvl)}</td>
              <td class="py-3 px-3 font-semibold text-amber-600 text-center">${j}</td>
              <td class="py-3 px-3 font-semibold text-slate-600 text-center">${nj}</td>
              <td class="py-3 px-3 font-semibold text-amber-800 text-center">${k3}</td>
              <td class="py-3 px-3 font-semibold text-blue-600 text-center">${k4}</td>
              <td class="py-3 px-3 font-extrabold text-primary text-center">${tot}</td>
            </tr>
          `;
        }).join('');
      }
    } else {
      const pelibatanCounts = levels.map(lvl =>
        globalPajskList.filter(r => isSameText(r.peringkat, lvl)).length
      );
      const pencapaianCounts = levels.map(lvl =>
        globalPajskList.filter(r =>
          isSameText(r.peringkat, lvl) &&
          r.perkara !== 'Anugerah Khas' &&
          !isSameText(r.pencapaian, 'Penyertaan') &&
          (r.pencapaian || '') !== '-' &&
          (r.pencapaian || '') !== ''
        ).length
      );

      if (filterType === 'semua' || filterType === 'pelibatan') {
        datasets.push({
          label: 'Pelibatan',
          data: pelibatanCounts,
          backgroundColor: '#2563eb',
          borderRadius: 6,
          maxBarThickness: 48
        });
      }
      if (filterType === 'semua') {
        datasets.push({
          label: 'Pencapaian (Menang)',
          data: pencapaianCounts,
          backgroundColor: '#059669',
          borderRadius: 6,
          maxBarThickness: 48
        });
      }

      if (subtitle) {
        subtitle.textContent = filterType === 'pelibatan'
          ? 'Bilangan pelibatan murid mengikut setiap peringkat.'
          : 'Bilangan pelibatan dan pencapaian (menang) mengikut setiap peringkat.';
      }
      if (thead) {
        thead.innerHTML = `
          <tr class="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200 text-center">
            <th class="py-3 px-3 text-center">Peringkat</th>
            <th class="py-3 px-3 text-center">Pelibatan</th>
            ${filterType === 'semua' ? '<th class="py-3 px-3 text-center">Pencapaian (Menang)</th>' : ''}
          </tr>
        `;
      }
      if (tbody) {
        tbody.innerHTML = levels.map((lvl, idx) => `
          <tr class="hover:bg-slate-50/80 text-center">
            <td class="py-3 px-3 font-bold text-primary text-center">${escapeHtml(lvl)}</td>
            <td class="py-3 px-3 font-bold text-blue-700 text-center">${pelibatanCounts[idx]}</td>
            ${filterType === 'semua' ? `<td class="py-3 px-3 font-bold text-emerald-700 text-center">${pencapaianCounts[idx]}</td>` : ''}
          </tr>
        `).join('');
      }
    }

    chartPajskStatsInstance = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: labels,
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' }
        },
        scales: {
          x: {
            grid: {
              display: true,
              color: '#cbd5e1',
              lineWidth: 1
            }
          },
          y: {
            beginAtZero: true,
            ticks: { precision: 0 }
          }
        }
      }
    });
  }

  function exportStatPerjKehadiranExcel() {
    const perjFilter = (document.getElementById('filterStatPerjPerjumpaan') || {}).value || '';
    const katFilter = (document.getElementById('filterStatPerjKategori') || {}).value || '';
    const unitFilter = (document.getElementById('filterStatPerjUnit') || {}).value || '';

    const rawRecords = globalKehadiranList.filter(h => {
      if (!h || !h.rekod || Object.keys(h.rekod).length === 0) return false;
      if (perjFilter && !isSameText(h.perjumpaan, perjFilter)) return false;
      if (katFilter) {
        const kat = typeof getKategoriByUnitName === 'function' ? getKategoriByUnitName(h.unit) : '';
        if (!isSameText(kat, katFilter)) return false;
      }
      if (unitFilter && !isSameText(h.unit, unitFilter)) return false;
      return true;
    });

    const groupedMap = new Map();
    rawRecords.forEach(rec => {
      const perj = String(rec.perjumpaan || '-').trim();
      const unit = String(rec.unit || '-').trim();
      const key = `${perj}||${unit}`;
      if (!groupedMap.has(key)) {
        groupedMap.set(key, { perjumpaan: perj, unit: unit, tarikh: rec.tarikh || '', mergedRekod: {} });
      }
      const grp = groupedMap.get(key);
      if ((rec.tarikh || '') > grp.tarikh) grp.tarikh = rec.tarikh || '';
      Object.entries(rec.rekod).forEach(([sk, st]) => { grp.mergedRekod[sk] = st; });
    });

    const records = Array.from(groupedMap.values());
    if (records.length === 0) {
      showToast('Tiada rekod kehadiran untuk dimuat turun.', 'error');
      return;
    }

    const headers = ['Tarikh', 'Perjumpaan', 'Unit', 'Hadir', 'Tidak Hadir', 'Jumlah Ahli', 'Peratus'];
    const rows = records.map(grp => {
      const vals = Object.values(grp.mergedRekod);
      const total = vals.length;
      const hadir = vals.filter(v => v === 'Hadir').length;
      const pct = total > 0 ? Math.round((hadir / total) * 100) : 0;
      return [formatTarikhMY(grp.tarikh), `Ke-${grp.perjumpaan}`, grp.unit, hadir, total - hadir, total, `${pct}%`];
    });
    downloadExcelCsv('Statistik_Kehadiran_Mingguan.csv', headers, rows);
  }

  function exportStatPerjLaporanExcel() {
    const categories = ['Unit Beruniform', 'Kelab & Persatuan', 'Sukan & Permainan'];
    const categoryUnitsMap = {};
    categories.forEach(cat => {
      categoryUnitsMap[cat] = globalUnitList.filter(u => u.kategori === cat).map(u => u.nama_unit);
    });

    const headers = ['Perjumpaan', 'Unit Beruniform', 'Kelab & Persatuan', 'Sukan & Permainan'];
    const rows = [];
    for (let i = 1; i <= 18; i++) {
      const row = [`Perjumpaan Ke-${i}`];
      categories.forEach(cat => {
        const catTotal = categoryUnitsMap[cat].length;
        const submittedUnits = new Set(
          globalLaporanList
            .filter(l => String(l.perjumpaan || '') === String(i) && l.unit && (isSameText(l.kategori, cat) || categoryUnitsMap[cat].some(uName => isSameText(uName, l.unit))))
            .map(l => l.unit)
        );
        row.push(`${submittedUnits.size} / ${catTotal}`);
      });
      rows.push(row);
    }
    downloadExcelCsv('Statistik_Laporan_Perjumpaan.csv', headers, rows);
  }

  function openPajskDetailModal(groupIndex) {
    const grp = currentPajskGroups[groupIndex];
    if (!grp) {
      showToast('Rekod program tidak ditemui.', 'error');
      return;
    }

    const badge = document.getElementById('pajskModalBadge');
    const prog = document.getElementById('pajskModalProgram');
    const meta = document.getElementById('pajskModalMeta');
    const tbody = document.getElementById('pajskModalStudentsBody');

    if (badge) badge.textContent = grp.kategori || 'Kokurikulum';
    if (prog) prog.textContent = grp.program || '-';
    if (meta) {
      const parts = [formatTarikhMY(grp.tarikh), grp.peringkat];
      if (grp.perkara) parts.push(grp.perkara);
      if (grp.anugerah) parts.push('Anugerah: ' + grp.anugerah);
      if (grp.penganjur) parts.push('Anjuran: ' + grp.penganjur);
      meta.textContent = parts.filter(Boolean).join(' • ');
    }

    if (tbody) {
      const sortedRecords = [...grp.records].sort((a, b) =>
        (a.nama_murid || '').localeCompare((b.nama_murid || ''), 'ms', { sensitivity: 'base' })
      );
      tbody.innerHTML = sortedRecords.map((rec, i) => {
        const markahP = rec.markah_pelibatan !== undefined ? rec.markah_pelibatan : (rec.markah_pelibatan || 0);
        const markahC = rec.markah_pencapaian || 0;
        const jumlah = rec.jumlah_markah !== undefined ? rec.jumlah_markah : (markahP + markahC);
        const jenis = rec.jenis_pelibatan || rec.jenis_pelibatan || 'Peserta';
        const isAnugerah = rec.perkara === 'Anugerah Khas';
        return `
          <tr class="hover:bg-slate-50/80">
            <td class="py-2.5 px-3 text-slate-500 text-center">${i + 1}</td>
            <td class="py-2.5 px-3">
              <div class="font-semibold text-primary">${escapeHtml(rec.nama_murid || '-')}</div>
              <div class="text-[11px] text-slate-500">${escapeHtml(rec.tahun || '')} ${escapeHtml(rec.kelas || '')} &bull; ${escapeHtml(jenis)}</div>
            </td>
            <td class="py-2.5 px-3 text-xs font-medium text-slate-700">${isAnugerah ? escapeHtml(rec.anugerah || 'Anugerah Khas') : escapeHtml(rec.pencapaian || '-')}</td>
            <td class="py-2.5 px-3 text-center whitespace-nowrap">
              ${isAnugerah
                ? '<span class="text-[11px] text-slate-400 italic">Tiada markah</span>'
                : `<div class="text-[11px] text-slate-600">P: <strong class="text-primary">${markahP}</strong> | C: <strong class="text-emerald-700">${markahC}</strong></div>
                   <div class="text-xs font-extrabold text-amber-700">Jumlah: ${jumlah}</div>`
              }
            </td>
          </tr>
        `;
      }).join('');
    }

    const modal = document.getElementById('pajskDetailModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  function closePajskDetailModal() {
    const modal = document.getElementById('pajskDetailModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  // ==================== MODUL: REKOD PAJSK (RANKING MURID) ====================
  let currentRekodPajskStudents = [];

  function renderRekodPajskRankingTable() {
    const tbody = document.getElementById('tbodyRekodPajskRanking');
    const badge = document.getElementById('rekodPajskCountBadge');
    const statProgramEl = document.getElementById('statRekodPajskProgram');
    const statMuridEl = document.getElementById('statRekodPajskMurid');
    if (!tbody) return;

    const katFilter = (document.getElementById('filterRekodPajskKategori') || {}).value || '';
    const tahunFilter = (document.getElementById('filterRekodPajskTahun') || {}).value || '';
    const search = ((document.getElementById('filterRekodPajskSearch') || {}).value || '').trim().toLowerCase();

    // Tapis rekod mengikut Kategori dahulu
    const filteredRecords = globalPajskList.filter(rec => {
      if (katFilter && !isSameText(rec.kategori, katFilter)) return false;
      return true;
    });

    // Himpunkan semua rekod mengikut murid (1 murid = 1 entri unik)
    const studentMap = new Map();
    filteredRecords.forEach(rec => {
      const key = (rec.murid_id || rec.nama_murid || '').trim();
      if (!key) return;

      if (!studentMap.has(key)) {
        studentMap.set(key, {
          key: key,
          nama_murid: rec.nama_murid || '-',
          tahun: rec.tahun || '',
          kelas: rec.kelas || '',
          records: []
        });
      }
      studentMap.get(key).records.push(rec);
    });

    // Bagi setiap murid, ambil rekod pencapaian dengan markah tertinggi sahaja
    let rankedList = Array.from(studentMap.values()).map(stu => {
      const sortedRecs = [...stu.records].sort((a, b) => {
        const markA = a.perkara === 'Anugerah Khas' ? 0 : (parseInt(a.jumlah_markah, 10) || ((parseInt(a.markah_pelibatan || a.markah_pelibatan, 10) || 0) + (parseInt(a.markah_pencapaian, 10) || 0)));
        const markB = b.perkara === 'Anugerah Khas' ? 0 : (parseInt(b.jumlah_markah, 10) || ((parseInt(b.markah_pelibatan || b.markah_pelibatan, 10) || 0) + (parseInt(b.markah_pencapaian, 10) || 0)));
        if (markB !== markA) return markB - markA;
        return (b.tarikh || '').localeCompare(a.tarikh || '');
      });

      const best = sortedRecs[0] || {};
      const bestMark = best.perkara === 'Anugerah Khas'
        ? 0
        : (parseInt(best.jumlah_markah, 10) || ((parseInt(best.markah_pelibatan || best.markah_pelibatan, 10) || 0) + (parseInt(best.markah_pencapaian, 10) || 0)));

      return {
        ...stu,
        records: sortedRecs,
        bestRecord: best,
        bestMark: bestMark
      };
    });

    // Tapis Tahun & Carian
    rankedList = rankedList.filter(stu => {
      if (tahunFilter && !isSameText(stu.tahun, tahunFilter)) return false;
      if (search) {
        const hay = `${stu.nama_murid} ${stu.kelas}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    // Kira bilangan program/pertandingan unik berdasarkan rekod murid yang ditapis
    const programKeys = new Set();
    rankedList.forEach(stu => {
      stu.records.forEach(rec => {
        const pKey = `${rec.tarikh || ''}||${(rec.program || '').trim()}||${rec.peringkat || ''}||${rec.kategori || ''}`;
        programKeys.add(pKey);
      });
    });

    if (statProgramEl) statProgramEl.textContent = programKeys.size;
    if (statMuridEl) statMuridEl.textContent = rankedList.length;

    // Susun ranking mengikut markah tertinggi (desc), kemudian nama (asc)
    rankedList.sort((a, b) => {
      if (b.bestMark !== a.bestMark) return b.bestMark - a.bestMark;
      return (a.nama_murid || '').localeCompare((b.nama_murid || ''), 'ms', { sensitivity: 'base' });
    });

    currentRekodPajskStudents = rankedList;
    if (badge) badge.textContent = `${rankedList.length} Murid`;

    if (rankedList.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="py-8 text-center text-slate-400">Tiada rekod PAJSK murid ditemui.</td></tr>';
      renderPaginationControls('paginationRekodPajsk', 0, 1, 'goToRekodPajskPage');
      return;
    }

    const totalPages = Math.max(1, Math.ceil(rankedList.length / ROWS_PER_PAGE));
    if (paginationState.rekodPajsk > totalPages) paginationState.rekodPajsk = totalPages;
    const startIndex = (paginationState.rekodPajsk - 1) * ROWS_PER_PAGE;
    const pageItems = rankedList.slice(startIndex, startIndex + ROWS_PER_PAGE);

    tbody.innerHTML = pageItems.map((stu, idx) => {
      const originalIdx = startIndex + idx;
      const rank = originalIdx + 1;
      let rankBadge = `<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-bold text-xs">${rank}</span>`;
      if (rank === 1) rankBadge = `<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-400 text-amber-950 font-extrabold text-xs shadow-xs">1</span>`;
      else if (rank === 2) rankBadge = `<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-300 text-slate-800 font-extrabold text-xs">2</span>`;
      else if (rank === 3) rankBadge = `<span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700 text-white font-extrabold text-xs">3</span>`;

      const best = stu.bestRecord;
      const isAnugerah = best.perkara === 'Anugerah Khas';
      const bestDesc = isAnugerah
        ? `${escapeHtml(best.anugerah || 'Anugerah Khas')} (${escapeHtml(best.peringkat || '-')})`
        : `${escapeHtml(best.pencapaian || '-')} — ${escapeHtml(best.program || '-')} (${escapeHtml(best.peringkat || '-')})`;

      return `
        <tr onclick="openPajskMuridHistoryModal(${originalIdx})" class="hover:bg-blue-50/60 cursor-pointer transition-colors group">
          <td class="py-3 px-3 text-center">${rankBadge}</td>
          <td class="py-3 px-3">
            <div class="font-bold text-primary group-hover:text-primaryLight flex items-center gap-1.5">
              <span>${escapeHtml(stu.nama_murid)}</span>
              <i class="ph ph-arrow-square-out text-slate-400 group-hover:text-primary text-xs"></i>
            </div>
            <div class="text-[11px] text-slate-400">${stu.records.length} rekod pelibatan/pencapaian (klik untuk papar semua)</div>
          </td>
          <td class="py-3 px-3 text-center text-xs font-medium text-slate-600 whitespace-nowrap">
            ${escapeHtml(stu.kelas || '-')}
          </td>
          <td class="py-3 px-3 text-xs text-slate-700">
            ${bestDesc}
          </td>
          <td class="py-3 px-3 text-center whitespace-nowrap">
            <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold ${stu.bestMark > 0 ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-500'}">
              ${stu.bestMark}
            </span>
          </td>
        </tr>
      `;
    }).join('');

    renderPaginationControls('paginationRekodPajsk', rankedList.length, paginationState.rekodPajsk, 'goToRekodPajskPage');
  }

  function goToRekodPajskPage(page) {
    paginationState.rekodPajsk = page;
    renderRekodPajskRankingTable();
  }

  function openPajskMuridHistoryModal(index) {
    const stu = currentRekodPajskStudents[index];
    if (!stu) return;

    const kelasEl = document.getElementById('pajskHistModalKelas');
    const namaEl = document.getElementById('pajskHistModalNama');
    const sumEl = document.getElementById('pajskHistModalSummary');
    const tbody = document.getElementById('pajskHistModalBody');

    if (kelasEl) kelasEl.textContent = (stu.kelas || '-').trim();
    if (namaEl) namaEl.textContent = stu.nama_murid || '-';
    if (sumEl) sumEl.textContent = `${stu.records.length} rekod keseluruhan • Markah pencapaian tertinggi: ${stu.bestMark}`;

    if (tbody) {
      tbody.innerHTML = stu.records.map((rec, i) => {
        const isAnugerah = rec.perkara === 'Anugerah Khas';
        const markahP = rec.markah_pelibatan !== undefined ? rec.markah_pelibatan : (rec.markah_pelibatan || 0);
        const markahC = rec.markah_pencapaian || 0;
        const jumlah = rec.jumlah_markah !== undefined ? rec.jumlah_markah : (markahP + markahC);
        const jenis = rec.jenis_pelibatan || rec.jenis_pelibatan || 'Peserta';
        const isTop = i === 0 && stu.bestMark > 0 && !isAnugerah;

        return `
          <tr class="${isTop ? 'bg-amber-50/60' : 'hover:bg-slate-50/80'}">
            <td class="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap align-top">${escapeHtml(formatTarikhMY(rec.tarikh))}</td>
            <td class="py-2.5 px-3">
              <div class="font-semibold text-primary flex items-center gap-1.5">
                <span>${escapeHtml(rec.program || '-')}</span>
                ${isTop ? '<span class="px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 text-[10px] font-bold">Tertinggi</span>' : ''}
              </div>
              <div class="text-[11px] text-slate-500">${escapeHtml(rec.kategori || '-')} &bull; ${escapeHtml(rec.peringkat || '-')}</div>
            </td>
            <td class="py-2.5 px-3 text-xs">
              <div class="font-medium text-slate-700">${isAnugerah ? escapeHtml(rec.anugerah || 'Anugerah Khas') : escapeHtml(rec.pencapaian || '-')}</div>
              <div class="text-[11px] text-slate-500">${escapeHtml(jenis)}</div>
            </td>
            <td class="py-2.5 px-3 text-center whitespace-nowrap">
              ${isAnugerah
                ? '<span class="text-[11px] text-slate-400 italic">Tiada markah</span>'
                : `<div class="text-[11px] text-slate-600">P: ${markahP} | C: ${markahC}</div>
                   <div class="text-xs font-extrabold text-amber-700">${jumlah}</div>`
              }
            </td>
          </tr>
        `;
      }).join('');
    }

    const modal = document.getElementById('pajskMuridHistoryModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    }
  }

  function closePajskMuridHistoryModal() {
    const modal = document.getElementById('pajskMuridHistoryModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function confirmDeletePajskGroup(groupIndex, title) {
    const grp = currentPajskGroups[groupIndex];
    if (!grp || !grp.records || grp.records.length === 0) return;

    openConfirmDeleteModal(
      'Padam Rekod Program PAJSK',
      `Adakah anda pasti mahu memadam kesemua ${grp.records.length} rekod murid bagi "${title}"?`,
      function() {
        showLoading('Memadam rekod program PAJSK...');
        const ids = grp.records.map(r => r.firebase_id).filter(Boolean);
        let done = 0;
        let hasError = false;

        if (ids.length === 0) {
          hideLoading();
          showToast('ID rekod tidak sah.', 'error');
          return;
        }

        ids.forEach(id => {
          google.script.run
            .withSuccessHandler(function(res) {
              done++;
              if (!res || res.status !== 'success') hasError = true;
              if (done === ids.length) {
                hideLoading();
                showToast(hasError ? 'Sebahagian rekod gagal dipadam.' : 'Semua rekod program berjaya dipadam.', hasError ? 'error' : 'success');
                loadPajskData();
              }
            })
            .withFailureHandler(function() {
              done++;
              hasError = true;
              if (done === ids.length) {
                hideLoading();
                showToast('Ralat semasa memadam rekod.', 'error');
                loadPajskData();
              }
            })
            .deletePelibatanPencapaian(id);
        });
      }
    );
  }

  // ==================== MODUL: STATISTIK PERJUMPAAN (KEHADIRAN & LAPORAN) ====================
  function updateFilterStatPerjUnit() {
    const katEl = document.getElementById('filterStatPerjKategori');
    const unitSel = document.getElementById('filterStatPerjUnit');
    if (!unitSel) return;

    const kat = katEl ? katEl.value : '';
    const prevUnit = unitSel.value;

    const unitsFromMaster = globalUnitList
      .filter(u => !kat || u.kategori === kat)
      .map(u => u.nama_unit);

    const unitsFromHist = globalKehadiranList
      .filter(h => !kat || (typeof getKategoriByUnitName === 'function' && getKategoriByUnitName(h.unit) === kat))
      .map(h => h.unit);

    const uniqueUnits = [...new Set([...unitsFromMaster, ...unitsFromHist].filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'ms', { sensitivity: 'base' }));

    unitSel.innerHTML = '<option value="">Semua Unit</option>' +
      uniqueUnits.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
    unitSel.disabled = false;

    if (prevUnit && uniqueUnits.includes(prevUnit)) {
      unitSel.value = prevUnit;
    } else {
      unitSel.value = '';
    }

    renderStatPerjKehadiranTable();
  }

  function switchPerjumpaanStatTab(tab) {
    document.querySelectorAll('.perj-stat-tab').forEach(btn => {
      btn.className = 'perj-stat-tab px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-primary transition-all flex items-center gap-1.5';
    });
    const activeBtn = document.getElementById('tab-stat-perj-' + tab);
    if (activeBtn) {
      activeBtn.className = 'perj-stat-tab px-4 py-2 rounded-lg text-xs font-bold bg-primary text-white shadow-xs transition-all flex items-center gap-1.5';
    }

    const panelKeh = document.getElementById('panel-stat-perj-kehadiran');
    const panelLap = document.getElementById('panel-stat-perj-laporan');
    if (tab === 'kehadiran') {
      if (panelKeh) panelKeh.classList.remove('hidden');
      if (panelLap) panelLap.classList.add('hidden');
      renderStatPerjKehadiranTable();
    } else {
      if (panelKeh) panelKeh.classList.add('hidden');
      if (panelLap) panelLap.classList.remove('hidden');
      renderStatPerjLaporanTable();
    }
  }

  function renderStatPerjKehadiranTable() {
    const thead = document.getElementById('theadStatPerjKehadiran');
    const tbody = document.getElementById('tbodyStatPerjKehadiran');
    const purataEl = document.getElementById('statPerjPurataKehadiran');
    const peratusEl = document.getElementById('statPerjPeratusKeseluruhan');
    const jumlahEl = document.getElementById('statPerjJumlahKeseluruhan');
    const perjFilter = (document.getElementById('filterStatPerjPerjumpaan') || {}).value || '';
    const katFilter = (document.getElementById('filterStatPerjKategori') || {}).value || '';
    const unitFilter = (document.getElementById('filterStatPerjUnit') || {}).value || '';

    if (thead) {
      thead.innerHTML = `
        <tr class="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200 text-center">
          <th class="py-3 px-3">Tarikh</th>
          <th class="py-3 px-3">Perjumpaan</th>
          <th class="py-3 px-3 text-center">Unit</th>
          <th class="py-3 px-3">Hadir</th>
          <th class="py-3 px-3">Tidak Hadir</th>
          <th class="py-3 px-3">Jumlah Ahli</th>
          <th class="py-3 px-3">Peratus</th>
        </tr>
      `;
    }

    // Tapis hanya rekod kehadiran yang telah diisi
    const rawRecords = globalKehadiranList.filter(h => {
      if (!h || !h.rekod || Object.keys(h.rekod).length === 0) return false;
      if (perjFilter && !isSameText(h.perjumpaan, perjFilter)) return false;
      if (katFilter) {
        const kat = typeof getKategoriByUnitName === 'function' ? getKategoriByUnitName(h.unit) : '';
        if (!isSameText(kat, katFilter)) return false;
      }
      if (unitFilter && !isSameText(h.unit, unitFilter)) return false;
      return true;
    });

    // Gabungkan rekod berdasarkan Perjumpaan & Unit yang sama
    const groupedMap = new Map();
    rawRecords.forEach(rec => {
      const perj = String(rec.perjumpaan || '-').trim();
      const unit = String(rec.unit || '-').trim();
      const key = `${perj}||${unit}`;

      if (!groupedMap.has(key)) {
        groupedMap.set(key, {
          perjumpaan: perj,
          unit: unit,
          tarikh: rec.tarikh || '',
          timestamp: rec.timestamp || '',
          mergedRekod: {}
        });
      }

      const grp = groupedMap.get(key);
      // Simpan tarikh / timestamp terkini
      if ((rec.tarikh || '') > grp.tarikh) grp.tarikh = rec.tarikh || '';
      if ((rec.timestamp || '') > grp.timestamp) grp.timestamp = rec.timestamp || '';

      // Gabungkan status kehadiran murid (elak kiraan berganda bagi murid yang sama)
      Object.entries(rec.rekod).forEach(([studentKey, status]) => {
        grp.mergedRekod[studentKey] = status;
      });
    });

    // Susun mengikut tarikh terkini & timestamp
    const records = Array.from(groupedMap.values()).sort((a, b) => {
      const dateA = a.tarikh || '';
      const dateB = b.tarikh || '';
      if (dateA > dateB) return -1;
      if (dateA < dateB) return 1;
      return (b.timestamp || '').localeCompare(a.timestamp || '');
    });

    // Kira purata kehadiran & peratus kehadiran keseluruhan
    let sumHadir = 0;
    let sumTotal = 0;
    records.forEach(grp => {
      const vals = Object.values(grp.mergedRekod);
      sumTotal += vals.length;
      sumHadir += vals.filter(v => v === 'Hadir').length;
    });

    const purataHadir = records.length > 0 ? Math.round(sumHadir / records.length) : 0;
    const pctKeseluruhan = sumTotal > 0 ? Math.round((sumHadir / sumTotal) * 100) : 0;

    if (purataEl) purataEl.textContent = purataHadir;
    if (peratusEl) peratusEl.textContent = pctKeseluruhan + '%';
    if (jumlahEl) jumlahEl.textContent = `${sumHadir} daripada ${sumTotal} kehadiran murid`;

    if (records.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="py-8 text-center text-slate-400">Tiada rekod kehadiran telah diisi buat masa ini.</td></tr>';
      return;
    }

    tbody.innerHTML = records.map(grp => {
      const vals = Object.values(grp.mergedRekod);
      const total = vals.length;
      const hadir = vals.filter(v => v === 'Hadir').length;
      const tidakHadir = total - hadir;
      const pct = total > 0 ? Math.round((hadir / total) * 100) : 0;
      const pctColor = pct >= 80 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : (pct >= 50 ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-red-600 bg-red-50 border-red-200');

      return `
        <tr class="hover:bg-slate-50/80 transition-colors">
          <td class="py-3 px-3 text-xs font-medium text-slate-600 text-center whitespace-nowrap">${escapeHtml(formatTarikhMY(grp.tarikh))}</td>
          <td class="py-3 px-3 text-xs font-bold text-primary text-center whitespace-nowrap">Ke-${escapeHtml(grp.perjumpaan)}</td>
          <td class="py-3 px-3 font-semibold text-primary text-center">${escapeHtml(grp.unit)}</td>
          <td class="py-3 px-3 text-center font-bold text-emerald-700 text-xs">${hadir}</td>
          <td class="py-3 px-3 text-center font-bold text-red-600 text-xs">${tidakHadir}</td>
          <td class="py-3 px-3 text-center font-bold text-primary text-xs">${total}</td>
          <td class="py-2.5 px-3 text-center whitespace-nowrap">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${pctColor}">${pct}%</span>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderStatPerjLaporanTable() {
    const tbody = document.getElementById('tbodyStatPerjLaporan');
    const unitBadge = document.getElementById('statPerjLaporanUnitBadge');
    if (!tbody) return;

    const categories = ['Unit Beruniform', 'Kelab & Persatuan', 'Sukan & Permainan'];
    const totalUnits = globalUnitList.length;
    if (unitBadge) unitBadge.textContent = `Jumlah Unit: ${totalUnits}`;

    // Kira senarai unit berdaftar bagi setiap kategori
    const categoryUnitsMap = {};
    categories.forEach(cat => {
      categoryUnitsMap[cat] = globalUnitList.filter(u => u.kategori === cat).map(u => u.nama_unit);
    });

    const rowsData = [];
    for (let i = 1; i <= 18; i++) {
      let colsHtml = '';
      let allCategoriesComplete = true;
      let hasAnyUnits = false;

      categories.forEach(cat => {
        const catTotal = categoryUnitsMap[cat].length;
        if (catTotal > 0) hasAnyUnits = true;

        const submittedUnits = new Set(
          globalLaporanList
            .filter(l => String(l.perjumpaan || '') === String(i) && l.unit && (isSameText(l.kategori, cat) || categoryUnitsMap[cat].some(uName => isSameText(uName, l.unit))))
            .map(l => l.unit)
        );
        const count = submittedUnits.size;
        const isComplete = catTotal > 0 && count >= catTotal;
        if (catTotal > 0 && !isComplete) allCategoriesComplete = false;

        const badgeClass = catTotal === 0
          ? 'text-slate-500 bg-slate-100 border-slate-200'
          : (isComplete
              ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
              : 'text-red-700 bg-red-50 border-red-200 hover:bg-red-100');
        const safeCat = escapeHtml(cat).replace(/'/g, "\\'");

        colsHtml += `
          <td class="py-3 px-3 text-center">
            <button type="button" onclick="openStatLaporanModal(${i}, '${safeCat}')" title="Klik untuk lihat senarai unit"
              class="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold border cursor-pointer transition-colors ${badgeClass}">
              ${count} / ${catTotal}
            </button>
          </td>
        `;
      });

      const isFullySubmitted = hasAnyUnits && allCategoriesComplete;
      rowsData.push({
        perjumpaan: i,
        isFullySubmitted: isFullySubmitted,
        html: `
          <tr class="${isFullySubmitted ? 'bg-emerald-50/30' : ''} hover:bg-slate-50/80 transition-colors">
            <td class="py-3 px-3 text-center font-bold text-primary whitespace-nowrap">Perjumpaan Ke-${i}</td>
            ${colsHtml}
          </tr>
        `
      });
    }

    // Susun: perjumpaan yang telah penuh penghantaran laporan turun ke baris paling bawah
    rowsData.sort((a, b) => {
      if (a.isFullySubmitted !== b.isFullySubmitted) {
        return a.isFullySubmitted ? 1 : -1;
      }
      return a.perjumpaan - b.perjumpaan;
    });

    tbody.innerHTML = rowsData.map(r => r.html).join('');
  }

  function openStatLaporanModal(perjumpaan, kategori) {
    const modal = document.getElementById('statLaporanModal');
    const katBadge = document.getElementById('statLapModalKategori');
    const titleEl = document.getElementById('statLapModalTitle');
    const subEl = document.getElementById('statLapModalSubtitle');
    const subHeading = document.getElementById('statLapSubmittedHeading');
    const penHeading = document.getElementById('statLapPendingHeading');
    const subList = document.getElementById('statLapSubmittedList');
    const penList = document.getElementById('statLapPendingList');
    if (!modal) return;

    const categoryUnits = globalUnitList
      .filter(u => u.kategori === kategori)
      .map(u => u.nama_unit)
      .sort((a, b) => a.localeCompare(b, 'ms', { sensitivity: 'base' }));

    const submittedSet = new Set(
      globalLaporanList
        .filter(l => String(l.perjumpaan || '') === String(perjumpaan) && l.unit && (l.kategori === kategori || categoryUnits.includes(l.unit)))
        .map(l => l.unit)
    );

    const submittedUnits = categoryUnits.filter(name => submittedSet.has(name));
    const pendingUnits = categoryUnits.filter(name => !submittedSet.has(name));

    if (katBadge) katBadge.textContent = kategori;
    if (titleEl) titleEl.textContent = `Laporan Perjumpaan Ke-${perjumpaan}`;
    if (subEl) subEl.textContent = `${submittedUnits.length} daripada ${categoryUnits.length} unit telah menghantar laporan.`;

    if (subHeading) {
      subHeading.innerHTML = `<i class="ph-fill ph-check-circle text-base"></i> Sudah Hantar (${submittedUnits.length})`;
    }
    if (penHeading) {
      penHeading.innerHTML = `<i class="ph-fill ph-x-circle text-base"></i> Belum Hantar (${pendingUnits.length})`;
    }

    if (subList) {
      subList.innerHTML = submittedUnits.length > 0
        ? submittedUnits.map(name => `
            <li class="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
              <i class="ph-fill ph-check-circle shrink-0"></i>
              <span>${escapeHtml(name)}</span>
            </li>
          `).join('')
        : '<li class="text-xs text-slate-400 italic px-1">Belum ada unit yang menghantar laporan.</li>';
    }

    if (penList) {
      penList.innerHTML = pendingUnits.length > 0
        ? pendingUnits.map(name => `
            <li class="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
              <i class="ph-fill ph-x-circle shrink-0"></i>
              <span>${escapeHtml(name)}</span>
            </li>
          `).join('')
        : '<li class="text-xs text-emerald-600 font-medium italic px-1">Semua unit telah menghantar laporan!</li>';
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeStatLaporanModal() {
    const modal = document.getElementById('statLaporanModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  // ==================== MODUL: STATISTIK KEAHLIAN (CHART.JS) ====================
  function renderStatistikCharts() {
    const tahunFilterEl = document.getElementById('filterStatTahun');
    if (!tahunFilterEl) return;
    const tahunFilter = tahunFilterEl.value;

    const filteredMurid = tahunFilter
      ? globalMuridList.filter(m => m.tahun === tahunFilter)
      : globalMuridList;

    let totalL = 0;
    let totalP = 0;
    let tiadaJantina = 0;

    filteredMurid.forEach(m => {
      const j = normalizeJantina(m.jantina);
      if (j === 'Lelaki') totalL++;
      else if (j === 'Perempuan') totalP++;
      else tiadaJantina++;
    });

    const total = filteredMurid.length;
    const pctL = total > 0 ? Math.round((totalL / total) * 100) : 0;
    const pctP = total > 0 ? Math.round((totalP / total) * 100) : 0;

    document.getElementById('statTotalMurid').textContent = total;
    document.getElementById('statTotalLelaki').textContent = totalL;
    document.getElementById('statTotalPerempuan').textContent = totalP;
    document.getElementById('statPercentLelaki').textContent = pctL + '%';
    document.getElementById('statPercentPerempuan').textContent = pctP + '%';

    const noteEl = document.getElementById('statTiadaJantinaNote');
    if (noteEl) {
      noteEl.textContent = tiadaJantina > 0
        ? `Taburan ahli mengikut kategori (${tiadaJantina} murid belum ditetapkan jantina).`
        : 'Taburan ahli unit mengikut kategori kokurikulum.';
    }

    chartUBInstance = buildCategoryBarChart('chartUB', 'emptyChartUB', 'statBadgeUB', 'Unit Beruniform', 'unit_beruniform', filteredMurid, chartUBInstance);
    chartKPInstance = buildCategoryBarChart('chartKP', 'emptyChartKP', 'statBadgeKP', 'Kelab & Persatuan', 'kelab_persatuan', filteredMurid, chartKPInstance);
    chartSPInstance = buildCategoryBarChart('chartSP', 'emptyChartSP', 'statBadgeSP', 'Sukan & Permainan', 'sukan_permainan', filteredMurid, chartSPInstance);
  }

  function buildCategoryBarChart(canvasId, emptyId, badgeId, categoryName, fieldKey, muridSubset, existingChart) {
    const canvas = document.getElementById(canvasId);
    const emptyEl = document.getElementById(emptyId);
    const badgeEl = document.getElementById(badgeId);
    if (!canvas) return existingChart;

    if (existingChart) {
      existingChart.destroy();
    }

    const unitNames = globalUnitList
      .filter(u => u.kategori === categoryName)
      .map(u => u.nama_unit)
      .sort((a, b) => a.localeCompare(b, 'ms', { sensitivity: 'base' }));

    const labels = [];
    const dataLelaki = [];
    const dataPerempuan = [];
    let catTotal = 0;

    unitNames.forEach(uName => {
      const members = muridSubset.filter(m => m[fieldKey] === uName);
      let l = 0, p = 0;
      members.forEach(m => {
        const j = normalizeJantina(m.jantina);
        if (j === 'Lelaki') l++;
        else if (j === 'Perempuan') p++;
      });
      labels.push(uName);
      dataLelaki.push(l);
      dataPerempuan.push(p);
      catTotal += members.length;
    });

    if (badgeEl) badgeEl.textContent = 'Jumlah: ' + catTotal;

    if (labels.length === 0) {
      canvas.parentElement.classList.add('hidden');
      if (emptyEl) emptyEl.classList.remove('hidden');
      return null;
    }

    canvas.parentElement.classList.remove('hidden');
    if (emptyEl) emptyEl.classList.add('hidden');

    return new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Lelaki',
            data: dataLelaki,
            backgroundColor: '#1d4ed8',
            hoverBackgroundColor: '#1e40af',
            borderRadius: 6,
            maxBarThickness: 32
          },
          {
            label: 'Perempuan',
            data: dataPerempuan,
            backgroundColor: '#db2777',
            hoverBackgroundColor: '#be185d',
            borderRadius: 6,
            maxBarThickness: 32
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              usePointStyle: true,
              boxWidth: 10,
              padding: 16,
              font: { size: 12, weight: '600' }
            }
          },
          tooltip: {
            backgroundColor: 'rgba(11, 37, 69, 0.92)',
            padding: 10,
            cornerRadius: 8,
            titleFont: { size: 12, weight: '700' },
            bodyFont: { size: 12 },
            callbacks: {
              footer: function(items) {
                const sum = items.reduce((acc, item) => acc + (item.parsed.y || 0), 0);
                return 'Jumlah Ahli: ' + sum;
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: true,
              color: '#cbd5e1',
              lineWidth: 1
            },
            ticks: {
              font: { size: 11, weight: '600' },
              color: '#334155'
            }
          },
          y: {
            beginAtZero: true,
            grid: { color: '#e2e8f0' },
            ticks: {
              precision: 0,
              color: '#64748b'
            }
          }
        }
      }
    });
  }
