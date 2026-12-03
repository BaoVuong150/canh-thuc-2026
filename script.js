// Theme toggle
function toggleTheme() {
  const body = document.body;
  const current = body.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  body.setAttribute('data-theme', next);

  const themeBtn = document.getElementById('themeBtn');
  if (next === 'light') {
    themeBtn.innerHTML = '<span class="btn-label">Giao diện Tối</span>';
  } else {
    themeBtn.innerHTML = '<span class="btn-label">Giao diện Sáng</span>';
  }
}

// Tools Dropdown Menu toggle
function toggleToolsMenu(e) {
  if (e) e.stopPropagation();
  const panel = document.getElementById('toolsDropdownPanel');
  const btn = document.getElementById('toolsMenuBtn');
  if (!panel) return;
  const isOpen = panel.classList.toggle('open');
  if (btn) btn.classList.toggle('active', isOpen);
}

function closeToolsMenu() {
  const panel = document.getElementById('toolsDropdownPanel');
  const btn = document.getElementById('toolsMenuBtn');
  if (panel) panel.classList.remove('open');
  if (btn) btn.classList.remove('active');
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('toolsMenuWrap');
  if (wrap && !wrap.contains(e.target)) {
    closeToolsMenu();
  }
});

// Mobile Sidebar Drawer toggle
function toggleMobileSidebar() {
  closeToolsMenu();
  const sidebarId = (typeof currentMainTab !== 'undefined' && currentMainTab === 'costume') ? 'costumeSidebar' : 'appSidebar';
  const sidebar = document.getElementById(sidebarId);
  const backdrop = document.getElementById('sidebarBackdrop');
  if (!sidebar) return;
  const isOpen = sidebar.classList.toggle('mobile-open');
  if (backdrop) backdrop.classList.toggle('active', isOpen);
  document.body.classList.toggle('drawer-open', isOpen);
}

function closeMobileSidebar() {
  ['appSidebar', 'costumeSidebar'].forEach(id => {
    const sb = document.getElementById(id);
    if (sb) sb.classList.remove('mobile-open');
  });
  const backdrop = document.getElementById('sidebarBackdrop');
  if (backdrop) backdrop.classList.remove('active');
  document.body.classList.remove('drawer-open');
}

// Font size control
let currentFontSize = 17;
function changeFontSize(delta) {
  currentFontSize = Math.max(14, Math.min(26, currentFontSize + delta));
  document.documentElement.style.setProperty('--reading-size', currentFontSize + 'px');
}

// Character Filter
function filterCharacter(charKey, btnElement) {
  document.querySelectorAll('.char-pill').forEach(el => el.classList.remove('active'));
  if (btnElement) btnElement.classList.add('active');

  const items = document.querySelectorAll('.script-item');
  if (charKey === 'all') {
    items.forEach(el => {
      el.classList.remove('dimmed', 'highlighted');
    });
    closeMobileSidebar();
    return;
  }

  items.forEach(el => {
    const char = el.getAttribute('data-character');
    const charList = char ? char.split(' ') : [];
    if (char === charKey || charList.includes(charKey) || (charKey === 'elizabeth' && (char === 'elizabeth' || char === 'ho-hang'))) {
      el.classList.remove('dimmed');
      el.classList.add('highlighted');
    } else {
      el.classList.add('dimmed');
      el.classList.remove('highlighted');
    }
  });
  closeMobileSidebar();
}

// Live search
function handleSearch(query) {
  const term = query.trim().toLowerCase();
  const items = document.querySelectorAll('.script-item');

  if (!term) {
    items.forEach(el => el.classList.remove('dimmed', 'highlighted'));
    return;
  }

  items.forEach(el => {
    const text = el.innerText.toLowerCase();
    if (text.includes(term)) {
      el.classList.remove('dimmed');
      el.classList.add('highlighted');
    } else {
      el.classList.add('dimmed');
      el.classList.remove('highlighted');
    }
  });
}

// Auto Scroll (Teleprompter feature for rehearsals)
let autoScrollInterval = null;
let scrollSpeed = 1.0;

function toggleAutoScroll() {
  const btn = document.getElementById('autoScrollBtn');
  const bar = document.getElementById('teleprompterBar');

  if (autoScrollInterval) {
    clearInterval(autoScrollInterval);
    autoScrollInterval = null;
    if (btn) {
      btn.classList.remove('active');
      btn.innerHTML = '<span class="btn-label">Cuộn tự động</span>';
    }
    if (bar) bar.classList.remove('active');
  } else {
    autoScrollInterval = setInterval(() => {
      window.scrollBy({ top: scrollSpeed, behavior: 'smooth' });
      if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 10) {
        toggleAutoScroll();
      }
    }, 50);
    if (btn) {
      btn.classList.add('active');
      btn.innerHTML = '<span class="btn-label">Dừng cuộn tự động</span>';
    }
    if (bar) bar.classList.add('active');
  }
}

function changeScrollSpeed(delta) {
  scrollSpeed = Math.max(0.5, Math.min(5.0, scrollSpeed + delta));
  document.getElementById('speedDisplay').innerText = scrollSpeed.toFixed(1) + 'x';
}

// Active Navigation on scroll (Only for Script view so Costume TOC selection never loses active state on scroll)
window.addEventListener('scroll', () => {
  if (typeof currentMainTab !== 'undefined' && currentMainTab === 'costume') {
    return;
  }

  const sections = document.querySelectorAll('#scriptLayoutContainer .scene-section');
  const navLinks = document.querySelectorAll('#appSidebar .scene-nav-link');
  if (!sections.length || !navLinks.length) return;

  let currentId = sections[0].getAttribute('id');

  sections.forEach(sec => {
    const top = sec.offsetTop - 140;
    if (window.scrollY >= top) {
      currentId = sec.getAttribute('id');
    }
  });

  navLinks.forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === '#' + currentId);
  });
});

// ==============================================
// AUDIO PLAYER LOGIC FOR EMMANUEL.MP3
// ==============================================
const emmanuelAudio = document.getElementById('emmanuelAudio');
const playBtn = document.getElementById('playBtn');
const playIcon = document.getElementById('playIcon');
const progressBarFill = document.getElementById('progressBarFill');
const progressThumb = document.getElementById('progressThumb');
const progressContainer = document.getElementById('progressContainer');
const audioCurrentTime = document.getElementById('audioCurrentTime');
const audioTotalDuration = document.getElementById('audioTotalDuration');
const soundWave = document.getElementById('soundWave');
const vinylDisc = document.getElementById('vinylDisc');
const loopBtn = document.getElementById('loopBtn');
const speedVal = document.getElementById('speedVal');
const volumeSlider = document.getElementById('volumeSlider');
const volumeIcon = document.getElementById('volumeIcon');

let audioSpeeds = [0.75, 1.0, 1.25, 1.5];
let currentSpeedIdx = 1;

