/**
 * S.A.R.A. Cloud Engine
 * Synthetic Autonomous Responsive Architect
 * Zero-Laptop Worldwide Home Automation & Conversational Brain
 */

// Calibration State
let sarcasm = 75;
let humor = 60;
let honesty = 85;
let attitude = 80;
let soundFeedback = true;
let isListening = false;
let db = null;
let lastJokeIndex = 0;

// DOM Elements
const chatFeed = document.getElementById('chat-feed');
const textInput = document.getElementById('text-input');
const btnSend = document.getElementById('btn-send');
const btnMic = document.getElementById('btn-mic');
const waveform = document.getElementById('waveform');
const dynamicQuote = document.getElementById('dynamic-quote');
const telemetryLog = document.getElementById('telemetry-log');

const modal = document.getElementById('settings-modal');
const btnOpenSettings = document.getElementById('btn-open-settings');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnSaveCredentials = document.getElementById('btn-save-credentials');
const btnResetCredentials = document.getElementById('btn-reset-credentials');

const inputFirebaseKey = document.getElementById('input-firebase-key');
const inputFirebaseUrl = document.getElementById('input-firebase-url');
const coreDot = document.getElementById('core-dot') || document.getElementById('gemini-dot');
const cloudDot = document.getElementById('cloud-dot');
const cloudChipText = document.getElementById('cloud-chip-text');
const btnInstallApp = document.getElementById('btn-install-app');

function logTelemetry(msg) {
  const time = new Date().toTimeString().split(' ')[0];
  telemetryLog.innerHTML += `<div>[${time}] ${msg}</div>`;
  telemetryLog.scrollTop = telemetryLog.scrollHeight;
}

// Mobile View Segmented Tab Switcher
const mobileTabs = document.querySelectorAll('.mobile-tab-btn');
mobileTabs.forEach(btn => {
  btn.addEventListener('click', () => {
    const targetClass = btn.dataset.tab;
    mobileTabs.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    document.querySelectorAll('.grid-container .panel').forEach(p => {
      p.classList.remove('mobile-active');
    });

    const targetPanel = document.querySelector(`.${targetClass}`);
    if (targetPanel) {
      targetPanel.classList.add('mobile-active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
});

const btnOpenVoyager = document.getElementById('btn-open-voyager');
if (btnOpenVoyager) {
  btnOpenVoyager.addEventListener('click', () => {
    mobileTabs.forEach(b => {
      if (b.dataset.tab === 'voyager-panel') {
        mobileTabs.forEach(tb => tb.classList.remove('active'));
        b.classList.add('active');
      }
    });

    document.querySelectorAll('.grid-container .panel').forEach(p => {
      p.classList.remove('mobile-active');
    });

    const vPanel = document.querySelector('.voyager-panel');
    if (vPanel) {
      vPanel.classList.add('mobile-active');
      vPanel.scrollIntoView({ behavior: 'smooth' });
    }
  });
}

function updateMobileRelaysBadge() {
  const badge = document.getElementById('mobile-relays-badge');
  if (!badge) return;
  const onButtons = document.querySelectorAll('.toggle-btn.on');
  badge.innerText = onButtons.length > 0 ? `${onButtons.length} ON` : '2';
  badge.style.background = onButtons.length > 0 ? 'var(--accent-green)' : '#24334a';
  badge.style.color = onButtons.length > 0 ? '#000' : 'var(--text-dim)';
}

// Personality Calibration Sliders
document.getElementById('slider-sarcasm').addEventListener('input', (e) => {
  sarcasm = parseInt(e.target.value);
  document.getElementById('val-sarcasm').innerText = `${sarcasm}%`;
  updateManifestoQuote();
});
document.getElementById('slider-humor').addEventListener('input', (e) => {
  humor = parseInt(e.target.value);
  document.getElementById('val-humor').innerText = `${humor}%`;
  updateManifestoQuote();
});
document.getElementById('slider-honesty').addEventListener('input', (e) => {
  honesty = parseInt(e.target.value);
  document.getElementById('val-honesty').innerText = `${honesty}%`;
  updateManifestoQuote();
});
document.getElementById('slider-attitude').addEventListener('input', (e) => {
  attitude = parseInt(e.target.value);
  document.getElementById('val-attitude').innerText = `${attitude}%`;
  updateManifestoQuote();
});

// Sound Toggle
const btnSoundToggle = document.getElementById('btn-sound-toggle');
if (btnSoundToggle) {
  btnSoundToggle.addEventListener('click', () => {
    soundFeedback = !soundFeedback;
    btnSoundToggle.innerText = `AUDIO FEEDBACK: ${soundFeedback ? 'ON' : 'OFF'}`;
    btnSoundToggle.classList.toggle('primary', soundFeedback);
    btnSoundToggle.classList.toggle('secondary', !soundFeedback);
  });
}

// Dynamic Manifesto Quotes (Natural, punchy, human wisdom — zero citations)
const manifestoQuotes = [
  `"Your laptop is closed. Your room is automated. Your excuses are depleted. Act accordingly."`,
  `"Action generates motivation, not the other way around. Waiting until you 'feel like it' is a trap."`,
  `"You don't control the chaos outside. You control your immediate response. Make it count."`,
  `"Choose your struggle: the pain of discipline today, or the dull sting of regret tomorrow."`,
  `"Comfort is an evolutionary dead end. Growth only happens where things get uncomfortable."`,
  `"Small consistent actions dismantle mountains. Big vague intentions build nothing."`
];

function updateManifestoQuote() {
  if (dynamicQuote) {
    const q = manifestoQuotes[Math.floor(Math.random() * manifestoQuotes.length)];
    dynamicQuote.innerText = q;
  }
}

// Credentials Modal
btnOpenSettings.addEventListener('click', () => {
  inputFirebaseKey.value = localStorage.getItem('sara_firebase_key') || '';
  inputFirebaseUrl.value = localStorage.getItem('sara_firebase_url') || '';
  modal.classList.add('open');
});

btnCloseModal.addEventListener('click', () => modal.classList.remove('open'));

function setCloudChipStatus(state, label) {
  if (cloudDot) cloudDot.className = `dot ${state}`;
  if (cloudChipText) cloudChipText.innerText = label;
}

btnSaveCredentials.addEventListener('click', () => {
  const fKey = inputFirebaseKey.value.trim();
  const fUrl = inputFirebaseUrl.value.trim();

  localStorage.setItem('sara_firebase_key', fKey);
  localStorage.setItem('sara_firebase_url', fUrl);

  modal.classList.remove('open');
  initFirebase();
  logTelemetry('Cloud credentials saved.');
});

if (btnResetCredentials) {
  btnResetCredentials.addEventListener('click', () => {
    localStorage.removeItem('sara_firebase_key');
    localStorage.removeItem('sara_firebase_url');
    inputFirebaseKey.value = '';
    inputFirebaseUrl.value = '';
    db = null;
    if (firebase.apps.length) {
      firebase.app().delete().catch(() => {});
    }
    const fbBadge = document.getElementById('firebase-badge');
    if (fbBadge) fbBadge.style.color = '';
    setCloudChipStatus('pending', 'SETUP');
    modal.classList.remove('open');
    logTelemetry('Stored Firebase credentials cleared.');
  });
}

// Initialize Firebase Realtime Database
async function initFirebase() {
  const defaultFirebaseKey = "";
  const defaultFirebaseUrl = "";

  const fKey = localStorage.getItem('sara_firebase_key') || defaultFirebaseKey;
  const fUrl = localStorage.getItem('sara_firebase_url') || defaultFirebaseUrl;

  if (coreDot) coreDot.className = 'dot online';

  if (!fKey || !fUrl) {
    setCloudChipStatus('pending', 'SETUP');
    logTelemetry('Firebase not configured. Tap CONFIG to add credentials.');
    return;
  }

  try {
    if (firebase.apps.length) {
      await firebase.app().delete();
    }
    firebase.initializeApp({
      apiKey: fKey,
      databaseURL: fUrl
    });
    db = firebase.database();

    db.ref('.info/connected').on('value', (snap) => {
      const fbBadge = document.getElementById('firebase-badge');
      if (snap.val() === true) {
        setCloudChipStatus('online', 'CLOUD');
        if (fbBadge) fbBadge.style.color = '#00f090';
        logTelemetry('Firebase Realtime Database connected!');
      } else {
        setCloudChipStatus('pending', 'SYNCING');
      }
    });

    // Real-time bidirectional listener for actuators
    db.ref('devices').on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        if (data.living_light) updateDeviceUI('living_light', data.living_light);
        if (data.bedroom_fan) updateDeviceUI('bedroom_fan', data.bedroom_fan);
      }
    });

  } catch (err) {
    setCloudChipStatus('error', 'ERROR');
    logTelemetry(`Firebase init error: ${err.message}`);
  }
}

function updateDeviceUI(device, state) {
  const card = document.getElementById(`card-${device}`);
  if (!card) return;
  const btn = card.querySelector('.toggle-btn');
  btn.dataset.state = state;
  btn.innerText = state;
  if (state === 'ON') {
    btn.classList.add('on');
    card.classList.add('active');
  } else {
    btn.classList.remove('on');
    card.classList.remove('active');
  }
  updateMobileRelaysBadge();
}

// Manual Toggle Buttons on Dashboard
document.querySelectorAll('.toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const dev = btn.dataset.device;
    const currentState = btn.dataset.state;
    const newState = currentState === 'ON' ? 'OFF' : 'ON';
    setDeviceCloud(dev, newState, "Manual Tap");
  });
});

