/* ============================================
   نور الإسلام - المنطق التفاعلي (محدّث)
   - قرآن كامل عبر API
   - تذكر موضع القراءة
   - تشغيل صوت الآيات
   ============================================ */

const STORAGE_KEY = 'nourAlIslam_lastPosition';
const API_BASE = 'https://api.alquran.cloud/v1';

let currentSurah = null;
let currentAyahs = [];
let currentAyahIndex = -1;
let isPlaying = false;
let audioEl = null;

document.addEventListener('DOMContentLoaded', () => {
  audioEl = document.getElementById('ayahAudio');
  initTabs();
  initSurahList();
  initHadiths();
  initDuas();
  initAdhkar();
  initQuranSearch();
  initHadithSearch();
  initAudioControls();
  showContinueBanner();
});

function initTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.tab-panel');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });
}

function savePosition(surahNum, ayahNum, surahName) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    surah: surahNum,
    ayah: ayahNum,
    name: surahName,
    time: Date.now()
  }));
  showContinueBanner();
}

function getPosition() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function showContinueBanner() {
  const pos = getPosition();
  const banner = document.getElementById('continueBanner');
  if (!pos) { banner.style.display = 'none'; return; }
  banner.style.display = 'flex';
  document.getElementById('continueText').textContent =
    'سورة ' + pos.name + ' · الآية ' + pos.ayah;
  document.getElementById('continueBtn').onclick = () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelector('[data-tab="quran"]').classList.add('active');
    document.getElementById('quran').classList.add('active');
    loadSurah(pos.surah, pos.ayah);
  };
}

function initSurahList() {
  const container = document.getElementById('surahListContainer');
  const filter = document.getElementById('surahFilter');

  function renderSurahs(list) {
    container.innerHTML = list.map(s =>
      '<div class="surah-item" data-number="' + s.number + '">' +
        '<div class="surah-number">' + s.number + '</div>' +
        '<div><div class="surah-name">' + s.name + '</div>' +
        '<div class="surah-meta">' + s.ayahs + ' آية · ' + s.type + '</div></div></div>'
    ).join('');

    container.querySelectorAll('.surah-item').forEach(item => {
      item.addEventListener('click', () => {
        container.querySelectorAll('.surah-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        loadSurah(parseInt(item.dataset.number));
      });
    });
  }

  renderSurahs(surahs);
  filter.addEventListener('input', () => {
    const q = filter.value.trim();
    renderSurahs(surahs.filter(s => s.name.includes(q) || s.number.toString().includes(q)));
  });
}

async function loadSurah(number, scrollToAyah) {
  const surah = surahs.find(s => s.number === number);
  if (!surah) return;
  currentSurah = surah;

  const header = document.getElementById('ayahHeader');
  const container = document.getElementById('ayahContainer');
  const audioBar = document.getElementById('audioBar');

  header.innerHTML = '<h3>سورة ' + surah.name + '</h3><div class="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>';
  container.innerHTML = '<div class="loading-msg"><div class="spinner"></div><p>جاري تحميل سورة ' + surah.name + '...</p></div>';

  document.querySelectorAll('.surah-item').forEach(item => {
    item.classList.toggle('active', parseInt(item.dataset.number) === number);
  });

  try {
    const res = await fetch(API_BASE + '/surah/' + number);
    if (!res.ok) throw new Error('fail');
    const json = await res.json();
    currentAyahs = json.data.ayahs.map(function(a) {
      return { number: a.number, numberInSurah: a.numberInSurah, text: a.text };
    });
    audioBar.style.display = 'flex';
    renderAyahs(scrollToAyah);
  } catch (err) {
    var local = quranText[number];
    if (local && local.length) {
      currentAyahs = local.map(function(a) {
        return { number: null, numberInSurah: a.n, text: a.t };
      });
      audioBar.style.display = 'flex';
      renderAyahs(scrollToAyah);
    } else {
      container.innerHTML = '<div class="placeholder-msg"><span>⚠</span><p>تعذّر تحميل السورة. تأكد من اتصالك بالإنترنت ثم حاول مجدداً.</p></div>';
      audioBar.style.display = 'none';
    }
  }
}

function renderAyahs(scrollToAyah) {
  var container = document.getElementById('ayahContainer');
  container.innerHTML = currentAyahs.map(function(a, idx) {
    return '<div class="ayah-card" data-index="' + idx + '" id="ayah-' + a.numberInSurah + '">' +
      '<span class="ayah-number">' + a.numberInSurah + '</span>' +
      '<span class="ayah-text">' + a.text + '</span>' +
      '<div class="play-hint">▶ اضغط للاستماع</div></div>';
  }).join('');

  container.querySelectorAll('.ayah-card').forEach(function(card) {
    card.addEventListener('click', function() {
      playAyah(parseInt(card.dataset.index));
    });
  });

  if (currentAyahs.length) {
    savePosition(currentSurah.number, currentAyahs[0].numberInSurah, currentSurah.name);
  }

  if (scrollToAyah) {
    setTimeout(function() {
      var el = document.getElementById('ayah-' + scrollToAyah);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('playing');
        currentAyahIndex = currentAyahs.findIndex(function(a) { return a.numberInSurah === scrollToAyah; });
      }
    }, 300);
  }
}

