/* ============================================================
   TrackSafe — app.js (Multi-page + New Features)
   ============================================================ */

const vehicles = [
  { plate: 'MH-12-AB-4521', make: 'Maruti Swift', color: 'White', seen: '10:32 AM', location: 'Nashik City Center', status: 'stolen', lat: 19.9975, lng: 73.7898, owner: 'Rahul Sharma', addr: '12, MG Road, Nashik', phone: '+91-9876543210', date: '2026-04-18', caseNo: '7821' },
  { plate: 'DL-09-CD-7733', make: 'Honda City', color: 'Silver', seen: '09:15 AM', location: 'Connaught Place, Delhi', status: 'recovered', lat: 28.6328, lng: 77.2197, owner: 'Amit Kumar', addr: '45, CP, New Delhi', phone: '+91-9988776655', date: '2026-04-10', caseNo: '7102' },
  { plate: 'RJ-14-XY-9988', make: 'Hyundai i20', color: 'Red', seen: '11:48 AM', location: 'Jaipur Old City', status: 'stolen', lat: 26.9124, lng: 75.7873, owner: 'Vikram Singh', addr: '8, Bapu Bazaar, Jaipur', phone: '+91-9123456789', date: '2026-04-19', caseNo: '7845' },
  { plate: 'KA-01-MN-2211', make: 'Toyota Innova', color: 'Grey', seen: '08:54 AM', location: 'Bengaluru MG Road', status: 'tracking', lat: 12.9716, lng: 77.5946, owner: 'Priya Reddy', addr: '100ft Road, Indiranagar', phone: '+91-9876512345', date: '2026-04-17', caseNo: '7790' },
  { plate: 'GJ-06-PQ-5566', make: 'Tata Nexon', color: 'Blue', seen: '12:01 PM', location: 'Surat Diamond Nagar', status: 'stolen', lat: 21.1702, lng: 72.8311, owner: 'Sanjay Patel', addr: 'Adajan, Surat', phone: '+91-9555666777', date: '2026-04-19', caseNo: '7850' },
  { plate: 'TN-09-RS-4400', make: 'Ford EcoSport', color: 'Black', seen: '07:40 AM', location: 'Chennai T-Nagar', status: 'recovered', lat: 13.0418, lng: 80.2341, owner: 'Karthik N', addr: 'T-Nagar, Chennai', phone: '+91-9444333222', date: '2026-03-25', caseNo: '6501' },
  { plate: 'UP-80-QR-1144', make: 'Bajaj Pulsar', color: 'Black', seen: '02:20 PM', location: 'Lucknow Hazratganj', status: 'tracking', lat: 26.8467, lng: 80.9462, owner: 'Mohd. Ali', addr: 'Hazratganj, Lucknow', phone: '+91-9000111222', date: '2026-04-18', caseNo: '7833' }
];

const detectionLogs = [
  { plate: 'MH-12-AB-4521', loc: 'Nashik', time: '10:32', status: 'stolen' },
  { plate: 'KA-01-MN-2211', loc: 'Bengaluru', time: '10:28', status: 'tracking' },
  { plate: 'GJ-06-PQ-5566', loc: 'Surat', time: '10:24', status: 'stolen' },
  { plate: 'DL-09-CD-7733', loc: 'Delhi', time: '10:18', status: 'recovered' },
  { plate: 'TN-09-RS-4400', loc: 'Chennai', time: '10:09', status: 'recovered' },
  { plate: 'RJ-14-XY-9988', loc: 'Jaipur', time: '09:55', status: 'stolen' },
];

const camNames = ['CAM_01 • ZONE_A • NASHIK', 'CAM_04 • ZONE_C • NASHIK', 'CAM_07 • ZONE_B • PUNE', 'CAM_12 • ZONE_D • MUMBAI'];
let camIndex = 0;
let trackingMap = null, dashMap = null;
let vehicleMarker = null, stolenMarker = null, routeLine = null;
let movementTimer = null, liveLogTimer = null;
let alertsMuted = false;
const routePoints = [];
const currentPage = document.body.dataset.page || 'home';

// ── AUTH & OFFICER CHIP ──
function initAuth() {
  if (currentPage === 'login' || currentPage === 'citizen') return;
  const chip = document.getElementById('officerChip');
  if (chip) {
    const officer = localStorage.getItem('ts_officer') || 'OFF-7721';
    chip.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px;" onclick="toggleProfileMenu(event)">
        <span class="pulse-green status-dot"></span>
        ${officer}
        <span style="font-size:0.6rem">▼</span>
      </div>
      <div id="profileMenu" class="profile-menu hidden">
        <div class="profile-menu-item" onclick="logout(event)">🚪 Log Out</div>
      </div>
    `;
    // Close menu if clicked outside
    document.addEventListener('click', (e) => {
      if (!chip.contains(e.target)) {
        const m = document.getElementById('profileMenu');
        if (m) m.classList.add('hidden');
      }
    });
  }
}
function toggleProfileMenu(e) {
  e.stopPropagation();
  const m = document.getElementById('profileMenu');
  if (m) m.classList.toggle('hidden');
}
function logout(e) {
  if (e) e.stopPropagation();
  localStorage.removeItem('ts_auth');
  window.location.href = 'login.html';
}

function updateClock() {
  const t = new Date().toLocaleTimeString('en-IN', { hour12: false });
  const el = document.getElementById('navClock'); if (el) el.textContent = t;
  const cc = document.getElementById('cctvTime'); if (cc) cc.textContent = t;
  const at = document.getElementById('alertTime1'); if (at) at.textContent = t;
}

function toggleMobileMenu() { document.getElementById('navLinks').classList.toggle('open'); }

function initParticles() {
  const canvas = document.getElementById('particleCanvas'); if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = canvas.width = window.innerWidth, H = canvas.height = window.innerHeight;
  const pts = Array.from({ length: 70 }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
    r: Math.random() * 1.5 + 0.4, a: Math.random() * 0.6 + 0.1,
  }));
  function draw() {
    ctx.clearRect(0, 0, W, H);
    pts.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(56,189,248,${p.a})`; ctx.fill();
    });
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 100) {
        ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[j].x, pts[j].y);
        ctx.strokeStyle = `rgba(56,189,248,${(1 - d / 100) * 0.1})`; ctx.lineWidth = 0.5; ctx.stroke();
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
  window.addEventListener('resize', () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; });
}

