/* ============================================================================
   Clinicly — Offline Doctor Appointment Scheduler
   Plain vanilla JavaScript, zero external dependencies, local-time safe.
   ============================================================================ */

/* --------------------------------------------------------------------------
   1. CONSTANTS
   -------------------------------------------------------------------------- */
const STORAGE_KEY = 'clinicly.v1';
const VALID_ROUTES = ['welcome', 'book', 'board', 'appointments', 'doctors'];
const SLOT_START_HOUR = 9; // Rule 2: 9:00 AM start
const SLOT_END_HOUR = 17; // Rule 2: 5:00 PM end (exclusive; last slot starts at 4:30 PM)
const SLOT_STEP_MINUTES = 30; // Rule 2: 30-minute intervals
const LUNCH_SLOTS = ['13:00', '13:30']; // Rule 2: 1:00 PM and 1:30 PM always Lunch
const MIN_DOCTORS = 3; // Rule 1: Clinic must always keep at least 3 doctors
const REASON_MAX_LENGTH = 120; // Extra F: Optional reason max 120 chars
const VISIT_TYPES = ['First visit', 'Follow-up', 'Check-up'];
const DOCTOR_COLORS = [
  '#1F6F5C',
  '#2D6CDF',
  '#8E44AD',
  '#D97706',
  '#0E7490',
  '#BE185D',
  '#4338CA',
];

const DEFAULT_DOCTORS = [
  {
    id: 'doc-ananya-shah',
    name: 'Dr. Ananya Shah',
    specialty: 'Cardiologist',
    color: '#1F6F5C',
    leaveDates: [],
  },
  {
    id: 'doc-rohan-kapoor',
    name: 'Dr. Rohan Kapoor',
    specialty: 'Dermatologist',
    color: '#2D6CDF',
    leaveDates: [],
  },
  {
    id: 'doc-meera-iyer',
    name: 'Dr. Meera Iyer',
    specialty: 'Pediatrician',
    color: '#8E44AD',
    leaveDates: [],
  },
  {
    id: 'doc-arjun-rao',
    name: 'Dr. Arjun Rao',
    specialty: 'General Physician',
    color: '#D97706',
    leaveDates: [],
  },
];

// Generate the 16 daily slots from constants: 09:00 through 16:30 (no 17:00 slot)
const SLOTS = (function buildSlots() {
  const list = [];
  for (let mins = SLOT_START_HOUR * 60; mins < SLOT_END_HOUR * 60; mins += SLOT_STEP_MINUTES) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    list.push({
      time,
      minutes: mins,
      isLunch: LUNCH_SLOTS.includes(time),
    });
  }
  return list;
})();

const BOOKABLE_SLOTS_COUNT = SLOTS.filter((s) => !s.isLunch).length; // 14 bookable slots

const ICONS = {
  check:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  plus:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  lock:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  coffee:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v3M10 2v3M14 2v3"/></svg>',
  clock:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>',
  close:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  chevLeft:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
  chevRight:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
  calendar:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  search:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
  spark:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6M8 11h6"/></svg>',
  sun:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  bell:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  shield:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
  offline:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 12l2 2 4-4"/></svg>',
};

/* --------------------------------------------------------------------------
   2. STATE
   -------------------------------------------------------------------------- */
let state = {
  activeTab: 'welcome', // 'welcome' | 'book' | 'board' | 'appointments' | 'doctors'
  doctors: [],
  appointments: [], // Starts empty; sample data only via Settings button
  selectedDoctorId: DEFAULT_DOCTORS[0].id,
  selectedDate: '', // Initialized in init() to local today
  dateStripStart: '', // First date in the 14-day strip
  selectedTime: null, // Selected slot on Book / Board
  themePreference: 'system', // 'system' | 'light' | 'dark'
  apptsTab: 'today', // 'today' | 'upcoming' | 'past' | 'cancelled' | 'all'
  apptsSearch: '',
  apptsDoctorFilter: 'all',
  boardForm: {
    patientName: '',
    phone: '',
    visitType: 'First visit',
    reason: '',
    touched: false,
  },
  sheet: null, // { mode: 'book' | 'reschedule', apptId, doctorId, date, time, patientName, phone, visitType, reason, touched }
  drawerPhone: null, // Normalized 10-digit phone for Patient History panel
  activeTicketId: null, // Appointment ID for confirmation ticket
  modal: null, // { type: 'settings' | 'doctor' | 'leave' | 'confirm' | 'shortcuts' | 'findNext' | 'importReport', ... }
  lastKnownMinuteKey: '',
};

let toastCounter = 0;
let lastFocusedElement = null;
let isLeavingWelcome = false;

function renderLogoSvg(size) {
  const px = Number(size) || 36;
  return `<svg class="clinicly-logo" width="${px}" height="${px}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="18" fill="#1F6F5C"/><g fill="#fff"><rect x="14" y="22" width="10" height="20" rx="5" opacity=".45"/><rect x="27" y="14" width="10" height="36" rx="5"/><rect x="40" y="26" width="10" height="16" rx="5" opacity=".7"/></g></svg>`;
}

/* --------------------------------------------------------------------------
   3. STORAGE (Load, Save, Migrate Safely)
   -------------------------------------------------------------------------- */
function cloneDefaultDoctors() {
  return DEFAULT_DOCTORS.map((d) => ({
    id: d.id,
    name: d.name,
    specialty: d.specialty,
    color: d.color,
    leaveDates: [],
  }));
}

function sanitizeDoctor(doc, idx) {
  if (!doc || typeof doc !== 'object') return null;
  const name = normalizeDoctorName(doc.name);
  const specialty = String(doc.specialty || '').trim().replace(/\s+/g, ' ');
  if (!name || !specialty) return null;
  const color =
    typeof doc.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(doc.color)
      ? doc.color
      : DOCTOR_COLORS[idx % DOCTOR_COLORS.length];
  const leaveDates = Array.isArray(doc.leaveDates)
    ? Array.from(new Set(doc.leaveDates.filter((d) => isValidDateString(d)))).sort()
    : [];
  const id =
    typeof doc.id === 'string' && doc.id.trim()
      ? doc.id.trim()
      : 'doc-' + slugify(name) + '-' + idx;
  return { id, name, specialty, color, leaveDates };
}

function sanitizeStoredAppointment(appt) {
  if (!appt || typeof appt !== 'object') return null;
  const nameCheck = validateName(appt.patientName);
  const phoneCheck = normalizePhone(appt.phone);
  if (!nameCheck.valid || !phoneCheck.valid) return null;
  if (!isValidDateString(appt.date)) return null;
  if (!SLOTS.some((s) => s.time === appt.time) || LUNCH_SLOTS.includes(appt.time)) return null;
  const validStatuses = ['active', 'cancelled', 'completed', 'no-show'];
  const status = validStatuses.includes(appt.status) ? appt.status : 'active';
  const visitType = VISIT_TYPES.includes(appt.visitType) ? appt.visitType : 'First visit';
  const reason = String(appt.reason || '').trim().slice(0, REASON_MAX_LENGTH);
  return {
    id: String(appt.id || generateId('appt')),
    bookingCode: String(appt.bookingCode || generateBookingCode()),
    patientName: nameCheck.value,
    phone: phoneCheck.value,
    doctorId: String(appt.doctorId || ''),
    date: appt.date,
    time: appt.time,
    reason,
    visitType,
    status,
    createdAt: Number(appt.createdAt) || Date.now(),
    updatedAt: Number(appt.updatedAt) || Date.now(),
  };
}

// Rule 10: Load from "clinicly.v1" and recover gracefully without crashing if corrupted
function loadStateFromStorage() {
  const today = getTodayStr();
  let corrupted = false;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      state.doctors = cloneDefaultDoctors();
      state.appointments = [];
      state.selectedDoctorId = state.doctors[0].id;
      state.selectedDate = today;
      state.dateStripStart = today;
      return { corrupted: false };
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid root payload');
    }

    // Migrate / sanitize doctors; enforce minimum 3 doctors
    const loadedDocs = Array.isArray(parsed.doctors)
      ? parsed.doctors.map(sanitizeDoctor).filter(Boolean)
      : [];
    state.doctors = loadedDocs.length >= MIN_DOCTORS ? loadedDocs : cloneDefaultDoctors();

    const docIds = new Set(state.doctors.map((d) => d.id));
    const loadedAppts = Array.isArray(parsed.appointments)
      ? parsed.appointments
          .map(sanitizeStoredAppointment)
          .filter((a) => a && docIds.has(a.doctorId))
      : [];
    state.appointments = loadedAppts;

    const ui = parsed.ui && typeof parsed.ui === 'object' ? parsed.ui : {};
    state.selectedDoctorId = docIds.has(ui.selectedDoctorId)
      ? ui.selectedDoctorId
      : state.doctors[0].id;
    state.selectedDate =
      isValidDateString(ui.selectedDate) && ui.selectedDate >= today ? ui.selectedDate : today;
    state.dateStripStart = today;
    if (['system', 'light', 'dark'].includes(ui.themePreference)) {
      state.themePreference = ui.themePreference;
    }
  } catch (_err) {
    corrupted = true;
    state.doctors = cloneDefaultDoctors();
    state.appointments = [];
    state.selectedDoctorId = state.doctors[0].id;
    state.selectedDate = today;
    state.dateStripStart = today;
    saveStateToStorage();
  }

  return { corrupted };
}