function initAudioControls() {
  document.getElementById('audioPlayPause').addEventListener('click', togglePlayPause);
  document.getElementById('audioPrev').addEventListener('click', function() {
    if (currentAyahIndex > 0) playAyah(currentAyahIndex - 1);
  });
  document.getElementById('audioNext').addEventListener('click', function() {
    if (currentAyahIndex < currentAyahs.length - 1) playAyah(currentAyahIndex + 1);
  });
  audioEl.addEventListener('ended', function() {
    if (currentAyahIndex < currentAyahs.length - 1) playAyah(currentAyahIndex + 1);
    else setPlayingState(false);
  });
  audioEl.addEventListener('error', function() {
    setPlayingState(false);
    document.getElementById('audioAyahLabel').textContent = 'تعذّر تشغيل الصوت';
  });
}

function playAyah(index) {
  if (!currentAyahs.length || index < 0 || index >= currentAyahs.length) return;
  currentAyahIndex = index;
  var ayah = currentAyahs[index];
  var reciter = document.getElementById('reciterSelect').value;

  document.querySelectorAll('.ayah-card').forEach(function(c) { c.classList.remove('playing'); });
  var card = document.querySelector('.ayah-card[data-index="' + index + '"]');
  if (card) {
    card.classList.add('playing');
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  document.getElementById('audioAyahLabel').textContent =
    'سورة ' + currentSurah.name + ' · الآية ' + ayah.numberInSurah;

  savePosition(currentSurah.number, ayah.numberInSurah, currentSurah.name);

  var globalNum = ayah.number || estimateGlobalNumber(currentSurah.number, ayah.numberInSurah);
  audioEl.src = 'https://cdn.islamic.network/quran/audio/128/' + reciter + '/' + globalNum + '.mp3';
  audioEl.play().then(function() {
    setPlayingState(true);
  }).catch(function() {
    setPlayingState(false);
    document.getElementById('audioAyahLabel').textContent = 'تعذّر التشغيل - تحقق من الاتصال';
  });
}

function togglePlayPause() {
  if (!audioEl.src) {
    if (currentAyahs.length) playAyah(currentAyahIndex >= 0 ? currentAyahIndex : 0);
    return;
  }
  if (isPlaying) {
    audioEl.pause();
    setPlayingState(false);
  } else {
    audioEl.play().then(function() { setPlayingState(true); }).catch(function() { setPlayingState(false); });
  }
}

function setPlayingState(playing) {
  isPlaying = playing;
  document.getElementById('audioPlayPause').textContent = playing ? '⏸' : '▶';
}

function estimateGlobalNumber(surahNum, ayahInSurah) {
  var total = 0;
  for (var i = 0; i < surahs.length; i++) {
    if (surahs[i].number === surahNum) return total + ayahInSurah;
    total += surahs[i].ayahs;
  }
  return ayahInSurah;
}

function initHadiths() {
  var container = document.getElementById('hadithContainer');
  var select = document.getElementById('hadithCategory');
  function render(list) {
    if (!list.length) {
      container.innerHTML = '<div class="no-results">لا توجد أحاديث في هذا الباب</div>';
      return;
    }
    container.innerHTML = list.map(function(h) {
      return '<div class="card"><span class="card-category">' + (categoryNames[h.category] || h.category) + '</span>' +
        '<div class="card-text">' + h.text + '</div>' +
        '<div class="card-source"><span class="narrator">' + h.narrator + '</span><span>' + h.source + '</span></div></div>';
    }).join('');
  }
  render(hadiths);
  select.addEventListener('change', function() {
    var cat = select.value;
    render(cat === 'all' ? hadiths : hadiths.filter(function(h) { return h.category === cat; }));
  });
}

function initDuas() {
  var container = document.getElementById('duasContainer');
  var chips = document.querySelectorAll('#duas .chip');
  function render(list) {
    container.innerHTML = list.map(function(d) {
      return '<div class="card"><span class="card-category">' + (categoryNames[d.category] || d.category) + '</span>' +
        '<div class="card-text">' + d.text + '</div>' +
        '<div class="card-source"><span>' + d.source + '</span></div></div>';
    }).join('');
  }
  render(duas);
  chips.forEach(function(chip) {
    chip.addEventListener('click', function() {
      chips.forEach(function(c) { c.classList.remove('active'); });
      chip.classList.add('active');
      var cat = chip.dataset.dua;
      render(cat === 'all' ? duas : duas.filter(function(d) { return d.category === cat; }));
    });
  });
}

function initAdhkar() {
  var container = document.getElementById('adhkarContainer');
  var chips = document.querySelectorAll('#adhkar .chip');
  function render(list) {
    container.innerHTML = list.map(function(a) {
      return '<div class="card"><span class="card-category">' + (categoryNames[a.category] || a.category) + '</span>' +
        '<div class="card-text">' + a.text + '</div>' +
        '<div class="card-source"><span>' + a.source + '</span>' +
        '<span style="color:var(--gold);font-weight:600">' + (a.count || '') + '</span></div></div>';
    }).join('');
  }
  render(adhkar);
  chips.forEach(function(chip) {
    chip.addEventListener('click', function() {
      chips.forEach(function(c) { c.classList.remove('active'); });
      chip.classList.add('active');
      var cat = chip.dataset.adhkar;
      render(cat === 'all' ? adhkar : adhkar.filter(function(a) { return a.category === cat; }));
    });
  });
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function goToAyah(surahNum, ayahNum) {
  document.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); });
  document.querySelectorAll('.tab-panel').forEach(function(p) { p.classList.remove('active'); });
  document.querySelector('[data-tab="quran"]').classList.add('active');
  document.getElementById('quran').classList.add('active');
  loadSurah(surahNum, ayahNum);
}