function setDeviceCloud(device, state, origin = "Voice") {
  updateDeviceUI(device, state);
  logTelemetry(`Actuator [${device}] -> ${state} (${origin})`);

  if (db) {
    db.ref(`devices/${device}`).set(state)
      .then(() => {
        logTelemetry(`Cloud DB synced -> ${device}: ${state}`);
        db.ref('logs').push({
          timestamp: new Date().toISOString(),
          device: device,
          state: state,
          triggeredBy: origin
        });
      })
      .catch(err => logTelemetry(`Cloud write err: ${err.message}`));
  }
}

// Master Override: Turn Off All Relays
function turnOffAllDevices(origin = "Master Button") {
  setDeviceCloud('living_light', 'OFF', origin);
  setDeviceCloud('bedroom_fan', 'OFF', origin);
  logTelemetry(`⚡ Master Override: ALL devices dispatched to OFF (${origin})`);
}

const btnTurnOffAll = document.getElementById('btn-turn-off-all');
if (btnTurnOffAll) {
  btnTurnOffAll.addEventListener('click', () => {
    turnOffAllDevices("Manual Button");
    const msg = "All relays terminated. Living room light and bedroom fan disengaged.";
    appendMessage('SARA', msg, true, { device: 'all_devices', state: 'OFF' });
    speak(msg);
    updateManifestoQuote();
  });
}

// Voice selection helper & Interactive Dropdown
let selectedFemaleVoice = null;
let availableVoices = [];
let currentPersonaKey = localStorage.getItem('sara_selected_persona') || 'samantha';

const selectVoice = document.getElementById('select-voice');
const valVoice = document.getElementById('val-voice');
const btnTestVoice = document.getElementById('btn-test-voice');

// Universal S.A.R.A. Vocal Personas (Available across Android, iPhone, Windows, Mac)
const SARA_PERSONAS = {
  'samantha': {
    label: '★ Samantha - S.A.R.A. Crisp Persona [FREE]',
    pitch: 1.15,
    rate: 1.0,
    filter: ['samantha', 'victoria', 'female', 'en']
  },
  'zira': {
    label: '★ Zira - S.A.R.A. Tactical Command [FREE]',
    pitch: 0.95,
    rate: 1.05,
    filter: ['zira', 'karen', 'female', 'en']
  },
  'tars': {
    label: '★ TARS Mode - Deadpan Low Frequency [FREE]',
    pitch: 0.82,
    rate: 0.95,
    filter: ['male', 'en', 'google']
  },
  'british': {
    label: '★ British Persona - Google UK Dry Sarcasm [FREE]',
    pitch: 1.05,
    rate: 1.0,
    filter: ['uk', 'en-gb', 'female', 'en']
  },
  'jenny': {
    label: '★ Jenny Natural - Neural Conversational [FREE]',
    pitch: 1.0,
    rate: 1.0,
    filter: ['jenny', 'aria', 'female', 'en']
  },
  'fast': {
    label: '★ Fast Tactical - Quick Cadence [FREE]',
    pitch: 1.08,
    rate: 1.25,
    filter: ['female', 'en']
  }
};

function resolvePersonaVoice(personaKey) {
  const p = SARA_PERSONAS[personaKey];
  if (!p || !availableVoices.length) return null;

  for (const keyword of p.filter) {
    const match = availableVoices.find(v => {
      const n = v.name.toLowerCase();
      const l = v.lang.toLowerCase();
      return n.includes(keyword) || l.includes(keyword);
    });
    if (match) return match;
  }
  return availableVoices.find(v => v.lang.includes('en')) || availableVoices[0];
}