function animateCounter(id, target, duration = 1800, suffix = '') {
  const el = document.getElementById(id); if (!el) return;
  let current = 0, increment = target / (duration / (1000 / 60));
  const t = setInterval(() => {
    current += increment;
    if (current >= target) { current = target; clearInterval(t); }
    el.textContent = Math.floor(current).toLocaleString() + suffix;
  }, 1000 / 60);
}

function showToast(icon, msg, type = 'green') {
  const toast = document.getElementById('toastNotif'); if (!toast) return;
  document.getElementById('toastIcon').textContent = icon;
  document.getElementById('toastMsg').textContent = msg;
  toast.style.borderColor = type === 'green' ? 'var(--green)' : 'var(--red)';
  toast.style.color = type === 'green' ? 'var(--green)' : 'var(--red)';
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3500);
}

function createPulseIcon(color) {
  return L.divIcon({
    className: '',
    html: `<div style="position:relative;width:32px;height:32px;"><div style="position:absolute;inset:0;border:2px solid ${color};border-radius:50%;animation:radarExpand 2s ease infinite;opacity:0.6;"></div><div style="position:absolute;top:10px;left:10px;width:12px;height:12px;background:${color};border-radius:50%;box-shadow:0 0 12px ${color};"></div></div>`,
    iconSize: [32, 32], iconAnchor: [16, 16],
  });
}
function createDotIcon(color) {
  return L.divIcon({
    className: '',
    html: `<div style="width:14px;height:14px;background:${color};border-radius:50%;border:2px solid #fff;box-shadow:0 0 10px ${color};"></div>`,
    iconSize: [14, 14], iconAnchor: [7, 7],
  });
}

// ── HOME PAGE ──
function initHome() {
  setTimeout(() => {
    animateCounter('stat1', 12847);
    animateCounter('stat2', 342);
    animateCounter('stat3', 99);
    animateCounter('stat4', 1400);
  }, 300);
}

// ── ANALYTICS PAGE ──
function initAnalytics() {
  setTimeout(() => {
    animateCounter('an1', 12847);
    animateCounter('an2', 342);
    animateCounter('an3', 88, 1800, '%');
    animateCounter('an4', 12, 1800, ' min');
  }, 300);
}