function formatTime(seconds) {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

if (emmanuelAudio) {
  emmanuelAudio.addEventListener('loadedmetadata', () => {
    if (audioTotalDuration) {
      audioTotalDuration.innerText = formatTime(emmanuelAudio.duration);
    }
  });

  emmanuelAudio.addEventListener('timeupdate', () => {
    if (!emmanuelAudio.duration) return;
    const progress = (emmanuelAudio.currentTime / emmanuelAudio.duration) * 100;
    if (progressBarFill) progressBarFill.style.width = progress + '%';
    if (progressThumb) progressThumb.style.left = progress + '%';
    if (audioCurrentTime) audioCurrentTime.innerText = formatTime(emmanuelAudio.currentTime);
  });

  emmanuelAudio.addEventListener('play', () => {
    if (playIcon) playIcon.innerText = '⏸';
    if (soundWave) soundWave.classList.add('active');
    if (vinylDisc) vinylDisc.classList.add('spinning');
    document.querySelectorAll('audio').forEach((otherAudio) => {
      if (otherAudio !== emmanuelAudio && !otherAudio.paused) {
        otherAudio.pause();
      }
    });
  });

  emmanuelAudio.addEventListener('pause', () => {
    if (playIcon) playIcon.innerText = '▶';
    if (soundWave) soundWave.classList.remove('active');
    if (vinylDisc) vinylDisc.classList.remove('spinning');
  });

  emmanuelAudio.addEventListener('ended', () => {
    if (!emmanuelAudio.loop) {
      if (playIcon) playIcon.innerText = '▶';
      if (soundWave) soundWave.classList.remove('active');
      if (vinylDisc) vinylDisc.classList.remove('spinning');
      if (progressBarFill) progressBarFill.style.width = '0%';
      if (progressThumb) progressThumb.style.left = '0%';
    }
  });
}

function togglePlayAudio() {
  if (!emmanuelAudio) return;
  if (emmanuelAudio.paused) {
    emmanuelAudio.play().catch(e => console.log('Audio playback error:', e));
  } else {
    emmanuelAudio.pause();
  }
}

function stopAudio() {
  if (!emmanuelAudio) return;
  emmanuelAudio.pause();
  emmanuelAudio.currentTime = 0;
  if (progressBarFill) progressBarFill.style.width = '0%';
  if (progressThumb) progressThumb.style.left = '0%';
  if (audioCurrentTime) audioCurrentTime.innerText = '00:00';
}

function seekAudioRelative(deltaSec) {
  if (!emmanuelAudio) return;
  const target = Math.max(0, Math.min(emmanuelAudio.duration || 0, emmanuelAudio.currentTime + deltaSec));
  emmanuelAudio.currentTime = target;
}

function toggleLoopAudio() {
  if (!emmanuelAudio) return;
  emmanuelAudio.loop = !emmanuelAudio.loop;
  if (loopBtn) {
    if (emmanuelAudio.loop) {
      loopBtn.classList.add('active');
    } else {
      loopBtn.classList.remove('active');
    }
  }
}

function cycleSpeedAudio() {
  if (!emmanuelAudio) return;
  currentSpeedIdx = (currentSpeedIdx + 1) % audioSpeeds.length;
  const spd = audioSpeeds[currentSpeedIdx];
  emmanuelAudio.playbackRate = spd;
  if (speedVal) speedVal.innerText = spd + 'x';
}

function changeVolume(val) {
  if (!emmanuelAudio) return;
  emmanuelAudio.volume = parseFloat(val);
  updateVolumeIcon(emmanuelAudio.volume);
}

let lastVolumeVal = 0.9;
function toggleMuteAudio() {
  if (!emmanuelAudio) return;
  if (emmanuelAudio.volume > 0) {
    lastVolumeVal = emmanuelAudio.volume;
    emmanuelAudio.volume = 0;
    if (volumeSlider) volumeSlider.value = 0;
  } else {
    emmanuelAudio.volume = lastVolumeVal || 0.9;
    if (volumeSlider) volumeSlider.value = emmanuelAudio.volume;
  }
  updateVolumeIcon(emmanuelAudio.volume);
}

function updateVolumeIcon(vol) {
  if (!volumeIcon) return;
  if (vol === 0) {
    volumeIcon.innerText = '🔇';
  } else if (vol < 0.5) {
    volumeIcon.innerText = '🔉';
  } else {
    volumeIcon.innerText = '🔊';
  }
}

// Seeking on progress container
if (progressContainer) {
  let isSeeking = false;
  function handleSeek(e) {
    if (!emmanuelAudio || !emmanuelAudio.duration) return;
    const rect = progressContainer.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    emmanuelAudio.currentTime = ratio * emmanuelAudio.duration;
  }

  progressContainer.addEventListener('pointerdown', (e) => {
    isSeeking = true;
    handleSeek(e);
  });
  window.addEventListener('pointermove', (e) => {
    if (isSeeking) handleSeek(e);
  });
  window.addEventListener('pointerup', () => {
    if (isSeeking) isSeeking = false;
  });
}

// Toggle Lyrics Drawer
function toggleLyricsDrawer() {
  const drawer = document.getElementById('lyricsDrawer');
  const arrow = document.getElementById('lyricsArrowIcon');
  if (!drawer) return;
  const isOpen = drawer.classList.contains('open');
  if (isOpen) {
    drawer.classList.remove('open');
    if (arrow) arrow.innerText = '▼ Mở lời';
  } else {
    drawer.classList.add('open');
    if (arrow) arrow.innerText = '▲ Đóng lời';
  }
}
// ==============================================
// AUDIO PLAYER LOGIC FOR SCENE PLAYERS (ĐỊA CẦU HOAN CA & MAGNIFICAT3)
// ==============================================
function initSceneAudioPlayer(cardId) {
  const card = document.getElementById(cardId);
  if (!card) return;
  const $ = (role) => card.querySelector('[data-role="' + role + '"]');

  const audio = $('audio');
  const playIcon = $('playIcon');
  const fill = $('fill');
  const thumb = $('thumb');
  const progress = $('progress');
  const curTime = $('current');
  const totalTime = $('total');
  const wave = $('wave');
  const vinyl = $('vinyl');
  const loopBtn = $('loop');
  const speedVal = $('speedVal');
  const volSlider = $('volume');
  const volIcon = $('volIcon');
  const lyricsDrawer = $('lyricsDrawer');
  const lyricsArrow = $('lyricsArrow');

  const speeds = [0.75, 1.0, 1.25, 1.5];
  let speedIdx = 1;
  let lastVol = 0.9;
  audio.volume = 0.9;

  const fmt = (s) => {
    if (isNaN(s) || s < 0) return '00:00';
    const m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  };

  const setPlayingUI = (on) => {
    playIcon.innerText = on ? '⏸' : '▶';
    wave.classList.toggle('active', on);
    vinyl.classList.toggle('spinning', on);
  };

  const updateVolIcon = (v) => {
    volIcon.innerText = v === 0 ? '🔇' : (v < 0.5 ? '🔉' : '🔊');
  };

  audio.addEventListener('loadedmetadata', () => { totalTime.innerText = fmt(audio.duration); });

  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const p = (audio.currentTime / audio.duration) * 100;
    fill.style.width = p + '%';
    thumb.style.left = p + '%';
    curTime.innerText = fmt(audio.currentTime);
  });

  audio.addEventListener('play', () => {
    setPlayingUI(true);
    // Không phát chồng với các bài hát khác trên trang
    document.querySelectorAll('audio').forEach((otherAudio) => {
      if (otherAudio !== audio && !otherAudio.paused) {
        otherAudio.pause();
      }
    });
  });
  audio.addEventListener('pause', () => setPlayingUI(false));
  audio.addEventListener('ended', () => {
    if (!audio.loop) {
      setPlayingUI(false);
      fill.style.width = '0%';
      thumb.style.left = '0%';
    }
  });

  // Khi Emmanuel phát thì dừng player này
  if (typeof emmanuelAudio !== 'undefined' && emmanuelAudio) {
    emmanuelAudio.addEventListener('play', () => { if (!audio.paused) audio.pause(); });
  }

  $('play').addEventListener('click', () => {
    if (audio.paused) audio.play().catch(e => console.log('Audio playback error:', e));
    else audio.pause();
  });

  $('stop').addEventListener('click', () => {
    audio.pause();
    audio.currentTime = 0;
    fill.style.width = '0%';
    thumb.style.left = '0%';
    curTime.innerText = '00:00';
  });

  const seekRel = (d) => {
    audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + d));
  };
  $('back').addEventListener('click', () => seekRel(-5));
  $('forward').addEventListener('click', () => seekRel(5));

  loopBtn.addEventListener('click', () => {
    audio.loop = !audio.loop;
    loopBtn.classList.toggle('active', audio.loop);
  });

  $('speed').addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % speeds.length;
    audio.playbackRate = speeds[speedIdx];
    speedVal.innerText = speeds[speedIdx] + 'x';
  });

  volSlider.addEventListener('input', () => {
    audio.volume = parseFloat(volSlider.value);
    updateVolIcon(audio.volume);
  });

  $('mute').addEventListener('click', () => {
    if (audio.volume > 0) {
      lastVol = audio.volume;
      audio.volume = 0;
      volSlider.value = 0;
    } else {
      audio.volume = lastVol || 0.9;
      volSlider.value = audio.volume;
    }
    updateVolIcon(audio.volume);
  });

  // Kéo / chạm thanh tiến trình (chuột + cảm ứng)
  let seeking = false;
  const seekTo = (e) => {
    if (!audio.duration) return;
    const rect = progress.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * audio.duration;
  };
  progress.addEventListener('pointerdown', (e) => { seeking = true; seekTo(e); });
  window.addEventListener('pointermove', (e) => { if (seeking) seekTo(e); });
  window.addEventListener('pointerup', () => { seeking = false; });

  // Mở / đóng lời bài hát (chỉ gắn khi thẻ nhạc có nút lời bài hát)
  const lyricsBtn = $('lyricsBtn');
  if (lyricsBtn && lyricsDrawer) {
    lyricsBtn.addEventListener('click', () => {
      const open = lyricsDrawer.classList.toggle('open');
      if (lyricsArrow) lyricsArrow.innerText = open ? '▲ Đóng lời' : '▼ Mở lời';
    });
  }
}

// Tự động khởi tạo trình phát nhạc cho tất cả các thẻ .audio-scene-player có data-role="audio"
document.querySelectorAll('.audio-scene-player').forEach((card) => {
  if (card.id && card.id !== 'emmanuelPlayerCard') {
    initSceneAudioPlayer(card.id);
  }
});