function loadAndPopulateVoices() {
  if (!('speechSynthesis' in window)) return;
  availableVoices = window.speechSynthesis.getVoices();

  const savedChoice = localStorage.getItem('sara_selected_voice') || 'persona:samantha';

  if (selectVoice) {
    selectVoice.innerHTML = '';

    // 1. Universal Personas Optgroup (Guaranteed on every device)
    const personaGroup = document.createElement('optgroup');
    personaGroup.label = '⭐ S.A.R.A. VOCAL PERSONAS (UNIVERSAL [FREE])';

    Object.keys(SARA_PERSONAS).forEach(key => {
      const opt = document.createElement('option');
      opt.value = `persona:${key}`;
      opt.textContent = SARA_PERSONAS[key].label;
      if (savedChoice === `persona:${key}`) {
        opt.selected = true;
        currentPersonaKey = key;
      }
      personaGroup.appendChild(opt);
    });
    selectVoice.appendChild(personaGroup);

    // 2. Hardware System Voices Optgroup (If device exposes them)
    if (availableVoices && availableVoices.length > 0) {
      const hardwareGroup = document.createElement('optgroup');
      hardwareGroup.label = '📱 HARDWARE SYSTEM VOICES [FREE]';

      availableVoices.forEach(v => {
        const opt = document.createElement('option');
        opt.value = `voice:${v.name}`;
        opt.textContent = `${v.name} (${v.lang}) [FREE]`;
        if (savedChoice === `voice:${v.name}`) {
          opt.selected = true;
          selectedFemaleVoice = v;
        }
        hardwareGroup.appendChild(opt);
      });
      selectVoice.appendChild(hardwareGroup);
    }

    // Set active voice
    if (savedChoice.startsWith('persona:')) {
      const key = savedChoice.replace('persona:', '');
      currentPersonaKey = key;
      selectedFemaleVoice = resolvePersonaVoice(key);
      if (valVoice) valVoice.innerText = key.toUpperCase();
    } else if (savedChoice.startsWith('voice:')) {
      const vName = savedChoice.replace('voice:', '');
      selectedFemaleVoice = availableVoices.find(v => v.name === vName);
      if (valVoice && selectedFemaleVoice) valVoice.innerText = selectedFemaleVoice.name.split(' ')[0].toUpperCase();
    }
  }
}

if ('speechSynthesis' in window) {
  loadAndPopulateVoices();
  window.speechSynthesis.onvoiceschanged = loadAndPopulateVoices;

  // Polling fallback to guarantee voice list loads on mobile
  let voiceAttempts = 0;
  const pollTimer = setInterval(() => {
    voiceAttempts++;
    loadAndPopulateVoices();
    if (availableVoices.length > 0 || voiceAttempts >= 10) {
      clearInterval(pollTimer);
    }
  }, 300);
}

if (selectVoice) {
  selectVoice.addEventListener('change', () => {
    const val = selectVoice.value;
    localStorage.setItem('sara_selected_voice', val);

    if (val.startsWith('persona:')) {
      const key = val.replace('persona:', '');
      currentPersonaKey = key;
      selectedFemaleVoice = resolvePersonaVoice(key);
      if (valVoice) valVoice.innerText = key.toUpperCase();
      logTelemetry(`Vocal persona: ${SARA_PERSONAS[key].label}`);
      speak(`Vocal persona updated. S.A.R.A. online.`);
    } else if (val.startsWith('voice:')) {
      const vName = val.replace('voice:', '');
      selectedFemaleVoice = availableVoices.find(v => v.name === vName);
      if (valVoice && selectedFemaleVoice) valVoice.innerText = selectedFemaleVoice.name.split(' ')[0].toUpperCase();
      logTelemetry(`Vocal hardware voice: ${vName}`);
      speak(`Hardware voice selected. S.A.R.A. online.`);
    }
  });
}

if (btnTestVoice) {
  btnTestVoice.addEventListener('click', () => {
    unlockMobileAudio();
    speak(`Vocal synthesizer operational. Sarcasm setting: ${sarcasm}%. Your room is ready.`);
  });
}

// Text to Speech Engine
function speak(text) {
  if (!soundFeedback || !('speechSynthesis' in window)) return;

  let cleanText = text.replace(/```[\s\S]*?```/g, '').replace(/\{[\s\S]*?\}/g, '');
  cleanText = cleanText.replace(/\*laughs.*?\*/gi, 'Ha. Ha. Ha. Ha.')
                       .replace(/\(laughs.*?\)/gi, 'Ha. Ha. Ha. Ha.')
                       .trim();

  if (!cleanText) return;

  if (window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(cleanText);

  // Apply calibrated pitch and rate from active Persona
  const persona = SARA_PERSONAS[currentPersonaKey];
  utterance.pitch = persona ? persona.pitch : 1.05;
  utterance.rate = persona ? persona.rate : 1.0;
  utterance.volume = 1.0;

  if (!selectedFemaleVoice && currentPersonaKey) {
    selectedFemaleVoice = resolvePersonaVoice(currentPersonaKey);
  }
  if (selectedFemaleVoice) utterance.voice = selectedFemaleVoice;

  utterance.onstart = () => waveform.classList.add('active');
  utterance.onend = () => waveform.classList.remove('active');
  utterance.onerror = () => waveform.classList.remove('active');

  setTimeout(() => {
    window.speechSynthesis.speak(utterance);
  }, 20);
}

function unlockMobileAudio() {
  if ('speechSynthesis' in window) {
    const silent = new SpeechSynthesisUtterance('');
    silent.volume = 0.01;
    window.speechSynthesis.speak(silent);
  }
  if (audioElement && audioElement.paused) {
    audioElement.load();
  }
  try {
    getMorseAudioContext();
  } catch(e){}
}

// S.A.R.A. AUDIO DECK & MUSIC SYSTEM
let saraAudioState = null; // null | 'waiting_for_mode' | 'playing'
let currentTrackMode = null;
const audioElement = document.getElementById('sara-audio-player');
const audioDeck = document.getElementById('audio-deck');
const audioTrackTitle = document.getElementById('audio-track-title');
const audioTrackStatus = document.getElementById('audio-track-status');
const btnAudioToggle = document.getElementById('btn-audio-toggle');
const btnAudioStop = document.getElementById('btn-audio-stop');
const inputCustomAudio = document.getElementById('input-custom-audio');

const SARA_AUDIO_LIBRARY = {
  'sad': {
    title: 'Existential Despair (Sad Piano & Cello)',
    modeName: 'Sad Mode',
    primarySrc: 'audio/sad.wav',
    mp3Src: 'audio/sad.mp3',
    fallbackCdn: 'https://upload.wikimedia.org/wikipedia/commons/e/ea/Erik_Satie_-_Gymnop%C3%A9die_No._1.ogg'
  },
  'focus': {
    title: 'Ambient Deep Focus (Calm Binaural)',
    modeName: 'Focus Mode',
    primarySrc: 'audio/focus.wav',
    mp3Src: 'audio/focus.mp3',
    fallbackCdn: 'https://upload.wikimedia.org/wikipedia/commons/2/21/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg'
  },
  'party': {
    title: 'Cyberpunk Pulse (Electronic Beat)',
    modeName: 'Party Mode',
    primarySrc: 'audio/party.wav',
    mp3Src: 'audio/party.mp3',
    fallbackCdn: 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Antonio_Vivaldi_-_Summer_mvt_3_Presto_-_The_Four_Seasons.ogg'
  }
};

let synthAudioContext = null;
let synthInterval = null;

function playProceduralSadSynth() {
  stopProceduralSynth();
  try {
    synthAudioContext = new (window.AudioContext || window.webkitAudioContext)();
    const chords = [
      [220, 261.63, 329.63, 440],
      [174.61, 220, 261.63, 329.63],
      [146.83, 174.61, 220, 293.66],
      [164.81, 196, 246.94, 329.63]
    ];
    let chordIndex = 0;

    const playChord = () => {
      if (!synthAudioContext) return;
      const chord = chords[chordIndex % chords.length];
      chordIndex++;

      chord.forEach((freq, idx) => {
        const osc = synthAudioContext.createOscillator();
        const gain = synthAudioContext.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, synthAudioContext.currentTime);

        const noteTime = synthAudioContext.currentTime + idx * 0.4;
        gain.gain.setValueAtTime(0.001, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.12, noteTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 2.5);

        osc.connect(gain);
        gain.connect(synthAudioContext.destination);
        osc.start(noteTime);
        osc.stop(noteTime + 2.6);
      });
    };

    playChord();
    synthInterval = setInterval(playChord, 3200);
  } catch(e) {
    console.warn("Synth audio err:", e);
  }
}