function saveStateToStorage() {
  try {
    const payload = {
      version: 1,
      doctors: state.doctors,
      appointments: state.appointments,
      ui: {
        selectedDoctorId: state.selectedDoctorId,
        selectedDate: state.selectedDate,
        themePreference: state.themePreference,
      },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (_err) {
    // Ignore storage quota / private mode errors safely
  }
}

/* --------------------------------------------------------------------------
   4. DATE & TIME HELPERS (Strictly Local Time)
   -------------------------------------------------------------------------- */
function getNow() {
  // Always read fresh local time when checking clocks or past slots
  return new Date();
}

function pad2(num) {
  return String(num).padStart(2, '0');
}

function formatDateKey(dateObj) {
  // Local calendar date YYYY-MM-DD (never shifts across UTC midnight)
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
}

function getTodayStr() {
  return formatDateKey(getNow());
}

function parseLocalDate(dateStr) {
  // Parse YYYY-MM-DD by splitting parts, never new Date("YYYY-MM-DD") which parses as UTC
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const parts = dateStr.split('-').map(Number);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

function isValidDateString(dateStr) {
  return parseLocalDate(dateStr) !== null;
}

function isSunday(dateStr) {
  const dt = parseLocalDate(dateStr);
  return dt ? dt.getDay() === 0 : false;
}

function addDays(dateStr, deltaDays) {
  const dt = parseLocalDate(dateStr);
  if (!dt) return getTodayStr();
  dt.setDate(dt.getDate() + deltaDays);
  return formatDateKey(dt);
}

function timeToMinutes(timeStr) {
  if (typeof timeStr !== 'string' || !/^\d{2}:\d{2}$/.test(timeStr)) return -1;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function getCurrentMinutes() {
  const now = getNow();
  return now.getHours() * 60 + now.getMinutes();
}

function isPastDate(dateStr) {
  return dateStr < getTodayStr();
}

function isSlotPast(dateStr, timeStr) {
  const today = getTodayStr();
  if (dateStr < today) return true;
  if (dateStr > today) return false;
  // Rule 4: Slot whose start time has already arrived/passed today is Past
  return timeToMinutes(timeStr) <= getCurrentMinutes();
}

function formatTime12(timeStr) {
  const [hRaw, m] = timeStr.split(':').map(Number);
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 || 12;
  return `${h12}:${pad2(m)} ${period}`;
}

function formatTimeCompact(timeStr) {
  const [hRaw, m] = timeStr.split(':').map(Number);
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 || 12;
  return { clock: `${h12}:${pad2(m)}`, period };
}

function formatShortDate(dateStr) {
  const dt = parseLocalDate(dateStr);
  if (!dt) return dateStr;
  const dows = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${dows[dt.getDay()]}, ${dt.getDate()} ${months[dt.getMonth()]}`;
}

function formatHeadlineDate(dateStr) {
  const dt = parseLocalDate(dateStr);
  if (!dt) return dateStr;
  const dows = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return `${dows[dt.getDay()]}, ${dt.getDate()} ${months[dt.getMonth()]}`;
}

function formatDayTileParts(dateStr) {
  const dt = parseLocalDate(dateStr);
  const dows = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    dow: dows[dt.getDay()],
    dayNum: dt.getDate(),
    isSun: dt.getDay() === 0,
  };
}

function formatClockText(now) {
  const h = now.getHours();
  const m = now.getMinutes();
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  const timeStr = `${h12}:${pad2(m)} ${period}`;
  const isSun = now.getDay() === 0;
  const mins = h * 60 + m;
  if (isSun) return `${timeStr} · Closed today (Sunday)`;
  if (mins >= SLOT_START_HOUR * 60 && mins < SLOT_END_HOUR * 60) {
    return `${timeStr} · Open until 5:00 PM`;
  }
  if (mins < SLOT_START_HOUR * 60) {
    return `${timeStr} · Opens at 9:00 AM`;
  }
  return `${timeStr} · Closed · Opens 9:00 AM`;
}

/* --------------------------------------------------------------------------
   5. VALIDATION (validateBooking is the Single Source of Truth)
   -------------------------------------------------------------------------- */
function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeDoctorName(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ');
}

function validateName(raw) {
  // Trim ends and collapse repeated spaces; 2-50 chars; letters, spaces, dots, apostrophes, hyphens
  const cleaned = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return { valid: false, value: cleaned, error: 'Patient name is required.' };
  }
  if (cleaned.length < 2 || cleaned.length > 50) {
    return {
      valid: false,
      value: cleaned,
      error: 'Name must be between 2 and 50 characters.',
    };
  }
  let allowed = false;
  try {
    allowed = new RegExp("^[\\p{L}\\s.'-]+$", 'u').test(cleaned);
  } catch (_err) {
    allowed = /^[A-Za-z\s.'-]+$/.test(cleaned);
  }
  if (!allowed) {
    return {
      valid: false,
      value: cleaned,
      error: "Name can only contain letters, spaces, dots, apostrophes, and hyphens.",
    };
  }
  return { valid: true, value: cleaned, error: '' };
}

function normalizePhone(raw) {
  // Strip spaces, dashes, dots, brackets, and leading +91, 91, or 0; must leave 10 digits
  let s = String(raw || '').replace(/[\s\-().]/g, '');
  if (!s) {
    return { valid: false, value: '', error: 'Phone number is required.' };
  }
  if (s.startsWith('+91')) {
    s = s.slice(3);
    if (s.length === 11 && s.startsWith('0')) {
      s = s.slice(1);
    }
  } else if (s.startsWith('91') && s.length > 10) {
    s = s.slice(2);
  } else if (s.startsWith('0') && s.length > 10) {
    s = s.slice(1);
  }

  if (!/^\d{10}$/.test(s)) {
    return {
      valid: false,
      value: s,
      error: 'Enter a valid 10-digit mobile number (optional +91 or 0 prefix).',
    };
  }
  return { valid: true, value: s, error: '' };
}

function maskPhone(digits) {
  if (!digits || digits.length !== 10) return escapeHtml(digits || '');
  return `${digits.slice(0, 5)} \u2022\u2022 \u2022${digits.slice(8)}`;
}

function formatPhoneInputValue(raw) {
  // Keep user-typed +91 or leading 0 intact while editing; space out plain 10-digit numbers cleanly
  const trimmed = String(raw || '');
  if (trimmed.trim().startsWith('+') || trimmed.trim().startsWith('0')) {
    return trimmed;
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length <= 5) return digits;
  if (digits.length <= 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  return trimmed;
}

function getDoctorById(doctorId) {
  return state.doctors.find((d) => d.id === doctorId) || null;
}

function isDoctorOnLeave(doctor, dateStr) {
  return Boolean(doctor && Array.isArray(doctor.leaveDates) && doctor.leaveDates.includes(dateStr));
}

// Rules 2, 3, 4, 5, Extra F, Extra J: Central booking validator used for book, reschedule, undo, import
function validateBooking(data, ignoreId) {
  const payload = data && typeof data === 'object' ? data : {};
  const fieldErrors = {};

  // Rule 3: Patient name required & valid
  const nameRes = validateName(payload.patientName);
  if (!nameRes.valid) fieldErrors.patientName = nameRes.error;

  // Rule 3: Phone required & normalized to 10 digits
  const phoneRes = normalizePhone(payload.phone);
  if (!phoneRes.valid) fieldErrors.phone = phoneRes.error;

  // Rule 3: Doctor required & must exist
  const doctor = getDoctorById(payload.doctorId);
  if (!doctor) fieldErrors.doctorId = 'Please select a valid doctor.';

  // Rule 3 & 4: Date required, valid calendar date, not past, not Sunday, not doctor leave
  const dateStr = String(payload.date || '').trim();
  if (!dateStr) {
    fieldErrors.date = 'Please select an appointment date.';
  } else if (!isValidDateString(dateStr)) {
    fieldErrors.date = 'Invalid calendar date.';
  } else if (isPastDate(dateStr)) {
    fieldErrors.date = 'Cannot book an appointment on a past date.';
  } else if (isSunday(dateStr)) {
    fieldErrors.date = 'The clinic is closed on Sundays.';
  } else if (doctor && isDoctorOnLeave(doctor, dateStr)) {
    fieldErrors.date = `${doctor.name} is on leave on ${formatShortDate(dateStr)}.`;
  }

  // Rule 2, 3 & 4: Slot required, within 9:00–16:30, not Lunch (13:00/13:30), not passed today
  const timeStr = String(payload.time || '').trim();
  const slotObj = SLOTS.find((s) => s.time === timeStr);
  if (!timeStr) {
    fieldErrors.time = 'Please choose an appointment slot.';
  } else if (!slotObj) {
    fieldErrors.time = 'Selected time is outside clinic hours (9:00 AM – 4:30 PM).';
  } else if (slotObj.isLunch) {
    fieldErrors.time = 'Lunch break (1:00 PM – 2:00 PM) cannot be booked.';
  } else if (isValidDateString(dateStr) && !isPastDate(dateStr) && isSlotPast(dateStr, timeStr)) {
    fieldErrors.time = `The ${formatTime12(timeStr)} slot has already passed today.`;
  }

  // Extra F: Visit type & reason (up to 120 chars)
  const visitType = VISIT_TYPES.includes(payload.visitType) ? payload.visitType : 'First visit';
  const reason = String(payload.reason || '').trim();
  if (reason.length > REASON_MAX_LENGTH) {
    fieldErrors.reason = `Reason must be ${REASON_MAX_LENGTH} characters or fewer.`;
  }

  // Return early if structural/date/slot checks failed
  const firstStructuralError =
    fieldErrors.patientName ||
    fieldErrors.phone ||
    fieldErrors.doctorId ||
    fieldErrors.date ||
    fieldErrors.time ||
    fieldErrors.reason;

  if (firstStructuralError) {
    return {
      valid: false,
      error: firstStructuralError,
      fieldErrors,
    };
  }

  // Rule 4 & Extra G: Doctor already booked at this date & time (only cancelled frees a slot)
  const docClash = state.appointments.find(
    (a) =>
      a.id !== ignoreId &&
      a.status !== 'cancelled' &&
      a.doctorId === doctor.id &&
      a.date === dateStr &&
      a.time === timeStr
  );
  if (docClash) {
    const msg = `${doctor.name} already has a booking at ${formatTime12(timeStr)} on ${formatShortDate(dateStr)}.`;
    fieldErrors.time = msg;
    return { valid: false, error: msg, fieldErrors };
  }

  // Rule 5: Same patient (10-digit phone) cannot hold two non-cancelled appointments at same date & time
  const patientClash = state.appointments.find(
    (a) =>
      a.id !== ignoreId &&
      a.status !== 'cancelled' &&
      a.phone === phoneRes.value &&
      a.date === dateStr &&
      a.time === timeStr
  );
  if (patientClash) {
    const clashDoc = getDoctorById(patientClash.doctorId);
    const clashDocName = clashDoc ? clashDoc.name : 'another doctor';
    const msg = `This number already has an appointment with ${clashDocName} at ${formatTime12(timeStr)} on ${formatShortDate(dateStr)}.`;
    fieldErrors.phone = msg;
    return { valid: false, error: msg, fieldErrors };
  }

  return {
    valid: true,
    error: '',
    fieldErrors: {},
    normalized: {
      patientName: nameRes.value,
      phone: phoneRes.value,
      doctorId: doctor.id,
      date: dateStr,
      time: timeStr,
      visitType,
      reason,
    },
  };
}

/* --------------------------------------------------------------------------
   6. QUERIES & HELPERS
   -------------------------------------------------------------------------- */
function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function generateBookingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  const candidate = `CL-${code}`;
  if (state.appointments.some((a) => a.bookingCode === candidate)) {
    return generateBookingCode();
  }
  return candidate;
}

// Only cancelled appointments free a slot; active, completed, and no-show occupy it
function getSlotOccupyingAppointment(doctorId, dateStr, timeStr) {
  return (
    state.appointments.find(
      (a) =>
        a.status !== 'cancelled' &&
        a.doctorId === doctorId &&
        a.date === dateStr &&
        a.time === timeStr
    ) || null
  );
}

// Keep alias for compatibility
function getActiveSlotAppointment(doctorId, dateStr, timeStr) {
  return getSlotOccupyingAppointment(doctorId, dateStr, timeStr);
}

// Rule 9: Today = active (not cancelled/completed/no-show) appointments dated today
function getTodayActiveCount() {
  const today = getTodayStr();
  return state.appointments.filter((a) => a.status === 'active' && a.date === today).length;
}

// Rule 9: Upcoming = active appointments starting after current time (including later today)
function getUpcomingActiveCount() {
  const today = getTodayStr();
  const nowMins = getCurrentMinutes();
  return state.appointments.filter((a) => {
    if (a.status !== 'active') return false;
    if (a.date > today) return true;
    if (a.date === today) return timeToMinutes(a.time) > nowMins;
    return false;
  }).length;
}

function sortAppointmentsChrono(list) {
  return list.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.time !== b.time) return a.time.localeCompare(b.time);
    return a.createdAt - b.createdAt;
  });
}

function getSlotStatus(doctor, dateStr, slotObj) {
  if (slotObj.isLunch) return 'Lunch';
  if (isSunday(dateStr)) return 'Closed';
  if (isDoctorOnLeave(doctor, dateStr)) return 'Leave';
  if (getSlotOccupyingAppointment(doctor.id, dateStr, slotObj.time)) return 'Booked';
  if (isSlotPast(dateStr, slotObj.time)) return 'Past';
  return 'Open';
}

function countOpenSlotsForDoctorDate(doctor, dateStr) {
  if (!doctor || isPastDate(dateStr) || isSunday(dateStr) || isDoctorOnLeave(doctor, dateStr)) {
    return 0;
  }
  return SLOTS.filter((s) => getSlotStatus(doctor, dateStr, s) === 'Open').length;
}

function getReturningPatientInfo(rawPhone) {
  const phoneCheck = normalizePhone(rawPhone);
  if (!phoneCheck.valid) return null;
  const matches = state.appointments.filter((a) => a.phone === phoneCheck.value);
  if (matches.length === 0) return null;
  const sorted = matches.slice().sort((a, b) => b.createdAt - a.createdAt);
  const nonCancelled = matches.filter((a) => a.status !== 'cancelled');
  const pastVisits = nonCancelled.filter((a) => isSlotPast(a.date, a.time) || a.status === 'completed').length;
  return {
    phone: phoneCheck.value,
    suggestedName: sorted[0].patientName,
    totalCount: nonCancelled.length,
    pastVisits,
  };
}

// Extra C: Find earliest valid slot up to 30 days ahead for a doctor or specialty
function findNextAvailableSlot({ doctorId, specialty, phone, startDate }) {
  const start = startDate && !isPastDate(startDate) ? startDate : getTodayStr();
  const normalizedPhoneRes = phone ? normalizePhone(phone) : { valid: false };
  const candidateDoctors = specialty
    ? state.doctors.filter((d) => d.specialty === specialty)
    : doctorId
      ? state.doctors.filter((d) => d.id === doctorId)
      : state.doctors;

  for (let offset = 0; offset <= 30; offset += 1) {
    const dateStr = addDays(start, offset);
    if (isSunday(dateStr)) continue;

    for (let sIdx = 0; sIdx < SLOTS.length; sIdx += 1) {
      const slot = SLOTS[sIdx];
      if (slot.isLunch) continue;
      if (isSlotPast(dateStr, slot.time)) continue;

      for (let dIdx = 0; dIdx < candidateDoctors.length; dIdx += 1) {
        const doc = candidateDoctors[dIdx];
        if (isDoctorOnLeave(doc, dateStr)) continue;
        if (getSlotOccupyingAppointment(doc.id, dateStr, slot.time)) continue;

        if (normalizedPhoneRes.valid) {
          const patientClash = state.appointments.some(
            (a) =>
              a.status !== 'cancelled' &&
              a.phone === normalizedPhoneRes.value &&
              a.date === dateStr &&
              a.time === slot.time
          );
          if (patientClash) continue;
        }

        return { doctor: doc, date: dateStr, time: slot.time };
      }
    }
  }
  return null;
}

function getNextReminderAppointment() {
  const today = getTodayStr();
  const now = getNow();
  const nowTotalMins = now.getHours() * 60 + now.getMinutes();

  const soon = state.appointments
    .filter((a) => {
      if (a.status !== 'active' || a.date !== today) return false;
      const diff = timeToMinutes(a.time) - nowTotalMins;
      return diff > 0 && diff <= 60;
    })
    .sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

  if (soon.length === 0) return null;
  const appt = soon[0];
  const diffMins = timeToMinutes(appt.time) - nowTotalMins;
  return { appt, diffMins };
}

function getDoctorInitials(name) {
  const cleaned = String(name || '').replace(/^Dr\.?\s+/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
}

/* --------------------------------------------------------------------------
   7. ACTIONS (Book, Cancel, Undo, Reschedule, Status, Doctors, Export/Import)
   -------------------------------------------------------------------------- */
function bookAppointment(data) {
  const check = validateBooking(data, null);
  if (!check.valid) return { ok: false, error: check.error, fieldErrors: check.fieldErrors };

  const nowTs = Date.now();
  const appt = {
    id: generateId('appt'),
    bookingCode: generateBookingCode(),
    patientName: check.normalized.patientName,
    phone: check.normalized.phone,
    doctorId: check.normalized.doctorId,
    date: check.normalized.date,
    time: check.normalized.time,
    reason: check.normalized.reason,
    visitType: check.normalized.visitType,
    status: 'active',
    createdAt: nowTs,
    updatedAt: nowTs,
  };

  state.appointments.push(appt);
  saveStateToStorage();
  return { ok: true, appointment: appt };
}

function rescheduleAppointment(apptId, newData) {
  const existing = state.appointments.find((a) => a.id === apptId);
  if (!existing) return { ok: false, error: 'Appointment not found.' };

  // Rule 8: If doctor, date, and time are unchanged, report "Nothing changed"
  if (
    existing.doctorId === newData.doctorId &&
    existing.date === newData.date &&
    existing.time === newData.time
  ) {
    return { ok: false, error: 'Nothing changed.' };
  }

  // Rule 8: Validate target slot while ignoring the appointment being moved
  const payload = {
    patientName: newData.patientName != null ? newData.patientName : existing.patientName,
    phone: newData.phone != null ? newData.phone : existing.phone,
    doctorId: newData.doctorId,
    date: newData.date,
    time: newData.time,
    visitType: newData.visitType || existing.visitType,
    reason: newData.reason != null ? newData.reason : existing.reason,
  };

  const check = validateBooking(payload, existing.id);
  if (!check.valid) return { ok: false, error: check.error, fieldErrors: check.fieldErrors };

  existing.doctorId = check.normalized.doctorId;
  existing.date = check.normalized.date;
  existing.time = check.normalized.time;
  existing.patientName = check.normalized.patientName;
  existing.phone = check.normalized.phone;
  existing.visitType = check.normalized.visitType;
  existing.reason = check.normalized.reason;
  existing.updatedAt = Date.now();

  saveStateToStorage();
  return { ok: true, appointment: existing };
}

function cancelAppointment(apptId) {
  const appt = state.appointments.find((a) => a.id === apptId);
  if (!appt || appt.status === 'cancelled') return false;
  appt.status = 'cancelled';
  appt.updatedAt = Date.now();
  saveStateToStorage();
  renderAll();

  const doc = getDoctorById(appt.doctorId);
  // Extra H: 6-second Undo toast that re-runs validateBooking
  showToast(`Cancelled ${appt.patientName} (${formatTime12(appt.time)}).`, {
    undoLabel: 'Undo',
    duration: 6000,
    onUndo: function () {
      undoCancelAppointment(appt.id);
    },
  });
  return true;
}

function undoCancelAppointment(apptId) {
  const appt = state.appointments.find((a) => a.id === apptId);
  if (!appt) return;
  if (appt.status === 'active') return;

  // Extra H: Re-run validateBooking; leave cancelled if taken or no longer valid
  const check = validateBooking(appt, appt.id);
  if (!check.valid) {
    showToast(`Could not restore: ${check.error}`, { isError: true, duration: 5500 });
    return;
  }

  appt.status = 'active';
  appt.updatedAt = Date.now();
  saveStateToStorage();
  renderAll();
  showToast(`Restored appointment for ${appt.patientName} (${appt.bookingCode}).`);
}

function updateAppointmentStatus(apptId, newStatus) {
  const appt = state.appointments.find((a) => a.id === apptId);
  if (!appt) return;
  if (appt.date > getTodayStr()) {
    showToast('Future-dated appointments cannot be marked completed or no-show yet.', {
      isError: true,
    });
    return;
  }
  appt.status = newStatus;
  appt.updatedAt = Date.now();
  saveStateToStorage();
  renderAll();
  showToast(
    `${appt.patientName} marked as ${newStatus === 'completed' ? 'Completed' : 'No-show'}.`
  );
}

function addDoctor({ name, specialty, color }) {
  const cleanName = normalizeDoctorName(name);
  const cleanSpec = String(specialty || '').trim().replace(/\s+/g, ' ');
  if (cleanName.length < 2 || cleanName.length > 50) {
    return { ok: false, error: 'Doctor name must be 2 to 50 characters.' };
  }
  if (cleanSpec.length < 2 || cleanSpec.length > 40) {
    return { ok: false, error: 'Specialty must be 2 to 40 characters.' };
  }
  const doc = {
    id: generateId('doc'),
    name: cleanName,
    specialty: cleanSpec,
    color: DOCTOR_COLORS.includes(color) ? color : DOCTOR_COLORS[0],
    leaveDates: [],
  };
  state.doctors.push(doc);
  saveStateToStorage();
  return { ok: true, doctor: doc };
}

function editDoctor(doctorId, { name, specialty, color }) {
  const doc = getDoctorById(doctorId);
  if (!doc) return { ok: false, error: 'Doctor not found.' };
  const cleanName = normalizeDoctorName(name);
  const cleanSpec = String(specialty || '').trim().replace(/\s+/g, ' ');
  if (cleanName.length < 2 || cleanName.length > 50) {
    return { ok: false, error: 'Doctor name must be 2 to 50 characters.' };
  }
  if (cleanSpec.length < 2 || cleanSpec.length > 40) {
    return { ok: false, error: 'Specialty must be 2 to 40 characters.' };
  }
  doc.name = cleanName;
  doc.specialty = cleanSpec;
  if (DOCTOR_COLORS.includes(color)) doc.color = color;
  saveStateToStorage();
  return { ok: true, doctor: doc };
}

function addDoctorLeaveDate(doctorId, dateStr) {
  const doc = getDoctorById(doctorId);
  if (!doc) return { ok: false, error: 'Doctor not found.' };
  if (!isValidDateString(dateStr)) return { ok: false, error: 'Pick a valid date.' };
  if (isPastDate(dateStr)) return { ok: false, error: 'Leave date cannot be in the past.' };
  if (isSunday(dateStr)) return { ok: false, error: 'Clinic is already closed on Sundays.' };
  if (!doc.leaveDates.includes(dateStr)) {
    doc.leaveDates.push(dateStr);
    doc.leaveDates.sort();
    saveStateToStorage();
  }
  return { ok: true };
}

function removeDoctorLeaveDate(doctorId, dateStr) {
  const doc = getDoctorById(doctorId);
  if (!doc) return;
  doc.leaveDates = doc.leaveDates.filter((d) => d !== dateStr);
  saveStateToStorage();
}

function canDeleteDoctor(doctorId) {
  // Rule 1: Never drop below 3 doctors
  if (state.doctors.length <= MIN_DOCTORS) {
    return {
      allowed: false,
      reason: `Clinic must maintain at least ${MIN_DOCTORS} doctors.`,
    };
  }
  // Extra J: Cannot delete a doctor with future active appointments
  const today = getTodayStr();
  const nowMins = getCurrentMinutes();
  const hasFutureActive = state.appointments.some((a) => {
    if (a.doctorId !== doctorId || a.status !== 'active') return false;
    if (a.date > today) return true;
    if (a.date === today) return timeToMinutes(a.time) > nowMins;
    return false;
  });
  if (hasFutureActive) {
    return {
      allowed: false,
      reason: 'Doctor has future active appointments. Reschedule or cancel them first.',
    };
  }
  return { allowed: true, reason: '' };
}

function deleteDoctor(doctorId) {
  const check = canDeleteDoctor(doctorId);
  if (!check.allowed) return { ok: false, error: check.reason };
  state.doctors = state.doctors.filter((d) => d.id !== doctorId);
  if (state.selectedDoctorId === doctorId) {
    state.selectedDoctorId = state.doctors[0].id;
  }
  saveStateToStorage();
  return { ok: true };
}

function downloadBlob(filename, mimeType, content) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsvBackup() {
  const headers = [
    'Booking Code',
    'Patient Name',
    'Phone',
    'Doctor',
    'Specialty',
    'Date',
    'Time',
    'Visit Type',
    'Reason',
    'Status',
  ];
  const rows = sortAppointmentsChrono(state.appointments).map((a) => {
    const doc = getDoctorById(a.doctorId);
    return [
      a.bookingCode,
      a.patientName,
      a.phone,
      doc ? doc.name : a.doctorId,
      doc ? doc.specialty : '',
      a.date,
      formatTime12(a.time),
      a.visitType,
      a.reason,
      a.status,
    ].map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`);
  });
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  downloadBlob(`clinicly-appointments-${getTodayStr()}.csv`, 'text/csv;charset=utf-8', csv);
  showToast('Exported CSV report.');
}

function exportJsonBackup() {
  const payload = {
    app: 'Clinicly',
    version: 1,
    exportedAt: new Date().toString(),
    doctors: state.doctors,
    appointments: state.appointments,
  };
  downloadBlob(
    `clinicly-backup-${getTodayStr()}.json`,
    'application/json;charset=utf-8',
    JSON.stringify(payload, null, 2)
  );
  showToast('Exported JSON backup.');
}

function importJsonBackupText(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (_err) {
    showToast('Invalid JSON file. Could not import.', { isError: true });
    return;
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.appointments)) {
    showToast('JSON does not contain a valid Clinicly appointments list.', { isError: true });
    return;
  }

  // Merge any new valid doctors from backup first
  if (Array.isArray(parsed.doctors)) {
    parsed.doctors.forEach((rawDoc, idx) => {
      const sanitized = sanitizeDoctor(rawDoc, idx);
      if (sanitized && !state.doctors.some((d) => d.id === sanitized.id)) {
        state.doctors.push(sanitized);
      }
    });
  }

  let importedCount = 0;
  const skipped = [];

  parsed.appointments.forEach((record, index) => {
    // Extra N: Check every record with validateBooking, skip invalid ones and report them
    const check = validateBooking(record, null);
    if (!check.valid) {
      skipped.push({
        label: record && record.patientName ? String(record.patientName) : `Record #${index + 1}`,
        reason: check.error,
      });
      return;
    }

    const nowTs = Date.now();
    const validStatuses = ['active', 'cancelled', 'completed', 'no-show'];
    const status = validStatuses.includes(record.status) ? record.status : 'active';
    const appt = {
      id: generateId('appt'),
      bookingCode:
        typeof record.bookingCode === 'string' &&
        /^CL-[A-Z0-9]{4,8}$/.test(record.bookingCode) &&
        !state.appointments.some((a) => a.bookingCode === record.bookingCode)
          ? record.bookingCode
          : generateBookingCode(),
      patientName: check.normalized.patientName,
      phone: check.normalized.phone,
      doctorId: check.normalized.doctorId,
      date: check.normalized.date,
      time: check.normalized.time,
      reason: check.normalized.reason,
      visitType: check.normalized.visitType,
      status,
      createdAt: Number(record.createdAt) || nowTs,
      updatedAt: nowTs,
    };
    state.appointments.push(appt);
    importedCount += 1;
  });

  saveStateToStorage();
  renderAll();
  openImportReportModal(importedCount, skipped);
}