// ==============================================
// FLOATING BOTTOM MINI-PLAYER (CHO DIỆN THOẠI & MÁY TÍNH)
// ==============================================
(function initFloatingMiniPlayer() {
  const bar = document.getElementById('floatingMiniPlayer');
  if (!bar) return;

  const titleEl = document.getElementById('miniPlayerTitle');
  const timeEl = document.getElementById('miniPlayerTime');
  const discEl = document.getElementById('miniPlayerDisc');
  const playBtn = document.getElementById('miniPlayerPlayBtn');
  const playSvg = document.getElementById('miniPlayerPlaySvg');
  const speedBtn = document.getElementById('miniPlayerSpeedBtn');
  const stopBtn = document.getElementById('miniPlayerStopBtn');
  const jumpBtn = document.getElementById('miniPlayerJumpBtn');
  const progressBar = document.getElementById('miniPlayerProgressBar');
  const progressFill = document.getElementById('miniPlayerProgressFill');

  const miniSpeeds = [0.75, 1.0, 1.25, 1.5];
  let activeAudio = null;
  let activeCard = null;
  let pausedFromMini = false;

  const formatSpeed = (rate) => {
    const r = Number(rate) || 1;
    return (Number.isInteger(r) ? r.toFixed(1) : String(r)) + 'x';
  };

  const syncMiniSpeed = () => {
    if (!speedBtn || !activeAudio) return;
    const rate = activeAudio.playbackRate || 1;
    const label = formatSpeed(rate);
    speedBtn.textContent = label;
    speedBtn.classList.toggle('speed-modified', Math.abs(rate - 1) > 0.01);
    if (activeCard) {
      const cardSpeedVal = activeCard.querySelector('[data-role="speedVal"], #speedVal');
      if (cardSpeedVal) cardSpeedVal.textContent = label;
    }
  };

  const fmtTime = (s) => {
    if (isNaN(s) || s < 0) return '00:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
  };

  const setPlayIcon = (isPlaying) => {
    if (!playSvg) return;
    if (isPlaying) {
      playSvg.innerHTML = '<rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect>';
    } else {
      playSvg.innerHTML = '<polygon points="7,4 20,12 7,20"></polygon>';
    }
    if (discEl) discEl.classList.toggle('spinning', isPlaying);
  };

  const isCardOffscreen = (card) => {
    if (!card) return true;
    const rect = card.getBoundingClientRect();
    // Nếu đang ở tab Phục trang (rect.width === 0) hoặc thẻ nhạc đã trôi khỏi khung nhìn
    if (rect.width === 0 && rect.height === 0) return true;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    return rect.bottom < 70 || rect.top > vh - 40;
  };

  const syncMiniProgress = () => {
    if (!activeAudio) return;
    const cur = activeAudio.currentTime || 0;
    const dur = activeAudio.duration || 0;
    const pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
    if (progressFill) progressFill.style.width = pct + '%';
    if (timeEl) {
      const statusText = activeAudio.paused ? 'Tạm dừng' : 'Đang phát';
      timeEl.textContent = fmtTime(cur) + ' / ' + (dur > 0 ? fmtTime(dur) : '--:--') + ' • ' + statusText;
    }
  };

  const updateVisibility = () => {
    if (!activeAudio || !activeCard) {
      bar.classList.remove('visible');
      bar.setAttribute('aria-hidden', 'true');
      return;
    }
    const offscreen = isCardOffscreen(activeCard);
    if (!offscreen) {
      // Người dùng đã cuộn lại thấy khung nhạc chính -> ẩn mini-player để đỡ trùng
      pausedFromMini = false;
    }
    const shouldShow = offscreen && (!activeAudio.paused || pausedFromMini);
    bar.classList.toggle('visible', shouldShow);
    bar.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
    if (shouldShow) {
      setPlayIcon(!activeAudio.paused);
      syncMiniProgress();
    }
  };

  const updateMediaSession = (title) => {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title,
        artist: 'Canh Thức Giáng Sinh 2026',
        album: 'Giáo xứ Tân Hưng • Hạt Xóm Mới',
        artwork: [{ src: 'bg-giang-sinh.jpg', sizes: '512x512', type: 'image/jpeg' }]
      });
      navigator.mediaSession.setActionHandler('play', () => {
        if (activeAudio) activeAudio.play().catch(() => {});
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (activeAudio) activeAudio.pause();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        stopActiveAudio();
      });
    } catch (e) {}
  };

  const stopActiveAudio = () => {
    if (!activeAudio) return;
    const card = activeCard;
    const audio = activeAudio;
    pausedFromMini = false;
    audio.pause();
    audio.currentTime = 0;

    // Reset hiển thị thanh tiến trình trên khung nhạc chính
    if (card) {
      const fill = card.querySelector('[data-role="fill"], #progressBarFill');
      const thumb = card.querySelector('[data-role="thumb"], #progressThumb');
      const cur = card.querySelector('[data-role="current"], #audioCurrentTime');
      if (fill) fill.style.width = '0%';
      if (thumb) thumb.style.left = '0%';
      if (cur) cur.textContent = '00:00';
    }

    activeAudio = null;
    activeCard = null;
    if (progressFill) progressFill.style.width = '0%';
    updateVisibility();
  };

  // Gắn sự kiện cho toàn bộ 13 trình phát nhạc trên trang
  document.querySelectorAll('.audio-scene-player').forEach((card) => {
    const audio = card.querySelector('audio');
    if (!audio) return;

    audio.addEventListener('play', () => {
      activeAudio = audio;
      activeCard = card;
      pausedFromMini = false;
      const trackHeading = card.querySelector('.track-title');
      const trackTitle = trackHeading ? trackHeading.textContent.trim() : 'Đang phát nhạc';
      if (titleEl) titleEl.textContent = trackTitle;
      setPlayIcon(true);
      syncMiniProgress();
      syncMiniSpeed();
      updateVisibility();
      updateMediaSession(trackTitle);
    });

    audio.addEventListener('pause', () => {
      if (activeAudio === audio) {
        setPlayIcon(false);
        syncMiniProgress();
        updateVisibility();
      }
    });

    audio.addEventListener('ended', () => {
      if (activeAudio === audio && !audio.loop) {
        pausedFromMini = false;
        activeAudio = null;
        activeCard = null;
        if (progressFill) progressFill.style.width = '0%';
        updateVisibility();
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (activeAudio === audio) syncMiniProgress();
    });

    audio.addEventListener('loadedmetadata', () => {
      if (activeAudio === audio) syncMiniProgress();
    });

    audio.addEventListener('ratechange', () => {
      if (activeAudio === audio) syncMiniSpeed();
    });
  });

  if (speedBtn) {
    speedBtn.addEventListener('click', () => {
      if (!activeAudio) return;
      const curRate = activeAudio.playbackRate || 1;
      let idx = miniSpeeds.findIndex((s) => Math.abs(s - curRate) < 0.05);
      idx = (idx + 1) % miniSpeeds.length;
      activeAudio.playbackRate = miniSpeeds[idx];
      syncMiniSpeed();
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (!activeAudio) return;
      if (activeAudio.paused) {
        pausedFromMini = false;
        activeAudio.play().catch((e) => console.log('Audio playback error:', e));
      } else {
        pausedFromMini = true;
        activeAudio.pause();
      }
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener('click', stopActiveAudio);
  }

  if (jumpBtn) {
    jumpBtn.addEventListener('click', () => {
      if (!activeCard) return;
      if (typeof currentMainTab !== 'undefined' && currentMainTab !== 'script' && typeof switchMainTab === 'function') {
        switchMainTab('script');
      }
      setTimeout(() => {
        activeCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    });
  }

  if (progressBar) {
    progressBar.addEventListener('click', (e) => {
      if (!activeAudio || !activeAudio.duration) return;
      const rect = progressBar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      activeAudio.currentTime = ratio * activeAudio.duration;
      syncMiniProgress();
    });
  }

  window.addEventListener('scroll', updateVisibility, { passive: true });
  window.addEventListener('resize', updateVisibility, { passive: true });
  // Theo dõi khi chuyển giữa tab Kịch bản và tab Phục trang
  const originalSwitchMainTab = window.switchMainTab;
  if (typeof originalSwitchMainTab === 'function') {
    window.switchMainTab = function (...args) {
      const res = originalSwitchMainTab.apply(this, args);
      setTimeout(updateVisibility, 50);
      return res;
    };
  }
})();

// ==============================================
// MUSIC DOWNLOAD LOGIC
// ==============================================
function openDownloadModal() {
  const modal = document.getElementById('musicDownloadModal');
  if (modal) {
    modal.classList.add('active');
    document.body.classList.add('drawer-open');
  }
}

function closeDownloadModal() {
  const modal = document.getElementById('musicDownloadModal');
  if (modal) {
    modal.classList.remove('active');
    document.body.classList.remove('drawer-open');
  }
}

// Xử lý khi nhấn nút tải
function handleDownloadClick(e, el) {
  // Nếu đang mở trang từ file:/// trên máy tính
  if (window.location.protocol === 'file:') {
    e.preventDefault();
    alert(
      "💡 BẠN ĐANG MỞ XEM TRỰC TIẾP TỪ FILE TRÊN MÁY TÍNH (file://):\n\n" +
      "1. Toàn bộ 4 file nhạc đã có sẵn ngay trong thư mục máy của bạn:\n" +
      "   c:\\workplace\\canh-thuc\\\n\n" +
      "2. Trình duyệt chặn chức năng tự động tải khi mở file nội bộ từ ổ cứng.\n\n" +
      "👉 Để tải file về máy như bình thường:\n" +
      "   - Hãy mở trang web chính thức: https://baovuong150.github.io/canh-thuc-2026/\n" +
      "   - Hoặc NHẤP CHUỘT PHẢI vào nút này -> chọn 'Lưu liên kết thành...' (Save link as...)"
    );
    return false;
  }

  // Khi đang mở trên web (https://):
  // Thẻ <a> với thuộc tính download sẽ tự động kích hoạt tính năng tải file của trình duyệt
  return true;
}

// =========================================================================
// FIREBASE REALTIME DATABASE + COSTUME CHECKLIST & LIVE SCRIPT EDITOR
// =========================================================================
const FIREBASE_DB_URL = 'https://canh-thuc-tan-hung-2026-default-rtdb.asia-southeast1.firebasedatabase.app';
const LOCAL_COSTUME_KEY = 'canhThuc2026_costumes_v1';
const LOCAL_SCRIPT_KEY = 'canhThuc2026_scriptEdits_v1';

// Danh sách mặc định đầy đủ 24 nhân vật / nhóm vai suốt 9 cảnh
const DEFAULT_COSTUME_CHARACTERS = [
  {
    id: 'char-1',
    name: '1. Dẫn Chuyện',
    scene: 'Cảnh 1 - Cảnh 9',
    count: 2,
    actor: '',
    note: 'Đọc lời dẫn xuyên suốt 9 cảnh hoạt cảnh',
    items: [
      { id: 'i-101', name: 'Áo dài / Đồng phục phụng vụ trang nghiêm', qty: '2 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-102', name: 'Bìa kẹp kịch bản + Bản in kịch bản chữ to', qty: '2 cuốn', checked: false, note: '', updatedAt: '' },
      { id: 'i-103', name: 'Micro có dây / không dây đọc dẫn', qty: '2 cái', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-2',
    name: '2. Thiên Chúa',
    scene: 'Cảnh 1',
    count: 1,
    actor: '',
    note: 'Phán lời tạo dựng & xét xử Ađam - Evà - Rắn',
    items: [
      { id: 'i-201', name: 'Áo choàng trắng / vàng kim Thiên Chúa', qty: '1 bộ', checked: false, note: 'Nếu xuất hiện trên sân khấu', updatedAt: '' },
      { id: 'i-202', name: 'Micro tạo vang (Echo) hậu trường', qty: '1 cái', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-3',
    name: '3. Ađam',
    scene: 'Cảnh 1',
    count: 1,
    actor: '',
    note: 'Cần 2 bộ: Bộ ban đầu và bộ lá cây mặc nhanh trong cánh gà',
    items: [
      { id: 'i-301', name: 'Trang phục Ađam ban đầu (Vườn Địa Đàng)', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-302', name: 'Trang phục kết bằng lá cây (Sau khi ăn trái cấm)', qty: '1 bộ', checked: false, note: 'Để sẵn ở cánh gà để chạy vào mặc', updatedAt: '' }
    ]
  },
  {
    id: 'char-4',
    name: '4. Evà',
    scene: 'Cảnh 1',
    count: 1,
    actor: '',
    note: 'Cần 2 bộ: Bộ ban đầu, bộ lá cây và đạo cụ trái cấm',
    items: [
      { id: 'i-401', name: 'Trang phục Evà ban đầu (Vườn Địa Đàng)', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-402', name: 'Trang phục kết bằng lá cây (Sau khi ăn trái cấm)', qty: '1 bộ', checked: false, note: 'Để sẵn ở cánh gà', updatedAt: '' },
      { id: 'i-403', name: 'Đạo cụ: Cây cấm + Trái cấm (Táo đỏ)', qty: '2 trái', checked: false, note: 'Treo sẵn trên cây giữa vườn', updatedAt: '' }
    ]
  },
  {
    id: 'char-5',
    name: '5. Con Rắn',
    scene: 'Cảnh 1',
    count: 1,
    actor: '',
    note: 'Cám dỗ Evà ăn trái cấm & bị chúc dữ bò bằng bụng',
    items: [
      { id: 'i-501', name: 'Bộ đồ hóa trang Con Rắn (hoặc áo choàng da rắn)', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-502', name: 'Mũ đầu rắn / Phụ kiện vẽ mặt hóa trang', qty: '1 bộ', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-6',
    name: '6. Muôn Thú (Cừu, Sư Tử, Đại Bàng & Tốp Múa)',
    scene: 'Cảnh 1',
    count: 6,
    actor: '',
    note: 'Vui đùa cùng Ađam & múa bài Địa Cầu Hoan Ca',
    items: [
      { id: 'i-601', name: 'Bộ đồ thú bông: Con Cừu (lông mềm)', qty: '1 bộ', checked: false, note: 'Có thoại "beeeeeeee"', updatedAt: '' },
      { id: 'i-602', name: 'Bộ đồ thú: Sư Tử', qty: '1 bộ', checked: false, note: 'Ađam gọi tên trong thoại', updatedAt: '' },
      { id: 'i-603', name: 'Bộ đồ thú: Đại Bàng (có cánh)', qty: '1 bộ', checked: false, note: 'Ađam gọi tên trong thoại', updatedAt: '' },
      { id: 'i-604', name: 'Trang phục muôn thú / thiên nhiên cho tốp múa Địa Cầu Hoan Ca', qty: '4 - 6 bộ', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-7',
    name: '7. Sứ Thần Gabriel',
    scene: 'Cảnh 2',
    count: 1,
    actor: '',
    note: 'Truyền tin cho Đức Trinh Nữ Maria',
    items: [
      { id: 'i-701', name: 'Áo dài trắng Sứ thần + Đai lưng vàng kim', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-702', name: 'Đôi cánh Thiên thần lớn', qty: '1 cặp', checked: false, note: '', updatedAt: '' },
      { id: 'i-703', name: 'Vòng hào quang đầu + Nhánh hoa huệ trắng', qty: '1 bộ', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-8',
    name: '8. Đức Mẹ Maria',
    scene: 'Cảnh 2, 3, 5, 6, 8, 9',
    count: 1,
    actor: '',
    note: 'Xuất hiện xuyên suốt từ cảnh Truyền Tin tới Hang Đá Bêlem',
    items: [
      { id: 'i-801', name: 'Áo dài trắng trong + Áo choàng xanh lam + Khăn trùm đầu', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-802', name: 'Đai lưng vải + Giày/Sandal cổ điển', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-803', name: 'Đạo cụ: Gối độn bụng bầu (Mặc từ Cảnh 5 Đường tới Bêlem)', qty: '1 cái', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-9',
    name: '9. Bà Elizabeth (Ê-li-sa-bét)',
    scene: 'Cảnh 3',
    count: 1,
    actor: '',
    note: 'Đón Đức Maria thăm viếng, múa Magnificat & sinh bé Gioan',
    items: [
      { id: 'i-901', name: 'Trang phục phụ nữ Do Thái lớn tuổi + Khăn trùm đầu', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-902', name: 'Đạo cụ: Độn bụng bầu 6 tháng (Đầu Cảnh 3)', qty: '1 cái', checked: false, note: 'Tháo ra ở nửa sau Cảnh 3 khi sinh bé', updatedAt: '' },
      { id: 'i-903', name: 'Đạo cụ: Búp bê Em bé Gioan + Khăn quấn trẻ sơ sinh', qty: '1 bộ', checked: false, note: 'Dùng trong cảnh đặt tên Gioan', updatedAt: '' }
    ]
  },
  {
    id: 'char-10',
    name: '10. Ông Da-ca-ri-a',
    scene: 'Cảnh 3',
    count: 1,
    actor: '',
    note: 'Bị câm, ra hiệu xin tấm bảng viết "Tên cháu là Gio-an"',
    items: [
      { id: 'i-1001', name: 'Áo choàng Tư tế / Ông già Do Thái + Khăn trùm', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1002', name: 'Râu tóc giả bạc trắng', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1003', name: 'Đạo cụ quan trọng: Tấm bảng viết + Phấn / Bút lông to', qty: '1 bộ', checked: false, note: 'Để Họ hàng 1 chạy vào lấy đưa ông viết', updatedAt: '' }
    ]
  },
  {
    id: 'char-11',
    name: '11. Họ Hàng 1 (Gia tộc Da-ca-ri-a)',
    scene: 'Cảnh 3',
    count: 1,
    actor: '',
    note: 'Chúc mừng và chạy đi lấy tấm bảng cho ông Da-ca-ri-a',
    items: [
      { id: 'i-1101', name: 'Áo choàng dân làng Do Thái + Khăn trùm đầu + Đai lưng', qty: '1 bộ', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-12',
    name: '12. Họ Hàng 2 (Gia tộc Da-ca-ri-a)',
    scene: 'Cảnh 3',
    count: 1,
    actor: '',
    note: 'Gợi ý lấy tên cha đặt cho con đầu lòng',
    items: [
      { id: 'i-1201', name: 'Áo choàng dân làng Do Thái + Khăn trùm đầu + Đai lưng', qty: '1 bộ', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-13',
    name: '13. Họ Hàng 3 & Người Báo Tin',
    scene: 'Cảnh 3',
    count: 2,
    actor: '',
    note: 'Từ cánh gà chạy ra báo tin sinh bé trai & hỏi đặt tên',
    items: [
      { id: 'i-1301', name: 'Bộ trang phục dân làng Do Thái (Nam/Nữ)', qty: '2 bộ', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-14',
    name: '14. Lính La Mã 1 (Đọc chiếu chỉ)',
    scene: 'Cảnh 4',
    count: 1,
    actor: '',
    note: 'Hô "Loa loa loa loa" và đọc lệnh Hoàng đế Cê-da-au-gut-tô',
    items: [
      { id: 'i-1401', name: 'Giáp Lính La Mã + Áo choàng đỏ + Mũ giáp sắt', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1402', name: 'Đạo cụ: Loa cầm tay cổ điển', qty: '1 cái', checked: false, note: '', updatedAt: '' },
      { id: 'i-1403', name: 'Đạo cụ: Cuộn chiếu chỉ Hoàng đế Cê-da-au-gut-tô', qty: '1 cuộn', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-15',
    name: '15. Lính La Mã 2 (Gõ chiêng hài hước)',
    scene: 'Cảnh 4',
    count: 1,
    actor: '',
    note: 'Gõ "beng beng" và đọc nhại "Si-đa-ăn-bát-tô"',
    items: [
      { id: 'i-1501', name: 'Giáp Lính La Mã + Mũ giáp', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1502', name: 'Đạo cụ: Chiêng đồng + Dùi gõ chiêng', qty: '1 bộ', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-16',
    name: '16. Thánh Giuse',
    scene: 'Cảnh 5, 6, 8, 9',
    count: 1,
    actor: '',
    note: 'Đưa Đức Maria đi Bêlem, hát Emmanuel, gõ cửa Quán trọ',
    items: [
      { id: 'i-1601', name: 'Áo dài trong + Áo choàng nâu/kem + Khăn trùm đầu + Đai', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1602', name: 'Râu giả Thánh Giuse + Sandal đi đường', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1603', name: 'Đạo cụ: Gậy gỗ đi đường + Túi vải đeo vai / Đèn bão', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1604', name: 'Đạo cụ: 1 Nén vàng (đưa ra khi xin trọ ở Cảnh 6)', qty: '1 miếng', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-17',
    name: '17. Ông Chủ Quán Trọ',
    scene: 'Cảnh 6',
    count: 1,
    actor: '',
    note: 'Ngồi đọc Kinh Thánh trong khi bảo vợ đếm vàng',
    items: [
      { id: 'i-1701', name: 'Trang phục Ông chủ quán giàu có (Áo gấm/choàng + Mũ Do Thái)', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1702', name: 'Đạo cụ: Quyển Kinh Thánh / Cuộn sách cổ', qty: '1 quyển', checked: false, note: 'Đạo cụ bắt buộc trong thoại', updatedAt: '' },
      { id: 'i-1703', name: 'Đạo cụ sân khấu: Bàn ghế quán trọ', qty: '1 bộ', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-18',
    name: '18. Bà Chủ Quán Trọ',
    scene: 'Cảnh 6',
    count: 1,
    actor: '',
    note: 'Rửa bát, đếm 18 miếng vàng, ghi sổ và đuổi khách nghèo',
    items: [
      { id: 'i-1801', name: 'Trang phục Bà chủ quán trọ đanh đá, sang trọng', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1802', name: 'Đạo cụ: 18 Miếng vàng giả + Túi/Hộp đựng tiền vàng', qty: '18 miếng', checked: false, note: 'Trong thoại đếm đúng 18 miếng vàng', updatedAt: '' },
      { id: 'i-1803', name: 'Đạo cụ: Sổ kết toán + Bút ghi sổ + Mấy cái bát rửa', qty: '1 bộ', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-19',
    name: '19. Mục Đồng 1',
    scene: 'Cảnh 3, 7',
    count: 1,
    actor: '',
    note: 'Lùa chiên, mời em uống nước và dẫn đoàn đi Bêlem',
    items: [
      { id: 'i-1901', name: 'Trang phục Mục đồng chăn chiên + Khăn trùm đầu + Gậy', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-1902', name: 'Đạo cụ: Bình đựng nước uống (mời Mục đồng 2)', qty: '1 bình', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-20',
    name: '20. Mục Đồng 2',
    scene: 'Cảnh 3, 7',
    count: 1,
    actor: '',
    note: 'Mời anh ăn uống nghỉ ngơi bên đống lửa',
    items: [
      { id: 'i-2001', name: 'Trang phục Mục đồng chăn chiên + Khăn trùm đầu + Gậy', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-2002', name: 'Đạo cụ: Túi lương thực / Bánh mì giả ăn tối', qty: '1 túi', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-21',
    name: '21. Mục Đồng 3 & Tốp Múa Mục Đồng',
    scene: 'Cảnh 3, 7',
    count: 6,
    actor: '',
    note: 'Múa bài Magnificat (Cảnh 3) & bài Trời Cao (Cảnh 7)',
    items: [
      { id: 'i-2101', name: 'Trang phục Mục đồng 3 + Các bộ đồ tốp múa Mục đồng', qty: '6 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-2102', name: 'Đạo cụ Cảnh 7: Đống củi + Đèn lửa trại giả', qty: '1 bộ', checked: false, note: 'Nhóm lửa ngồi nghỉ ngơi', updatedAt: '' },
      { id: 'i-2103', name: 'Đạo cụ Cảnh 7: Mô hình đàn chiên / cừu bông', qty: '3 - 5 con', checked: false, note: '', updatedAt: '' }
    ]
  },
  {
    id: 'char-22',
    name: '22. Vua 1 (Ba Vua Phương Đông)',
    scene: 'Cảnh 8, 9',
    count: 1,
    actor: '',
    note: 'Theo ánh sao lạ tìm Vua Bình An & dâng Vàng ròng',
    items: [
      { id: 'i-2201', name: 'Áo choàng Hoàng gia Vua 1 + Vương miện + Râu giả', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-2202', name: 'Đạo cụ Lễ vật 1: Tráp / Hộp đựng VÀNG RÒNG', qty: '1 hộp', checked: false, note: 'Dâng ở Cảnh 9', updatedAt: '' }
    ]
  },
  {
    id: 'char-23',
    name: '23. Vua 2 (Ba Vua Phương Đông)',
    scene: 'Cảnh 8, 9',
    count: 1,
    actor: '',
    note: 'Gặp Vua 1 trên đường đi Bêlem & dâng Mộc dược',
    items: [
      { id: 'i-2301', name: 'Áo choàng Hoàng gia Vua 2 + Vương miện + Râu giả', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-2302', name: 'Đạo cụ Lễ vật 2: Bình / Hộp đựng MỘC DƯỢC', qty: '1 hộp', checked: false, note: 'Dâng ở Cảnh 9', updatedAt: '' }
    ]
  },
  {
    id: 'char-24',
    name: '24. Vua 3, Tốp Thiên Thần & Hang Đá Chúa Hài Đồng',
    scene: 'Cảnh 7, 8, 9',
    count: 5,
    actor: '',
    note: 'Vua 3 dâng Nhũ hương, Thiên thần báo tin & Rước Chúa Hài Đồng',
    items: [
      { id: 'i-2401', name: 'Áo choàng Hoàng gia Vua 3 + Vương miện + Râu giả', qty: '1 bộ', checked: false, note: '', updatedAt: '' },
      { id: 'i-2402', name: 'Đạo cụ Lễ vật 3: Lư / Hộp đựng NHŨ HƯƠNG', qty: '1 hộp', checked: false, note: 'Dâng ở Cảnh 9', updatedAt: '' },
      { id: 'i-2403', name: 'Trang phục + Cánh + Vòng hào quang cho Tốp Thiên Thần (Cảnh 7 & 9)', qty: '4 - 6 bộ', checked: false, note: 'Hát Cùng Đi Bêlem & Joy to the World', updatedAt: '' },
      { id: 'i-2404', name: 'Tượng Chúa Hài Đồng + Máng cỏ + Rơm + Khăn trắng bọc Chúa', qty: '1 bộ', checked: false, note: 'Rước Chúa Hài Đồng lên hang đá', updatedAt: '' },
      { id: 'i-2405', name: 'Đạo cụ: Ngôi Sao Lạ phát sáng dẫn đường cho Ba Vua', qty: '1 cái', checked: false, note: '', updatedAt: '' }
    ]
  }
];

let costumeCharacters = [];
let scriptCustomEdits = {};
let originalScriptSnapshot = {};
let costumeStatusFilter = 'all';
let costumeSceneFilterVal = 'all';
let costumeCurrentPage = 1;
let costumePageSize = 6;
let activeTocCharId = null;
let editingCharId = null;
let isScriptEditMode = false;
let fbDb = null;
let fbCostumesRef = null;
let fbScriptRef = null;
let isApplyingRemoteCostumes = false;
let isApplyingRemoteScript = false;

// Hiển thị Toast thông báo gọn nhẹ
let toastTimer = null;
function showAppToast(message) {
  const toast = document.getElementById('appToast');
  if (!toast) return;
  toast.innerHTML = message;
  toast.classList.add('active');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('active');
  }, 2600);
}

// Cập nhật trạng thái chấm kết nối Firebase trên thanh công cụ
function setFirebaseStatusUI(state, text) {
  const dot = document.getElementById('firebaseSyncDot');
  const label = document.getElementById('firebaseSyncText');
  if (dot) {
    dot.classList.remove('online', 'offline');
    if (state === 'online') dot.classList.add('online');
    if (state === 'offline') dot.classList.add('offline');
  }
  if (label) label.innerText = text;
}

// Chuẩn hóa dữ liệu mảng nhân vật & mảng items từ Firebase (vì Firebase đôi khi trả object thay vì array)
function normalizeCharactersArray(raw) {
  if (!raw) return null;
  const arr = Array.isArray(raw) ? raw : Object.values(raw);
  if (!arr.length) return null;
  return arr.filter(Boolean).map((ch, idx) => {
    const rawItems = ch.items ? (Array.isArray(ch.items) ? ch.items : Object.values(ch.items)) : [];
    const cleanName = String(ch.name || ('Nhân vật ' + (idx + 1))).replace(/^\d+\.\s*/, '').trim();
    return {
      id: ch.id || ('char-' + (idx + 1)),
      name: cleanName || ('Nhân vật ' + (idx + 1)),
      scene: ch.scene || 'Cảnh 1',
      count: Number(ch.count) > 0 ? Number(ch.count) : 1,
      actor: ch.actor || '',
      note: ch.note || '',
      items: rawItems.filter(Boolean).map((it, iIdx) => ({
        id: it.id || ('item-' + Date.now() + '-' + iIdx),
        name: it.name || 'Món phục trang',
        qty: it.qty || '1 bộ',
        checked: Boolean(it.checked),
        note: it.note || '',
        updatedAt: it.updatedAt || ''
      }))
    };
  });
}

// Lưu dữ liệu Phục trang lên Firebase (kèm REST API dự phòng + LocalStorage)
let saveCostumesTimeout = null;
function persistCostumesData(immediate = false) {
  try {
    localStorage.setItem(LOCAL_COSTUME_KEY, JSON.stringify(costumeCharacters));
  } catch (e) {}

  updateCostumeStatsUI();

  const pushToCloud = () => {
    const payload = {
      updatedAt: new Date().toISOString(),
      characters: costumeCharacters
    };

    if (fbCostumesRef) {
      fbCostumesRef.set(payload)
        .then(() => setFirebaseStatusUI('online', 'Đã lưu Firebase'))
        .catch(() => saveCostumesViaRest(payload));
    } else {
      saveCostumesViaRest(payload);
    }
  };

  if (immediate) {
    if (saveCostumesTimeout) clearTimeout(saveCostumesTimeout);
    pushToCloud();
  } else {
    if (saveCostumesTimeout) clearTimeout(saveCostumesTimeout);
    saveCostumesTimeout = setTimeout(pushToCloud, 350);
  }
}

function saveCostumesViaRest(payload) {
  fetch(FIREBASE_DB_URL + '/canhThuc2026/costumesData.json', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
    .then(res => {
      if (res.ok) setFirebaseStatusUI('online', 'Đã đồng bộ Cloud');
      else setFirebaseStatusUI('offline', 'Lưu tạm trên máy');
    })
    .catch(() => setFirebaseStatusUI('offline', 'Đang lưu offline'));
}

// Khởi tạo Firebase Realtime Database
function initFirebaseRealtimeSync() {
  // Nạp tạm từ localStorage hoặc mặc định để hiển thị ngay lập tức 0ms
  try {
    const cached = localStorage.getItem(LOCAL_COSTUME_KEY);
    if (cached) {
      const parsed = normalizeCharactersArray(JSON.parse(cached));
      if (parsed && parsed.length) costumeCharacters = parsed;
    }
  } catch (e) {}

  if (!costumeCharacters.length) {
    costumeCharacters = JSON.parse(JSON.stringify(DEFAULT_COSTUME_CHARACTERS));
  }
  renderCostumeCards();
  updateCostumeStatsUI();

  // Gán khóa định danh tự động cho từng dòng kịch bản & nhạc để cho phép sửa trực tiếp
  assignEditableScriptKeys();

  try {
    if (typeof firebase !== 'undefined' && firebase.initializeApp) {
      if (!firebase.apps.length) {
        firebase.initializeApp({
          databaseURL: FIREBASE_DB_URL,
          projectId: 'canh-thuc-tan-hung-2026'
        });
      }
      fbDb = firebase.database();
      fbCostumesRef = fbDb.ref('canhThuc2026/costumesData');
      fbScriptRef = fbDb.ref('canhThuc2026/scriptEdits');

      // Lắng nghe trạng thái kết nối thực tế tới máy chủ Firebase
      fbDb.ref('.info/connected').on('value', (snap) => {
        if (snap.val() === true) {
          setFirebaseStatusUI('online', 'Đồng bộ trực tiếp');
        }
      });

      // Lắng nghe dữ liệu Phục trang thay đổi theo thời gian thực
      fbCostumesRef.on('value', (snapshot) => {
        const val = snapshot.val();
        if (val && val.characters) {
          const normalized = normalizeCharactersArray(val.characters);
          if (normalized && normalized.length) {
            isApplyingRemoteCostumes = true;
            costumeCharacters = normalized;
            try {
              localStorage.setItem(LOCAL_COSTUME_KEY, JSON.stringify(costumeCharacters));
            } catch (e) {}
            // Chỉ vẽ lại toàn bộ nếu người dùng không đang gõ dở trong ô input của trang phục trang
            const activeEl = document.activeElement;
            const isTypingInCostume = activeEl && activeEl.closest && activeEl.closest('#costumeCharactersGrid') && activeEl.tagName === 'INPUT' && activeEl.type === 'text';
            if (!isTypingInCostume) {
              renderCostumeCards();
            }
            updateCostumeStatsUI();
            setFirebaseStatusUI('online', 'Đồng bộ trực tiếp');
            isApplyingRemoteCostumes = false;
          }
        } else {
          // Database trên Firebase đang trống (null) -> Tự động đẩy danh sách 24 nhân vật gốc lên Firebase lần đầu!
          persistCostumesData(true);
        }
      }, (err) => {
        console.warn('Firebase SDK listener fallback to REST:', err);
        fetchInitialFromRest();
      });

      // Lắng nghe dữ liệu Chỉnh sửa Kịch bản & Nhạc theo thời gian thực
      fbScriptRef.on('value', (snapshot) => {
        const val = snapshot.val();
        if (val && typeof val === 'object') {
          isApplyingRemoteScript = true;
          scriptCustomEdits = val;
          applyScriptEditsToDOM(scriptCustomEdits);
          isApplyingRemoteScript = false;
        } else {
          scriptCustomEdits = {};
        }
      });
    } else {
      fetchInitialFromRest();
    }
  } catch (err) {
    console.warn('Firebase init error, using REST API fallback:', err);
    fetchInitialFromRest();
  }
}

function fetchInitialFromRest() {
  fetch(FIREBASE_DB_URL + '/canhThuc2026.json')
    .then(r => r.json())
    .then(data => {
      if (data && data.costumesData && data.costumesData.characters) {
        const normalized = normalizeCharactersArray(data.costumesData.characters);
        if (normalized) {
          costumeCharacters = normalized;
          renderCostumeCards();
          updateCostumeStatsUI();
        }
      } else {
        persistCostumesData(true);
      }
      if (data && data.scriptEdits) {
        scriptCustomEdits = data.scriptEdits;
        applyScriptEditsToDOM(scriptCustomEdits);
      }
      setFirebaseStatusUI('online', 'Đã kết nối Cloud');
    })
    .catch(() => {
      setFirebaseStatusUI('offline', 'Chế độ Offline');
    });
}

// =========================================================================
// CHUYỂN ĐỔI GIỮA TRANG KỊCH BẢN & TRANG KIỂM TRA PHỤC TRANG
// =========================================================================
let currentMainTab = 'script';

function switchMainTab(tabName) {
  currentMainTab = tabName;
  const scriptLayout = document.getElementById('scriptLayoutContainer');
  const costumePage = document.getElementById('costumePageContainer');
  const costumeBtn = document.getElementById('costumeTabBtn');
  const costumeBtnLabel = document.getElementById('costumeTabBtnLabel');
  const scriptSearchBox = document.getElementById('scriptSearchBox');

  if (tabName === 'costume') {
    if (scriptLayout) scriptLayout.style.display = 'none';
    if (costumePage) costumePage.style.display = 'flex';
    if (costumeBtn) costumeBtn.classList.add('active');
    if (costumeBtnLabel) costumeBtnLabel.innerText = 'Xem Kịch bản';
    if (scriptSearchBox) scriptSearchBox.style.display = 'none';
    renderCostumeCards();
    updateCostumeStatsUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    if (scriptLayout) scriptLayout.style.display = 'flex';
    if (costumePage) costumePage.style.display = 'none';
    if (costumeBtn) costumeBtn.classList.remove('active');
    if (costumeBtnLabel) costumeBtnLabel.innerText = 'Phục trang';
    if (scriptSearchBox) scriptSearchBox.style.display = 'inline-flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function toggleCostumePage() {
  if (currentMainTab === 'costume') {
    switchMainTab('script');
  } else {
    switchMainTab('costume');
  }
}

// =========================================================================
// RENDER & THỐNG KÊ BẢNG KIỂM TRA PHỤC TRANG - ĐẠO CỤ
// =========================================================================
function updateCostumeStatsUI() {
  const totalChars = costumeCharacters.length;
  let totalActors = 0;
  let totalItems = 0;
  let checkedItems = 0;
  let readyChars = 0;

  costumeCharacters.forEach(ch => {
    totalActors += (Number(ch.count) || 1);
    const items = ch.items || [];
    totalItems += items.length;
    const doneCount = items.filter(i => i.checked).length;
    checkedItems += doneCount;
    if (items.length > 0 && doneCount === items.length) {
      readyChars++;
    }
  });

  const percent = totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.innerText = val;
  };

  setTxt('statTotalChars', totalChars);
  setTxt('statTotalChars2', totalChars);
  setTxt('heroCharCount', totalChars);
  setTxt('statTotalActors', 'Tổng số ~' + totalActors + ' người diễn');
  setTxt('statCheckedCount', checkedItems);
  setTxt('statTotalItemsCount', totalItems);
  setTxt('statRemainingItems', (totalItems - checkedItems) === 0 ? 'Đã chuẩn bị đủ 100%' : ('Còn thiếu ' + (totalItems - checkedItems) + ' món cần chuẩn bị'));
  setTxt('statReadyChars', readyChars);
  setTxt('statPendingChars', (totalChars - readyChars) === 0 ? 'Tất cả nhân vật đã đủ đồ!' : ('Còn ' + (totalChars - readyChars) + ' nhân vật chưa đủ đồ'));
  setTxt('statOverallPercent', percent + '%');
  setTxt('toolbarCostumeProgress', checkedItems + '/' + totalItems);
  setTxt('sidebarCostumeProgress', checkedItems + '/' + totalItems);

  const bar = document.getElementById('statOverallBar');
  if (bar) bar.style.width = percent + '%';
}

function setCostumeStatusFilter(status, btnEl) {
  costumeStatusFilter = status;
  costumeCurrentPage = 1;
  document.querySelectorAll('.costume-status-pills .status-pill').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  renderCostumeCards();
}

function onCostumeFilterChange() {
  costumeCurrentPage = 1;
  renderCostumeCards();
}

function selectCostumeScene(sceneVal, linkEl) {
  costumeSceneFilterVal = sceneVal;
  costumeCurrentPage = 1;
  document.querySelectorAll('#costumeSceneTocList .scene-nav-link').forEach(a => a.classList.remove('active'));
  if (linkEl) linkEl.classList.add('active');
  closeMobileSidebar();
  renderCostumeCards();
}

function goToCostumePage(pageNum) {
  costumeCurrentPage = pageNum;
  renderCostumeCards();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function changeCostumePageSize(newSize) {
  costumePageSize = Number(newSize) || 6;
  costumeCurrentPage = 1;
  renderCostumeCards();
}

function jumpToCostumeCharacter(charId) {
  activeTocCharId = charId;
  const filtered = getFilteredCostumeCharacters();
  const idx = filtered.findIndex(c => c.id === charId);
  if (idx !== -1) {
    const targetPage = Math.floor(idx / costumePageSize) + 1;
    costumeCurrentPage = targetPage;
    renderCostumeCards();
    closeMobileSidebar();
    setTimeout(() => {
      const cardEl = document.getElementById('costume-card-' + charId);
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  }
}

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function toggleEditCharacterInline(charId) {
  if (editingCharId === charId) {
    editingCharId = null;
  } else {
    editingCharId = charId;
  }
  renderCostumeCards();
}

function getFilteredCostumeCharacters() {
  const searchInput = document.getElementById('costumeSearchInput');
  const query = (searchInput ? searchInput.value : '').trim().toLowerCase();

  return costumeCharacters.filter(ch => {
    const items = ch.items || [];
    const doneCount = items.filter(i => i.checked).length;
    const isAllReady = items.length > 0 && doneCount === items.length;

    if (costumeStatusFilter === 'done' && !isAllReady) return false;
    if (costumeStatusFilter === 'missing' && isAllReady) return false;

    if (costumeSceneFilterVal !== 'all') {
      const num = costumeSceneFilterVal.replace('Cảnh ', '').trim();
      const sceneStr = (ch.scene || '').toLowerCase();
      const matchesScene = sceneStr.includes(costumeSceneFilterVal.toLowerCase()) ||
        sceneStr.includes('cảnh 1 - cảnh 9') ||
        new RegExp('\\b' + num + '\\b').test(sceneStr);
      if (!matchesScene) return false;
    }

    if (query) {
      const hayChar = ((ch.name || '') + ' ' + (ch.scene || '') + ' ' + (ch.actor || '') + ' ' + (ch.note || '')).toLowerCase();
      const hayItems = items.map(it => (it.name || '') + ' ' + (it.note || '') + ' ' + (it.qty || '')).join(' ').toLowerCase();
      if (!hayChar.includes(query) && !hayItems.includes(query)) return false;
    }

    return true;
  });
}

function renderCostumeSidebarTOC(filteredChars) {
  const tocAllBadge = document.getElementById('tocAllCountBadge');
  if (tocAllBadge) tocAllBadge.innerText = costumeCharacters.length;

  const charTocList = document.getElementById('costumeCharTocList');
  if (!charTocList) return;

  if (!filteredChars.length) {
    charTocList.innerHTML = `<li style="font-size: 0.82rem; color: var(--text-muted); padding: 6px 8px;">Không có nhân vật</li>`;
    return;
  }

  charTocList.innerHTML = filteredChars.map(ch => {
    const items = ch.items || [];
    const doneCount = items.filter(i => i.checked).length;
    const isAllReady = items.length > 0 && doneCount === items.length;
    const isActive = (activeTocCharId === ch.id);
    const cleanTitle = (ch.name || '').replace(/^\d+\.\s*/, '');

    return `
      <li>
        <a href="#costume-card-${escapeHtmlAttr(ch.id)}"
           class="scene-nav-link ${isActive ? 'active' : ''}"
           onclick="jumpToCostumeCharacter('${escapeHtmlAttr(ch.id)}'); return false;">
          <span class="scene-nav-text">${escapeHtmlAttr(cleanTitle)}</span>
          <span class="scene-music-badge ${isAllReady ? 'toc-done' : ''}">${doneCount}/${items.length}</span>
        </a>
      </li>
    `;
  }).join('');
}

function renderCostumePagination(totalCount, totalPages) {
  const bar = document.getElementById('costumePaginationBar');
  if (!bar) return;

  if (totalCount === 0) {
    bar.innerHTML = '';
    return;
  }

  const startIdx = (costumeCurrentPage - 1) * costumePageSize + 1;
  const endIdx = Math.min(totalCount, costumeCurrentPage * costumePageSize);

  let pageBtns = '';
  for (let p = 1; p <= totalPages; p++) {
    pageBtns += `
      <button class="page-num-btn ${p === costumeCurrentPage ? 'active' : ''}"
        onclick="goToCostumePage(${p})">${p}</button>
    `;
  }

  bar.innerHTML = `
    <div class="pagination-info">
      Hiển thị <strong>${startIdx}–${endIdx}</strong> trong tổng số <strong>${totalCount}</strong> nhân vật
    </div>
    <div class="pagination-controls">
      <button class="page-nav-btn" ${costumeCurrentPage <= 1 ? 'disabled' : ''}
        onclick="goToCostumePage(${costumeCurrentPage - 1})">← Trước</button>
      <div class="page-numbers-group">${pageBtns}</div>
      <button class="page-nav-btn" ${costumeCurrentPage >= totalPages ? 'disabled' : ''}
        onclick="goToCostumePage(${costumeCurrentPage + 1})">Sau →</button>
      <select class="page-size-select" onchange="changeCostumePageSize(this.value)" title="Số nhân vật mỗi trang">
        <option value="6" ${costumePageSize === 6 ? 'selected' : ''}>6 / trang</option>
        <option value="12" ${costumePageSize === 12 ? 'selected' : ''}>12 / trang</option>
        <option value="999" ${costumePageSize >= 999 ? 'selected' : ''}>Tất cả</option>
      </select>
    </div>
  `;
}

function renderCostumeCards() {
  const grid = document.getElementById('costumeCharactersGrid');
  if (!grid) return;

  const filtered = getFilteredCostumeCharacters();
  renderCostumeSidebarTOC(filtered);

  const totalCount = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / costumePageSize));
  if (costumeCurrentPage > totalPages) costumeCurrentPage = totalPages;
  if (costumeCurrentPage < 1) costumeCurrentPage = 1;

  if (!totalCount) {
    grid.innerHTML = `
      <div class="simple-empty-box">
        <p>Không tìm thấy nhân vật hoặc món đồ nào phù hợp.</p>
      </div>
    `;
    renderCostumePagination(0, 1);
    return;
  }

  const startIndex = (costumeCurrentPage - 1) * costumePageSize;
  const pageItems = filtered.slice(startIndex, startIndex + costumePageSize);

  grid.innerHTML = pageItems.map(ch => {
    const items = ch.items || [];
    const doneCount = items.filter(i => i.checked).length;
    const isAllReady = items.length > 0 && doneCount === items.length;
    const isEditing = (editingCharId === ch.id);
    const isHighlighted = (activeTocCharId === ch.id);
    const isCollapsed = Boolean(window._collapsedCharIds && window._collapsedCharIds[ch.id]);

    // Chế độ mặc định: Danh sách tích chọn phẳng, sạch sẽ, dễ nhìn nhất
    if (!isEditing) {
      const cleanItemsHtml = items.map(it => `
        <label class="simple-check-row ${it.checked ? 'is-checked' : ''}">
          <input type="checkbox" class="simple-checkbox"
            ${it.checked ? 'checked' : ''}
            onchange="toggleCostumeItemCheck('${escapeHtmlAttr(ch.id)}', '${escapeHtmlAttr(it.id)}', this.checked)">
          <span class="simple-item-name">${escapeHtmlAttr(it.name)}</span>
          ${it.note ? `<span class="simple-item-note">(${escapeHtmlAttr(it.note)})</span>` : ''}
          <span class="simple-item-qty">${escapeHtmlAttr(it.qty)}</span>
        </label>
      `).join('');

      return `
        <div id="costume-card-${escapeHtmlAttr(ch.id)}" class="simple-char-block ${isAllReady ? 'is-complete' : ''} ${isHighlighted ? 'toc-focused' : ''} ${isCollapsed ? 'char-collapsed' : ''}">
          <div class="simple-char-header">
            <div class="simple-char-info" onclick="toggleCollapseCharBlock('${escapeHtmlAttr(ch.id)}')" style="cursor: pointer;" title="Nhấp để thu gọn / mở rộng">
              <svg class="char-collapse-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
              <span class="simple-char-name">${escapeHtmlAttr(ch.name)}</span>
              <span class="simple-char-meta">${escapeHtmlAttr(ch.scene)} &bull; ${escapeHtmlAttr(ch.count)} người${ch.actor ? ' &bull; ' + escapeHtmlAttr(ch.actor) : ''}</span>
            </div>
            <div class="simple-char-right">
              <span class="simple-progress-badge ${isAllReady ? 'done' : ''}">${doneCount}/${items.length}</span>
              <button class="simple-edit-toggle-btn" onclick="toggleEditCharacterInline('${escapeHtmlAttr(ch.id)}')">
                Sửa
              </button>
            </div>
          </div>
          <div class="simple-items-wrap">
            ${cleanItemsHtml}
          </div>
        </div>
      `;
    }

    // Chế độ chỉnh sửa (Chỉ mở ra cho đúng 1 nhân vật khi bấm "Sửa")
    const editItemsHtml = items.map(it => `
      <div class="simple-edit-item-row">
        <input type="text" class="simple-input flex-1"
          value="${escapeHtmlAttr(it.name)}"
          placeholder="Tên phục trang / đạo cụ"
          onchange="updateCostumeItemField('${escapeHtmlAttr(ch.id)}', '${escapeHtmlAttr(it.id)}', 'name', this.value)">
        <input type="text" class="simple-input w-qty"
          value="${escapeHtmlAttr(it.qty)}"
          placeholder="Số lượng"
          onchange="updateCostumeItemField('${escapeHtmlAttr(ch.id)}', '${escapeHtmlAttr(it.id)}', 'qty', this.value)">
        <input type="text" class="simple-input w-note"
          value="${escapeHtmlAttr(it.note)}"
          placeholder="Ghi chú (ai giữ...)"
          onchange="updateCostumeItemField('${escapeHtmlAttr(ch.id)}', '${escapeHtmlAttr(it.id)}', 'note', this.value)">
        <button class="simple-del-btn" title="Xóa món này"
          onclick="deleteCostumeItem('${escapeHtmlAttr(ch.id)}', '${escapeHtmlAttr(it.id)}')">✕</button>
      </div>
    `).join('');

    return `
      <div id="costume-card-${escapeHtmlAttr(ch.id)}" class="simple-char-block is-editing">
        <div class="simple-edit-header">
          <div class="simple-edit-char-fields">
            <input type="text" class="simple-input char-title-edit"
              value="${escapeHtmlAttr(ch.name)}"
              placeholder="Tên nhân vật"
              onchange="updateCharacterField('${escapeHtmlAttr(ch.id)}', 'name', this.value)">
            <input type="text" class="simple-input w-scene"
              value="${escapeHtmlAttr(ch.scene)}"
              placeholder="Cảnh"
              onchange="updateCharacterField('${escapeHtmlAttr(ch.id)}', 'scene', this.value)">
            <input type="number" class="simple-input w-count"
              min="1" value="${escapeHtmlAttr(ch.count)}"
              title="Số người"
              onchange="updateCharacterField('${escapeHtmlAttr(ch.id)}', 'count', this.value)">
            <input type="text" class="simple-input w-actor"
              value="${escapeHtmlAttr(ch.actor)}"
              placeholder="Người đóng vai..."
              onchange="updateCharacterField('${escapeHtmlAttr(ch.id)}', 'actor', this.value)">
          </div>
          <div class="simple-char-right">
            <button class="simple-del-char-btn" onclick="deleteCharacterCard('${escapeHtmlAttr(ch.id)}')">Xóa vai</button>
            <button class="simple-done-btn" onclick="toggleEditCharacterInline('${escapeHtmlAttr(ch.id)}')">Xong</button>
          </div>
        </div>

        <div class="simple-edit-items-list">
          ${editItemsHtml}
        </div>

        <div class="simple-add-item-row">
          <input type="text" class="simple-input flex-1" id="newItemName_${escapeHtmlAttr(ch.id)}"
            placeholder="+ Nhập tên món phục trang / đạo cụ mới..."
            onkeydown="if(event.key === 'Enter') addCostumeItemInline('${escapeHtmlAttr(ch.id)}')">
          <input type="text" class="simple-input w-qty" id="newItemQty_${escapeHtmlAttr(ch.id)}"
            value="1 bộ" placeholder="Số lượng"
            onkeydown="if(event.key === 'Enter') addCostumeItemInline('${escapeHtmlAttr(ch.id)}')">
          <button class="simple-add-btn" onclick="addCostumeItemInline('${escapeHtmlAttr(ch.id)}')">+ Thêm món</button>
        </div>
      </div>
    `;
  }).join('');

  renderCostumePagination(totalCount, totalPages);
}

// =========================================================================
// CÁC HÀM THAO TÁC CRUD TRÊN NHÂN VẬT & MÓN PHỤC TRANG
// =========================================================================
function getNowTimeShort() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  return `${hh}:${mm} ${dd}/${mo}`;
}

function toggleCostumeItemCheck(charId, itemId, isChecked) {
  const ch = costumeCharacters.find(c => c.id === charId);
  if (!ch || !ch.items) return;
  const item = ch.items.find(i => i.id === itemId);
  if (!item) return;

  item.checked = Boolean(isChecked);
  item.updatedAt = isChecked ? getNowTimeShort() : '';

  renderCostumeCards();
  persistCostumesData(true);
  showAppToast(isChecked ? `Đã tích có trong kho: <strong>${item.name}</strong>` : `Đã bỏ tích: <strong>${item.name}</strong>`);
}

function checkAllItemsForCharacter(charId, targetState) {
  const ch = costumeCharacters.find(c => c.id === charId);
  if (!ch || !ch.items) return;
  const allAlreadyChecked = ch.items.length > 0 && ch.items.every(i => i.checked);
  const nextState = allAlreadyChecked ? false : Boolean(targetState);
  const nowStr = getNowTimeShort();

  ch.items.forEach(i => {
    i.checked = nextState;
    i.updatedAt = nextState ? nowStr : '';
  });

  renderCostumeCards();
  persistCostumesData(true);
  showAppToast(nextState ? `Đã tích đủ toàn bộ đồ của <strong>${ch.name}</strong>` : `Đã bỏ tích toàn bộ đồ của <strong>${ch.name}</strong>`);
}

function updateCostumeItemField(charId, itemId, field, value) {
  const ch = costumeCharacters.find(c => c.id === charId);
  if (!ch || !ch.items) return;
  const item = ch.items.find(i => i.id === itemId);
  if (!item) return;

  item[field] = value;
  persistCostumesData(true);
  showAppToast('Đã lưu thay đổi');
}

function addCostumeItemInline(charId) {
  const ch = costumeCharacters.find(c => c.id === charId);
  if (!ch) return;
  const nameInput = document.getElementById('newItemName_' + charId);
  const qtyInput = document.getElementById('newItemQty_' + charId);
  const nameVal = (nameInput ? nameInput.value : '').trim();
  const qtyVal = (qtyInput ? qtyInput.value : '').trim() || '1 bộ';

  if (!nameVal) {
    if (nameInput) nameInput.focus();
    showAppToast('Vui lòng nhập tên món phục trang hoặc đạo cụ cần thêm');
    return;
  }

  if (!Array.isArray(ch.items)) ch.items = [];
  ch.items.push({
    id: 'item-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    name: nameVal,
    qty: qtyVal,
    checked: false,
    note: '',
    updatedAt: ''
  });

  renderCostumeCards();
  persistCostumesData(true);
  showAppToast(`Đã thêm món <strong>${nameVal}</strong> cho ${ch.name}`);
}

function deleteCostumeItem(charId, itemId) {
  const ch = costumeCharacters.find(c => c.id === charId);
  if (!ch || !ch.items) return;
  const target = ch.items.find(i => i.id === itemId);
  if (!target) return;

  ch.items = ch.items.filter(i => i.id !== itemId);
  renderCostumeCards();
  persistCostumesData(true);
  showAppToast(`Đã xóa món <strong>${target.name}</strong>`);
}

function updateCharacterField(charId, field, value) {
  const ch = costumeCharacters.find(c => c.id === charId);
  if (!ch) return;
  if (field === 'count') {
    ch.count = Math.max(1, parseInt(value, 10) || 1);
  } else {
    ch[field] = value;
  }
  persistCostumesData(true);
  showAppToast('Đã cập nhật thông tin nhân vật');
}

function deleteCharacterCard(charId) {
  const ch = costumeCharacters.find(c => c.id === charId);
  if (!ch) return;
  if (!confirm(`Bạn có chắc muốn xóa nhân vật "${ch.name}" cùng các món phục trang của nhân vật này không?`)) {
    return;
  }
  costumeCharacters = costumeCharacters.filter(c => c.id !== charId);
  renderCostumeCards();
  persistCostumesData(true);
  showAppToast(`Đã xóa nhân vật <strong>${ch.name}</strong>`);
}

// Modal Thêm / Sửa Nhân vật
function openAddCharacterModal() {
  document.getElementById('charFormId').value = '';
  document.getElementById('charFormName').value = '';
  document.getElementById('charFormScene').value = 'Cảnh 1';
  document.getElementById('charFormCount').value = '1';
  document.getElementById('charFormActor').value = '';
  document.getElementById('charFormNote').value = '';
  document.getElementById('characterModalTitle').innerText = 'Thêm Nhân Vật / Vai Diễn Mới';

  const modal = document.getElementById('characterFormModal');
  if (modal) modal.classList.add('active');
}

function openEditCharacterModal(charId) {
  const ch = costumeCharacters.find(c => c.id === charId);
  if (!ch) return;
  document.getElementById('charFormId').value = ch.id;
  document.getElementById('charFormName').value = ch.name || '';
  document.getElementById('charFormScene').value = ch.scene || '';
  document.getElementById('charFormCount').value = ch.count || 1;
  document.getElementById('charFormActor').value = ch.actor || '';
  document.getElementById('charFormNote').value = ch.note || '';
  document.getElementById('characterModalTitle').innerText = 'Chỉnh Sửa Nhân Vật';

  const modal = document.getElementById('characterFormModal');
  if (modal) modal.classList.add('active');
}

function closeCharacterModal() {
  const modal = document.getElementById('characterFormModal');
  if (modal) modal.classList.remove('active');
}

function saveCharacterFromModal() {
  const id = document.getElementById('charFormId').value;
  const name = document.getElementById('charFormName').value.trim();
  const scene = document.getElementById('charFormScene').value.trim() || 'Cảnh 1';
  const count = Math.max(1, parseInt(document.getElementById('charFormCount').value, 10) || 1);
  const actor = document.getElementById('charFormActor').value.trim();
  const note = document.getElementById('charFormNote').value.trim();

  if (!name) {
    showAppToast('Vui lòng nhập tên nhân vật');
    return;
  }

  if (id) {
    const existing = costumeCharacters.find(c => c.id === id);
    if (existing) {
      existing.name = name;
      existing.scene = scene;
      existing.count = count;
      existing.actor = actor;
      existing.note = note;
    }
  } else {
    costumeCharacters.push({
      id: 'char-' + Date.now(),
      name,
      scene,
      count,
      actor,
      note,
      items: [
        {
          id: 'item-' + Date.now(),
          name: 'Trang phục chính của ' + name,
          qty: count + ' bộ',
          checked: false,
          note: '',
          updatedAt: ''
        }
      ]
    });
  }

  closeCharacterModal();
  renderCostumeCards();
  persistCostumesData(true);
  showAppToast('Đã lưu nhân vật');
}

function resetCostumesToDefault() {
  if (!confirm('Bạn có muốn khôi phục lại danh sách 24 nhân vật và phục trang mặc định ban đầu không?')) {
    return;
  }
  costumeCharacters = JSON.parse(JSON.stringify(DEFAULT_COSTUME_CHARACTERS));
  renderCostumeCards();
  persistCostumesData(true);
  showAppToast('Đã khôi phục danh sách 24 nhân vật mặc định');
}

// Xuất ra file Excel (.CSV có BOM UTF-8 mở bằng Microsoft Excel tiếng Việt không lỗi font)
function exportCostumeToCSV() {
  const rows = [
    ['STT Nhân Vật', 'Tên Nhân Vật / Vai Diễn', 'Cảnh Xuất Hiện', 'Số Người Diễn', 'Người Đóng Vai', 'Tên Phục Trang / Đạo Cụ', 'Số Lượng', 'Trạng Thái Trong Kho', 'Thời Gian Tích', 'Ghi Chú']
  ];

  costumeCharacters.forEach((ch, idx) => {
    const items = ch.items || [];
    if (!items.length) {
      rows.push([idx + 1, ch.name, ch.scene, ch.count, ch.actor || '', '(Chưa có món đồ)', '', 'Chưa có', '', ch.note || '']);
    } else {
      items.forEach(it => {
        rows.push([
          idx + 1,
          ch.name,
          ch.scene,
          ch.count,
          ch.actor || '',
          it.name,
          it.qty,
          it.checked ? 'ĐÃ CÓ TRONG KHO' : 'CHƯA CÓ',
          it.updatedAt || '',
          it.note || ch.note || ''
        ]);
      });
    }
  });

  const csvContent = '\uFEFF' + rows.map(r => r.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Checklist_Phuc_Trang_Canh_Thuc_2026.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showAppToast('Đã tải xuống file Excel (Checklist_Phuc_Trang_Canh_Thuc_2026.csv)');
}

// =========================================================================
// CHẾ ĐỘ SỬA TRỰC TIẾP LỜI THOẠI KỊCH BẢN & THÔNG TIN NHẠC TRÊN WEB
// =========================================================================
function assignEditableScriptKeys() {
  const selectors = [
    '.scene-title',
    '.scene-subtitle',
    '.narrator-block p',
    '.stage-action',
    '.dialogue-row .char-badge',
    '.dialogue-row .dialogue-content',
    '.track-title',
    '.track-action-desc',
    '.cue-text',
    '.verse-group p',
    '.song-badge',
    '.song-lyrics p',
    '.song-chorus'
  ];

  let counter = 0;
  document.querySelectorAll(selectors.join(', ')).forEach(el => {
    if (!el.getAttribute('data-editable-key')) {
      counter++;
      el.setAttribute('data-editable-key', 'sc-node-' + counter);
    }
  });

  // Lưu bản chụp HTML gốc để có thể khôi phục bất kỳ lúc nào
  document.querySelectorAll('[data-editable-key]').forEach(el => {
    const key = el.getAttribute('data-editable-key');
    originalScriptSnapshot[key] = el.innerHTML;
  });

  // Nạp các chỉnh sửa kịch bản đã lưu trong máy (nếu có) trước khi Firebase trả về
  try {
    const cachedEdits = localStorage.getItem(LOCAL_SCRIPT_KEY);
    if (cachedEdits) {
      scriptCustomEdits = JSON.parse(cachedEdits);
      applyScriptEditsToDOM(scriptCustomEdits);
    }
  } catch (e) {}
}

function applyScriptEditsToDOM(editsMap) {
  if (!editsMap) return;
  document.querySelectorAll('[data-editable-key]').forEach(el => {
    const key = el.getAttribute('data-editable-key');
    if (document.activeElement === el) return;
    if (Object.prototype.hasOwnProperty.call(editsMap, key)) {
      el.innerHTML = editsMap[key];
    } else if (Object.prototype.hasOwnProperty.call(originalScriptSnapshot, key)) {
      el.innerHTML = originalScriptSnapshot[key];
    }
  });
}

function toggleScriptEditMode() {
  if (currentMainTab !== 'script') {
    switchMainTab('script');
  }

  isScriptEditMode = !isScriptEditMode;
  document.body.classList.toggle('script-editing-active', isScriptEditMode);

  const banner = document.getElementById('scriptEditBanner');
  const topBtn = document.getElementById('scriptEditModeBtn');
  const topLabel = document.getElementById('scriptEditModeLabel');

  if (banner) banner.style.display = isScriptEditMode ? 'flex' : 'none';
  if (topBtn) topBtn.classList.toggle('active', isScriptEditMode);
  if (topLabel) topLabel.innerText = isScriptEditMode ? 'Đang sửa...' : 'Sửa kịch bản';

  document.querySelectorAll('[data-editable-key]').forEach(el => {
    if (isScriptEditMode) {
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'false');
      if (!el._hasEditListener) {
        el._hasEditListener = true;
        el.addEventListener('blur', () => {
          const key = el.getAttribute('data-editable-key');
          const newHtml = el.innerHTML;
          if (originalScriptSnapshot[key] === newHtml && !scriptCustomEdits[key]) return;
          scriptCustomEdits[key] = newHtml;
          persistScriptEditKey(key, newHtml);
        });
      }
    } else {
      el.removeAttribute('contenteditable');
    }
  });

  showAppToast(
    isScriptEditMode
      ? 'Đã bật Chế độ sửa Kịch bản & Nhạc: Nhấp vào dòng chữ bất kỳ để sửa'
      : 'Đã tắt Chế độ sửa Kịch bản'
  );
}

function persistScriptEditKey(key, htmlContent) {
  try {
    localStorage.setItem(LOCAL_SCRIPT_KEY, JSON.stringify(scriptCustomEdits));
  } catch (e) {}

  if (fbScriptRef) {
    fbScriptRef.child(key).set(htmlContent)
      .then(() => {
        setFirebaseStatusUI('online', 'Đã lưu kịch bản');
        showAppToast('Đã lưu câu thoại');
      })
      .catch(() => saveScriptEditsViaRest());
  } else {
    saveScriptEditsViaRest();
  }
}

function saveScriptEditsViaRest() {
  fetch(FIREBASE_DB_URL + '/canhThuc2026/scriptEdits.json', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scriptCustomEdits)
  })
    .then(() => showAppToast('Đã đồng bộ kịch bản'))
    .catch(() => {});
}

function resetScriptEditsFromFirebase() {
  if (!confirm('Bạn có chắc muốn khôi phục toàn bộ lời thoại kịch bản và lời bài hát về bản gốc ban đầu không?')) {
    return;
  }
  scriptCustomEdits = {};
  try {
    localStorage.removeItem(LOCAL_SCRIPT_KEY);
  } catch (e) {}
  applyScriptEditsToDOM({});

  if (fbScriptRef) {
    fbScriptRef.remove();
  } else {
    fetch(FIREBASE_DB_URL + '/canhThuc2026/scriptEdits.json', { method: 'DELETE' }).catch(() => {});
  }
  showAppToast('Đã khôi phục kịch bản gốc');
}

// Đóng / Mở (Gộp lên / Xổ xuống) các khung Mục lục bên trái & từng thẻ Nhân vật
window._collapsedCharIds = {};

function toggleSideCard(headerEl) {
  const card = headerEl ? headerEl.closest('.side-card') : null;
  if (!card) return;
  card.classList.toggle('collapsed');
}

function toggleCollapseCharBlock(charId) {
  if (!window._collapsedCharIds) window._collapsedCharIds = {};
  window._collapsedCharIds[charId] = !window._collapsedCharIds[charId];
  renderCostumeCards();
}

// Khởi chạy ngay khi tải trang
initFirebaseRealtimeSync();