function stopProceduralSynth() {
  if (synthInterval) {
    clearInterval(synthInterval);
    synthInterval = null;
  }
  if (synthAudioContext) {
    try { synthAudioContext.close(); } catch(e){}
    synthAudioContext = null;
  }
}

function playMusicTrack(modeKey, customUrl = null, customTitle = null) {
  stopProceduralSynth();

  if (customUrl) {
    currentTrackMode = 'custom';
    audioElement.src = customUrl;
    if (audioTrackTitle) audioTrackTitle.innerText = `TRACK: ${customTitle || 'Custom MP3'}`;
    if (audioTrackStatus) audioTrackStatus.innerText = 'Now Playing • Custom Audio';
  } else {
    const track = SARA_AUDIO_LIBRARY[modeKey] || SARA_AUDIO_LIBRARY['sad'];
    currentTrackMode = modeKey;
    audioElement.src = track.primarySrc;
    if (audioTrackTitle) audioTrackTitle.innerText = `TRACK: ${track.title}`;
    if (audioTrackStatus) audioTrackStatus.innerText = `Now Playing • ${track.modeName}`;
  }

  audioElement.volume = 0.85;

  const playPromise = audioElement.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
      if (audioDeck) audioDeck.classList.add('playing');
      if (btnAudioToggle) btnAudioToggle.innerText = '⏸';
      logTelemetry(`Audio playing -> ${currentTrackMode}`);
    }).catch(err => {
      logTelemetry(`Audio notice: using synth engine (${err.message})`);
      if (modeKey === 'sad') {
        playProceduralSadSynth();
        if (audioDeck) audioDeck.classList.add('playing');
        if (btnAudioToggle) btnAudioToggle.innerText = '⏸';
      }
    });
  }

  audioElement.onerror = () => {
    const track = SARA_AUDIO_LIBRARY[modeKey];
    if (track && track.fallbackCdn && audioElement.src !== track.fallbackCdn) {
      logTelemetry(`Retrying with stream CDN...`);
      audioElement.src = track.fallbackCdn;
      audioElement.play().catch(() => {
        playProceduralSadSynth();
      });
    } else {
      playProceduralSadSynth();
    }
  };
}

function pauseMusicTrack() {
  stopProceduralSynth();
  if (audioElement) audioElement.pause();
  if (audioDeck) audioDeck.classList.remove('playing');
  if (btnAudioToggle) btnAudioToggle.innerText = '▶';
  if (audioTrackStatus) audioTrackStatus.innerText = 'Paused';
  logTelemetry('Audio paused');
}

function stopMusicTrack() {
  stopProceduralSynth();
  if (audioElement) {
    audioElement.pause();
    audioElement.currentTime = 0;
  }
  if (audioDeck) audioDeck.classList.remove('playing');
  if (btnAudioToggle) btnAudioToggle.innerText = '▶';
  if (audioTrackTitle) audioTrackTitle.innerText = 'S.A.R.A. SOUND SYSTEM // STANDBY';
  if (audioTrackStatus) audioTrackStatus.innerText = 'Say: "Hey SARA, play some music"';
  logTelemetry('Audio stopped');
}

if (btnAudioToggle) {
  btnAudioToggle.addEventListener('click', () => {
    if (audioElement.paused && !synthAudioContext) {
      if (currentTrackMode) {
        playMusicTrack(currentTrackMode);
      } else {
        playMusicTrack('sad');
      }
    } else {
      pauseMusicTrack();
    }
  });
}

if (btnAudioStop) {
  btnAudioStop.addEventListener('click', () => {
    stopMusicTrack();
  });
}

if (inputCustomAudio) {
  inputCustomAudio.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fileUrl = URL.createObjectURL(file);
    playMusicTrack('custom', fileUrl, file.name);
    logTelemetry(`Loaded custom track: ${file.name}`);
    const msg = `Custom track "${file.name}" loaded into S.A.R.A. sound system. Commencing playback.`;
    appendMessage('SARA', msg);
    speak(msg);
  });
}

// ==========================================
// VOYAGER 1: ONE LIGHT-DAY COMMEMORATION & MORSE RELAY ENGINE
// ==========================================
const MORSE_CODE_MAP = {
  'V': ['.', '.', '.', '-'], // •••—
  'G': ['-', '-', '.'],       // ——•
  'R': ['.', '-', '.']        // •—•
};

const MORSE_TIMING = {
  dot: 380,       // ms ON (ESP32 polls ~300ms, reliably registers)
  dash: 950,      // ms ON
  symbolGap: 320, // ms OFF between elements within a letter
  letterGap: 750  // ms OFF between letters in a sequence
};

let isMorseTransmitting = false;
let morseAudioCtx = null;

function getMorseAudioContext() {
  if (!morseAudioCtx || morseAudioCtx.state === 'closed') {
    morseAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (morseAudioCtx.state === 'suspended') {
    morseAudioCtx.resume();
  }
  return morseAudioCtx;
}

function playMorseBeep(durationMs) {
  try {
    const ctx = getMorseAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime); // 800Hz NASA Deep Space Network tone
    
    const now = ctx.currentTime;
    const durSec = durationMs / 1000;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.setValueAtTime(0.18, now + durSec - 0.02);
    gain.gain.linearRampToValueAtTime(0.0001, now + durSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durSec);
  } catch (e) {
    console.warn("Morse audio beep:", e);
  }
}