function loadSampleData() {
  const samplePeople = [
    { name: 'Rahul Verma', phone: '9876543210', visitType: 'Follow-up', reason: 'Blood pressure review' },
    { name: 'Priya Nair', phone: '9811122233', visitType: 'First visit', reason: 'Skin rash consultation' },
    { name: 'Aarav Mehta', phone: '9820033445', visitType: 'Check-up', reason: 'Annual pediatric check' },
    { name: 'Sneha Joshi', phone: '9900112233', visitType: 'Follow-up', reason: 'ECG follow-up' },
    { name: 'Vikram Singh', phone: '9765432109', visitType: 'First visit', reason: 'Persistent cough and fever' },
    { name: 'Kavya Menon', phone: '9845012345', visitType: 'Check-up', reason: 'Routine wellness exam' },
    { name: 'Devansh Kulkarni', phone: '9988776655', visitType: 'Follow-up', reason: 'Allergy prescription renewal' },
    { name: 'Neha Bansal', phone: '9899001122', visitType: 'First visit', reason: 'Migraine evaluation' },
  ];

  // Pick valid upcoming slots starting from today or next open day
  let added = 0;
  let dayOffset = 0;
  let personIdx = 0;

  while (added < 8 && dayOffset < 14) {
    const dateStr = addDays(getTodayStr(), dayOffset);
    if (!isSunday(dateStr)) {
      for (let dIdx = 0; dIdx < state.doctors.length && added < 8; dIdx += 1) {
        const doc = state.doctors[dIdx];
        for (let sIdx = 0; sIdx < SLOTS.length && added < 8; sIdx += 2) {
          const slot = SLOTS[(sIdx + dIdx) % SLOTS.length];
          if (slot.isLunch) continue;
          const person = samplePeople[personIdx % samplePeople.length];
          const res = bookAppointment({
            patientName: person.name,
            phone: person.phone,
            doctorId: doc.id,
            date: dateStr,
            time: slot.time,
            visitType: person.visitType,
            reason: person.reason,
          });
          if (res.ok) {
            added += 1;
            personIdx += 1;
          }
        }
      }
    }
    dayOffset += 1;
  }

  renderAll();
  showToast(`Loaded ${added} sample appointments.`);
}

function resetAllData() {
  state.doctors = cloneDefaultDoctors();
  state.appointments = [];
  state.selectedDoctorId = state.doctors[0].id;
  state.selectedDate = getTodayStr();
  state.dateStripStart = getTodayStr();
  state.selectedTime = null;
  state.drawerPhone = null;
  state.activeTicketId = null;
  state.sheet = null;
  saveStateToStorage();
  renderAll();
  showToast('All clinic data reset to defaults.');
}

function downloadIcsFile(appt) {
  const doc = getDoctorById(appt.doctorId);
  const dtParts = appt.date.split('-');
  const timeParts = appt.time.split(':');
  const startDt = new Date(
    Number(dtParts[0]),
    Number(dtParts[1]) - 1,
    Number(dtParts[2]),
    Number(timeParts[0]),
    Number(timeParts[1])
  );
  const endDt = new Date(startDt.getTime() + SLOT_STEP_MINUTES * 60000);

  const fmtIcs = (d) =>
    `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Clinicly//Appointment Scheduler//EN',
    'BEGIN:VEVENT',
    `UID:${appt.bookingCode}@clinicly.local`,
    `DTSTAMP:${fmtIcs(getNow())}`,
    `DTSTART:${fmtIcs(startDt)}`,
    `DTEND:${fmtIcs(endDt)}`,
    `SUMMARY:Clinicly: ${appt.patientName} with ${doc ? doc.name : 'Doctor'}`,
    `DESCRIPTION:Booking Code: ${appt.bookingCode}\\nVisit Type: ${appt.visitType}${appt.reason ? '\\nReason: ' + appt.reason : ''}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  downloadBlob(`${appt.bookingCode}.ics`, 'text/calendar;charset=utf-8', lines.join('\r\n'));
  showToast('Downloaded calendar invite (.ics).');
}

/* --------------------------------------------------------------------------
   8. THEME & TOASTS
   -------------------------------------------------------------------------- */
function getEffectiveDarkMode() {
  if (state.themePreference === 'dark') return true;
  if (state.themePreference === 'light') return false;
  return Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

function updateFavicon(isDark) {
  const link = document.getElementById('appFavicon');
  if (!link) return;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgColor = isDark ? '#3DD6A8' : '#1F6F5C';
    const barColor = isDark ? '#0B0D10' : '#FFFFFF';

    const drawRoundRect = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fill();
    };

    ctx.fillStyle = bgColor;
    drawRoundRect(0, 0, 64, 64, 18);

    ctx.fillStyle = barColor;
    ctx.globalAlpha = 0.45;
    drawRoundRect(14, 22, 10, 20, 5);
    ctx.globalAlpha = 1;
    drawRoundRect(27, 14, 10, 36, 5);
    ctx.globalAlpha = 0.7;
    drawRoundRect(40, 26, 10, 16, 5);
    ctx.globalAlpha = 1;

    link.href = canvas.toDataURL('image/png');
  } catch (_err) {
    // Ignore safely in headless or restricted canvas environments
  }
}

function applyTheme() {
  const isDark = getEffectiveDarkMode();
  document.documentElement.classList.toggle('dark', isDark);
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.innerHTML = isDark ? ICONS.sun : ICONS.moon;
    btn.setAttribute(
      'aria-label',
      isDark ? 'Switch to light mode' : 'Switch to dark mode'
    );
    btn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  }
  updateFavicon(isDark);
}

function toggleTheme() {
  const currentlyDark = getEffectiveDarkMode();
  state.themePreference = currentlyDark ? 'light' : 'dark';
  saveStateToStorage();
  applyTheme();
}

function showToast(message, options) {
  const opts = options || {};
  const region = document.getElementById('toastRegion');
  if (!region) return;

  const toastId = `toast-${++toastCounter}`;
  const toastEl = document.createElement('div');
  toastEl.className = `toast${opts.isError ? ' is-error' : ''}`;
  toastEl.id = toastId;
  toastEl.setAttribute('role', 'status');

  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  toastEl.appendChild(msgSpan);

  if (opts.undoLabel && typeof opts.onUndo === 'function') {
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'toast-undo-btn';
    undoBtn.textContent = opts.undoLabel;
    undoBtn.addEventListener('click', function () {
      toastEl.remove();
      opts.onUndo();
    });
    toastEl.appendChild(undoBtn);
  }

  region.appendChild(toastEl);
  const duration = opts.duration || 4200;
  setTimeout(function () {
    if (toastEl.parentNode) toastEl.remove();
  }, duration);
}

/* --------------------------------------------------------------------------
   9. RENDERING
   -------------------------------------------------------------------------- */
function renderClock() {
  const el = document.getElementById('liveClock');
  if (el) el.textContent = formatClockText(getNow());
}

function renderReminderBanner() {
  const region = document.getElementById('reminderBannerRegion');
  if (!region) return;
  if (state.activeTab === 'welcome') {
    region.hidden = true;
    region.innerHTML = '';
    return;
  }
  region.hidden = false;
  const next = getNextReminderAppointment();
  if (!next) {
    region.innerHTML = '';
    return;
  }
  const { appt, diffMins } = next;
  const doc = getDoctorById(appt.doctorId);
  const docShort = doc ? doc.name : 'Doctor';
  region.innerHTML = `
    <div class="reminder-banner">
      <div class="reminder-banner-left">
        ${ICONS.bell}
        <span>Next: <strong>${escapeHtml(appt.patientName)}</strong> with ${escapeHtml(docShort)} in <span class="tabular">${diffMins} min</span> (${escapeHtml(formatTime12(appt.time))})</span>
      </div>
      <button type="button" class="reminder-link" data-open-patient="${escapeHtml(appt.phone)}">View patient</button>
    </div>
  `;
}

function parseRouteHash(rawHash) {
  const cleaned = String(rawHash == null ? '' : rawHash)
    .replace(/^#\/?/, '')
    .trim()
    .toLowerCase();
  if (!cleaned || cleaned === 'welcome') return 'welcome';
  if (VALID_ROUTES.includes(cleaned)) return cleaned;
  return 'welcome';
}

function navigateTo(tab) {
  const nextTab = VALID_ROUTES.includes(tab) ? tab : 'welcome';
  isLeavingWelcome = false;
  const welcomeEl = document.getElementById('viewWelcome');
  if (welcomeEl) welcomeEl.classList.remove('is-leaving');

  state.activeTab = nextTab;
  const targetHash = `#/${nextTab}`;
  if (typeof window !== 'undefined' && window.location && window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  }
  renderAll();
}

function leaveWelcomeToBook() {
  if (isLeavingWelcome) return;
  const welcomeEl = document.getElementById('viewWelcome');
  const reduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!welcomeEl || welcomeEl.hidden || reduced) {
    navigateTo('book');
    return;
  }
  isLeavingWelcome = true;
  welcomeEl.classList.add('is-leaving');
  setTimeout(function () {
    isLeavingWelcome = false;
    welcomeEl.classList.remove('is-leaving');
    navigateTo('book');
    const bookTab = document.getElementById('tabBtnBook');
    if (bookTab) bookTab.focus();
  }, 240);
}

function updateNavIndicator() {
  const nav = document.getElementById('primaryNav');
  const indicator = document.getElementById('navIndicator');
  if (!nav || !indicator || state.activeTab === 'welcome') return;
  const activeBtn = nav.querySelector(`.nav-tab[data-tab="${state.activeTab}"]`);
  if (!activeBtn) return;
  indicator.style.width = `${activeBtn.offsetWidth}px`;
  indicator.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
}

function renderNavTabs() {
  const isWelcome = state.activeTab === 'welcome';
  const appShell = document.getElementById('app');
  const topbar = document.getElementById('appTopbar');
  if (appShell) appShell.classList.toggle('is-welcome', isWelcome);
  if (topbar) topbar.hidden = isWelcome;

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const isActive = btn.dataset.tab === state.activeTab;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  const viewMap = {
    welcome: 'viewWelcome',
    book: 'viewBook',
    board: 'viewBoard',
    appointments: 'viewAppointments',
    doctors: 'viewDoctors',
  };
  Object.keys(viewMap).forEach((tab) => {
    const sec = document.getElementById(viewMap[tab]);
    if (sec) {
      sec.hidden = tab !== state.activeTab;
      sec.classList.toggle('is-active', tab === state.activeTab);
    }
  });
  if (!isWelcome) {
    requestAnimationFrame(updateNavIndicator);
  }
}

function getRibbonNowPosition() {
  const now = getNow();
  const mins = now.getHours() * 60 + now.getMinutes();
  const startMins = SLOT_START_HOUR * 60;
  const endMins = SLOT_END_HOUR * 60;
  if (mins < startMins || mins > endMins) return null;
  const pct = ((mins - startMins) / (endMins - startMins)) * 100;
  const h12 = now.getHours() % 12 || 12;
  const label = `${h12}:${pad2(now.getMinutes())}`;
  return { pct, label };
}