// ── DETECTION PAGE ──
function initDetection() {
  startCCTVSimulation();
  const reports = JSON.parse(localStorage.getItem('ts_citizen_reports') || '[]');
  if (reports.length > 0) {
    const qp = document.getElementById('quickScanPlates');
    if (qp) {
      reports.forEach(r => {
        let btn = document.createElement('button');
        let isStolen = r.status === 'pending' || r.status === 'investigating';
        btn.className = `plate-btn ${isStolen ? 'stolen' : 'safe'}`;
        btn.innerHTML = `${r.plate} ${isStolen ? '🔴' : '🟢'}`;
        btn.onclick = () => quickScan(r.plate, isStolen ? 'STOLEN' : 'SAFE');
        qp.insertBefore(btn, qp.firstChild);
      });
    }
    const latest = reports[reports.length - 1];
    const mcPlate = document.querySelector('#miniCam1 .mini-plate');
    const mcLabel = document.querySelector('#miniCam1 .mini-label');
    if (mcPlate) mcPlate.textContent = latest.plate;
    if (mcLabel && latest.status === 'pending') {
      mcLabel.textContent = '⚠ NEW REPORT';
      mcLabel.className = 'mini-label stolen-label';
      mcPlate.className = 'mini-plate stolen-plate';
    }
  }
}
function handleDragOver(e) { e.preventDefault(); document.getElementById('uploadCard').classList.add('drag-over'); }
function handleDragLeave() { document.getElementById('uploadCard').classList.remove('drag-over'); }
function handleDrop(e) { e.preventDefault(); document.getElementById('uploadCard').classList.remove('drag-over'); const f = e.dataTransfer.files[0]; if (f && f.type.startsWith('image/')) loadPreview(f); }
function handleFileSelect(e) { const f = e.target.files[0]; if (f) loadPreview(f); }
function loadPreview(file) {
  const reader = new FileReader();
  reader.onload = ev => {
    document.getElementById('previewImg').src = ev.target.result;
    document.getElementById('previewImg').classList.remove('hidden');
    document.getElementById('uploadInner').classList.add('hidden');
    document.getElementById('uploadPreview').classList.remove('hidden');
    document.getElementById('scanBtn').style.display = 'flex';
    animateConfBar(92);
  };
  reader.readAsDataURL(file);
}
function resetUpload() {
  document.getElementById('uploadInner').classList.remove('hidden');
  document.getElementById('uploadPreview').classList.add('hidden');
  document.getElementById('scanBtn').style.display = 'none';
  document.getElementById('scanProgress').classList.add('hidden');
  document.getElementById('fileInput').value = '';
  document.getElementById('confBarFill').style.width = '0%';
  document.getElementById('confPct').textContent = '—';
}
function animateConfBar(target) {
  let p = 0; const t = setInterval(() => { p += 2; if (p >= target) { p = target; clearInterval(t); } document.getElementById('confBarFill').style.width = p + '%'; document.getElementById('confPct').textContent = p + '%'; }, 30);
}
function cycleCam() {
  camIndex = (camIndex + 1) % camNames.length;
  document.getElementById('camId').textContent = camNames[camIndex];
  document.getElementById('activeCamLabel').textContent = camNames[camIndex].split(' ')[0];
}
function startCCTVSimulation() {
  let on = false;
  setInterval(() => {
    on = !on; const box = document.getElementById('detectionBox'); if (!box) return;
    box.style.display = on ? 'block' : 'none';
    if (on) { box.style.top = '45%'; box.style.left = '28%'; box.style.width = '40%'; box.style.height = '28%'; }
  }, 2500);
}
function quickScan(plate, status) {
  localStorage.setItem('ts_plate', plate); localStorage.setItem('ts_status', status);
  const scanSteps = ['Preprocessing...', 'Extracting features...', 'Plate detection...', 'Cross-referencing DB...', 'Analysis complete!'];
  document.getElementById('scanProgress').classList.remove('hidden');
  const btn = document.getElementById('scanBtn'); if (btn) btn.style.display = 'flex';
  animateConfBar(status === 'STOLEN' ? 94 : 87);
  let p = 0, si = 0;
  const t = setInterval(() => {
    p += Math.random() * 18 + 6; if (p > 100) p = 100;
    document.getElementById('progressFill').style.width = p + '%';
    document.getElementById('progressPct').textContent = Math.floor(p) + '%';
    if (si < scanSteps.length && p > (si + 1) * 18) { document.getElementById('progressSteps').innerHTML = `<span class="step-active">${scanSteps[si++]}</span>`; }
    if (p >= 100) { clearInterval(t); setTimeout(() => { window.location.href = 'result.html'; }, 500); }
  }, 100);
}
function startScan() {
  const plate = 'MH-12-AB-4521', status = 'STOLEN';
  localStorage.setItem('ts_plate', plate); localStorage.setItem('ts_status', status);
  const btn = document.getElementById('scanBtn'); btn.disabled = true; document.getElementById('scanBtnText').textContent = 'Analyzing…';
  document.getElementById('scanProgress').classList.remove('hidden');
  const scanStepsList = ['Preprocessing image...', 'Extracting features...', 'Cross-referencing database...', 'Threat assessment...', 'Complete!'];
  let p = 0, si = 0;
  const t = setInterval(() => {
    p += Math.random() * 16 + 5; if (p > 100) p = 100;
    document.getElementById('progressFill').style.width = p + '%';
    document.getElementById('progressPct').textContent = Math.floor(p) + '%';
    if (si < scanStepsList.length && p > (si + 1) * 13) { document.getElementById('progressSteps').innerHTML = `<span class="step-active">${scanStepsList[si++]}</span>`; }
    if (p >= 100) { clearInterval(t); btn.disabled = false; setTimeout(() => { window.location.href = 'result.html'; }, 500); }
  }, 120);
}

// ── RESULT PAGE ──
function initResult() {
  const plate = localStorage.getItem('ts_plate') || 'MH-12-AB-4521';
  const status = localStorage.getItem('ts_status') || 'STOLEN';
  applyResults(plate, status);
}

function applyResults(plate, status) {
  const isStolen = status === 'STOLEN';
  const veh = vehicles.find(v => v.plate === plate) || vehicles[0];

  document.getElementById('resultPlate').textContent = plate;
  document.getElementById('analysisTime').textContent = new Date().toLocaleTimeString();
  document.getElementById('vehicleType').textContent = veh.make;
  document.getElementById('lastSeen').textContent = veh.location + ', ' + veh.seen;
  document.getElementById('vehicleSpeed').textContent = isStolen ? '42 km/h' : '0 km/h';
  document.getElementById('mapCoords').textContent = `${veh.lat.toFixed(4)}° N, ${veh.lng.toFixed(4)}° E`;
  document.getElementById('alertPlate').textContent = plate;
  document.getElementById('alertLocation').textContent = veh.location;
  document.getElementById('alertTime1').textContent = new Date().toLocaleTimeString();
  document.getElementById('caseNo').textContent = veh.caseNo;
  document.getElementById('caseNoDisplay').textContent = veh.caseNo;

  const conf = isStolen ? 94 : 88;
  setTimeout(() => {
    document.getElementById('confResultBar').style.width = conf + '%';
    document.getElementById('confResultPct').textContent = conf + '%';
  }, 400);

  const tb = document.getElementById('threatBadge');
  tb.textContent = isStolen ? 'HIGH' : 'LOW';
  tb.className = 'threat-badge ' + (isStolen ? 'high' : 'low');

  document.getElementById('statusIcon').textContent = isStolen ? '🔴' : '🟢';
  document.getElementById('statusTextBig').textContent = isStolen ? 'STOLEN' : 'SAFE';
  document.getElementById('statusTextBig').className = 'status-text-big ' + (isStolen ? 'stolen-text' : 'safe-text');
  document.getElementById('statusSubText').textContent = isStolen ? 'Vehicle flagged in national crime database' : 'Vehicle is not in any stolen registry';

  const sc = document.getElementById('statusCard');
  sc.style.borderColor = isStolen ? 'rgba(239,68,68,0.4)' : 'rgba(34,197,94,0.3)';
  sc.style.boxShadow = isStolen ? '0 0 30px rgba(239,68,68,0.2)' : '0 0 20px rgba(34,197,94,0.15)';

  if (isStolen) {
    document.getElementById('policeNotif').classList.remove('hidden');
    setTimeout(() => triggerAlert(plate), 800);
    // Show Owner Decryption
    const oc = document.getElementById('ownerCard');
    if (oc) {
      oc.style.display = 'block';
      decryptOwnerDetails(veh);
    }
  }

  setTimeout(() => initTrackingMap(veh, isStolen), 300);
}