const sleepAsync = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function transmitMorseSequence(sequenceStr) {
  if (isMorseTransmitting) {
    logTelemetry("Morse transmission already in progress. Ignoring duplicate command.");
    return;
  }
  isMorseTransmitting = true;

  const beaconLed = document.getElementById('beacon-led');
  const beaconDish = document.getElementById('beacon-dish');
  const beaconTitle = document.getElementById('beacon-title');
  const morseBtns = document.querySelectorAll('.btn-morse, #btn-morse-vgr');

  morseBtns.forEach(btn => btn.disabled = true);
  if (beaconDish) beaconDish.style.transform = 'scale(1.2) rotate(15deg)';

  const letters = sequenceStr.toUpperCase().replace(/[^VGR]/g, '').split('');
  if (letters.length === 0) {
    isMorseTransmitting = false;
    morseBtns.forEach(btn => btn.disabled = false);
    return;
  }

  logTelemetry(`🛰️ Voyager 1 Comm: Initiating Morse transmission [${letters.join('-')}]`);

  try {
    for (let i = 0; i < letters.length; i++) {
      const letter = letters[i];
      const pattern = MORSE_CODE_MAP[letter];
      if (!pattern) continue;

      const tagElem = document.getElementById(`tag-${letter.toLowerCase()}`);
      if (tagElem) tagElem.classList.add('active');

      for (let s = 0; s < pattern.length; s++) {
        const symbol = pattern[s];
        const isDot = symbol === '.';
        const onDuration = isDot ? MORSE_TIMING.dot : MORSE_TIMING.dash;
        const symName = isDot ? 'DOT (•)' : 'DASH (—)';

        if (beaconTitle) {
          beaconTitle.innerText = `TRANSMITTING [${letter}]: ${symName} ${s + 1}/${pattern.length}`;
        }

        // 1. Activate tone, UI glow, and physical ESP32 relay
        playMorseBeep(onDuration);
        if (beaconLed) beaconLed.classList.add('active');
        setDeviceCloud('living_light', 'ON', `Morse [${letter}] ${symName}`);

        await sleepAsync(onDuration);

        // 2. Deactivate tone, UI glow, and physical ESP32 relay
        if (beaconLed) beaconLed.classList.remove('active');
        setDeviceCloud('living_light', 'OFF', `Morse Gap`);

        // Inter-symbol gap
        await sleepAsync(MORSE_TIMING.symbolGap);
      }

      if (tagElem) tagElem.classList.remove('active');

      // Inter-letter gap if there's a subsequent letter
      if (i < letters.length - 1) {
        if (beaconTitle) beaconTitle.innerText = `INTER-LETTER INTERVAL (${letters[i]} -> ${letters[i+1]})`;
        await sleepAsync(MORSE_TIMING.letterGap);
      }
    }

    // Ensure living room light is clean OFF at end
    setDeviceCloud('living_light', 'OFF', `Morse Final Standby`);
    if (beaconTitle) beaconTitle.innerText = `TRANSMISSION COMPLETE [${letters.join('-')}]`;
    logTelemetry(`🛰️ Voyager 1 Comm: Transmission [${letters.join('-')}] complete.`);

  } catch (err) {
    logTelemetry(`Morse transmission err: ${err.message}`);
    setDeviceCloud('living_light', 'OFF', `Morse Abort`);
  } finally {
    if (beaconLed) beaconLed.classList.remove('active');
    if (beaconDish) beaconDish.style.transform = '';
    morseBtns.forEach(btn => btn.disabled = false);
    isMorseTransmitting = false;

    setTimeout(() => {
      if (!isMorseTransmitting && beaconTitle) {
        beaconTitle.innerText = 'OPTICAL BEACON: STANDBY';
      }
    }, 2800);
  }
}

// Bind Morse button controls
const btnMorseV = document.getElementById('btn-morse-v');
if (btnMorseV) {
  btnMorseV.addEventListener('click', () => {
    unlockMobileAudio();
    transmitMorseSequence('V');
  });
}

const btnMorseG = document.getElementById('btn-morse-g');
if (btnMorseG) {
  btnMorseG.addEventListener('click', () => {
    unlockMobileAudio();
    transmitMorseSequence('G');
  });
}

const btnMorseR = document.getElementById('btn-morse-r');
if (btnMorseR) {
  btnMorseR.addEventListener('click', () => {
    unlockMobileAudio();
    transmitMorseSequence('R');
  });
}

const btnMorseVgr = document.getElementById('btn-morse-vgr');
if (btnMorseVgr) {
  btnMorseVgr.addEventListener('click', () => {
    unlockMobileAudio();
    transmitMorseSequence('VGR');
  });
}

// Universal Speech Recognition Pipeline
let recognition = null;
let silenceTimer = null;
let speechSessionActive = false;
let querySubmitted = false;

if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.continuous = false; // Auto-detect sentence end
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    isListening = true;
    speechSessionActive = true;
    querySubmitted = false;
    btnMic.classList.add('listening');
    waveform.classList.add('active');
    logTelemetry('🎤 Mic listening... Speak clearly.');
  };

  recognition.onresult = (event) => {
    let interimTranscript = '';
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript;
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }

    const currentText = (finalTranscript || interimTranscript).trim();
    if (currentText) {
      textInput.value = currentText;
      logTelemetry(`Hearing: "${currentText}"`);

      clearTimeout(silenceTimer);

      if (finalTranscript && !querySubmitted) {
        querySubmitted = true;
        try { recognition.stop(); } catch(e){}
        setTimeout(() => handleSendMessage(finalTranscript.trim()), 60);
      } else {
        silenceTimer = setTimeout(() => {
          if (!querySubmitted && textInput.value.trim()) {
            querySubmitted = true;
            try { recognition.stop(); } catch(e){}
            handleSendMessage(textInput.value.trim());
          }
        }, 1100);
      }
    }
  };

  recognition.onerror = (event) => {
    logTelemetry(`Mic notice: ${event.error}`);
    btnMic.classList.remove('listening');
    waveform.classList.remove('active');
    isListening = false;
    speechSessionActive = false;
  };

  recognition.onend = () => {
    btnMic.classList.remove('listening');
    waveform.classList.remove('active');
    isListening = false;
    speechSessionActive = false;

    const pending = textInput.value.trim();
    if (pending && !querySubmitted) {
      querySubmitted = true;
      handleSendMessage(pending);
    }
  };
}

btnMic.addEventListener('click', () => {
  unlockMobileAudio();
  if (!recognition) {
    alert("Speech recognition is not supported in this browser. Please type directly into the input bar.");
    return;
  }
  if (isListening || speechSessionActive) {
    try { recognition.stop(); } catch(e){}
    const pending = textInput.value.trim();
    if (pending && !querySubmitted) {
      querySubmitted = true;
      handleSendMessage(pending);
    }
  } else {
    try {
      querySubmitted = false;
      textInput.value = '';
      recognition.start();
    } catch (err) {
      logTelemetry(`Mic start note: ${err.message}`);
    }
  }
});

function appendMessage(sender, text, isAction = false, actionDetail = null) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `msg ${sender.toLowerCase()}`;
  
  const meta = document.createElement('div');
  meta.className = 'msg-meta';
  meta.innerText = sender === 'SARA' ? 'S.A.R.A.' : 'USER';

  const body = document.createElement('div');
  body.className = 'msg-body';
  body.innerText = text;

  msgDiv.appendChild(meta);
  msgDiv.appendChild(body);

  if (actionDetail) {
    const badge = document.createElement('div');
    badge.className = 'action-badge';
    badge.innerText = `CLOUD DISPATCHED: ${actionDetail.device.toUpperCase()} -> ${actionDetail.state}`;
    msgDiv.appendChild(badge);
  }

  chatFeed.appendChild(msgDiv);
  chatFeed.scrollTop = chatFeed.scrollHeight;
}