function renderBookView() {
  const container = document.getElementById('viewBook');
  if (!container) return;

  const doc = getDoctorById(state.selectedDoctorId) || state.doctors[0];
  state.selectedDoctorId = doc.id;
  const dateStr = state.selectedDate;
  const todayCount = getTodayActiveCount();
  const upcomingCount = getUpcomingActiveCount();
  const openCount = countOpenSlotsForDoctorDate(doc, dateStr);
  const onLeave = isDoctorOnLeave(doc, dateStr);
  const sunday = isSunday(dateStr);

  // Build 14-day date strip
  let stripHtml = '';
  for (let i = 0; i < 14; i += 1) {
    const dStr = addDays(state.dateStripStart, i);
    const { dow, dayNum, isSun } = formatDayTileParts(dStr);
    const docLeave = isDoctorOnLeave(doc, dStr);
    const freeCount = countOpenSlotsForDoctorDate(doc, dStr);
    const isSelected = dStr === dateStr;
    const isPast = isPastDate(dStr);
    const statusLabel = isSun ? 'Closed' : docLeave ? 'Leave' : '';
    stripHtml += `
      <button
        type="button"
        class="date-tile${isSelected ? ' is-selected' : ''}${isSun ? ' is-sunday' : ''}${docLeave ? ' is-leave' : ''}"
        data-select-date="${dStr}"
        ${isPast ? 'disabled' : ''}
        aria-pressed="${isSelected ? 'true' : 'false'}"
        aria-label="${escapeHtml(formatHeadlineDate(dStr))}${isSun ? ', Clinic closed' : docLeave ? ', Doctor on leave' : `, ${freeCount} open slots`}"
      >
        <span class="date-tile-dow">${dow}</span>
        <span class="date-tile-num">${dayNum}</span>
        ${
          statusLabel
            ? `<span class="date-tile-status">${statusLabel}</span>`
            : freeCount > 0
              ? '<span class="date-tile-dot" aria-hidden="true"></span>'
              : '<span class="date-tile-status">Full</span>'
        }
      </button>
    `;
  }

  // Build 16-capsule day ribbon
  const ribbonHtml = SLOTS.map((slot, idx) => {
    const status = getSlotStatus(doc, dateStr, slot);
    const isSelected = state.selectedTime === slot.time && status === 'Open';
    const displayState = isSelected ? 'Selected' : status;
    const { clock, period } = formatTimeCompact(slot.time);
    const appt = status === 'Booked' ? getActiveSlotAppointment(doc.id, dateStr, slot.time) : null;

    let cls = 'slot-capsule';
    let iconHtml = '';
    if (isSelected) {
      cls += ' is-selected';
      iconHtml = ICONS.check;
    } else if (status === 'Open') {
      cls += ' is-open';
      iconHtml = ICONS.plus;
    } else if (status === 'Booked') {
      cls += ' is-booked';
      iconHtml = ICONS.lock;
    } else if (status === 'Lunch') {
      cls += ' is-lunch';
      iconHtml = ICONS.coffee;
    } else if (status === 'Leave') {
      cls += ' is-leave';
      iconHtml = ICONS.clock;
    } else if (status === 'Closed') {
      cls += ' is-closed';
      iconHtml = ICONS.clock;
    } else {
      cls += ' is-past';
      iconHtml = ICONS.clock;
    }

    const disabled = status !== 'Open' && status !== 'Booked';
    const ariaText = `${formatTime12(slot.time)}, ${displayState}${appt ? `, booked for ${appt.patientName}` : ''}`;

    return `
      <button
        type="button"
        class="${cls}"
        style="--stagger:${idx * 18}ms"
        data-slot-time="${slot.time}"
        data-slot-status="${status}"
        ${appt ? `data-slot-phone="${escapeHtml(appt.phone)}"` : ''}
        ${disabled ? 'disabled aria-disabled="true"' : ''}
        aria-pressed="${isSelected ? 'true' : 'false'}"
        aria-label="${escapeHtml(ariaText)}"
      >
        <span class="slot-icon">${iconHtml}</span>
        <span class="slot-meta">
          <span class="slot-time">${clock}<br><small>${period}</small></span>
          <span class="slot-state">${displayState}</span>
        </span>
      </button>
    `;
  }).join('');

  // Now line when viewing today
  const nowPos = dateStr === getTodayStr() ? getRibbonNowPosition() : null;
  const nowLineHtml = nowPos
    ? `
      <div class="ribbon-now-line" style="left:${nowPos.pct.toFixed(2)}%" aria-hidden="true">
        <span class="ribbon-now-pill"><span class="now-dot"></span>Now ${nowPos.label}</span>
      </div>
    `
    : '';

  // Appointments on selected date for selected doctor (including cancelled, shown faded & struck through)
  const docDayAppts = sortAppointmentsChrono(
    state.appointments.filter((a) => a.doctorId === doc.id && a.date === dateStr)
  );

  const dailyListHtml =
    docDayAppts.length === 0
      ? `<div class="empty-state">
          <p>No appointments scheduled for ${escapeHtml(doc.name)} on ${escapeHtml(formatShortDate(dateStr))}.</p>
          ${openCount > 0 ? `<button type="button" class="btn-secondary" id="quickBookFirstOpenBtn">Book first open slot</button>` : ''}
        </div>`
      : `<div class="daily-list">${docDayAppts
          .map((a) => {
            const isCancelled = a.status === 'cancelled';
            const canMarkStatus = a.status === 'active' && a.date <= getTodayStr();
            return `
              <div class="daily-row${isCancelled ? ' is-cancelled' : ''}">
                <div class="daily-row-main">
                  <span class="daily-time">${escapeHtml(formatTime12(a.time))}</span>
                  <div class="daily-info">
                    <button type="button" class="daily-patient-btn" data-open-patient="${escapeHtml(a.phone)}">
                      ${escapeHtml(a.patientName)}
                    </button>
                    <div class="daily-sub">
                      ${escapeHtml(a.visitType)} &middot; ${maskPhone(a.phone)} &middot; <span class="booking-code">${escapeHtml(a.bookingCode)}</span>
                      ${a.status !== 'active' ? ` &middot; <span class="status-text is-${a.status}">${escapeHtml(formatStatusLabel(a.status))}</span>` : ''}
                    </div>
                  </div>
                </div>
                <div class="daily-actions">
                  ${
                    canMarkStatus
                      ? `<button type="button" class="pill-btn is-accent" data-complete-appt="${a.id}">Done</button>
                         <button type="button" class="pill-btn" data-noshow-appt="${a.id}">No-show</button>`
                      : ''
                  }
                  ${
                    a.status === 'active'
                      ? `<button type="button" class="pill-btn" data-reschedule-appt="${a.id}">Reschedule</button>
                         <button type="button" class="pill-btn is-danger" data-cancel-appt="${a.id}">Cancel</button>`
                      : ''
                  }
                </div>
              </div>
            `;
          })
          .join('')}</div>`;

  // Daily stats across all doctors for selectedDate
  const dayActiveAppts = state.appointments.filter(
    (a) => a.date === dateStr && a.status === 'active'
  );
  const dayCancelledCount = state.appointments.filter(
    (a) => a.date === dateStr && a.status === 'cancelled'
  ).length;

  let busiestDoc = null;
  let busiestCount = 0;
  const doctorUsageHtml = state.doctors
    .map((d) => {
      const count = dayActiveAppts.filter((a) => a.doctorId === d.id).length;
      if (count > busiestCount) {
        busiestCount = count;
        busiestDoc = d;
      }
      let segments = '';
      for (let i = 0; i < BOOKABLE_SLOTS_COUNT; i += 1) {
        segments += `<span class="usage-seg${i < count ? ' is-filled' : ''}" style="--seg-color:${d.color}"></span>`;
      }
      return `
        <div class="usage-row">
          <div class="usage-top">
            <span class="usage-doc">
              <span class="usage-dot" style="background:${d.color}"></span>
              ${escapeHtml(d.name)}
            </span>
            <span class="usage-count">${count} / ${BOOKABLE_SLOTS_COUNT}</span>
          </div>
          <div class="usage-segments" aria-hidden="true">${segments}</div>
        </div>
      `;
    })
    .join('');

  const headlineOpenTitle = sunday
    ? 'Closed on Sundays'
    : onLeave
      ? `${doc.name} is on leave`
      : `${openCount} open ${openCount === 1 ? 'slot' : 'slots'}`;

  const specialties = Array.from(new Set(state.doctors.map((d) => d.specialty)));

  container.innerHTML = `
    <div class="book-hero">
      <div class="book-hero-left">
        <p class="hero-doctor-meta">${escapeHtml(doc.name)} &middot; ${escapeHtml(doc.specialty)}</p>
        <h1 class="hero-date-title">${escapeHtml(formatHeadlineDate(dateStr))}</h1>
      </div>
      <div class="hero-kpis">
        <div class="kpi-block">
          <span class="kpi-value">${todayCount}</span>
          <span class="kpi-label-row">
            <span>Today</span>
            <span class="info-tip-wrap">
              <button type="button" class="info-tip-btn" aria-label="What Today counts" data-tooltip-toggle>i</button>
              <span class="info-tooltip" role="tooltip">Active (non-cancelled, pending) appointments scheduled for today.</span>
            </span>
          </span>
        </div>
        <div class="kpi-block">
          <span class="kpi-value">${upcomingCount}</span>
          <span class="kpi-label-row">
            <span>Upcoming</span>
            <span class="info-tip-wrap">
              <button type="button" class="info-tip-btn" aria-label="What Upcoming counts" data-tooltip-toggle>i</button>
              <span class="info-tooltip" role="tooltip">Active appointments starting after the current time, including ones later today.</span>
            </span>
          </span>
        </div>
      </div>
    </div>

    <div class="doctor-bar">
      <div class="doctor-pills" role="radiogroup" aria-label="Select doctor">
        ${state.doctors
          .map((d) => {
            const selected = d.id === doc.id;
            return `
              <button
                type="button"
                class="doctor-pill${selected ? ' is-selected' : ''}"
                data-select-doctor="${d.id}"
                role="radio"
                aria-checked="${selected ? 'true' : 'false'}"
              >
                <span class="doc-avatar" style="background:${d.color}">${escapeHtml(getDoctorInitials(d.name))}</span>
                <span class="doc-pill-text">
                  <span class="doc-pill-name">${escapeHtml(d.name)}</span>
                  <span class="doc-pill-spec">${escapeHtml(d.specialty)}</span>
                </span>
              </button>
            `;
          })
          .join('')}
      </div>

      <div class="next-avail-actions">
        <select class="select" id="findAvailScopeSelect" aria-label="Find next available scope" style="width:auto;min-height:40px;padding:6px 12px;font-size:13.5px;">
          <option value="doctor">For ${escapeHtml(doc.name)}</option>
          ${specialties
            .map(
              (spec) => `<option value="spec:${escapeHtml(spec)}">Any ${escapeHtml(spec)}</option>`
            )
            .join('')}
        </select>
        <button type="button" class="btn-secondary" id="findNextAvailBtn">
          ${ICONS.spark}
          <span>Find next available</span>
        </button>
      </div>
    </div>

    <div class="date-strip-wrap">
      <button type="button" class="date-nav-btn" id="prevDayBtn" aria-label="Previous day" ${dateStr <= getTodayStr() ? 'disabled' : ''}>
        ${ICONS.chevLeft}
      </button>
      <div class="date-strip" role="listbox" aria-label="Select date">
        ${stripHtml}
      </div>
      <button type="button" class="date-nav-btn" id="nextDayBtn" aria-label="Next day">
        ${ICONS.chevRight}
      </button>
      <div class="date-jump-input" title="Jump to any date">
        <span class="date-jump-btn" aria-hidden="true">${ICONS.calendar}</span>
        <input type="date" class="hidden-date-picker" id="jumpDateInput" min="${getTodayStr()}" value="${dateStr}" aria-label="Pick any date" />
      </div>
    </div>

    <section class="card ribbon-card" aria-label="Appointment slots for ${escapeHtml(doc.name)}">
      <div class="ribbon-header">
        <div>
          <h2 class="ribbon-title">${escapeHtml(headlineOpenTitle)}</h2>
          <p class="ribbon-subtitle">30 minutes each. Lunch from 1 to 2 can't be booked.</p>
        </div>
        <div class="legend" aria-label="Slot state legend">
          <span class="legend-item"><span class="legend-swatch is-open"></span>Open</span>
          <span class="legend-item"><span class="legend-swatch is-booked"></span>Booked</span>
          <span class="legend-item"><span class="legend-swatch is-lunch"></span>Lunch</span>
          <span class="legend-item"><span class="legend-swatch is-past"></span>Past</span>
          <span class="legend-item"><span class="legend-swatch is-selected"></span>Selected</span>
        </div>
      </div>

      <div class="ribbon-stage">
        ${nowLineHtml}
        <div class="day-ribbon" id="dayRibbon">
          ${ribbonHtml}
        </div>
        <div class="ribbon-axis" aria-hidden="true">
          <span>9 AM</span>
          <span>10 AM</span>
          <span>11 AM</span>
          <span>12 PM</span>
          <span>1 PM</span>
          <span>2 PM</span>
          <span>3 PM</span>
          <span>4 PM</span>
          <span>5 PM</span>
        </div>
      </div>
    </section>

    <div class="book-bottom-grid">
      <section class="card" aria-label="Doctor schedule for selected date">
        <div class="card-header">
          <h2 class="card-title">${dateStr === getTodayStr() ? 'Today' : escapeHtml(formatShortDate(dateStr))} with ${escapeHtml(doc.name)}</h2>
          <span class="card-caption">${docDayAppts.filter((a) => a.status === 'active').length} active</span>
        </div>
        ${dailyListHtml}
      </section>

      <section class="card" aria-label="Daily clinic stats">
        <div class="card-header">
          <h2 class="card-title">Clinic overview</h2>
          <span class="card-caption">${escapeHtml(formatShortDate(dateStr))}</span>
        </div>
        <div class="stats-tiles">
          <div class="stat-tile">
            <div class="stat-tile-num">${todayCount}</div>
            <div class="stat-tile-label">Today</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-num">${upcomingCount}</div>
            <div class="stat-tile-label">Upcoming</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-num">${dayCancelledCount}</div>
            <div class="stat-tile-label">Cancelled</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-num">${state.doctors.length}</div>
            <div class="stat-tile-label">Doctors</div>
          </div>
        </div>
        <p class="busiest-line">
          ${
            busiestDoc
              ? `Busiest on ${escapeHtml(formatShortDate(dateStr))}: <strong>${escapeHtml(busiestDoc.name)}</strong> (${busiestCount}/${BOOKABLE_SLOTS_COUNT} booked)`
              : `No active bookings on ${escapeHtml(formatShortDate(dateStr))} yet.`
          }
        </p>
        <div class="usage-list">${doctorUsageHtml}</div>
      </section>
    </div>
  `;
}