// ── OWNER DECRYPTION ──
function decryptOwnerDetails(veh) {
  const fill = document.getElementById('decryptFill');
  const label = document.getElementById('decryptLabel');
  const fields = document.getElementById('ownerFields');
  let p = 0;
  const t = setInterval(() => {
    p += 15; if (p > 100) p = 100;
    fill.style.width = p + '%';
    if (p > 30 && p < 60) label.textContent = 'Decrypting owner records...';
    else if (p >= 60 && p < 100) label.textContent = 'Applying AES-256 decryption key...';
    if (p >= 100) {
      clearInterval(t);
      label.textContent = 'Records Decrypted Successfully';
      label.style.color = 'var(--green)';
      fill.style.background = 'var(--green)';
      document.querySelector('.decrypt-bar-track').style.background = 'rgba(34,197,94,0.1)';
      setTimeout(() => {
        fields.classList.remove('hidden');
        typewriterReveal('ownerName', veh.owner);
        typewriterReveal('ownerAddr', veh.addr);
        typewriterReveal('ownerPhone', veh.phone);
        document.getElementById('ownerDate').textContent = veh.date;
        document.getElementById('ownerCase').textContent = 'FIR-' + veh.caseNo;
      }, 400);
    }
  }, 200);
}
function typewriterReveal(id, text) {
  const el = document.getElementById(id);
  const chars = '!@#$%^&*()_+{}|:"<>?~`-=[]\\;\',./';
  let i = 0;
  el.textContent = '';
  const t = setInterval(() => {
    if (i >= text.length) { clearInterval(t); el.textContent = text; return; }
    let scrambled = '';
    for (let j = i; j < text.length; j++) scrambled += chars[Math.floor(Math.random() * chars.length)];
    el.textContent = text.substring(0, i) + scrambled;
    i++;
  }, 50);
}