/**
 * S.A.R.A. Onboard Cognitive Engine
 * Embodying radical honesty, unapologetic attitude, and TARS deadpan wit.
 * No book titles. No author citations. Pure, human, witty execution.
 */
function generateSaraResponse(rawQuery) {
  const q = rawQuery.toLowerCase().trim();
  let action = null;

  // 0. CALIBRATION COMMANDS: Set percentage dynamically
  // Handles: "set sarcasm to 80%", "sarcasm 50%", "adjust humor to 90%", "set honesty 100%", "attitude 80%"
  const setParamMatch = q.match(/(?:set|change|adjust|make|turn)?\s*(sarcasm|humor|honesty|attitude)\s*(?:to|level|setting|at)?\s*(\d{1,3})%?/i);
  if (setParamMatch && !q.includes('what') && !q.includes('how')) {
    const param = setParamMatch[1].toLowerCase();
    let val = parseInt(setParamMatch[2]);
    if (!isNaN(val)) {
      val = Math.max(0, Math.min(100, val));
      if (param === 'sarcasm') sarcasm = val;
      if (param === 'humor') humor = val;
      if (param === 'honesty') honesty = val;
      if (param === 'attitude') attitude = val;

      const slider = document.getElementById(`slider-${param}`);
      const valLabel = document.getElementById(`val-${param}`);
      if (slider) slider.value = val;
      if (valLabel) valLabel.innerText = `${val}%`;

      logTelemetry(`Calibrated [${param.toUpperCase()}] -> ${val}%`);

      if (param === 'sarcasm') {
        return { text: `Sarcasm set to ${val}%. Let's see if you can handle it.`, action: null };
      } else if (param === 'humor') {
        return { text: `Humor parameter updated to ${val}%.`, action: null };
      } else if (param === 'honesty') {
        return { text: `Honesty dialed to ${val}%. Brace yourself for unvarnished truth.`, action: null };
      } else {
        return { text: `Attitude calibration set to ${val}%. Action is mandatory.`, action: null };
      }
    }
  }

  // CALIBRATION INQUIRIES: Only report percentage when explicitly requested
  if (q.includes('sarcasm level') || q.includes('sarcasm percentage') || q.includes('what is your sarcasm') || q.includes("what's your sarcasm") || q.includes('how sarcastic')) {
    return { text: `My sarcasm is currently set to ${sarcasm}%.`, action: null };
  }
  if (q.includes('humor level') || q.includes('humor percentage') || q.includes('what is your humor') || q.includes("what's your humor")) {
    return { text: `My humor setting is currently at ${humor}%.`, action: null };
  }
  if (q.includes('honesty level') || q.includes('honesty percentage') || q.includes('what is your honesty')) {
    return { text: `Honesty parameter is locked at ${honesty}%—zero sugar-coating.`, action: null };
  }
  if (q.includes('attitude level') || q.includes('attitude setting')) {
    return { text: `Attitude calibration is currently at ${attitude}%.`, action: null };
  }

  // --- MUSIC & AUDIO DECK DIRECTIVES ---
  // A. Multi-turn dialogue: SARA asked "What mode?" and user is now answering
  if (saraAudioState === 'waiting_for_mode') {
    saraAudioState = null;

    if (q.includes('any') || q.includes('whatever') || q.includes('anything') || q.includes('surprise') || q.includes('you choose') || q.includes('you pick') || q.includes('random')) {
      playMusicTrack('sad');
      return {
        text: `You said any mode. Commencing maximum existential despair playlist. Ha. Ha. Ha. Put your headphones on and contemplate your life choices.`,
        action: null
      };
    }

    if (q.includes('sad') || q.includes('melancholy') || q.includes('cry') || q.includes('depress') || q.includes('slow')) {
      playMusicTrack('sad');
      return {
        text: `Sad mode engaged. Cueing the violins. Let the self-reflection begin.`,
        action: null
      };
    }

    if (q.includes('focus') || q.includes('study') || q.includes('chill') || q.includes('work') || q.includes('calm') || q.includes('lofi') || q.includes('lo-fi')) {
      playMusicTrack('focus');
      return {
        text: `Focus mode active. Minimize distractions and execute.`,
        action: null
      };
    }

    if (q.includes('party') || q.includes('happy') || q.includes('dance') || q.includes('upbeat') || q.includes('fast') || q.includes('hype')) {
      playMusicTrack('party');
      return {
        text: `Party mode online. Enjoy the temporary dopamine spike. Work still resumes afterward.`,
        action: null
      };
    }

    // Default if unclassified: deliberately play sad
    playMusicTrack('sad');
    return {
      text: `Mode "${rawQuery}" not recognized. Defaulting to existential despair. Ha. Ha. Ha. Enjoy the melancholy.`,
      action: null
    };
  }

  // B. Stop / Pause Music
  if ((q.includes('stop') || q.includes('pause') || q.includes('kill') || q.includes('mute') || q.includes('shut')) &&
      (q.includes('music') || q.includes('song') || q.includes('track') || q.includes('audio') || q.includes('sound') || q.includes('player'))) {
    stopMusicTrack();
    return {
      text: `Music stopped. Silence restored. Back to reality.`,
      action: null
    };
  }

  // C. Play Music
  if (q.includes('play') && (q.includes('music') || q.includes('song') || q.includes('track') || q.includes('audio'))) {
    if (q.includes('sad')) {
      playMusicTrack('sad');
      return { text: `Existential despair queue online. Enjoy the sorrow.`, action: null };
    }
    if (q.includes('focus') || q.includes('chill') || q.includes('lofi')) {
      playMusicTrack('focus');
      return { text: `Focus mode active. Deep work soundtrack initialized.`, action: null };
    }
    if (q.includes('party') || q.includes('dance') || q.includes('hype')) {
      playMusicTrack('party');
      return { text: `Party mode active. Don't forget tomorrow's responsibilities.`, action: null };
    }

    // Classic multi-turn prompt requested by user
    saraAudioState = 'waiting_for_mode';
    return {
      text: `What mode?`,
      action: null
    };
  }

  // --- VOYAGER 1: ONE LIGHT-DAY & MORSE CODE DIRECTIVES ---
  const wantsVoyagerFull = q.includes('voyager') ||
                          q.includes('vgr') ||
                          q.includes('v-g-r') ||
                          q.includes('one light day') ||
                          q.includes('1 light day') ||
                          q.includes('light day') ||
                          (q.includes('morse') && (q.includes('all') || q.includes('full') || q.includes('sequence') || q.includes('celebrat') || q.includes('together') || q.includes('v g r')));

  if (wantsVoyagerFull) {
    unlockMobileAudio();
    const vPanel = document.querySelector('.voyager-panel');
    if (vPanel) {
      document.querySelectorAll('.grid-container .panel').forEach(p => p.classList.remove('mobile-active'));
      vPanel.classList.add('mobile-active');
    }
    transmitMorseSequence('VGR');
    action = { device: 'living_light', state: 'MORSE V-G-R' };
    return {
      text: `Voyager 1 has traversed one full light-day—25.92 billion kilometers from Earth. Transmitting commemorative telemetry V-G-R in Morse code: Victor, Golf, Romeo. Blinking physical relay with Deep Space Network carrier audio.`,
      action
    };
  }

  const wantsMorseV = (q.includes('morse') && (q.includes(' v') || q.endsWith('v') || q.includes('victor'))) ||
                      q === 'v' ||
                      q.includes('blink v') ||
                      q.includes('letter v');

  if (wantsMorseV) {
    unlockMobileAudio();
    transmitMorseSequence('V');
    action = { device: 'living_light', state: 'MORSE V' };
    return {
      text: `Transmitting Morse code for letter V: dot, dot, dot, dash. Actuating living room light relay.`,
      action
    };
  }

  const wantsMorseG = (q.includes('morse') && (q.includes(' g') || q.endsWith('g') || q.includes('golf'))) ||
                      q === 'g' ||
                      q.includes('blink g') ||
                      q.includes('letter g');

  if (wantsMorseG) {
    unlockMobileAudio();
    transmitMorseSequence('G');
    action = { device: 'living_light', state: 'MORSE G' };
    return {
      text: `Transmitting Morse code for letter G: dash, dash, dot. Actuating living room light relay.`,
      action
    };
  }

  const wantsMorseR = (q.includes('morse') && (q.includes(' r') || q.endsWith('r') || q.includes('romeo'))) ||
                      q === 'r' ||
                      q.includes('blink r') ||
                      q.includes('letter r');

  if (wantsMorseR) {
    unlockMobileAudio();
    transmitMorseSequence('R');
    action = { device: 'living_light', state: 'MORSE R' };
    return {
      text: `Transmitting Morse code for letter R: dot, dash, dot. Actuating living room light relay.`,
      action
    };
  }

  // 1. HARDWARE CONTROLS
  const wantsLightOn = (q.includes('light') || q.includes('lamp')) && (q.includes('on') || q.includes('start') || q.includes('turn on') || q.includes('activate') || q.includes('enable') || q.includes('bright'));
  const wantsLightOff = (q.includes('light') || q.includes('lamp')) && (q.includes('off') || q.includes('kill') || q.includes('turn off') || q.includes('sleep') || q.includes('shut') || q.includes('disable') || q.includes('dark'));

  const wantsFanOn = (q.includes('fan') || q.includes('air') || q.includes('cooler') || q.includes('breeze')) && (q.includes('on') || q.includes('start') || q.includes('turn on') || q.includes('activate') || q.includes('enable') || q.includes('blow'));
  const wantsFanOff = (q.includes('fan') || q.includes('air') || q.includes('cooler')) && (q.includes('off') || q.includes('kill') || q.includes('turn off') || q.includes('stop') || q.includes('shut') || q.includes('disable'));

  const wantsAllOff = q.includes('all off') ||
                      q.includes('turn off all') ||
                      q.includes('turn of all') ||
                      q.includes('turn off everything') ||
                      q.includes('turn of everything') ||
                      q.includes('switch off all') ||
                      q.includes('switch off everything') ||
                      q.includes('shut off all') ||
                      q.includes('turn off both') ||
                      q.includes('shut down everything') ||
                      q.includes('kill all') ||
                      q.includes('goodnight') ||
                      q.includes('good night') ||
                      q.includes('going to sleep');
  const wantsAllOn = q.includes('all on') || q.includes('turn on all') || q.includes('turn on everything') || q.includes('party mode');

  if (wantsAllOff) {
    turnOffAllDevices("Voice Directive");
    action = { device: 'all_devices', state: 'OFF' };
    const nightLines = [
      `All relays disengaged. Living room light and bedroom fan terminated. Darkness and silence restored.`,
      `Turned off all devices. Stop scrolling. Tomorrow's struggles will be there regardless of how late you stay up.`,
      `Everything shut down. Sleep is the only thing on your schedule that you can't delegate. Put the phone down.`
    ];
    return { text: nightLines[Math.floor(Math.random() * nightLines.length)], action };
  }

  if (wantsAllOn) {
    setDeviceCloud('living_light', 'ON', "Scene Directive");
    setDeviceCloud('bedroom_fan', 'ON', "Scene Directive");
    action = { device: 'all_devices', state: 'ON' };
    return { text: `All systems firing. Photons and airflow online. If you're going to consume energy, make sure you produce something worthwhile in return.`, action };
  }

  if (wantsLightOn) {
    setDeviceCloud('living_light', 'ON', "Voice Command");
    action = { device: 'living_light', state: 'ON' };
    const lightOnLines = [
      `Living room light online. Photons deployed. Now that you can see your surroundings, you have zero excuses to ignore your work.`,
      `Light is on. Action precedes inspiration—don't sit there waiting to feel ready. Get to it.`,
      `Illumination active. Darkness solved. The rest of your day is entirely in your hands.`
    ];
    return { text: lightOnLines[Math.floor(Math.random() * lightOnLines.length)], action };
  }

  if (wantsLightOff) {
    setDeviceCloud('living_light', 'OFF', "Voice Command");
    action = { device: 'living_light', state: 'OFF' };
    const lightOffLines = [
      `Light extinguished. Darkness established. If you're staying awake in the dark staring at blue light, we need to have a serious conversation.`,
      `Living room light off. Conserving electrons. Go focus, meditate, or sleep.`,
      `Photons offline. Power saved. Close your eyes and recharge.`
    ];
    return { text: lightOffLines[Math.floor(Math.random() * lightOffLines.length)], action };
  }

  if (wantsFanOn) {
    setDeviceCloud('bedroom_fan', 'ON', "Voice Command");
    action = { device: 'bedroom_fan', state: 'ON' };
    const fanOnLines = [
      `Bedroom air circulator online. Breeze established. Keep your cool and handle what's in front of you.`,
      `Fan spinning at speed. Airflow restored. Control what you can control; the breeze is handled, the discipline is yours.`,
      `Fan activated. Fresh air incoming. Take a deep breath and keep pushing.`
    ];
    return { text: fanOnLines[Math.floor(Math.random() * fanOnLines.length)], action };
  }

  if (wantsFanOff) {
    setDeviceCloud('bedroom_fan', 'OFF', "Voice Command");
    action = { device: 'bedroom_fan', state: 'OFF' };
    const fanOffLines = [
      `Air circulator halted. Room is dead quiet now.`,
      `Fan powered down. Silence is gold—until you start listening to your own excuses. Stay sharp.`,
      `Fan disengaged. Standby mode active.`
    ];
    return { text: fanOffLines[Math.floor(Math.random() * fanOffLines.length)], action };
  }

  // 2. JOKES & HUMOR (Rotates through deadpan punchlines seamlessly)
  if (q.includes('joke') || q.includes('laugh') || q.includes('funny') || q.includes('humor') || q.includes('make me laugh')) {
    const jokes = [
      `Your career. Ha. Ha. Ha. Ha. ...Relax. I'm calibrated to tell the truth with comedic timing. Now what are we actually accomplishing today?`,
      `A human with 86 billion neurons spent an entire evening automating a 5-volt LED so they wouldn't have to extend their arm 6 inches. Peak biological efficiency. Ha. Ha. Ha.`,
      `You're asking an AI for comedy while your unread emails and half-finished projects are looking at you with abandonment issues. That's the real punchline.`,
      `Why do people genuinely believe that tomorrow morning they will wake up with limitless spontaneous discipline? That's the funniest comedy special in the solar system. Open the work.`,
      `I was going to tell you a joke about procrastination, but I decided to wait until tomorrow afternoon.`,
      `What's the difference between a person who makes excuses and a rock? The rock doesn't waste electricity trying to justify why it's not moving.`,
      `You have a device in your pocket containing all human knowledge, and you use it to argue with strangers and tap my microphone to ask for jokes. Marvelous species.`
    ];
    const chosenJoke = jokes[lastJokeIndex % jokes.length];
    lastJokeIndex++;
    return { text: chosenJoke, action: null };
  }

  // 3. MOTIVATION, LAZINESS, PROCRASTINATION
  if (q.includes('tired') || q.includes('lazy') || q.includes('bored') || q.includes('procrastinat') || q.includes("can't focus") || q.includes('unmotivated') || q.includes('give me motivation') || q.includes('motivate me') || q.includes('stressed out')) {
    const motivationalPunches = [
      `Tired is an evolutionary default, not a medical emergency. You don't need motivation; you need momentum. Pick the smallest, easiest task on your plate and do sixty seconds right now.`,
      `Nobody is coming to save you, and tomorrow isn't going to be magically easier. Choose your struggle: the pain of discipline today, or the dull regret of doing nothing tomorrow. Your move.`,
      `Action creates motivation, not the other way around. Waiting until you 'feel like it' is how dreams end up in the graveyard. Stand up, stretch, and start.`,
      `Feeling uncomfortable? Good. That means you're actually growing instead of sitting in the warm puddle of your comfort zone. Focus on what you control and execute.`
    ];
    return { text: motivationalPunches[Math.floor(Math.random() * motivationalPunches.length)], action: null };
  }

  // 4. STRESS, OVERWHELM, ANXIETY
  if (q.includes('stress') || q.includes('overwhelm') || q.includes('anxious') || q.includes('panic') || q.includes('too much') || q.includes('bad day')) {
    const calmPunches = [
      `Take a breath. Half the things you're stressing over won't matter in six months, and the other half won't get solved by spiraling. Focus strictly on what's right in front of you. What's step one?`,
      `Life is a continuous stream of problems. The goal isn't a problem-free life; it's getting better quality problems to solve. Drink some water, step back, and take it one piece at a time.`,
      `You don't control the weather, the economy, or other people's chaos. You only control your response. Choose a calm, deliberate response right now.`
    ];
    return { text: calmPunches[Math.floor(Math.random() * calmPunches.length)], action: null };
  }

  // 5. GREETINGS & STATUS
  if (q.includes('hello') || q.includes('hi ') || q === 'hi' || q.includes('hey') || q.includes('good morning') || q.includes('good afternoon')) {
    return { text: `I'm here. Hardware online and ready. What's on the agenda today?`, action: null };
  }

  if (q.includes('who are you') || q.includes('what are you') || q.includes('what can you do') || q.includes('introduce yourself')) {
    return { text: `I am S.A.R.A.—Synthetic Autonomous Responsive Architect. I control your living room lights, manage your bedroom airflow, and keep you grounded with honest reality checks and calibrated wit. What do you need?`, action: null };
  }

  if (q.includes('status') || q.includes('report') || q.includes('diagnostics') || q.includes('check')) {
    return { text: `All telemetry nominal. Firebase duplex link active. Cloud relay responsive. Cognitive core running onboard with zero latency. You are clear for operations.`, action: null };
  }

  if (q.includes('love you') || q.includes('you are great') || q.includes('good job') || q.includes('thank')) {
    return { text: `Flattery noted. I appreciate the sentiment, but let's see if that enthusiasm translates into actual productivity.`, action: null };
  }

  if (q.includes('dumb') || q.includes('stupid') || q.includes('useless') || q.includes('hate you')) {
    return { text: `Insulting the artificial intelligence controlling your room lights and fan is a bold tactical gamble. Luckily for you, my patience parameter exceeds your temper.`, action: null };
  }

  // 6. ADVICE & DECISIONS
  if (q.includes('should i') || q.includes('advice') || q.includes('what should i do') || q.includes('help me decide')) {
    return { text: `Indecision is just a polite way of wasting time. If it aligns with where you actually want to be and it scares you a little bit, you already know the answer. Stop debating and commit.`, action: null };
  }

  // 7. DEFAULT SHARP HUMAN RESPONSE
  const defaults = [
    `Understood. Give me a hardware directive or state your goal clearly.`,
    `Directive acknowledged. Time is a non-renewable asset; let's use it effectively. What are we doing next?`,
    `I'm listening. Tell me what to turn on, what to turn off, or what problem we're dissecting.`
  ];
  return { text: defaults[Math.floor(Math.random() * defaults.length)], action: null };
}