function renderBoardView(skipSidePanelIfFocused) {
  const container = document.getElementById('viewBoard');
  if (!container) return;

  const dateStr = state.selectedDate;
  const today = getTodayStr();
  const docCount = state.doctors.length;
  const dayActive = state.appointments.filter(
    (a) => a.date === dateStr && a.status === 'active'
  ).length;
  const dayCancelled = state.appointments.filter(
    (a) => a.date === dateStr && a.status === 'cancelled'
  ).length;
  const upcomingCount = getUpcomingActiveCount();

  // Check if user is typing inside the board quick form so we don't steal focus during 30s tick
  const activeEl = document.activeElement;
  const sidePanelEl = document.getElementById('boardSidePanel');
  const preserveSidePanel =
    skipSidePanelIfFocused && sidePanelEl && activeEl && sidePanelEl.contains(activeEl);

  const selectedDoc = getDoctorById(state.selectedDoctorId) || state.doctors[0];
  if (!state.selectedTime) {
    const firstValid = findNextAvailableSlot({
      doctorId: selectedDoc.id,
      startDate: dateStr,
    });
    if (firstValid && firstValid.date === dateStr) {
      state.selectedTime = firstValid.time;
    }
  }

  const nowPos = dateStr === today ? getRibbonNowPosition() : null;
  const boardNowHtml = nowPos
    ? `<div class="board-now-line" style="top:${nowPos.pct.toFixed(2)}%" aria-hidden="true">
         <span class="board-now-label">${nowPos.label}</span>
       </div>`
    : '';

  // Build rows (merge 13:00 and 13:30 into one unified Lunch band)
  let rowsHtml = '';
  for (let i = 0; i < SLOTS.length; i += 1) {
    const slot = SLOTS[i];
    if (slot.time === '13:30') continue; // Merged into 13:00 lunch band

    if (slot.time === '13:00') {
      rowsHtml += `
        <div class="board-row">
          <div class="board-time-cell">1:00 PM</div>
          <div class="board-lunch-band">Lunch break &middot; 1:00 to 2:00 PM</div>
        </div>
      `;
      continue;
    }

    const rowPast = isSlotPast(dateStr, slot.time);
    const cellsHtml = state.doctors
      .map((doc) => {
        const appt = getSlotOccupyingAppointment(doc.id, dateStr, slot.time);
        if (appt) {
          const metaLabel =
            appt.status === 'active' ? appt.visitType : formatStatusLabel(appt.status);
          return `
            <div class="board-cell">
              <button
                type="button"
                class="board-appt-block"
                style="--doc-color:${doc.color}"
                data-open-patient="${escapeHtml(appt.phone)}"
                aria-label="${escapeHtml(appt.patientName)}, ${formatTime12(slot.time)}, ${escapeHtml(metaLabel)}"
              >
                <span class="board-appt-name">${escapeHtml(appt.patientName)}</span>
                <span class="board-appt-meta">${escapeHtml(formatTimeCompact(slot.time).clock)} &middot; ${escapeHtml(metaLabel)}</span>
              </button>
            </div>
          `;
        }

        const status = getSlotStatus(doc, dateStr, slot);
        if (status !== 'Open') {
          return `
            <div class="board-cell">
              <div class="board-disabled-cell">${escapeHtml(status)}</div>
            </div>
          `;
        }

        const isChosen = state.selectedDoctorId === doc.id && state.selectedTime === slot.time;
        return `
          <div class="board-cell">
            <button
              type="button"
              class="board-open-btn${isChosen ? ' is-selected' : ''}"
              data-board-pick-doc="${doc.id}"
              data-board-pick-time="${slot.time}"
              aria-label="Select ${escapeHtml(doc.name)} at ${formatTime12(slot.time)}"
            >
              ${isChosen ? `${escapeHtml(formatTimeCompact(slot.time).clock)} &middot; New` : '+'}
            </button>
          </div>
        `;
      })
      .join('');

    rowsHtml += `
      <div class="board-row${rowPast ? ' is-past-row' : ''}">
        <div class="board-time-cell">${escapeHtml(formatTime12(slot.time))}</div>
        ${cellsHtml}
      </div>
    `;
  }

  const gridHtml = `
    <div class="board-header">
      <div class="board-title-group">
        <h1 class="board-date-title">${escapeHtml(formatHeadlineDate(dateStr))}</h1>
        <span class="board-inline-stats">${dayActive} today &middot; ${upcomingCount} upcoming &middot; ${dayCancelled} cancelled</span>
      </div>
      <div class="board-nav-group">
        <button type="button" class="btn-secondary" id="boardPrevDayBtn" ${dateStr <= today ? 'disabled' : ''}>Prev</button>
        <button type="button" class="btn-secondary" id="boardTodayBtn">Today</button>
        <button type="button" class="btn-secondary" id="boardNextDayBtn">Next</button>
      </div>
    </div>

    <div class="board-layout">
      <div class="card board-grid-card" id="boardGridCard">
        <div class="board-matrix" style="--doc-count:${docCount}">
          <div class="board-cols-head">
            <div class="board-corner">Time</div>
            ${state.doctors
              .map(
                (doc) => `
              <div class="board-doc-head">
                <span class="doc-avatar" style="background:${doc.color}">${escapeHtml(getDoctorInitials(doc.name))}</span>
                <div class="board-doc-meta">
                  <div class="board-doc-name">${escapeHtml(doc.name)}</div>
                  <div class="board-doc-spec">${escapeHtml(isDoctorOnLeave(doc, dateStr) ? 'On leave' : doc.specialty)}</div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="board-rows-wrap">
            ${boardNowHtml}
            ${rowsHtml}
          </div>
        </div>
      </div>

      <aside class="card board-side-panel" id="boardSidePanel" aria-label="New appointment panel">
        ${preserveSidePanel ? '' : buildBoardSidePanelHtml()}
      </aside>
    </div>
  `;

  if (preserveSidePanel && document.getElementById('boardGridCard')) {
    // Only update the grid & header without destroying focused side panel inputs
    const existingPanel = document.getElementById('boardSidePanel');
    const wrapper = document.createElement('div');
    wrapper.innerHTML = gridHtml;
    const newHeader = wrapper.querySelector('.board-header');
    const newGrid = wrapper.querySelector('#boardGridCard');
    const oldHeader = container.querySelector('.board-header');
    const oldGrid = container.querySelector('#boardGridCard');
    if (oldHeader && newHeader) oldHeader.replaceWith(newHeader);
    if (oldGrid && newGrid) oldGrid.replaceWith(newGrid);
    if (existingPanel) {
      updateBoardPanelValidationUI();
    }
    return;
  }

  container.innerHTML = gridHtml;
  updateBoardPanelValidationUI();
}

function buildBoardSidePanelHtml() {
  const doc = getDoctorById(state.selectedDoctorId) || state.doctors[0];
  const dateStr = state.selectedDate;
  const timeStr = state.selectedTime;
  const nextAvail = findNextAvailableSlot({ doctorId: doc.id, phone: state.boardForm.phone });
  const returning = getReturningPatientInfo(state.boardForm.phone);

  return `
    <h2 class="card-title" style="margin-bottom:14px;">New appointment</h2>
    <div class="panel-selected-box" id="boardSelectedSummary">
      <strong>${escapeHtml(doc.name)} &middot; ${escapeHtml(doc.specialty)}</strong>
      <span>${escapeHtml(formatShortDate(dateStr))}${timeStr ? ` &middot; ${escapeHtml(formatTime12(timeStr))}` : ' &middot; Pick an open slot on the grid'}</span>
    </div>

    <form id="boardQuickForm" class="form-stack" novalidate>
      <div class="field-group">
        <label class="field-label" for="boardPatientName">Patient name</label>
        <input
          id="boardPatientName"
          class="input"
          type="text"
          maxlength="50"
          autocomplete="off"
          placeholder="e.g. Rahul Verma"
          value="${escapeHtml(state.boardForm.patientName)}"
          required
        />
        <div class="field-error" id="boardNameError"></div>
      </div>

      <div class="field-group">
        <label class="field-label" for="boardPatientPhone">Phone number</label>
        <input
          id="boardPatientPhone"
          class="input"
          type="tel"
          autocomplete="off"
          placeholder="+91 98765 43210"
          value="${escapeHtml(state.boardForm.phone)}"
          required
        />
        <div class="field-error" id="boardPhoneError"></div>
        <div id="boardReturningHint">${
          returning
            ? `<div class="returning-hint">
                <span>Returning patient &middot; ${returning.pastVisits > 0 ? `${returning.pastVisits} past ${returning.pastVisits === 1 ? 'visit' : 'visits'}` : `${returning.totalCount} active`}</span>
                <button type="button" class="link-btn" data-use-returning-board="${escapeHtml(returning.suggestedName)}">Use ${escapeHtml(returning.suggestedName)}</button>
               </div>`
            : ''
        }</div>
      </div>

      <div class="field-group">
        <span class="field-label">Visit type</span>
        <div class="visit-segmented" role="radiogroup" aria-label="Visit type">
          ${VISIT_TYPES.map(
            (vt) => `
            <button type="button" class="visit-seg-btn${state.boardForm.visitType === vt ? ' is-active' : ''}" data-board-visit="${vt}">
              ${vt}
            </button>
          `
          ).join('')}
        </div>
      </div>

      <div class="field-group">
        <div class="field-label-row">
          <label class="field-label" for="boardReason">Reason <span class="field-hint">(optional)</span></label>
          <span class="field-hint" id="boardReasonCounter">${state.boardForm.reason.length}/${REASON_MAX_LENGTH}</span>
        </div>
        <textarea
          id="boardReason"
          class="textarea"
          maxlength="${REASON_MAX_LENGTH}"
          placeholder="Symptoms or follow-up note"
        >${escapeHtml(state.boardForm.reason)}</textarea>
        <div class="field-error" id="boardReasonError"></div>
      </div>

      <div class="form-global-error" id="boardGlobalError" hidden></div>

      <button type="submit" class="btn-primary" id="boardSubmitBtn" style="width:100%;">
        Book appointment
      </button>
    </form>

    ${
      nextAvail
        ? `<div class="panel-next-avail">
            <span>Next available: <strong>${nextAvail.date === getTodayStr() ? 'Today' : escapeHtml(formatShortDate(nextAvail.date))} ${escapeHtml(formatTime12(nextAvail.time))}</strong></span>
            <button type="button" class="link-btn" data-use-board-slot="${nextAvail.doctor.id}|${nextAvail.date}|${nextAvail.time}">Use slot</button>
          </div>`
        : ''
    }
  `;
}

function updateBoardPanelValidationUI() {
  const form = document.getElementById('boardQuickForm');
  if (!form) return;

  const check = validateBooking(
    {
      patientName: state.boardForm.patientName,
      phone: state.boardForm.phone,
      doctorId: state.selectedDoctorId,
      date: state.selectedDate,
      time: state.selectedTime || '',
      visitType: state.boardForm.visitType,
      reason: state.boardForm.reason,
    },
    null
  );

  const submitBtn = document.getElementById('boardSubmitBtn');
  if (submitBtn) submitBtn.disabled = !check.valid;

  const nameErr = document.getElementById('boardNameError');
  const phoneErr = document.getElementById('boardPhoneError');
  const reasonErr = document.getElementById('boardReasonError');
  const globalErr = document.getElementById('boardGlobalError');

  const dateErr = check.fieldErrors.date || '';
  const timeErr = check.fieldErrors.time || '';
  if (nameErr) nameErr.textContent = state.boardForm.touched ? check.fieldErrors.patientName || '' : '';
  if (phoneErr) phoneErr.textContent = state.boardForm.touched ? check.fieldErrors.phone || '' : '';
  if (reasonErr) reasonErr.textContent = check.fieldErrors.reason || '';

  if (globalErr) {
    if (dateErr) {
      globalErr.hidden = false;
      globalErr.textContent = dateErr;
    } else if (state.boardForm.touched && timeErr) {
      globalErr.hidden = false;
      globalErr.textContent = timeErr;
    } else if (check.fieldErrors.phone && check.fieldErrors.phone.includes('already has an appointment')) {
      globalErr.hidden = false;
      globalErr.textContent = check.fieldErrors.phone;
    } else {
      globalErr.hidden = true;
      globalErr.textContent = '';
    }
  }

  // Update returning hint live
  const hintWrap = document.getElementById('boardReturningHint');
  if (hintWrap) {
    const returning = getReturningPatientInfo(state.boardForm.phone);
    hintWrap.innerHTML = returning
      ? `<div class="returning-hint">
          <span>Returning patient &middot; ${returning.pastVisits > 0 ? `${returning.pastVisits} past ${returning.pastVisits === 1 ? 'visit' : 'visits'}` : `${returning.totalCount} active`}</span>
          <button type="button" class="link-btn" data-use-returning-board="${escapeHtml(returning.suggestedName)}">Use ${escapeHtml(returning.suggestedName)}</button>
         </div>`
      : '';
  }
}

function getAppointmentsByFilter(tabName) {
  const today = getTodayStr();
  const nowMins = getCurrentMinutes();
  return state.appointments.filter((a) => {
    if (tabName === 'today') return a.date === today && a.status !== 'cancelled';
    if (tabName === 'upcoming') {
      return a.status === 'active' && (a.date > today || (a.date === today && timeToMinutes(a.time) > nowMins));
    }
    if (tabName === 'past') {
      return a.status !== 'cancelled' && (a.date < today || (a.date === today && timeToMinutes(a.time) <= nowMins));
    }
    if (tabName === 'cancelled') return a.status === 'cancelled';
    return true;
  });
}

function formatStatusLabel(status) {
  if (status === 'active') return 'Active';
  if (status === 'completed') return 'Completed';
  if (status === 'no-show') return 'No-show';
  if (status === 'cancelled') return 'Cancelled';
  return status;
}

function renderAppointmentsView(preserveSearchFocus) {
  const container = document.getElementById('viewAppointments');
  if (!container) return;

  const activeEl = document.activeElement;
  const searchFocused = preserveSearchFocus && activeEl && activeEl.id === 'apptSearchInput';

  const counts = {
    today: getAppointmentsByFilter('today').length,
    upcoming: getAppointmentsByFilter('upcoming').length,
    past: getAppointmentsByFilter('past').length,
    cancelled: getAppointmentsByFilter('cancelled').length,
    all: state.appointments.length,
  };

  let rows = getAppointmentsByFilter(state.apptsTab);
  if (state.apptsDoctorFilter !== 'all') {
    rows = rows.filter((a) => a.doctorId === state.apptsDoctorFilter);
  }
  const q = state.apptsSearch.trim().toLowerCase();
  if (q) {
    const qDigits = q.replace(/\D/g, '');
    rows = rows.filter((a) => {
      if (a.patientName.toLowerCase().includes(q)) return true;
      if (a.bookingCode.toLowerCase().includes(q)) return true;
      if (qDigits && a.phone.includes(qDigits)) return true;
      return false;
    });
  }
  rows = sortAppointmentsChrono(rows);

  const tableHtml =
    rows.length === 0
      ? `<div class="empty-state">
          <p>No appointments match the current filter.</p>
          <button type="button" class="btn-secondary" data-go-book>Schedule an appointment</button>
        </div>`
      : `<div class="appts-table-wrap">
          <table class="appts-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Patient</th>
                <th>Phone</th>
                <th>Doctor</th>
                <th>Date &amp; Time</th>
                <th>Visit</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${rows
                .map((a) => {
                  const doc = getDoctorById(a.doctorId);
                  const canMark = a.status === 'active' && a.date <= getTodayStr();
                  return `
                    <tr class="${a.status === 'cancelled' ? 'is-cancelled' : ''}">
                      <td><span class="booking-code">${escapeHtml(a.bookingCode)}</span></td>
                      <td>
                        <button type="button" class="daily-patient-btn appt-patient-link" data-open-patient="${escapeHtml(a.phone)}">
                          ${escapeHtml(a.patientName)}
                        </button>
                      </td>
                      <td class="tabular">${maskPhone(a.phone)}</td>
                      <td>${escapeHtml(doc ? doc.name : 'Unknown')}</td>
                      <td class="tabular">${escapeHtml(formatShortDate(a.date))} &middot; ${escapeHtml(formatTime12(a.time))}</td>
                      <td>${escapeHtml(a.visitType)}${a.reason ? ` &middot; <span style="color:var(--text-secondary)">${escapeHtml(a.reason)}</span>` : ''}</td>
                      <td><span class="status-text is-${a.status}">${escapeHtml(formatStatusLabel(a.status))}</span></td>
                      <td>
                        <div class="daily-actions" style="justify-content:flex-start;">
                          ${
                            canMark
                              ? `<button type="button" class="pill-btn is-accent" data-complete-appt="${a.id}">Done</button>
                                 <button type="button" class="pill-btn" data-noshow-appt="${a.id}">No-show</button>`
                              : ''
                          }
                          ${
                            a.status === 'active'
                              ? `<button type="button" class="pill-btn" data-reschedule-appt="${a.id}">Reschedule</button>
                                 <button type="button" class="pill-btn is-danger" data-cancel-appt="${a.id}">Cancel</button>`
                              : ''
                          }
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>`;

  if (searchFocused && document.getElementById('apptsTableCard')) {
    document.getElementById('apptsTableCard').innerHTML = tableHtml;
    const subtabsEl = document.getElementById('apptsSubtabs');
    if (subtabsEl) subtabsEl.innerHTML = buildApptsSubtabsHtml(counts);
    return;
  }

  container.innerHTML = `
    <div class="appts-toolbar">
      <div class="subtabs" id="apptsSubtabs" role="tablist" aria-label="Appointment filters">
        ${buildApptsSubtabsHtml(counts)}
      </div>

      <div class="appts-filters">
        <div class="search-box">
          ${ICONS.search}
          <input
            type="search"
            class="input"
            id="apptSearchInput"
            placeholder="Search name, phone, or code..."
            value="${escapeHtml(state.apptsSearch)}"
            aria-label="Search appointments"
          />
        </div>
        <select class="select" id="apptDoctorFilter" aria-label="Filter by doctor" style="width:auto;">
          <option value="all">All doctors</option>
          ${state.doctors
            .map(
              (d) =>
                `<option value="${d.id}"${state.apptsDoctorFilter === d.id ? ' selected' : ''}>${escapeHtml(d.name)}</option>`
            )
            .join('')}
        </select>
      </div>
    </div>

    <div class="card" id="apptsTableCard" style="padding:0;overflow:hidden;">
      ${tableHtml}
    </div>
  `;
}

function buildApptsSubtabsHtml(counts) {
  const tabs = [
    { key: 'today', label: 'Today' },
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'past', label: 'Past' },
    { key: 'cancelled', label: 'Cancelled' },
    { key: 'all', label: 'All' },
  ];
  return tabs
    .map(
      (t) => `
      <button
        type="button"
        class="subtab-btn${state.apptsTab === t.key ? ' is-active' : ''}"
        data-appts-tab="${t.key}"
        role="tab"
        aria-selected="${state.apptsTab === t.key ? 'true' : 'false'}"
      >
        ${t.label} (${counts[t.key]})
      </button>
    `
    )
    .join('');
}

function renderDoctorsView() {
  const container = document.getElementById('viewDoctors');
  if (!container) return;

  const today = getTodayStr();
  const nowMins = getCurrentMinutes();

  container.innerHTML = `
    <div class="doctors-header">
      <div>
        <h1 class="board-date-title">Clinic Doctors</h1>
        <p class="ribbon-subtitle">Manage specialists, calendar colours, and leave dates. Minimum ${MIN_DOCTORS} doctors required.</p>
      </div>
      <button type="button" class="btn-primary" id="openAddDoctorBtn">
        ${ICONS.plus}
        <span>Add doctor</span>
      </button>
    </div>

    <div class="doctors-grid">
      ${state.doctors
        .map((doc) => {
          const todayBooked = state.appointments.filter(
            (a) => a.doctorId === doc.id && a.status === 'active' && a.date === today
          ).length;
          const upcomingBooked = state.appointments.filter(
            (a) =>
              a.doctorId === doc.id &&
              a.status === 'active' &&
              (a.date > today || (a.date === today && timeToMinutes(a.time) > nowMins))
          ).length;
          const delCheck = canDeleteDoctor(doc.id);
          const leaveChips = doc.leaveDates.length
            ? doc.leaveDates
                .map(
                  (d) => `
                  <span class="leave-chip">
                    ${escapeHtml(formatShortDate(d))}
                    <button type="button" data-remove-leave="${doc.id}|${d}" aria-label="Remove leave on ${escapeHtml(formatShortDate(d))}">&times;</button>
                  </span>
                `
                )
                .join('')
            : '<span class="field-hint">No leave dates scheduled</span>';

          return `
            <article class="card doctor-card">
              <div>
                <div class="doctor-card-top">
                  <span class="doc-avatar-lg" style="background:${doc.color}">${escapeHtml(getDoctorInitials(doc.name))}</span>
                  <div>
                    <h2 class="doctor-card-name">${escapeHtml(doc.name)}</h2>
                    <div class="doctor-card-spec">${escapeHtml(doc.specialty)}</div>
                  </div>
                </div>

                <div class="doctor-card-stats" style="margin-top:14px;">
                  <span>Today: <strong>${todayBooked}/${BOOKABLE_SLOTS_COUNT}</strong></span>
                  <span>Upcoming: <strong>${upcomingBooked}</strong></span>
                </div>

                <div style="margin-top:12px;">
                  <div class="field-label" style="margin-bottom:6px;">Leave dates</div>
                  <div class="leave-dates-list">${leaveChips}</div>
                </div>
              </div>

              <div class="doctor-card-actions">
                <button type="button" class="pill-btn" data-edit-doctor="${doc.id}">Edit</button>
                <button type="button" class="pill-btn" data-manage-leave="${doc.id}">Add leave</button>
                <button
                  type="button"
                  class="pill-btn is-danger"
                  data-delete-doctor="${doc.id}"
                  ${delCheck.allowed ? '' : `disabled title="${escapeHtml(delCheck.reason)}"`}
                >Delete</button>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

/* --------------------------------------------------------------------------
   10. OVERLAYS (Bottom Sheet, Ticket, Side Drawer, Settings & Modals)
   -------------------------------------------------------------------------- */
function openBookingSheet(options) {
  lastFocusedElement = document.activeElement;
  const opts = options || {};
  const isReschedule = opts.mode === 'reschedule';
  const existing = isReschedule
    ? state.appointments.find((a) => a.id === opts.apptId)
    : null;

  state.sheet = {
    mode: isReschedule ? 'reschedule' : 'book',
    apptId: existing ? existing.id : null,
    doctorId: existing ? existing.doctorId : opts.doctorId || state.selectedDoctorId,
    date: existing ? existing.date : opts.date || state.selectedDate,
    time: existing ? existing.time : opts.time || state.selectedTime || '',
    patientName: existing ? existing.patientName : '',
    phone: existing ? existing.phone : '',
    visitType: existing ? existing.visitType : 'First visit',
    reason: existing ? existing.reason : '',
    touched: false,
    submitError: '',
  };

  renderBookingSheet();
  const backdrop = document.getElementById('bookingSheetBackdrop');
  backdrop.hidden = false;
  requestAnimationFrame(() => {
    const focusTarget = document.getElementById(
      isReschedule ? 'sheetDoctorSelect' : 'sheetPatientName'
    );
    if (focusTarget) focusTarget.focus();
  });
}

function closeBookingSheet() {
  state.sheet = null;
  const backdrop = document.getElementById('bookingSheetBackdrop');
  if (backdrop) backdrop.hidden = true;
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
}

function renderBookingSheet() {
  const sheetEl = document.getElementById('bookingSheet');
  if (!sheetEl || !state.sheet) return;
  const s = state.sheet;
  const doc = getDoctorById(s.doctorId) || state.doctors[0];
  const isReschedule = s.mode === 'reschedule';
  const returning = !isReschedule ? getReturningPatientInfo(s.phone) : null;

  let selectedSlotStillValid = false;
  const slotOptions = SLOTS.map((slot) => {
    if (slot.isLunch) {
      return `<option value="${slot.time}" disabled>${formatTime12(slot.time)} — Lunch (Unavailable)</option>`;
    }
    const status = getSlotStatus(doc, s.date, slot);
    const occupying = getSlotOccupyingAppointment(doc.id, s.date, slot.time);
    const takenByOther = status === 'Booked' && (!isReschedule || (occupying && occupying.id !== s.apptId));
    const disabled =
      isPastDate(s.date) ||
      isSunday(s.date) ||
      isDoctorOnLeave(doc, s.date) ||
      isSlotPast(s.date, slot.time) ||
      takenByOther;
    const isSel = s.time === slot.time && !disabled;
    if (isSel) selectedSlotStillValid = true;
    const suffix = takenByOther ? 'Booked' : isSlotPast(s.date, slot.time) ? 'Past' : 'Open';
    return `<option value="${slot.time}" ${isSel ? 'selected' : ''} ${disabled ? 'disabled' : ''}>${formatTime12(slot.time)} — ${suffix}</option>`;
  });
  if (isReschedule && !selectedSlotStillValid) {
    s.time = '';
    slotOptions.unshift('<option value="" selected disabled>Choose an open slot</option>');
  }
  const slotOptionsHtml = slotOptions.join('');

  sheetEl.innerHTML = `
    <div class="sheet-header">
      <div>
        <h2 class="sheet-title" id="sheetTitle">${isReschedule ? 'Reschedule appointment' : 'Book appointment'}</h2>
        <p class="sheet-subtitle">${escapeHtml(doc.name)} &middot; ${escapeHtml(formatShortDate(s.date))}${s.time ? ` at ${escapeHtml(formatTime12(s.time))}` : ''}</p>
      </div>
      <button type="button" class="close-btn" id="closeSheetBtn" aria-label="Close booking form">${ICONS.close}</button>
    </div>

    <form id="sheetForm" class="form-stack" novalidate>
      ${
        isReschedule
          ? `
        <div class="field-group">
          <label class="field-label" for="sheetDoctorSelect">Doctor</label>
          <select id="sheetDoctorSelect" class="select">
            ${state.doctors
              .map(
                (d) => `<option value="${d.id}"${d.id === s.doctorId ? ' selected' : ''}>${escapeHtml(d.name)} (${escapeHtml(d.specialty)})</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="sheet-date-time-row">
          <div class="field-group">
            <label class="field-label" for="sheetDateInput">Date</label>
            <input id="sheetDateInput" class="input" type="date" min="${getTodayStr()}" value="${escapeHtml(s.date)}" required />
          </div>
          <div class="field-group">
            <label class="field-label" for="sheetTimeSelect">Slot</label>
            <select id="sheetTimeSelect" class="select" required>${slotOptionsHtml}</select>
          </div>
        </div>
      `
          : `
        <div class="field-group">
          <label class="field-label" for="sheetPatientName">Patient name</label>
          <input
            id="sheetPatientName"
            class="input"
            type="text"
            maxlength="50"
            autocomplete="off"
            placeholder="e.g. Rahul Verma"
            value="${escapeHtml(s.patientName)}"
            required
          />
          <div class="field-error" id="sheetNameError"></div>
        </div>

        <div class="field-group">
          <label class="field-label" for="sheetPatientPhone">Phone number</label>
          <input
            id="sheetPatientPhone"
            class="input"
            type="tel"
            autocomplete="off"
            placeholder="+91 98765 43210"
            value="${escapeHtml(s.phone)}"
            required
          />
          <div class="field-error" id="sheetPhoneError"></div>
          <div id="sheetReturningHint">${
            returning
              ? `<div class="returning-hint">
                  <span>Returning patient &middot; ${returning.pastVisits > 0 ? `${returning.pastVisits} past ${returning.pastVisits === 1 ? 'visit' : 'visits'}` : `${returning.totalCount} active`}</span>
                  <button type="button" class="link-btn" data-use-returning-sheet="${escapeHtml(returning.suggestedName)}">Use ${escapeHtml(returning.suggestedName)}</button>
                </div>`
              : ''
          }</div>
        </div>
      `
      }

      <div class="field-group">
        <span class="field-label">Visit type</span>
        <div class="visit-segmented" role="radiogroup" aria-label="Visit type">
          ${VISIT_TYPES.map(
            (vt) => `
            <button type="button" class="visit-seg-btn${s.visitType === vt ? ' is-active' : ''}" data-sheet-visit="${vt}">${vt}</button>
          `
          ).join('')}
        </div>
      </div>

      <div class="field-group">
        <div class="field-label-row">
          <label class="field-label" for="sheetReason">Reason <span class="field-hint">(optional)</span></label>
          <span class="field-hint" id="sheetReasonCounter">${s.reason.length}/${REASON_MAX_LENGTH}</span>
        </div>
        <textarea
          id="sheetReason"
          class="textarea"
          maxlength="${REASON_MAX_LENGTH}"
          placeholder="Brief reason for visit"
        >${escapeHtml(s.reason)}</textarea>
        <div class="field-error" id="sheetReasonError"></div>
      </div>

      <div class="form-global-error" id="sheetGlobalError" hidden></div>

      <button type="submit" class="btn-primary" id="sheetSubmitBtn" style="width:100%;">
        ${isReschedule ? 'Save reschedule' : 'Book appointment'}
      </button>
    </form>
  `;

  updateSheetValidationUI();
}

function updateSheetValidationUI() {
  if (!state.sheet) return;
  const s = state.sheet;
  const isReschedule = s.mode === 'reschedule';

  const check = validateBooking(
    {
      patientName: s.patientName,
      phone: s.phone,
      doctorId: s.doctorId,
      date: s.date,
      time: s.time,
      visitType: s.visitType,
      reason: s.reason,
    },
    isReschedule ? s.apptId : null
  );

  let unchanged = false;
  if (isReschedule) {
    const existing = state.appointments.find((a) => a.id === s.apptId);
    if (existing && existing.doctorId === s.doctorId && existing.date === s.date && existing.time === s.time) {
      unchanged = true;
    }
  }

  const submitBtn = document.getElementById('sheetSubmitBtn');
  if (submitBtn) submitBtn.disabled = !check.valid || unchanged;

  const nameErr = document.getElementById('sheetNameError');
  const phoneErr = document.getElementById('sheetPhoneError');
  const reasonErr = document.getElementById('sheetReasonError');
  const globalErr = document.getElementById('sheetGlobalError');

  if (nameErr) nameErr.textContent = s.touched ? check.fieldErrors.patientName || '' : '';
  if (phoneErr) phoneErr.textContent = s.touched ? check.fieldErrors.phone || '' : '';
  if (reasonErr) reasonErr.textContent = check.fieldErrors.reason || '';

  const globalMsg =
    s.submitError ||
    (isReschedule && unchanged ? 'Nothing changed. Pick a different doctor, date, or slot.' : '') ||
    (s.touched ? check.fieldErrors.date || check.fieldErrors.time || check.fieldErrors.doctorId || '' : '') ||
    (check.fieldErrors.phone && check.fieldErrors.phone.includes('already has an appointment')
      ? check.fieldErrors.phone
      : '');

  if (globalErr) {
    if (globalMsg) {
      globalErr.hidden = false;
      globalErr.textContent = globalMsg;
    } else {
      globalErr.hidden = true;
      globalErr.textContent = '';
    }
  }

  if (!isReschedule) {
    const hintEl = document.getElementById('sheetReturningHint');
    if (hintEl) {
      const returning = getReturningPatientInfo(s.phone);
      hintEl.innerHTML = returning
        ? `<div class="returning-hint">
            <span>Returning patient &middot; ${returning.pastVisits > 0 ? `${returning.pastVisits} past ${returning.pastVisits === 1 ? 'visit' : 'visits'}` : `${returning.totalCount} active`}</span>
            <button type="button" class="link-btn" data-use-returning-sheet="${escapeHtml(returning.suggestedName)}">Use ${escapeHtml(returning.suggestedName)}</button>
          </div>`
        : '';
    }
  }
}

function openTicketModal(apptId) {
  state.activeTicketId = apptId;
  const appt = state.appointments.find((a) => a.id === apptId);
  const backdrop = document.getElementById('ticketBackdrop');
  const modal = document.getElementById('ticketModal');
  if (!appt || !backdrop || !modal) return;

  const doc = getDoctorById(appt.doctorId);
  modal.innerHTML = `
    <div class="ticket-top-row">
      <div class="ticket-brand">
        ${renderLogoSvg(36)}
        <span>Clinicly</span>
      </div>
      <div class="ticket-check-wrap" aria-hidden="true">
        <svg class="ticket-check-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
          <path class="ticket-check-path" d="M5 13l4 4L19 7" />
        </svg>
      </div>
    </div>
    <h2 class="sheet-title" id="ticketTitle" style="color:#f2f4f7;margin-bottom:4px;">Appointment confirmed</h2>
    <div class="ticket-code-label">Booking code</div>
    <div class="ticket-code">${escapeHtml(appt.bookingCode)}</div>

    <div class="ticket-details">
      <div>
        <div class="ticket-detail-label">Patient</div>
        <div class="ticket-detail-val">${escapeHtml(appt.patientName)}</div>
      </div>
      <div>
        <div class="ticket-detail-label">Phone</div>
        <div class="ticket-detail-val">${maskPhone(appt.phone)}</div>
      </div>
      <div>
        <div class="ticket-detail-label">Doctor</div>
        <div class="ticket-detail-val">${escapeHtml(doc ? doc.name : 'Doctor')}</div>
      </div>
      <div>
        <div class="ticket-detail-label">Date &amp; Time</div>
        <div class="ticket-detail-val">${escapeHtml(formatShortDate(appt.date))} &middot; ${escapeHtml(formatTime12(appt.time))}</div>
      </div>
      <div>
        <div class="ticket-detail-label">Visit type</div>
        <div class="ticket-detail-val">${escapeHtml(appt.visitType)}</div>
      </div>
      ${
        appt.reason
          ? `<div>
              <div class="ticket-detail-label">Reason</div>
              <div class="ticket-detail-val">${escapeHtml(appt.reason)}</div>
            </div>`
          : ''
      }
    </div>

    <div class="ticket-actions">
      <button type="button" class="ticket-btn" id="copyTicketCodeBtn">Copy code</button>
      <button type="button" class="ticket-btn" id="downloadIcsBtn">Download .ics</button>
      <button type="button" class="ticket-btn" id="printSlipBtn">Print slip</button>
      <button type="button" class="ticket-btn" id="closeTicketBtn">Close</button>
      <button type="button" class="ticket-btn is-primary" id="bookAnotherBtn">Book another</button>
    </div>
  `;

  // Populate print slip cleanly
  const printEl = document.getElementById('printSlip');
  if (printEl) {
    printEl.innerHTML = `
      <div class="print-slip-box">
        <div class="print-slip-brand">
          ${renderLogoSvg(36)}
          <span>Clinicly</span>
        </div>
        <h1>Appointment Slip</h1>
        <div>${escapeHtml(doc ? doc.name : '')} &middot; ${escapeHtml(doc ? doc.specialty : '')}</div>
        <div class="print-slip-code">${escapeHtml(appt.bookingCode)}</div>
        <div class="print-slip-grid">
          <div><strong>Patient:</strong><br>${escapeHtml(appt.patientName)}</div>
          <div><strong>Phone:</strong><br>${escapeHtml(appt.phone)}</div>
          <div><strong>Date:</strong><br>${escapeHtml(formatHeadlineDate(appt.date))}</div>
          <div><strong>Time:</strong><br>${escapeHtml(formatTime12(appt.time))}</div>
          <div><strong>Visit Type:</strong><br>${escapeHtml(appt.visitType)}</div>
          ${appt.reason ? `<div><strong>Reason:</strong><br>${escapeHtml(appt.reason)}</div>` : ''}
        </div>
      </div>
    `;
  }

  backdrop.hidden = false;
  requestAnimationFrame(() => {
    const btn = document.getElementById('bookAnotherBtn');
    if (btn) btn.focus();
  });
}

function closeTicketModal() {
  state.activeTicketId = null;
  const backdrop = document.getElementById('ticketBackdrop');
  if (backdrop) backdrop.hidden = true;
}

function openPatientDrawer(phoneDigits) {
  state.drawerPhone = phoneDigits;
  const backdrop = document.getElementById('drawerBackdrop');
  const drawer = document.getElementById('patientDrawer');
  if (!backdrop || !drawer) return;

  const history = sortAppointmentsChrono(
    state.appointments.filter((a) => a.phone === phoneDigits)
  ).reverse();

  const latestName = history.length ? history[0].patientName : 'Patient';
  const totalNonCancelled = history.filter((a) => a.status !== 'cancelled').length;

  drawer.innerHTML = `
    <div class="sheet-header">
      <div>
        <h2 class="sheet-title" id="drawerTitle">${escapeHtml(latestName)}</h2>
        <p class="sheet-subtitle tabular">${maskPhone(phoneDigits)} &middot; ${totalNonCancelled} active/past ${totalNonCancelled === 1 ? 'visit' : 'visits'}</p>
      </div>
      <button type="button" class="close-btn" id="closeDrawerBtn" aria-label="Close patient history">${ICONS.close}</button>
    </div>

    <div class="history-list">
      ${
        history.length === 0
          ? '<p class="field-hint">No appointments found for this patient.</p>'
          : history
              .map((a) => {
                const doc = getDoctorById(a.doctorId);
                const canMark = a.status === 'active' && a.date <= getTodayStr();
                return `
                  <div class="history-item">
                    <div class="history-item-top">
                      <strong>${escapeHtml(formatShortDate(a.date))} &middot; ${escapeHtml(formatTime12(a.time))}</strong>
                      <span class="status-text is-${a.status}">${escapeHtml(formatStatusLabel(a.status))}</span>
                    </div>
                    <div class="history-item-meta">
                      ${escapeHtml(doc ? doc.name : 'Doctor')} &middot; ${escapeHtml(a.visitType)} &middot; <span class="booking-code">${escapeHtml(a.bookingCode)}</span>
                      ${a.reason ? `<div style="margin-top:4px;">Reason: ${escapeHtml(a.reason)}</div>` : ''}
                    </div>
                    ${
                      a.status === 'active'
                        ? `<div class="daily-actions" style="justify-content:flex-start;">
                            ${
                              canMark
                                ? `<button type="button" class="pill-btn is-accent" data-complete-appt="${a.id}">Done</button>
                                   <button type="button" class="pill-btn" data-noshow-appt="${a.id}">No-show</button>`
                                : ''
                            }
                            <button type="button" class="pill-btn" data-reschedule-appt="${a.id}">Reschedule</button>
                            <button type="button" class="pill-btn is-danger" data-cancel-appt="${a.id}">Cancel</button>
                          </div>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('')
      }
    </div>
  `;

  backdrop.hidden = false;
  requestAnimationFrame(() => {
    const closeBtn = document.getElementById('closeDrawerBtn');
    if (closeBtn) closeBtn.focus();
  });
}

function closePatientDrawer() {
  state.drawerPhone = null;
  const backdrop = document.getElementById('drawerBackdrop');
  if (backdrop) backdrop.hidden = true;
}

function openModal(config) {
  state.modal = config;
  const backdrop = document.getElementById('modalBackdrop');
  const dialog = document.getElementById('modalDialog');
  if (!backdrop || !dialog) return;

  dialog.innerHTML = config.html;
  backdrop.hidden = false;
  requestAnimationFrame(() => {
    const firstInput = dialog.querySelector('input, select, button');
    if (firstInput) firstInput.focus();
  });
}

function closeModal() {
  state.modal = null;
  const backdrop = document.getElementById('modalBackdrop');
  if (backdrop) backdrop.hidden = true;
}

function openSettingsModal() {
  openModal({
    type: 'settings',
    html: `
      <div class="sheet-header">
        <div>
          <h2 class="sheet-title" id="modalTitle">Clinic settings</h2>
          <p class="sheet-subtitle">Offline backups, imports, and sample data</p>
        </div>
        <button type="button" class="close-btn" data-close-modal aria-label="Close settings">${ICONS.close}</button>
      </div>
      <div class="modal-actions-list">
        <button type="button" class="modal-action-item" id="settingsExportCsv">
          <span>
            <span class="modal-action-title">Export CSV</span>
            <span class="modal-action-desc">Download all appointments as a spreadsheet</span>
          </span>
          <span class="link-btn">Export</span>
        </button>
        <button type="button" class="modal-action-item" id="settingsExportJson">
          <span>
            <span class="modal-action-title">Export JSON backup</span>
            <span class="modal-action-desc">Save doctors, leave dates, and appointments</span>
          </span>
          <span class="link-btn">Backup</span>
        </button>
        <button type="button" class="modal-action-item" id="settingsImportJson">
          <span>
            <span class="modal-action-title">Import JSON</span>
            <span class="modal-action-desc">Validates every record against clinic rules</span>
          </span>
          <span class="link-btn">Choose file</span>
        </button>
        <button type="button" class="modal-action-item" id="settingsLoadSample">
          <span>
            <span class="modal-action-title">Load sample data</span>
            <span class="modal-action-desc">Adds realistic sample bookings across upcoming slots</span>
          </span>
          <span class="link-btn">Load</span>
        </button>
        <button type="button" class="modal-action-item" id="settingsShowWelcome">
          <span>
            <span class="modal-action-title">Welcome</span>
            <span class="modal-action-desc">Go back to the Clinicly welcome page</span>
          </span>
          <span class="link-btn">Open</span>
        </button>
        <button type="button" class="modal-action-item" id="settingsResetAll">
          <span>
            <span class="modal-action-title" style="color:var(--coral);">Reset all data</span>
            <span class="modal-action-desc">Clears all bookings and restores the 4 default doctors</span>
          </span>
          <span class="link-btn" style="color:var(--coral);">Reset</span>
        </button>
      </div>
    `,
  });
}

/* Welcome Page (#/welcome) */
function getWelcomeStatsText() {
  const today = getTodayStr();
  const todayCount = getTodayActiveCount();
  const upcomingCount = getUpcomingActiveCount();
  const apptWord = todayCount === 1 ? 'appointment' : 'appointments';
  return `Today: ${formatHeadlineDate(today)}, ${todayCount} ${apptWord}, ${upcomingCount} upcoming`;
}

function renderWelcomeView(updateStatsOnly) {
  const container = document.getElementById('viewWelcome');
  if (!container) return;

  if (updateStatsOnly && container.querySelector('#welcomeStatsLine')) {
    container.querySelector('#welcomeStatsLine').textContent = getWelcomeStatsText();
    return;
  }

  container.classList.remove('is-leaving');
  container.innerHTML = `
    <div class="welcome-inner">
      <div class="welcome-glow" aria-hidden="true"></div>

      <div class="welcome-brand">
        ${renderLogoSvg(36)}
        <span>Clinicly</span>
      </div>

      <h1 class="welcome-headline" id="welcomeHeadline">Appointments, sorted.</h1>
      <p class="welcome-sub">Book, move and cancel visits for every doctor in one calm place.</p>

      <div class="welcome-cta-stack">
        <button type="button" class="welcome-cta" id="welcomeStartBtn">Get started</button>
        <a href="#/book" class="welcome-skip" id="welcomeSkipLink">Skip to app</a>
      </div>

      <div class="welcome-features">
        <div class="welcome-feature-card" style="--w-delay:140ms">
          <span class="welcome-feature-icon">${ICONS.clock}</span>
          <span class="welcome-feature-text">30 minute slots, 9 to 5</span>
        </div>
        <div class="welcome-feature-card" style="--w-delay:210ms">
          <span class="welcome-feature-icon">${ICONS.shield}</span>
          <span class="welcome-feature-text">No double bookings</span>
        </div>
        <div class="welcome-feature-card" style="--w-delay:280ms">
          <span class="welcome-feature-icon">${ICONS.offline}</span>
          <span class="welcome-feature-text">Works offline</span>
        </div>
      </div>

      <p class="welcome-stats-line" id="welcomeStatsLine">${escapeHtml(getWelcomeStatsText())}</p>
    </div>
  `;
}

function openConfirmDialog({ title, message, confirmLabel, isDanger, onConfirm }) {
  openModal({
    type: 'confirm',
    onConfirm,
    html: `
      <div class="sheet-header">
        <div>
          <h2 class="sheet-title" id="modalTitle">${escapeHtml(title)}</h2>
        </div>
        <button type="button" class="close-btn" data-close-modal aria-label="Close dialog">${ICONS.close}</button>
      </div>
      <p style="margin:0 0 8px;color:var(--text-secondary);font-size:15px;">${escapeHtml(message)}</p>
      <div class="modal-footer">
        <button type="button" class="btn-secondary" data-close-modal>Go back</button>
        <button type="button" class="${isDanger ? 'btn-danger' : 'btn-primary'}" id="confirmModalActionBtn">${escapeHtml(confirmLabel)}</button>
      </div>
    `,
  });
}

function openImportReportModal(importedCount, skipped) {
  const skippedHtml = skipped.length
    ? `<div style="margin-top:14px;max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
        ${skipped
          .map(
            (item) => `
          <div style="padding:10px 12px;border-radius:10px;background:var(--coral-tint);font-size:13px;">
            <strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.reason)}
          </div>
        `
          )
          .join('')}
      </div>`
    : '<p style="margin:8px 0 0;color:var(--accent);font-size:14px;font-weight:600;">All records passed validation cleanly.</p>';

  openModal({
    type: 'importReport',
    html: `
      <div class="sheet-header">
        <div>
          <h2 class="sheet-title" id="modalTitle">Import summary</h2>
          <p class="sheet-subtitle">${importedCount} imported &middot; ${skipped.length} skipped</p>
        </div>
        <button type="button" class="close-btn" data-close-modal aria-label="Close summary">${ICONS.close}</button>
      </div>
      ${skippedHtml}
      <div class="modal-footer">
        <button type="button" class="btn-primary" data-close-modal>Done</button>
      </div>
    `,
  });
}

function openDoctorFormModal(doctorId) {
  const existing = doctorId ? getDoctorById(doctorId) : null;
  const selectedColor = existing ? existing.color : DOCTOR_COLORS[state.doctors.length % DOCTOR_COLORS.length];
  openModal({
    type: 'doctorForm',
    doctorId: existing ? existing.id : null,
    selectedColor,
    html: `
      <div class="sheet-header">
        <div>
          <h2 class="sheet-title" id="modalTitle">${existing ? 'Edit doctor' : 'Add doctor'}</h2>
        </div>
        <button type="button" class="close-btn" data-close-modal aria-label="Close form">${ICONS.close}</button>
      </div>
      <form id="doctorModalForm" class="form-stack" novalidate>
        <div class="field-group">
          <label class="field-label" for="docNameInput">Doctor name</label>
          <input id="docNameInput" class="input" type="text" maxlength="50" value="${escapeHtml(existing ? existing.name : '')}" placeholder="e.g. Dr. Vikram Patel" required />
        </div>
        <div class="field-group">
          <label class="field-label" for="docSpecInput">Specialty</label>
          <input id="docSpecInput" class="input" type="text" maxlength="40" value="${escapeHtml(existing ? existing.specialty : '')}" placeholder="e.g. Neurologist" required />
        </div>
        <div class="field-group">
          <span class="field-label">Calendar colour</span>
          <div class="swatch-row">
            ${DOCTOR_COLORS.map(
              (c) => `
              <button type="button" class="color-swatch${c === selectedColor ? ' is-selected' : ''}" style="background:${c}" data-pick-doc-color="${c}" aria-label="Select colour ${c}"></button>
            `
            ).join('')}
          </div>
        </div>
        <div class="form-global-error" id="doctorFormError" hidden></div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" data-close-modal>Cancel</button>
          <button type="submit" class="btn-primary">${existing ? 'Save changes' : 'Add doctor'}</button>
        </div>
      </form>
    `,
  });
}

function openLeaveModal(doctorId) {
  const doc = getDoctorById(doctorId);
  if (!doc) return;
  openModal({
    type: 'leaveForm',
    doctorId: doc.id,
    html: `
      <div class="sheet-header">
        <div>
          <h2 class="sheet-title" id="modalTitle">Schedule leave</h2>
          <p class="sheet-subtitle">${escapeHtml(doc.name)}</p>
        </div>
        <button type="button" class="close-btn" data-close-modal aria-label="Close leave modal">${ICONS.close}</button>
      </div>
      <form id="leaveModalForm" class="form-stack" novalidate>
        <div class="field-group">
          <label class="field-label" for="leaveDateInput">Leave date</label>
          <input id="leaveDateInput" class="input" type="date" min="${getTodayStr()}" value="${state.selectedDate}" required />
        </div>
        <div class="form-global-error" id="leaveFormError" hidden></div>
        <div class="modal-footer">
          <button type="button" class="btn-secondary" data-close-modal>Cancel</button>
          <button type="submit" class="btn-primary">Mark on leave</button>
        </div>
      </form>
    `,
  });
}

function openShortcutsModal() {
  openModal({
    type: 'shortcuts',
    html: `
      <div class="sheet-header">
        <div>
          <h2 class="sheet-title" id="modalTitle">Keyboard shortcuts</h2>
        </div>
        <button type="button" class="close-btn" data-close-modal aria-label="Close shortcuts">${ICONS.close}</button>
      </div>
      <div class="shortcut-list">
        <div class="shortcut-row"><span>New booking</span><kbd>N</kbd></div>
        <div class="shortcut-row"><span>Search appointments</span><kbd>/</kbd></div>
        <div class="shortcut-row"><span>Previous day</span><kbd>&larr;</kbd></div>
        <div class="shortcut-row"><span>Next day</span><kbd>&rarr;</kbd></div>
        <div class="shortcut-row"><span>Close sheet or panel</span><kbd>Esc</kbd></div>
        <div class="shortcut-row"><span>Show shortcuts</span><kbd>?</kbd></div>
      </div>
    `,
  });
}

function renderAll(options) {
  const opts = options || {};
  renderClock();
  renderReminderBanner();
  renderNavTabs();

  if (state.activeTab === 'welcome') {
    renderWelcomeView(Boolean(opts.fromTicker));
  } else if (state.activeTab === 'book') {
    renderBookView();
  } else if (state.activeTab === 'board') {
    renderBoardView(Boolean(opts.fromTicker));
  } else if (state.activeTab === 'appointments') {
    renderAppointmentsView(Boolean(opts.fromTicker));
  } else if (state.activeTab === 'doctors') {
    renderDoctorsView();
  }

  if (state.drawerPhone && !document.getElementById('drawerBackdrop').hidden) {
    openPatientDrawer(state.drawerPhone);
  }
}

/* --------------------------------------------------------------------------
   11. EVENTS
   -------------------------------------------------------------------------- */
function bindEvents() {
  // Top bar & primary navigation
  document.getElementById('primaryNav').addEventListener('click', function (e) {
    const btn = e.target.closest('.nav-tab[data-tab]');
    if (!btn) return;
    navigateTo(btn.dataset.tab);
  });

  document.getElementById('brandLink').addEventListener('click', function (e) {
    e.preventDefault();
    navigateTo('book');
  });

  window.addEventListener('hashchange', function () {
    const nextTab = parseRouteHash(window.location.hash);
    isLeavingWelcome = false;
    const welcomeEl = document.getElementById('viewWelcome');
    if (welcomeEl) welcomeEl.classList.remove('is-leaving');
    if (nextTab !== state.activeTab) {
      state.sheet = null;
      state.activeTicketId = null;
      state.modal = null;
      state.drawerPhone = null;
      ['bookingSheetBackdrop', 'ticketBackdrop', 'modalBackdrop', 'drawerBackdrop'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
      });
      state.activeTab = nextTab;
      renderAll();
    }
  });

  document.getElementById('themeToggleBtn').addEventListener('click', toggleTheme);
  document.getElementById('shortcutsBtn').addEventListener('click', openShortcutsModal);
  document.getElementById('settingsBtn').addEventListener('click', openSettingsModal);

  window.addEventListener('resize', updateNavIndicator);

  // System dark mode live sync when preference is 'system'
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', function () {
        if (state.themePreference === 'system') applyTheme();
      });
    }
  }

  // Delegated clicks across main workspace
  document.getElementById('mainContent').addEventListener('click', function (e) {
    // Tooltip toggle for touch/click
    const tipBtn = e.target.closest('[data-tooltip-toggle]');
    if (tipBtn) {
      const wrap = tipBtn.closest('.info-tip-wrap');
      const wasOpen = wrap.classList.contains('is-open');
      document.querySelectorAll('.info-tip-wrap.is-open').forEach((w) => w.classList.remove('is-open'));
      if (!wasOpen) wrap.classList.add('is-open');
      return;
    }

    // Select doctor pill
    const docBtn = e.target.closest('[data-select-doctor]');
    if (docBtn) {
      state.selectedDoctorId = docBtn.dataset.selectDoctor;
      state.selectedTime = null;
      saveStateToStorage();
      renderAll();
      return;
    }

    // Select date tile
    const dateTile = e.target.closest('[data-select-date]');
    if (dateTile && !dateTile.disabled) {
      state.selectedDate = dateTile.dataset.selectDate;
      state.selectedTime = null;
      saveStateToStorage();
      renderAll();
      return;
    }

    // Prev / Next day buttons on Book
    if (e.target.closest('#prevDayBtn')) {
      const prev = addDays(state.selectedDate, -1);
      if (prev >= getTodayStr()) {
        state.selectedDate = prev;
        if (state.selectedDate < state.dateStripStart) state.dateStripStart = state.selectedDate;
        state.selectedTime = null;
        saveStateToStorage();
        renderAll();
      }
      return;
    }

    if (e.target.closest('#nextDayBtn')) {
      state.selectedDate = addDays(state.selectedDate, 1);
      const stripEnd = addDays(state.dateStripStart, 13);
      if (state.selectedDate > stripEnd) state.dateStripStart = addDays(state.dateStripStart, 1);
      state.selectedTime = null;
      saveStateToStorage();
      renderAll();
      return;
    }

    // Slot capsule click
    const slotBtn = e.target.closest('[data-slot-time]');
    if (slotBtn && !slotBtn.disabled) {
      const status = slotBtn.dataset.slotStatus;
      const time = slotBtn.dataset.slotTime;
      if (status === 'Booked' && slotBtn.dataset.slotPhone) {
        openPatientDrawer(slotBtn.dataset.slotPhone);
      } else if (status === 'Open') {
        state.selectedTime = time;
        renderBookView();
        openBookingSheet({
          mode: 'book',
          doctorId: state.selectedDoctorId,
          date: state.selectedDate,
          time,
        });
      }
      return;
    }

    // Quick book first open slot
    if (e.target.closest('#quickBookFirstOpenBtn')) {
      const found = findNextAvailableSlot({
        doctorId: state.selectedDoctorId,
        startDate: state.selectedDate,
      });
      if (found && found.date === state.selectedDate) {
        state.selectedTime = found.time;
        renderBookView();
        openBookingSheet({
          mode: 'book',
          doctorId: found.doctor.id,
          date: found.date,
          time: found.time,
        });
      }
      return;
    }

    // Find next available button (Book screen)
    if (e.target.closest('#findNextAvailBtn')) {
      const scopeSel = document.getElementById('findAvailScopeSelect');
      const scopeVal = scopeSel ? scopeSel.value : 'doctor';
      const query = scopeVal.startsWith('spec:')
        ? { specialty: scopeVal.slice(5) }
        : { doctorId: state.selectedDoctorId };
      const found = findNextAvailableSlot(query);
      if (!found) {
        showToast('No available slots found in the next 30 days.', { isError: true });
        return;
      }
      state.selectedDoctorId = found.doctor.id;
      state.selectedDate = found.date;
      state.selectedTime = found.time;
      if (found.date < state.dateStripStart || found.date > addDays(state.dateStripStart, 13)) {
        state.dateStripStart = found.date;
      }
      saveStateToStorage();
      renderAll();
      showToast(
        `Found ${found.doctor.name} on ${formatShortDate(found.date)} at ${formatTime12(found.time)}.`
      );
      return;
    }

    // Clinic board navigation
    if (e.target.closest('#boardPrevDayBtn')) {
      const prev = addDays(state.selectedDate, -1);
      if (prev >= getTodayStr()) {
        state.selectedDate = prev;
        state.selectedTime = null;
        saveStateToStorage();
        renderAll();
      }
      return;
    }
    if (e.target.closest('#boardTodayBtn')) {
      state.selectedDate = getTodayStr();
      state.dateStripStart = getTodayStr();
      state.selectedTime = null;
      saveStateToStorage();
      renderAll();
      return;
    }
    if (e.target.closest('#boardNextDayBtn')) {
      state.selectedDate = addDays(state.selectedDate, 1);
      state.selectedTime = null;
      saveStateToStorage();
      renderAll();
      return;
    }

    // Clinic board pick empty cell
    const boardPick = e.target.closest('[data-board-pick-doc]');
    if (boardPick) {
      state.selectedDoctorId = boardPick.dataset.boardPickDoc;
      state.selectedTime = boardPick.dataset.boardPickTime;
      saveStateToStorage();
      renderBoardView(false);
      const nameInput = document.getElementById('boardPatientName');
      if (nameInput) nameInput.focus();
      return;
    }

    // Clinic board visit type segmented buttons
    const boardVisit = e.target.closest('[data-board-visit]');
    if (boardVisit) {
      state.boardForm.visitType = boardVisit.dataset.boardVisit;
      boardVisit
        .closest('.visit-segmented')
        .querySelectorAll('.visit-seg-btn')
        .forEach((b) => b.classList.toggle('is-active', b === boardVisit));
      updateBoardPanelValidationUI();
      return;
    }

    // Use returning patient name on board
    const useRetBoard = e.target.closest('[data-use-returning-board]');
    if (useRetBoard) {
      state.boardForm.patientName = useRetBoard.dataset.useReturningBoard;
      const nameEl = document.getElementById('boardPatientName');
      if (nameEl) nameEl.value = state.boardForm.patientName;
      updateBoardPanelValidationUI();
      return;
    }

    // Use next available slot link on board
    const useSlotLink = e.target.closest('[data-use-board-slot]');
    if (useSlotLink) {
      const [docId, date, time] = useSlotLink.dataset.useBoardSlot.split('|');
      state.selectedDoctorId = docId;
      state.selectedDate = date;
      state.selectedTime = time;
      saveStateToStorage();
      renderBoardView(false);
      return;
    }

    // Appointments sub-tabs
    const apptTabBtn = e.target.closest('[data-appts-tab]');
    if (apptTabBtn) {
      state.apptsTab = apptTabBtn.dataset.apptsTab;
      renderAppointmentsView(false);
      return;
    }

    if (e.target.closest('[data-go-book]')) {
      navigateTo('book');
      return;
    }

    // Doctors tab buttons
    if (e.target.closest('#openAddDoctorBtn')) {
      openDoctorFormModal(null);
      return;
    }
    const editDocBtn = e.target.closest('[data-edit-doctor]');
    if (editDocBtn) {
      openDoctorFormModal(editDocBtn.dataset.editDoctor);
      return;
    }
    const leaveDocBtn = e.target.closest('[data-manage-leave]');
    if (leaveDocBtn) {
      openLeaveModal(leaveDocBtn.dataset.manageLeave);
      return;
    }
    const removeLeaveBtn = e.target.closest('[data-remove-leave]');
    if (removeLeaveBtn) {
      const [docId, dateStr] = removeLeaveBtn.dataset.removeLeave.split('|');
      removeDoctorLeaveDate(docId, dateStr);
      renderAll();
      showToast(`Removed leave on ${formatShortDate(dateStr)}.`);
      return;
    }
    const delDocBtn = e.target.closest('[data-delete-doctor]');
    if (delDocBtn && !delDocBtn.disabled) {
      const doc = getDoctorById(delDocBtn.dataset.deleteDoctor);
      if (!doc) return;
      openConfirmDialog({
        title: `Delete ${doc.name}?`,
        message: 'Past appointment records for this doctor will remain in history.',
        confirmLabel: 'Delete doctor',
        isDanger: true,
        onConfirm: function () {
          const res = deleteDoctor(doc.id);
          if (!res.ok) {
            showToast(res.error, { isError: true });
          } else {
            renderAll();
            showToast(`Removed ${doc.name}.`);
          }
        },
      });
      return;
    }

    // Shared appointment actions (Book, Appointments, Reminder, Drawer)
    handleAppointmentActionClick(e);
  });

  // Main content input/change events
  document.getElementById('mainContent').addEventListener('input', function (e) {
    if (e.target.id === 'apptSearchInput') {
      state.apptsSearch = e.target.value;
      renderAppointmentsView(true);
      return;
    }
    if (e.target.id === 'boardPatientName') {
      state.boardForm.patientName = e.target.value;
      state.boardForm.touched = true;
      updateBoardPanelValidationUI();
      return;
    }
    if (e.target.id === 'boardPatientPhone') {
      const formatted = formatPhoneInputValue(e.target.value);
      if (formatted !== e.target.value) e.target.value = formatted;
      state.boardForm.phone = e.target.value;
      state.boardForm.touched = true;
      updateBoardPanelValidationUI();
      return;
    }
    if (e.target.id === 'boardReason') {
      state.boardForm.reason = e.target.value;
      const counter = document.getElementById('boardReasonCounter');
      if (counter) counter.textContent = `${e.target.value.length}/${REASON_MAX_LENGTH}`;
      updateBoardPanelValidationUI();
    }
  });

  document.getElementById('mainContent').addEventListener('change', function (e) {
    if (e.target.id === 'jumpDateInput' && e.target.value) {
      const picked = e.target.value;
      if (isPastDate(picked)) {
        showToast('Cannot jump to a past date.', { isError: true });
        e.target.value = state.selectedDate;
        return;
      }
      state.selectedDate = picked;
      state.dateStripStart = picked;
      state.selectedTime = null;
      saveStateToStorage();
      renderAll();
      return;
    }
    if (e.target.id === 'apptDoctorFilter') {
      state.apptsDoctorFilter = e.target.value;
      renderAppointmentsView(false);
    }
  });

  // Board side form submit
  document.getElementById('mainContent').addEventListener('submit', function (e) {
    if (e.target.id === 'boardQuickForm') {
      e.preventDefault();
      state.boardForm.touched = true;
      const res = bookAppointment({
        patientName: state.boardForm.patientName,
        phone: state.boardForm.phone,
        doctorId: state.selectedDoctorId,
        date: state.selectedDate,
        time: state.selectedTime || '',
        visitType: state.boardForm.visitType,
        reason: state.boardForm.reason,
      });
      if (!res.ok) {
        updateBoardPanelValidationUI();
        showToast(res.error, { isError: true });
        return;
      }
      state.boardForm = {
        patientName: '',
        phone: '',
        visitType: 'First visit',
        reason: '',
        touched: false,
      };
      state.selectedTime = null;
      renderAll();
      openTicketModal(res.appointment.id);
    }
  });

  // Booking / Reschedule Sheet Events
  const sheetBackdrop = document.getElementById('bookingSheetBackdrop');
  sheetBackdrop.addEventListener('click', function (e) {
    if (e.target === sheetBackdrop || e.target.closest('#closeSheetBtn')) {
      closeBookingSheet();
      return;
    }
    const visitBtn = e.target.closest('[data-sheet-visit]');
    if (visitBtn && state.sheet) {
      state.sheet.visitType = visitBtn.dataset.sheetVisit;
      visitBtn
        .closest('.visit-segmented')
        .querySelectorAll('.visit-seg-btn')
        .forEach((b) => b.classList.toggle('is-active', b === visitBtn));
      updateSheetValidationUI();
      return;
    }
    const useRetBtn = e.target.closest('[data-use-returning-sheet]');
    if (useRetBtn && state.sheet) {
      state.sheet.patientName = useRetBtn.dataset.useReturningSheet;
      const nameInput = document.getElementById('sheetPatientName');
      if (nameInput) nameInput.value = state.sheet.patientName;
      updateSheetValidationUI();
    }
  });

  sheetBackdrop.addEventListener('input', function (e) {
    if (!state.sheet) return;
    state.sheet.submitError = '';
    if (e.target.id === 'sheetPatientName') {
      state.sheet.patientName = e.target.value;
      state.sheet.touched = true;
      updateSheetValidationUI();
    } else if (e.target.id === 'sheetPatientPhone') {
      const formatted = formatPhoneInputValue(e.target.value);
      if (formatted !== e.target.value) e.target.value = formatted;
      state.sheet.phone = e.target.value;
      state.sheet.touched = true;
      updateSheetValidationUI();
    } else if (e.target.id === 'sheetReason') {
      state.sheet.reason = e.target.value;
      const counter = document.getElementById('sheetReasonCounter');
      if (counter) counter.textContent = `${e.target.value.length}/${REASON_MAX_LENGTH}`;
      updateSheetValidationUI();
    }
  });

  sheetBackdrop.addEventListener('change', function (e) {
    if (!state.sheet) return;
    state.sheet.submitError = '';
    if (e.target.id === 'sheetDoctorSelect') {
      state.sheet.doctorId = e.target.value;
      renderBookingSheet();
    } else if (e.target.id === 'sheetDateInput') {
      state.sheet.date = e.target.value;
      renderBookingSheet();
    } else if (e.target.id === 'sheetTimeSelect') {
      state.sheet.time = e.target.value;
      updateSheetValidationUI();
    }
  });

  sheetBackdrop.addEventListener('submit', function (e) {
    if (e.target.id !== 'sheetForm' || !state.sheet) return;
    e.preventDefault();
    state.sheet.touched = true;
    const s = state.sheet;

    if (s.mode === 'reschedule') {
      const res = rescheduleAppointment(s.apptId, {
        doctorId: s.doctorId,
        date: s.date,
        time: s.time,
        visitType: s.visitType,
        reason: s.reason,
      });
      if (!res.ok) {
        s.submitError = res.error;
        updateSheetValidationUI();
        showToast(res.error, { isError: true });
        return;
      }
      closeBookingSheet();
      state.selectedDoctorId = res.appointment.doctorId;
      state.selectedDate = res.appointment.date;
      state.selectedTime = null;
      renderAll();
      showToast(
        `Rescheduled ${res.appointment.patientName} to ${formatShortDate(res.appointment.date)} at ${formatTime12(res.appointment.time)}.`
      );
      return;
    }

    const res = bookAppointment({
      patientName: s.patientName,
      phone: s.phone,
      doctorId: s.doctorId,
      date: s.date,
      time: s.time,
      visitType: s.visitType,
      reason: s.reason,
    });
    if (!res.ok) {
      s.submitError = res.error;
      updateSheetValidationUI();
      showToast(res.error, { isError: true });
      return;
    }
    closeBookingSheet();
    state.selectedTime = null;
    renderAll();
    openTicketModal(res.appointment.id);
  });

  // Ticket Modal Events
  const ticketBackdrop = document.getElementById('ticketBackdrop');
  ticketBackdrop.addEventListener('click', function (e) {
    if (e.target === ticketBackdrop || e.target.closest('#closeTicketBtn')) {
      closeTicketModal();
      return;
    }
    if (e.target.closest('#bookAnotherBtn')) {
      closeTicketModal();
      return;
    }
    const appt = state.appointments.find((a) => a.id === state.activeTicketId);
    if (!appt) return;
    if (e.target.closest('#copyTicketCodeBtn')) {
      copyTextSafe(appt.bookingCode);
      return;
    }
    if (e.target.closest('#downloadIcsBtn')) {
      downloadIcsFile(appt);
      return;
    }
    if (e.target.closest('#printSlipBtn')) {
      window.print();
    }
  });

  // Patient History Drawer Events
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  drawerBackdrop.addEventListener('click', function (e) {
    if (e.target === drawerBackdrop || e.target.closest('#closeDrawerBtn')) {
      closePatientDrawer();
      return;
    }
    handleAppointmentActionClick(e);
  });

  // Generic Modal Events
  const modalBackdrop = document.getElementById('modalBackdrop');
  modalBackdrop.addEventListener('click', function (e) {
    if (e.target === modalBackdrop || e.target.closest('[data-close-modal]')) {
      closeModal();
      return;
    }
    if (e.target.closest('#confirmModalActionBtn') && state.modal && state.modal.onConfirm) {
      const cb = state.modal.onConfirm;
      closeModal();
      cb();
      return;
    }
    if (e.target.closest('#settingsExportCsv')) {
      closeModal();
      exportCsvBackup();
      return;
    }
    if (e.target.closest('#settingsExportJson')) {
      closeModal();
      exportJsonBackup();
      return;
    }
    if (e.target.closest('#settingsImportJson')) {
      closeModal();
      document.getElementById('importJsonInput').click();
      return;
    }
    if (e.target.closest('#settingsLoadSample')) {
      openConfirmDialog({
        title: 'Load sample appointments?',
        message: 'This adds sample bookings to upcoming open slots using clinic validation rules.',
        confirmLabel: 'Load sample data',
        isDanger: false,
        onConfirm: loadSampleData,
      });
      return;
    }
    if (e.target.closest('#settingsShowWelcome')) {
      closeModal();
      navigateTo('welcome');
      return;
    }
    if (e.target.closest('#settingsResetAll')) {
      openConfirmDialog({
        title: 'Reset all clinic data?',
        message: 'This removes every appointment and restores the 4 default doctors. This cannot be undone.',
        confirmLabel: 'Reset everything',
        isDanger: true,
        onConfirm: resetAllData,
      });
      return;
    }
    const colorSwatch = e.target.closest('[data-pick-doc-color]');
    if (colorSwatch && state.modal) {
      state.modal.selectedColor = colorSwatch.dataset.pickDocColor;
      modalBackdrop.querySelectorAll('.color-swatch').forEach((s) => {
        s.classList.toggle('is-selected', s === colorSwatch);
      });
    }
  });

  // Welcome page actions ("Get started" button and "Skip to app" link)
  const viewWelcome = document.getElementById('viewWelcome');
  if (viewWelcome) {
    viewWelcome.addEventListener('click', function (e) {
      if (e.target.closest('#welcomeStartBtn')) {
        leaveWelcomeToBook();
        return;
      }
      if (e.target.closest('#welcomeSkipLink')) {
        e.preventDefault();
        leaveWelcomeToBook();
      }
    });
  }

  modalBackdrop.addEventListener('submit', function (e) {
    if (e.target.id === 'doctorModalForm' && state.modal) {
      e.preventDefault();
      const name = document.getElementById('docNameInput').value;
      const specialty = document.getElementById('docSpecInput').value;
      const color = state.modal.selectedColor;
      const res = state.modal.doctorId
        ? editDoctor(state.modal.doctorId, { name, specialty, color })
        : addDoctor({ name, specialty, color });
      if (!res.ok) {
        const err = document.getElementById('doctorFormError');
        err.hidden = false;
        err.textContent = res.error;
        return;
      }
      const wasEdit = Boolean(state.modal.doctorId);
      closeModal();
      renderAll();
      showToast(wasEdit ? `Updated ${res.doctor.name}.` : `Added ${res.doctor.name}.`);
      return;
    }

    if (e.target.id === 'leaveModalForm' && state.modal) {
      e.preventDefault();
      const dateStr = document.getElementById('leaveDateInput').value;
      const res = addDoctorLeaveDate(state.modal.doctorId, dateStr);
      if (!res.ok) {
        const err = document.getElementById('leaveFormError');
        err.hidden = false;
        err.textContent = res.error;
        return;
      }
      closeModal();
      renderAll();
      showToast(`Marked doctor on leave for ${formatShortDate(dateStr)}.`);
    }
  });

  // Offline JSON FileReader Import
  document.getElementById('importJsonInput').addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      importJsonBackupText(String(reader.result || ''));
    };
    reader.readAsText(file);
  });

  // Close open tooltips on outside click
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.info-tip-wrap')) {
      document.querySelectorAll('.info-tip-wrap.is-open').forEach((w) => w.classList.remove('is-open'));
    }
  });

  // Extra P: Global Keyboard Shortcuts (N, /, ArrowLeft, ArrowRight, Esc, ?, Enter on Welcome)
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (state.sheet) closeBookingSheet();
      else if (state.activeTicketId) closeTicketModal();
      else if (state.modal) closeModal();
      else if (state.drawerPhone) closePatientDrawer();
      return;
    }

    const tag = document.activeElement ? document.activeElement.tagName : '';
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (isTyping || state.sheet || state.modal || state.activeTicketId || state.drawerPhone) return;

    if (state.activeTab === 'welcome') {
      if (e.key === 'Enter') {
        e.preventDefault();
        leaveWelcomeToBook();
      }
      return;
    }

    if (e.key === '?') {
      e.preventDefault();
      openShortcutsModal();
    } else if (e.key === 'n' || e.key === 'N') {
      e.preventDefault();
      const found = findNextAvailableSlot({
        doctorId: state.selectedDoctorId,
        startDate: state.selectedDate,
      });
      if (!found) {
        showToast('No available slots found in the next 30 days.', { isError: true });
        return;
      }
      if (state.activeTab === 'board') {
        state.selectedDoctorId = found.doctor.id;
        state.selectedDate = found.date;
        state.selectedTime = found.time;
        renderBoardView(false);
        const nameEl = document.getElementById('boardPatientName');
        if (nameEl) nameEl.focus();
      } else {
        openBookingSheet({
          mode: 'book',
          doctorId: found.doctor.id,
          date: found.date,
          time: found.time,
        });
      }
    } else if (e.key === '/') {
      e.preventDefault();
      navigateTo('appointments');
      requestAnimationFrame(() => {
        const search = document.getElementById('apptSearchInput');
        if (search) search.focus();
      });
    } else if (e.key === 'ArrowLeft') {
      const prev = addDays(state.selectedDate, -1);
      if (prev >= getTodayStr()) {
        state.selectedDate = prev;
        if (state.selectedDate < state.dateStripStart) state.dateStripStart = state.selectedDate;
        state.selectedTime = null;
        saveStateToStorage();
        renderAll();
      }
    } else if (e.key === 'ArrowRight') {
      state.selectedDate = addDays(state.selectedDate, 1);
      const stripEnd = addDays(state.dateStripStart, 13);
      if (state.selectedDate > stripEnd) state.dateStripStart = addDays(state.dateStripStart, 1);
      state.selectedTime = null;
      saveStateToStorage();
      renderAll();
    }
  });
}

function handleAppointmentActionClick(e) {
  const patientTrigger = e.target.closest('[data-open-patient]');
  if (patientTrigger) {
    openPatientDrawer(patientTrigger.dataset.openPatient);
    return;
  }

  const completeBtn = e.target.closest('[data-complete-appt]');
  if (completeBtn) {
    updateAppointmentStatus(completeBtn.dataset.completeAppt, 'completed');
    return;
  }

  const noshowBtn = e.target.closest('[data-noshow-appt]');
  if (noshowBtn) {
    updateAppointmentStatus(noshowBtn.dataset.noshowAppt, 'no-show');
    return;
  }

  const reschedBtn = e.target.closest('[data-reschedule-appt]');
  if (reschedBtn) {
    openBookingSheet({ mode: 'reschedule', apptId: reschedBtn.dataset.rescheduleAppt });
    return;
  }

  // Rule 7: Cancel asks for confirmation first, then frees slot straight away
  const cancelBtn = e.target.closest('[data-cancel-appt]');
  if (cancelBtn) {
    const appt = state.appointments.find((a) => a.id === cancelBtn.dataset.cancelAppt);
    if (!appt) return;
    const doc = getDoctorById(appt.doctorId);
    openConfirmDialog({
      title: 'Cancel appointment?',
      message: `Cancel ${appt.patientName}'s appointment with ${doc ? doc.name : 'doctor'} on ${formatShortDate(appt.date)} at ${formatTime12(appt.time)}? The slot will open immediately.`,
      confirmLabel: 'Cancel appointment',
      isDanger: true,
      onConfirm: function () {
        cancelAppointment(appt.id);
      },
    });
  }
}

function copyTextSafe(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text).then(
      () => showToast(`Copied ${text}.`),
      () => fallbackCopy(text)
    );
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(`Copied ${text}.`);
  } catch (_err) {
    showToast(`Booking code: ${text}`);
  }
  document.body.removeChild(ta);
}

/* --------------------------------------------------------------------------
   12. INIT & 30-SECOND LIVE REFRESH
   -------------------------------------------------------------------------- */
function startLiveTicker() {
  state.lastKnownMinuteKey = `${getTodayStr()}|${getCurrentMinutes()}`;

  const handleMinuteRefresh = () => {
    state.lastKnownMinuteKey = `${getTodayStr()}|${getCurrentMinutes()}`;
    if (state.selectedDate < getTodayStr()) {
      state.selectedDate = getTodayStr();
      state.dateStripStart = getTodayStr();
      state.selectedTime = null;
    } else if (state.selectedTime && isSlotPast(state.selectedDate, state.selectedTime)) {
      state.selectedTime = null;
    }
    renderAll({ fromTicker: true });
    if (state.sheet) updateSheetValidationUI();
  };

  // Re-render every 30 seconds so a slot turns Past the moment its time arrives
  setInterval(handleMinuteRefresh, 30000);

  // Also check every 2 seconds if the minute rolled over (keeps clock & Past instant)
  setInterval(function () {
    const key = `${getTodayStr()}|${getCurrentMinutes()}`;
    if (key !== state.lastKnownMinuteKey) {
      handleMinuteRefresh();
    }
  }, 2000);
}

function init() {
  const { corrupted } = loadStateFromStorage();
  state.activeTab = parseRouteHash(window.location.hash);
  applyTheme();
  bindEvents();
  renderAll();
  startLiveTicker();

  if (corrupted) {
    showToast('Saved clinic data was corrupted. Restored default state.', { isError: true });
  }
}

document.addEventListener('DOMContentLoaded', init);
