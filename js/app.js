(() => {
  "use strict";

  const config = window.BARCODE_APP_CONFIG || {};
  const configured = config.SUPABASE_URL &&
    !config.SUPABASE_URL.includes("YOUR-PROJECT") &&
    config.SUPABASE_ANON_KEY &&
    !config.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");

  const $ = (id) => document.getElementById(id);
  const state = { supabase: null, scanner: null, scanning: false, rows: [], lastCameraCode: "", lastCameraAt: 0 };

  const setStatus = (message, type = "") => {
    const el = $("statusMessage");
    el.textContent = message;
    el.className = "status-message" + (type ? " " + type : "");
  };

  const setBadge = (message, type = "muted") => {
    const el = $("connectionBadge");
    el.textContent = message;
    el.className = "badge badge-" + type;
  };

  const formatDate = (value) => {
    const date = new Date(value);
    return new Intl.DateTimeFormat("ko-KR", {
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: false
    }).format(date);
  };

  const escapeCsv = (value) => '"' + String(value ?? "").replace(/"/g, '""') + '"';

  async function init() {
    bindEvents();
    if (!configured || !window.supabase) {
      setBadge("DB 설정 필요", "bad");
      setStatus("js/config.js에 Supabase URL과 공개용 키를 입력한 뒤 새로고침하세요.", "error");
      renderRows([]);
      return;
    }

    state.supabase = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
    setBadge("DB 연결 확인 중", "muted");
    await loadHistory();
    $("barcodeInput").focus();
  }

  function bindEvents() {
    $("cameraTab").addEventListener("click", () => showPane("camera"));
    $("readerTab").addEventListener("click", () => showPane("reader"));
    $("startCameraBtn").addEventListener("click", startCamera);
    $("stopCameraBtn").addEventListener("click", stopCamera);
    $("saveBarcodeBtn").addEventListener("click", () => saveBarcode($("barcodeInput").value));
    $("barcodeInput").addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveBarcode($("barcodeInput").value);
      }
    });
    $("refreshBtn").addEventListener("click", loadHistory);
    $("searchInput").addEventListener("input", () => renderRows(filterRows()));
    $("csvBtn").addEventListener("click", downloadCsv);
  }

  function showPane(pane) {
    const camera = pane === "camera";
    $("cameraPane").classList.toggle("hidden", !camera);
    $("readerPane").classList.toggle("hidden", camera);
    $("cameraTab").classList.toggle("active", camera);
    $("readerTab").classList.toggle("active", !camera);
    if (!camera && !state.scanning) $("barcodeInput").focus();
  }

  async function saveBarcode(rawValue, source = "reader") {
    const barcode = String(rawValue || "").trim();
    if (!barcode) {
      setStatus("바코드 번호를 입력하거나 스캔하세요.", "error");
      return;
    }
    if (!state.supabase) {
      setStatus("Supabase 설정이 완료되지 않았습니다. js/config.js를 확인하세요.", "error");
      return;
    }

    if (source === "camera") {
      const now = Date.now();
      if (barcode === state.lastCameraCode && now - state.lastCameraAt < 1600) return;
      state.lastCameraCode = barcode;
      state.lastCameraAt = now;
    }

    setStatus("저장 중: " + barcode);
    const { error } = await state.supabase
      .from("barcode_scans")
      .insert({ barcode: barcode });

    if (error) {
      console.error(error);
      setStatus("저장 실패: " + error.message, "error");
      return;
    }

    setStatus("저장 완료: " + barcode, "success");
    if (source !== "camera") {
      $("barcodeInput").value = "";
      $("barcodeInput").focus();
    }
    await loadHistory();
  }

  async function loadHistory() {
    if (!state.supabase) {
      renderRows([]);
      return;
    }
    $("refreshBtn").disabled = true;
    const { data, error } = await state.supabase
      .from("barcode_scans")
      .select("id, barcode, scanned_at")
      .order("scanned_at", { ascending: false })
      .limit(500);

    $("refreshBtn").disabled = false;
    if (error) {
      console.error(error);
      setBadge("DB 연결 오류", "bad");
      setStatus("이력을 불러오지 못했습니다: " + error.message, "error");
      renderRows([]);
      return;
    }

    state.rows = data || [];
    setBadge("DB 연결됨", "good");
    renderRows(filterRows());
    updateStats();
  }

  function filterRows() {
    const query = $("searchInput").value.trim().toLowerCase();
    if (!query) return state.rows;
    return state.rows.filter(row => String(row.barcode).toLowerCase().includes(query));
  }

  function renderRows(rows) {
    const body = $("historyBody");
    body.replaceChildren();
    if (!rows.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 2;
      td.className = "empty-cell";
      td.textContent = $("searchInput").value.trim() ? "검색 결과가 없습니다." : "아직 저장된 스캔 이력이 없습니다.";
      tr.appendChild(td);
      body.appendChild(tr);
      return;
    }

    rows.forEach(row => {
      const tr = document.createElement("tr");
      const barcodeTd = document.createElement("td");
      const dateTd = document.createElement("td");
      barcodeTd.textContent = row.barcode;
      dateTd.textContent = formatDate(row.scanned_at);
      tr.append(barcodeTd, dateTd);
      body.appendChild(tr);
    });
  }

  function updateStats() {
    $("totalCount").textContent = state.rows.length.toLocaleString("ko-KR") + (state.rows.length === 500 ? "+" : "");
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const count = state.rows.filter(row => new Date(row.scanned_at).getTime() >= start).length;
    $("todayCount").textContent = count.toLocaleString("ko-KR");
    $("historyNote").textContent = "최근 " + state.rows.length + "건 표시 중 (최대 500건).";
  }

  function downloadCsv() {
    if (!state.rows.length) {
      setStatus("다운로드할 이력이 없습니다.", "error");
      return;
    }
    const lines = [["바코드", "스캔 일시"], ...state.rows.map(row => [row.barcode, formatDate(row.scanned_at)])];
    const csv = "\uFEFF" + lines.map(line => line.map(escapeCsv).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "barcode-history-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus("CSV 파일 다운로드를 시작했습니다.", "success");
  }

  async function startCamera() {
    if (!state.supabase) {
      setStatus("먼저 Supabase 설정을 완료하세요.", "error");
      return;
    }
    if (!window.Html5Qrcode) {
      setStatus("카메라 스캔 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인하세요.", "error");
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus("이 브라우저는 카메라 접근을 지원하지 않거나 HTTPS가 아닙니다.", "error");
      return;
    }
    if (state.scanning) return;

    state.scanner = new Html5Qrcode("reader");
    $("startCameraBtn").disabled = true;
    try {
      const cameras = await Html5Qrcode.getCameras();
      if (!cameras || !cameras.length) throw new Error("사용 가능한 카메라를 찾을 수 없습니다.");
      const preferred = cameras.find(camera => /back|rear|environment|후면/i.test(camera.label)) || cameras[cameras.length - 1];
      await state.scanner.start(
        preferred.id,
        { fps: 10, qrbox: { width: 280, height: 150 }, aspectRatio: 1.777 },
        decodedText => saveBarcode(decodedText, "camera"),
        () => {}
      );
      state.scanning = true;
      $("stopCameraBtn").disabled = false;
      setStatus("카메라가 실행 중입니다. 바코드를 화면 안에 맞춰주세요.", "success");
    } catch (error) {
      console.error(error);
      setStatus("카메라 시작 실패: " + (error.message || error), "error");
      state.scanner = null;
    } finally {
      $("startCameraBtn").disabled = state.scanning;
    }
  }

  async function stopCamera() {
    if (!state.scanner || !state.scanning) return;
    try {
      await state.scanner.stop();
      await state.scanner.clear();
    } catch (error) {
      console.warn(error);
    }
    state.scanner = null;
    state.scanning = false;
    $("startCameraBtn").disabled = false;
    $("stopCameraBtn").disabled = true;
    setStatus("카메라를 중지했습니다.");
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.scanning) stopCamera();
  });

  document.addEventListener("DOMContentLoaded", init);
})();