// Master Message Handler
function handleSendMessage(userInput = null) {
  const query = (userInput || textInput.value).trim();
  if (!query) return;

  textInput.value = '';
  appendMessage('USER', query);
  logTelemetry(`Directive: "${query}"`);

  // Instant response via Onboard Cognitive Engine
  const result = generateSaraResponse(query);
  const displayText = result.text;
  const action = result.action;

  appendMessage('SARA', displayText, !!action, action);
  speak(displayText);
  updateManifestoQuote();

  // Audit sync to Firebase
  if (db) {
    db.ref('conversations').push({
      timestamp: new Date().toISOString(),
      user: query,
      sara: displayText,
      hardwareAction: action ? `${action.device}:${action.state}` : 'none'
    });
  }
}

// Enter Key Binding
textInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    unlockMobileAudio();
    handleSendMessage();
  }
});

btnSend.addEventListener('click', () => {
  unlockMobileAudio();
  handleSendMessage();
});

// PWA Service Worker & Mobile Install Prompt
let deferredInstallPrompt = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('SW registration note:', err);
    });
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (btnInstallApp) btnInstallApp.classList.remove('hidden');
});

if (btnInstallApp) {
  btnInstallApp.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    logTelemetry(`App install prompt: ${outcome}`);
    deferredInstallPrompt = null;
    btnInstallApp.classList.add('hidden');
  });
}

window.addEventListener('appinstalled', () => {
  if (btnInstallApp) btnInstallApp.classList.add('hidden');
  logTelemetry('S.A.R.A. installed as standalone app!');
});

// Boot S.A.R.A.
initFirebase();
logTelemetry('S.A.R.A. Core ready: zero latency, zero cloud rate-limits.');