function initQuranSearch() {
  var input = document.getElementById('quranSearchInput');
  var btn = document.getElementById('quranSearchBtn');
  var results = document.getElementById('quranSearchResults');

  async function search() {
    var q = input.value.trim();
    if (!q) {
      results.innerHTML = '<div class="no-results">اكتب كلمة أو جملة للبحث</div>';
      return;
    }
    results.innerHTML = '<div class="loading-msg"><div class="spinner"></div><p>جاري البحث...</p></div>';

    var localFound = [];
    Object.keys(quranText).forEach(function(surahNum) {
      var surah = surahs.find(function(s) { return s.number === parseInt(surahNum); });
      quranText[surahNum].forEach(function(a) {
        if (a.t.includes(q)) {
          localFound.push({
            surahName: surah ? surah.name : surahNum,
            surahNum: parseInt(surahNum),
            ayahNum: a.n,
            text: a.t
          });
        }
      });
    });

    var apiFound = [];
    try {
      var res = await fetch(API_BASE + '/search/' + encodeURIComponent(q) + '/all/ar');
      if (res.ok) {
        var json = await res.json();
        if (json.data && json.data.matches) {
          apiFound = json.data.matches.slice(0, 30).map(function(m) {
            return {
              surahName: m.surah.name,
              surahNum: m.surah.number,
              ayahNum: m.numberInSurah,
              text: m.text
            };
          });
        }
      }
    } catch (e) {}

    var combined = apiFound.slice();
    localFound.forEach(function(lf) {
      if (!combined.some(function(c) { return c.surahNum === lf.surahNum && c.ayahNum === lf.ayahNum; })) {
        combined.push(lf);
      }
    });

    if (!combined.length) {
      results.innerHTML = '<div class="no-results">لم يتم العثور على نتائج</div>';
      return;
    }

    results.innerHTML = combined.map(function(f) {
      var highlighted = f.text.replace(new RegExp(escapeRegExp(q), 'g'), '<span class="highlight">' + q + '</span>');
      return '<div class="search-result-item" style="cursor:pointer" onclick="goToAyah(' + f.surahNum + ',' + f.ayahNum + ')">' +
        '<div class="card-text">' + highlighted + '</div>' +
        '<div class="search-result-meta">سورة ' + f.surahName + ' · الآية ' + f.ayahNum + ' · اضغط للانتقال</div></div>';
    }).join('');
  }

  btn.addEventListener('click', search);
  input.addEventListener('keypress', function(e) { if (e.key === 'Enter') search(); });
}

function initHadithSearch() {
  var input = document.getElementById('hadithSearchInput');
  var btn = document.getElementById('hadithSearchBtn');
  var results = document.getElementById('hadithSearchResults');

  function search() {
    var q = input.value.trim();
    if (!q) {
      results.innerHTML = '<div class="no-results">اكتب كلمة للبحث</div>';
      return;
    }
    var found = hadiths.filter(function(h) {
      return h.text.includes(q) || h.narrator.includes(q) || h.source.includes(q);
    });
    if (!found.length) {
      results.innerHTML = '<div class="no-results">لم يتم العثور على نتائج</div>';
      return;
    }
    results.innerHTML = found.map(function(h) {
      var highlighted = h.text.replace(new RegExp(escapeRegExp(q), 'g'), '<span class="highlight">' + q + '</span>');
      return '<div class="search-result-item"><div class="card-text">' + highlighted + '</div>' +
        '<div class="search-result-meta"><strong>' + h.narrator + '</strong> · ' + h.source + ' · ' + categoryNames[h.category] + '</div></div>';
    }).join('');
  }

  btn.addEventListener('click', search);
  input.addEventListener('keypress', function(e) { if (e.key === 'Enter') search(); });
}