// ── MAP ──
function initTrackingMap(veh, isStolen) {
  if (trackingMap) return;
  try {
    trackingMap = L.map('trackingMap', { zoomControl: true, scrollWheelZoom: false }).setView([veh.lat, veh.lng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OSM' }).addTo(trackingMap);
    if (isStolen) {
      stolenMarker = L.marker([veh.lat, veh.lng], { icon: createPulseIcon('#ef4444') }).addTo(trackingMap).bindPopup(`<b style="color:#ef4444">🚨 STOLEN</b><br>${veh.plate}<br>${veh.location}`).openPopup();
      simulateVehicleMovement(veh.lat, veh.lng);
    } else {
      L.marker([veh.lat, veh.lng], { icon: createDotIcon('#22c55e') }).addTo(trackingMap).bindPopup(`<b>✅ SAFE</b><br>${veh.plate}<br>${veh.make}`).openPopup();
    }
  } catch (e) { }
}

function simulateVehicleMovement(startLat, startLng) {
  let lat = startLat, lng = startLng;
  movementTimer = setInterval(() => {
    lat += (Math.random() - 0.5) * 0.002; lng += (Math.random() - 0.5) * 0.002;
    routePoints.push([lat, lng]);
    if (vehicleMarker) trackingMap.removeLayer(vehicleMarker);
    vehicleMarker = L.marker([lat, lng], { icon: createDotIcon('#38bdf8') }).addTo(trackingMap);
    if (routeLine) trackingMap.removeLayer(routeLine);
    if (routePoints.length > 1) routeLine = L.polyline(routePoints, { color: '#38bdf8', weight: 2, opacity: 0.5, dashArray: '5,8' }).addTo(trackingMap);
    const sp = Math.floor(35 + Math.random() * 20);
    const se = document.getElementById('vehicleSpeed'); if (se) se.textContent = sp + ' km/h';
    const co = document.getElementById('mapCoords'); if (co) co.textContent = `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
  }, 3000);
}

// ── ALERT SYSTEM + VOICE ──
function triggerAlert(plate = null) {
  document.getElementById('alertOverlay').classList.remove('hidden');
  document.getElementById('flashBorder').classList.remove('hidden');
  playSiren();
  if (plate) announceVoice(plate);
  const fill = document.getElementById('alertTimerFill');
  fill.style.transition = 'none'; fill.style.width = '100%';
  setTimeout(() => { fill.style.transition = 'width 8s linear'; fill.style.width = '0%'; }, 50);
  setTimeout(() => dismissAlert(), 8000);
}
function announceVoice(plate) {
  if (alertsMuted || !window.speechSynthesis) return;
  const msg = new SpeechSynthesisUtterance();
  msg.text = `Attention. Stolen vehicle detected. License plate ${plate.split('').join(' ')}. Unit 7 Alpha has been dispatched.`;
  msg.rate = 0.9;
  msg.pitch = 1.1;
  window.speechSynthesis.speak(msg);
}
function dismissAlert() {
  const ov = document.getElementById('alertOverlay'); if (ov) ov.classList.add('hidden');
  const fb = document.getElementById('flashBorder'); if (fb) fb.classList.add('hidden');
  stopSiren();
}
function muteAlert() { alertsMuted = true; stopSiren(); if (window.speechSynthesis) window.speechSynthesis.cancel(); }

// ── SMS / NOTIFY MODAL ──
function notifyPolice() {
  dismissAlert();
  const plate = document.getElementById('resultPlate').textContent;
  const loc = document.getElementById('alertLocation').textContent;
  document.getElementById('smsBody').innerHTML = `🚨 *ALERT:* Stolen vehicle ${plate}<br>📍 *Location:* ${loc}<br>🕐 *Time:* ${new Date().toLocaleTimeString()}<br>Track: tracksafe.in/case/7821`;
  document.getElementById('smsBody2').innerHTML = `ALERT: Stolen vehicle ${plate} detected at ${loc}. Units dispatch.`;
  const m = document.getElementById('smsModal');
  if (m) m.classList.remove('hidden');
}
function closeSmsModal() {
  document.getElementById('smsModal').classList.add('hidden');
  showToast('✅', 'Police Notified — Units Dispatched!', 'green');
}

function playSiren() {
  if (alertsMuted) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(880, ctx.currentTime + 0.5);
    osc.frequency.linearRampToValueAtTime(440, ctx.currentTime + 1);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
    osc.start(); osc.stop(ctx.currentTime + 1.5);
  } catch (e) { }
}
function stopSiren() { }

// ── PDF REPORT ──
function downloadReport() {
  document.getElementById('printTime').textContent = new Date().toLocaleString();
  document.getElementById('printOfficer').textContent = localStorage.getItem('ts_officer') || 'OFF-7721';
  window.print();
}

// ── DASHBOARD ──
function getCombinedVehicles() {
  const reports = JSON.parse(localStorage.getItem('ts_citizen_reports') || '[]');
  const citVehs = reports.map(r => ({
    plate: r.plate,
    make: r.make,
    color: 'Unknown',
    seen: r.time,
    location: r.loc,
    status: r.status === 'pending' ? 'stolen' : (r.status === 'investigating' ? 'tracking' : 'recovered'),
    lat: 19.9975 + (Math.random() - 0.5) * 0.05,
    lng: 73.7898 + (Math.random() - 0.5) * 0.05,
    owner: 'CITIZEN',
    addr: 'Unknown',
    phone: r.phone,
    date: new Date().toLocaleDateString(),
    caseNo: r.fir.replace('TS-', '')
  }));
  return [...citVehs, ...vehicles];
}

function initDashboard() {
  animateCounter('dmScanned', 12847); animateCounter('dmAlerts', 247);
  animateCounter('dmActive', 18); animateCounter('dmRecovered', 342);
  const combined = getCombinedVehicles();
  buildTable(combined); buildDashLog(); startLiveLog(); initDashMap(combined);
}
function initDashMap(data) {
  if (dashMap) { dashMap.remove(); dashMap = null; document.getElementById('dashMap').innerHTML = ''; }
  try {
    dashMap = L.map('dashMap', { zoomControl: true, scrollWheelZoom: false }).setView([20.5937, 78.9629], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OSM' }).addTo(dashMap);
    (data || vehicles).forEach(v => {
      const color = v.status === 'stolen' ? '#ef4444' : v.status === 'recovered' ? '#22c55e' : '#fbbf24';
      const icon = v.status === 'stolen' ? createPulseIcon(color) : createDotIcon(color);
      L.marker([v.lat, v.lng], { icon }).addTo(dashMap).bindPopup(`<b>${v.plate}</b><br>${v.make}<br><span style="color:${color};font-weight:700">${v.status.toUpperCase()}</span><br>${v.location}`);
    });
  } catch (e) { }
}
function buildTable(data) {
  const tbody = document.getElementById('tableBody'); if (!tbody) return;
  tbody.innerHTML = '';
  data.forEach(v => {
    const tr = document.createElement('tr');
    tr.dataset.plate = v.plate.toLowerCase(); tr.dataset.status = v.status;
    tr.innerHTML = `<td class="td-plate">${v.plate}</td><td>${v.make}</td><td>${v.color}</td><td style="font-family:var(--font-mono);font-size:0.8rem;color:var(--text-dim)">${v.seen}</td><td style="color:var(--text-dim);font-size:0.82rem">${v.location}</td><td><span class="status-chip ${v.status}">${v.status.toUpperCase()}</span></td><td><a href="result.html" class="btn-track" onclick="setTrackTarget('${v.plate}','${v.status}')">Track</a></td>`;
    tbody.appendChild(tr);
  });
}
function setTrackTarget(plate, status) { localStorage.setItem('ts_plate', plate); localStorage.setItem('ts_status', status.toUpperCase()); }
function filterTable() {
  const s = document.getElementById('tableSearch').value.toLowerCase();
  const f = document.getElementById('tableFilter').value;
  document.querySelectorAll('#tableBody tr').forEach(row => {
    const ms = row.dataset.plate.includes(s);
    const mf = f === 'all' || row.dataset.status === f;
    row.style.display = (ms && mf) ? '' : 'none';
  });
}
function buildDashLog() {
  const c = document.getElementById('dashLog'); if (!c) return;
  c.innerHTML = '';
  detectionLogs.forEach(log => {
    const d = document.createElement('div'); d.className = `dash-log-item ${log.status}-log`;
    d.innerHTML = `<div style="flex:1"><div class="log-plate">${log.plate}</div><div class="log-details">${log.loc}</div><div class="log-time-dash">${log.time}</div></div><span class="log-status ${log.status}">${log.status.toUpperCase()}</span>`;
    c.appendChild(d);
  });
}
const livePlates = ['MH-15-ZZ-0011', 'UP-32-AC-7842', 'HR-26-BB-3310', 'PB-10-QQ-5598', 'WB-20-DD-8874'];
function startLiveLog() {
  if (liveLogTimer) return;
  liveLogTimer = setInterval(() => {
    const plate = livePlates[Math.floor(Math.random() * livePlates.length)];
    const sts = ['stolen', 'tracking', 'recovered'][Math.floor(Math.random() * 3)];
    addDashLogEntry(plate, 'Auto-detected via CCTV', sts);
    if (sts === 'stolen') showToast('🚨', `Alert: Stolen vehicle ${plate} detected`, 'red');
  }, 8000);
}
function addDashLogEntry(plate, msg, sts) {
  const c = document.getElementById('dashLog'); if (!c) return;
  const t = new Date().toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit' });
  const d = document.createElement('div'); d.className = `dash-log-item ${sts}-log`; d.style.animation = 'fadeIn 0.4s ease';
  d.innerHTML = `<div style="flex:1"><div class="log-plate">${plate}</div><div class="log-details">${msg}</div><div class="log-time-dash">${t}</div></div><span class="log-status ${sts}">${sts.toUpperCase()}</span>`;
  c.insertBefore(d, c.firstChild);
  if (c.children.length > 12) c.removeChild(c.lastChild);
}
function addRandomAlert() {
  const v = vehicles[Math.floor(Math.random() * vehicles.length)];
  localStorage.setItem('ts_plate', v.plate); localStorage.setItem('ts_status', 'STOLEN');
  addDashLogEntry(v.plate, 'Emergency alert — stolen vehicle', 'stolen');
  showToast('🚨', `Alert: ${v.plate} flagged!`, 'red');
}

// ── BOOT ──
function checkLoginAlerts() {
  if (currentPage === 'login' || currentPage === 'citizen') return;
  const reports = JSON.parse(localStorage.getItem('ts_citizen_reports') || '[]');
  const pendingCount = reports.filter(r => r.status === 'pending').length;
  if (pendingCount > 0 && !sessionStorage.getItem('ts_alert_shown')) {
    setTimeout(() => {
      showToast('🚨', `${pendingCount} NEW CITIZEN REPORT(S) PENDING!`, 'red');
      sessionStorage.setItem('ts_alert_shown', '1');
    }, 1500);
  }
}

function checkSOSAlerts() {
  if (currentPage === 'login' || currentPage === 'citizen') return;
  const sos = JSON.parse(localStorage.getItem('ts_sos_alerts') || '[]');
  const activeSOS = sos.filter(s => s.status === 'active');

  let sosOverlay = document.getElementById('sosOverlay');
  if (activeSOS.length > 0) {
    if (!sosOverlay) {
      sosOverlay = document.createElement('div');
      sosOverlay.id = 'sosOverlay';
      sosOverlay.innerHTML = `
        <style>
          @keyframes sosPulse { 0% { box-shadow: 0 0 20px rgba(239,68,68,0.5); transform: scale(1); } 100% { box-shadow: 0 0 60px rgba(239,68,68,0.9); transform: scale(1.02); } }
        </style>
        <div style="position:fixed; inset:0; background:rgba(239,68,68,0.25); backdrop-filter:blur(8px); z-index:99999; display:flex; align-items:center; justify-content:center;">
          <div style="background:#0a0a0a; border:2px solid #ef4444; border-radius:12px; padding:40px; text-align:center; max-width:450px; animation:sosPulse 0.8s infinite alternate;">
            <div style="font-size:3rem; margin-bottom:10px;">🚨</div>
            <h1 style="color:#ef4444; font-size:2rem; margin-bottom:5px; font-family:var(--font-orbitron); font-weight:900; letter-spacing:1px;">SOS EMERGENCY</h1>
            <h2 style="color:#fff; font-size:1.2rem; margin-bottom:15px;">CITIZEN PANIC ALERT RECEIVED</h2>
            <p style="color:#38bdf8; font-family:var(--font-mono); font-size:1rem; margin-bottom:5px;" id="sosLocText"></p>
            <p style="color:#aaa; font-size:0.9rem; margin-bottom:30px;" id="sosTimeText"></p>
            <button onclick="acknowledgeSOS()" style="background:linear-gradient(135deg, #ef4444, #991b1b); color:#fff; border:none; padding:15px 30px; font-size:1.1rem; font-family:var(--font-orbitron); font-weight:bold; border-radius:8px; cursor:pointer; width:100%; transition:all 0.2s;">DISPATCH UNIT & ACKNOWLEDGE</button>
          </div>
        </div>
      `;
      document.body.appendChild(sosOverlay);
      playSiren();
    }
    document.getElementById('sosLocText').textContent = "📍 " + activeSOS[0].loc;
    document.getElementById('sosTimeText').textContent = "🕐 " + activeSOS[0].time;
  } else {
    if (sosOverlay) {
      sosOverlay.remove();
      stopSiren();
    }
  }
}

function acknowledgeSOS() {
  let sos = JSON.parse(localStorage.getItem('ts_sos_alerts') || '[]');
  sos.forEach(s => s.status = 'resolved');
  localStorage.setItem('ts_sos_alerts', JSON.stringify(sos));
  checkSOSAlerts();
  showToast('✅', 'Unit Dispatched to SOS location!', 'green');
}

document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initAuth();
  updateClock();
  setInterval(updateClock, 1000);
  checkLoginAlerts();
  setInterval(checkSOSAlerts, 2000);

  if (currentPage === 'home') initHome();
  if (currentPage === 'detection') initDetection();
  if (currentPage === 'result') initResult();
  if (currentPage === 'dashboard') initDashboard();
  if (currentPage === 'analytics') initAnalytics();
});

/* --- CITIZEN APPEALS LOGIC --- */
function renderAppeals() {
  const panel = document.getElementById('appealsPanel');
  if (!panel) return;
  const reports = JSON.parse(localStorage.getItem('ts_citizen_reports') || '[]');
  if (reports.length === 0) {
    panel.innerHTML = '<div style="text-align:center; padding:20px; color:var(--text-muted); font-family:var(--font-mono); font-size:0.8rem;">No active citizen reports.</div>';
    return;
  }

  panel.innerHTML = '';
  // Reverse to show newest first
  reports.slice().reverse().forEach(r => {
    let statusClass = r.status === 'pending' ? '' : (r.status === 'investigating' ? 'investigating' : 'recovered');
    let btnInvest = r.status === 'pending' ? `<button class="btn-appeal-action invest" onclick="updateAppealStatus('${r.fir}', 'investigating')">Initiate Search / AI</button>` : '';
    let btnRecov = (r.status === 'pending' || r.status === 'investigating') ? `<button class="btn-appeal-action recov" onclick="updateAppealStatus('${r.fir}', 'recovered')">Mark Recovered</button>` : '';
    let html = `
      <div class="appeal-card ${statusClass}">
        <div class="appeal-header">
          <span class="appeal-fir">${r.fir}</span>
          <span style="font-size:0.7rem; color:var(--text-muted)">${r.time}</span>
        </div>
        <div class="appeal-plate">${r.plate} 
          <span style="font-size:0.7rem; font-weight:normal; margin-left:8px; color:${r.status === 'recovered' ? 'var(--green)' : 'var(--yellow)'}">${r.status.toUpperCase()}</span>
        </div>
        <div class="appeal-details">
          Model: ${r.make}<br/>
          Last Seen: ${r.loc}<br/>
          Contact: ${r.phone}
        </div>
        <div class="appeal-actions">
          ${btnInvest}
          ${btnRecov}
        </div>
      </div>
    `;
    panel.innerHTML += html;
  });
}

function updateAppealStatus(fir, status) {
  let reports = JSON.parse(localStorage.getItem('ts_citizen_reports') || '[]');
  let report = reports.find(r => r.fir === fir);
  if (report) {
    report.status = status;
    localStorage.setItem('ts_citizen_reports', JSON.stringify(reports));
    renderAppeals();
    showToast('✅', 'Alert status updated: ' + status.toUpperCase(), 'green');
    if (document.body.dataset.page === 'dashboard') {
      const combined = getCombinedVehicles();
      buildTable(combined);
      initDashMap(combined);
    }
  }
}

// Start rendering if we're on the dashboard
if (document.body.dataset.page === 'dashboard') {
  renderAppeals();
  setInterval(renderAppeals, 3000);
  if (document.getElementById('reportFeed')) {
    updateDashboardReports();
    // Poll for new citizen reports every 5s
    setInterval(updateDashboardReports, 5000);
  }
}

/* =========================================================
   FACE ID DEEP SEARCH LOGIC
========================================================= */
const suspectDatabase = [
  { name: "Abhinav", nickname: "BABA", status: "WANTED - HIGH ALERT", offenses: "Cyber Espionage, Unauthorized Network Access", dob: "12.05.1998", origin: "Nagpur, India", match: 99.6, height: "178cm", build: "Slim", lastSeen: "Ganesh Peth, Nagpur" },
  { name: "Akshay", nickname: "AKKU BHAI", status: "WANTED - EXTREME DANGER", offenses: "Money Laundering, Arms Trafficking, Smuggling", dob: "22.11.1997", origin: "Mumbai, India", match: 99.5, height: "172cm", build: "Average", lastSeen: "Ramdaspeth, Nagpur" },
  { name: "Yashika", nickname: "KUHU", status: "WANTED - HIGH ALERT", offenses: "High-Value Art Heist, Digital Fraud", dob: "05.09.2001", origin: "Nagpur, India", match: 98.4, height: "165cm", build: "Petite", lastSeen: "Dharampeth, Nagpur" },
  { name: "Manasavi", nickname: "Mannu", status: "WANTED - HIGH ALERT", offenses: "Identity Theft, Phishing Network, Data Fraud", dob: "14.02.2000", origin: "Nagpur, India", match: 97.5, height: "168cm", build: "Slim", lastSeen: "Itwari, Nagpur" },
  { name: "Pranita", nickname: "Pari Don", status: "WANTED - EXTREME DANGER", offenses: "Securities Fraud, Shell Co. Laundering, Insider Trading", dob: "30.06.1999", origin: "Nagpur, India", match: 99.8, height: "160cm", build: "Average", lastSeen: "Trimurti Nagar, Nagpur" },
  { name: "Vaishnavi", nickname: "Vaishuuu", status: "WANTED - LEVEL 5 THREAT", offenses: "Advanced Cyber Espionage, Neural Network Breach", dob: "18.08.2002", origin: "Nagpur, India", match: 99.9, height: "162cm", build: "Slim", lastSeen: "Nagpur Junction, Zone-A" },
  { name: "Tarik", nickname: "Aadil", status: "WANTED - TOP PRIORITY", offenses: "System Intrusion, Data Sovereignty Breach", dob: "12.04.2001", origin: "Nagpur, India", match: 100, height: "175cm", build: "Athletic", lastSeen: "Civil Lines, Nagpur" },
  { name: "Vibhu", nickname: "TITLI", status: "WANTED - HIGH ALERT", offenses: "Intelligence Gathering, Espionage Network", dob: "25.12.2001", origin: "Nagpur, India", match: 99.2, height: "160cm", build: "Slim", lastSeen: "Sitabuldi, Nagpur" },
  { name: "Shiban", nickname: "misthii dhoii", status: "WANTED - HIGH ALERT", offenses: "Cryptocurrency Theft, Online Scam Network", dob: "11.11.2000", origin: "Nagpur, India", match: 99.3, height: "174cm", build: "Average", lastSeen: "Sitabuldi Metro, Nagpur" },
  { name: "Yash", nickname: "YASH BHAU", status: "WANTED - HIGH ALERT", offenses: "Cryptocurrency Extortion, Digital Blackmail", dob: "09.10.1996", origin: "Nagpur, India", match: 99.8, height: "180cm", build: "Athletic", lastSeen: "Gokulpeth, Nagpur" }
];

function initiateFaceScan(input) {
  if (!input.files || input.files.length === 0) return;

  const file = input.files[0];
  const reader = new FileReader();

  reader.onload = function (e) {
    document.getElementById('uploadBox').style.display = 'none';
    const previewArea = document.getElementById('targetPreviewArea');
    previewArea.style.display = 'block';

    document.getElementById('targetImg').src = e.target.result;
    document.getElementById('scanStatus').innerHTML = '<span class="pulse-red status-dot"></span> EXTRACTING BIOMETRICS...';

    // Simulate extraction delay
    setTimeout(() => {
      document.getElementById('faceBoxes').style.display = 'block';
      const scanLine = document.getElementById('faceScanLine');
      scanLine.style.display = 'block';

      // Animate scanline
      let pos = 0;
      let dir = 1;
      const scanInterval = setInterval(() => {
        pos += 4 * dir;
        scanLine.style.top = pos + 'px';
        if (pos > 195 || pos < 0) dir *= -1;
      }, 30);

      // Start Database search
      document.getElementById('dbIdle').style.display = 'none';
      document.getElementById('dbActiveDot').style.display = 'block';
      const dbScanning = document.getElementById('dbScanning');
      dbScanning.style.display = 'block';

      // Rapidly inject random faces
      const grid = document.getElementById('rapidFaceGrid');
      const rapidInterval = setInterval(() => {
        grid.innerHTML = '';
        for (let i = 0; i < 16; i++) {
          const gender = Math.random() > 0.5 ? 'men' : 'women';
          const id = Math.floor(Math.random() * 90);
          grid.innerHTML += `<img src="https://randomuser.me/api/portraits/thumb/${gender}/${id}.jpg" style="width:100%; aspect-ratio:1; object-fit:cover; border-radius:4px; filter:grayscale(1) contrast(1.5) opacity(0.5);">`;
        }
      }, 150);

      // Stop searching and show result
      setTimeout(() => {
        clearInterval(scanInterval);
        clearInterval(rapidInterval);
        scanLine.style.display = 'none';
        // 1. Generate Fingerprint (Last 20 chars of Base64)
        const fingerprint = e.target.result.substring(e.target.result.length - 20);
        console.log("IMAGE FINGERPRINT:", fingerprint);

        document.getElementById('scanStatus').innerHTML = `<span style="color:var(--green)">BIOMETRICS LOCKED</span><br><span style="font-size:0.7rem; color:var(--text-muted); user-select:all;">SIG: ${fingerprint}</span>`;
        showToast('🎯', `Suspect Identified!`, 'green');

        // 2. Find match logic
        const fileName = file.name.toLowerCase();

        // Priority 1: Fingerprint Match
        const fingerprints = {
          "N1xsAKQ1C1Y+ep6NV/Ii": "Abhinav",
          "G3nAz95yXElzVNM0Orq6": "Akshay",
          "NB2sRvf+b/fkBgYGFDJx": "Yashika",
          "vcXFIlKAsb7bDiD+mOQA": "Pranita",
          "EpOxSpwJn1kE7cT9TjmO": "Vaishnavi",
          "NwiqGgG4TIE6RsmecRjd": "Tarik",
          "7+v3nthIvLxyNrCO/r/f": "Vibhu",
          "uoOv8u1ScQI31UJk7xd4": "Yash",
          "PLACEHOLDER_MANASAVI": "Manasavi",
          "PLACEHOLDER_SHIBAN": "Shiban"
        };

        let suspect = suspectDatabase.find(s => s.name === fingerprints[fingerprint]);

        // Priority 2: Filename Match
        if (!suspect) {
          suspect = suspectDatabase.find(s =>
            fileName.includes(s.name.toLowerCase().split(' ')[0]) ||
            fileName.includes(s.nickname.toLowerCase().split(' ')[0]) ||
            s.nickname.toLowerCase().includes(fileName.split('.')[0])
          );
        }

        // Priority 3: Sequential Demo Mode (Fallback)
        if (!suspect) {
          const demoSuspects = ["Vaishnavi", "Tarik", "Vibhu", "Aakshay"];
          let cycleIdx = parseInt(localStorage.getItem('ts_demo_cycle') || '0');
          suspect = suspectDatabase.find(s => s.name === demoSuspects[cycleIdx]);
          localStorage.setItem('ts_demo_cycle', (cycleIdx + 1) % demoSuspects.length);
        }

        // Update UI with matched suspect
        document.getElementById('matchName').textContent = `${suspect.name.toUpperCase()} "${suspect.nickname.toUpperCase()}"`;
        document.getElementById('matchStatus').textContent = suspect.status;
        document.getElementById('matchStatus').style.color = suspect.status.includes('WANTED') || suspect.status.includes('ALERT') ? 'var(--red)' : 'var(--yellow)';
        document.getElementById('matchOffenses').textContent = suspect.offenses;
        document.getElementById('matchPct').textContent = `${suspect.match}% MATCH`;
        document.getElementById('matchImg').src = e.target.result; // Dynamic match image

        document.getElementById('matchMeta').innerHTML = `
          <div><span style="color:var(--text-muted);">DOB:</span> ${suspect.dob}</div>
          <div><span style="color:var(--text-muted);">ORIGIN:</span> ${suspect.origin}</div>
          <div><span style="color:var(--text-muted);">HEIGHT:</span> ${suspect.height}</div>
          <div><span style="color:var(--text-muted);">BUILD:</span> ${suspect.build}</div>
          <div style="grid-column: span 2; margin-top:5px; padding-top:5px; border-top:1px solid rgba(255,255,255,0.05);"><span style="color:var(--cyan);">LAST SEEN:</span> ${suspect.lastSeen || 'Unknown'}</div>
        `;

        dbScanning.style.display = 'none';
        document.getElementById('dbResult').style.display = 'block';
        showToast('🎯', `Match Found: ${suspect.nickname}`, 'green');
      }, 4500);

    }, 1500);
  };
  reader.readAsDataURL(file);
}
