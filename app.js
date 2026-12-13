const APPS = [
  {
    id: "dramabox",
    name: "DramaBox",
    arName: "دراما بوكس — مسلسلات قصيرة",
    packageId: "com.storymatrix.drama",
    version: "7.1.0",
    versionCode: "710",
    sizeMB: 70.0,
    category: "live",
    accent: "linear-gradient(135deg, #ff1b4b, #ff6237)",
    glow: "rgba(255, 27, 75, 0.28)",
    icon: "assets/icons/dramabox.png",
    apkUrl: "downloads/DramaBox-v7.1.0.apk",
    downloadFilename: "DramaBox-v7.1.0.apk",
    playUrl: "https://play.google.com/store/apps/details?id=com.storymatrix.drama",
    shortDesc:
      "منصة مشاهدة المسلسلات القصيرة والحلقات السريعة بنمط عمودي مناسب للهاتف، مع تصنيفات الرومانسية والتشويق والدراما."
  },
  {
    id: "reelshort",
    name: "ReelShort",
    arName: "ريل شورت — أفلام ومسلسلات قصيرة",
    packageId: "com.newleaf.app.android.victor",
    version: "4.1.00",
    versionCode: "4100",
    sizeMB: 76.0,
    category: "live",
    accent: "linear-gradient(135deg, #ec2864, #ff5f40)",
    glow: "rgba(236, 40, 100, 0.28)",
    icon: "assets/icons/reelshort.png",
    apkUrl: "downloads/ReelShort-v4.1.00.apk",
    downloadFilename: "ReelShort-v4.1.00.apk",
    playUrl: "https://play.google.com/store/apps/details?id=com.newleaf.app.android.victor",
    shortDesc:
      "تطبيق شهير لعرض الدراما التلفزيونية السريعة بحلقات مدتها دقيقة واحدة، مصمم للمشاهدة الفورية على شاشة الهاتف."
  },
  {
    id: "netshort",
    name: "NetShort",
    arName: "نت شورت — دراما ومسلسلات رائجة",
    packageId: "com.netshort.abroad",
    version: "2.3.6",
    versionCode: "1360",
    sizeMB: 104.5,
    category: "live",
    accent: "linear-gradient(135deg, #ff7a18, #ff2166)",
    glow: "rgba(255, 122, 24, 0.28)",
    icon: "assets/icons/netshort.png",
    apkUrl: "downloads/NetShort-v2.3.6.apk",
    downloadFilename: "NetShort-v2.3.6.apk",
    playUrl: "https://play.google.com/store/apps/details?id=com.netshort.abroad",
    shortDesc:
      "مكتبة متجددة من المسلسلات القصيرة والأفلام المصغّرة بتصوير عمودي عالي الجودة وقصص مشوقة ومتنوعة."
  },
  {
    id: "vibeshort",
    name: "VibeShort",
    arName: "فايب شورت — قصص وكوميك AI",
    packageId: "com.vibeshort.visualnovel.android",
    version: "2.29.0",
    versionCode: "22005",
    sizeMB: 85.9,
    category: "ai",
    accent: "linear-gradient(135deg, #3b5bff, #6e45ff)",
    glow: "rgba(59, 91, 255, 0.30)",
    icon: "assets/icons/vibeshort.png",
    apkUrl: "downloads/VibeShort-v2.29.0.apk",
    downloadFilename: "VibeShort-v2.29.0.apk",
    playUrl: "https://play.google.com/store/apps/details?id=com.vibeshort.visualnovel.android",
    shortDesc:
      "تجربة قصص قصيرة وكوميكس درامية مدعومة بالذكاء الاصطناعي في حلقات سريعة وممتعة مخصصة للهواتف."
  }
];

const STORAGE_KEY = "dramahub_downloaded_apps_v1";

const state = {
  filter: "all",
  query: "",
  downloaded: new Set(loadDownloaded())
};

const els = {
  appsList: document.getElementById("appsList"),
  visibleCount: document.getElementById("visibleCount"),
  emptyState: document.getElementById("emptyState"),
  searchInput: document.getElementById("searchInput"),
  clearSearchBtn: document.getElementById("clearSearchBtn"),
  resetFilterBtn: document.getElementById("resetFilterBtn"),
  filterChips: document.querySelectorAll(".chip"),
  navItems: document.querySelectorAll(".nav-item"),
  sheetBackdrop: document.getElementById("sheetBackdrop"),
  sheetBody: document.getElementById("sheetBody"),
  closeSheetBtn: document.getElementById("closeSheetBtn"),
  toast: document.getElementById("toast")
};

let toastTimer = null;

function loadDownloaded() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function markDownloaded(appId) {
  state.downloaded.add(appId);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.downloaded]));
  } catch {
    // Ignore storage quota errors
  }
  syncDownloadedBadges();
}

function syncDownloadedBadges() {
  document.querySelectorAll("[data-done-badge]").forEach((badge) => {
    const id = badge.getAttribute("data-done-badge");
    badge.classList.toggle("hidden", !state.downloaded.has(id));
  });
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add("hidden");
  }, 3400);
}

function formatCount(n) {
  if (n === 1) return "تطبيق واحد";
  if (n === 2) return "تطبيقان";
  if (n >= 3 && n <= 10) return `${n} تطبيقات`;
  return `${n} تطبيقاً`;
}

function applyFilterAndSort() {
  const q = state.query.trim().toLowerCase();
  const cards = Array.from(els.appsList.querySelectorAll(".app-card"));
  let visible = 0;

  const sortedCards = [...cards].sort((a, b) => {
    if (state.filter === "light") {
      return parseFloat(a.getAttribute("data-size") || "999") - parseFloat(b.getAttribute("data-size") || "999");
    }
    const idxA = APPS.findIndex((x) => x.id === a.getAttribute("data-id"));
    const idxB = APPS.findIndex((x) => x.id === b.getAttribute("data-id"));
    return idxA - idxB;
  });

  sortedCards.forEach((card, orderIndex) => {
    card.style.order = String(orderIndex);
    const id = card.getAttribute("data-id");
    const app = APPS.find((a) => a.id === id);
    if (!app) return;

    const matchesCategory =
      state.filter === "all" ||
      state.filter === "light" ||
      app.category === state.filter;

    const matchesQuery =
      !q ||
      app.name.toLowerCase().includes(q) ||
      app.arName.toLowerCase().includes(q) ||
      app.packageId.toLowerCase().includes(q) ||
      app.shortDesc.toLowerCase().includes(q);

    const show = matchesCategory && matchesQuery;
    card.classList.toggle("hidden", !show);
    if (show) visible += 1;
  });

  els.visibleCount.textContent = formatCount(visible);
  els.emptyState.classList.toggle("hidden", visible > 0);
}

function createDownloadSvg() {
  return `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
      <polyline points="7 10 12 15 17 10"></polyline>
      <line x1="12" y1="15" x2="12" y2="3"></line>
    </svg>
  `;
}

function getGitHubReleaseUrl(filename) {
  const host = window.location.hostname || "";
  if (!host.endsWith(".github.io")) return null;
  const user = host.split(".")[0];
  const parts = (window.location.pathname || "/").split("/").filter(Boolean);
  const repo = parts.length > 0 ? parts[0] : `${user}.github.io`;
  return {
    direct: `https://github.com/${user}/${repo}/releases/download/v1.0/${filename}`,
    releasesPage: `https://github.com/${user}/${repo}/releases`
  };
}

function triggerFileDownload(url, filename) {
  const temp = document.createElement("a");
  temp.href = url;
  temp.download = filename;
  temp.style.display = "none";
  document.body.appendChild(temp);
  temp.click();
  temp.remove();
}

function openMissingApkFallbackSheet(app) {
  const gh = getGitHubReleaseUrl(app.downloadFilename);

  els.sheetBody.innerHTML = `
    <div class="sheet-header">
      <img src="${app.icon}" alt="${app.name}" onerror="this.style.display='none'" />
      <div>
        <h3 id="sheetTitle">خيارات تحميل ${app.name}</h3>
        <p>${app.sizeMB.toFixed(1)} MB • ${app.downloadFilename}</p>
      </div>
    </div>

    <div class="fallback-notice">
      ملف الـ APK غير مرفوع داخل مجلد GitHub لأن حجمه (${app.sizeMB.toFixed(1)} MB) يتجاوز حد الرفع المباشر في GitHub، لكن يمكنك تنزيله عبر الخيارات التالية:
    </div>

    <div class="sheet-actions">
      ${
        gh
          ? `<a class="btn-download" style="--card-accent: ${app.accent};" href="${gh.direct}" target="_blank" rel="noopener noreferrer">
              ${createDownloadSvg()}
              <span>تحميل APK من GitHub Releases</span>
            </a>`
          : ""
      }
      <a class="btn-download" style="--card-accent: linear-gradient(135deg, #10b981, #059669);" href="${app.playUrl}" target="_blank" rel="noopener noreferrer">
        <span>تحميل النسخة الرسمية من Google Play ↗</span>
      </a>
      ${
        gh
          ? `<a class="btn-play-link" href="${gh.releasesPage}" target="_blank" rel="noopener noreferrer">
              فتح صفحة الإصدارات (Releases) على GitHub ↗
            </a>`
          : ""
      }
    </div>
  `;

  els.sheetBackdrop.classList.remove("hidden");
  els.sheetBackdrop.setAttribute("aria-hidden", "false");
}

async function handleDownloadClick(link, app) {
  // On file:// protocol, let browser handle link natively
  if (window.location.protocol === "file:") {
    markDownloaded(app.id);
    showToast(`جاري فتح ${app.downloadFilename}`);
    return;
  }

  // On HTTP/HTTPS, verify if the APK file exists on the host before starting download
  try {
    const resp = await fetch(app.apkUrl, { method: "HEAD", cache: "no-store" });
    if (resp.ok) {
      markDownloaded(app.id);
      showToast(`بدأ تحميل ${app.name} (${app.sizeMB.toFixed(1)} MB) — افتح الملف بعد التنزيل للتثبيت`);
      triggerFileDownload(app.apkUrl, app.downloadFilename);
      return;
    }
  } catch {
    // Fall through to fallback sheet
  }

  openMissingApkFallbackSheet(app);
}

function openDetailsSheet(appId) {
  const app = APPS.find((a) => a.id === appId);
  if (!app) return;

  els.sheetBody.innerHTML = `
    <div class="sheet-header">
      <img src="${app.icon}" alt="${app.name}" onerror="this.style.display='none'" />
      <div>
        <h3 id="sheetTitle">${app.name}</h3>
        <p>${app.arName}</p>
      </div>
    </div>

    <p class="app-desc">${app.shortDesc}</p>

    <div class="specs-grid">
      <div class="spec-box">
        <span class="spec-label">الإصدار (Version)</span>
        <span class="spec-val">${app.version} (${app.versionCode})</span>
      </div>
      <div class="spec-box">
        <span class="spec-label">حجم الملف</span>
        <span class="spec-val">${app.sizeMB.toFixed(1)} MB</span>
      </div>
      <div class="spec-box" style="grid-column: span 2;">
        <span class="spec-label">معرّف الحزمة (Package ID)</span>
        <span class="spec-val">${app.packageId}</span>
      </div>
    </div>

    <div class="sheet-actions">
      <a
        class="btn-download"
        style="--card-accent: ${app.accent};"
        href="${app.apkUrl}"
        download="${app.downloadFilename}"
        data-app-id="${app.id}"
      >
        ${createDownloadSvg()}
        <span>تحميل ملف التثبيت (${app.downloadFilename})</span>
      </a>
      <a class="btn-play-link" href="${app.playUrl}" target="_blank" rel="noopener noreferrer">
        فتح صفحة التطبيق على Google Play ↗
      </a>
    </div>
  `;

  els.sheetBackdrop.classList.remove("hidden");
  els.sheetBackdrop.setAttribute("aria-hidden", "false");
}

function closeDetailsSheet() {
  els.sheetBackdrop.classList.add("hidden");
  els.sheetBackdrop.setAttribute("aria-hidden", "true");
}

// Graceful icon fallback if image path wasn't uploaded to host
document.querySelectorAll("img.app-icon").forEach((img) => {
  img.addEventListener("error", () => {
    const letter = img.getAttribute("data-fallback") || "A";
    const wrap = img.closest(".app-icon-wrap");
    if (!wrap) return;
    img.style.display = "none";
    if (!wrap.querySelector(".icon-letter-fallback")) {
      const span = document.createElement("span");
      span.className = "icon-letter-fallback";
      span.textContent = letter;
      wrap.appendChild(span);
    }
  });
});

document.addEventListener("click", (e) => {
  const dlLink = e.target.closest("a.btn-download[data-app-id]");
  if (dlLink) {
    const appId = dlLink.getAttribute("data-app-id");
    const app = APPS.find((a) => a.id === appId);
    if (app) {
      e.preventDefault();
      handleDownloadClick(dlLink, app);
    }
    return;
  }

  const detailsBtn = e.target.closest("button[data-details-id]");
  if (detailsBtn) {
    openDetailsSheet(detailsBtn.getAttribute("data-details-id"));
  }
});

// Search handling
els.searchInput.addEventListener("input", () => {
  state.query = els.searchInput.value;
  els.clearSearchBtn.classList.toggle("hidden", state.query.length === 0);
  applyFilterAndSort();
});

els.clearSearchBtn.addEventListener("click", () => {
  els.searchInput.value = "";
  state.query = "";
  els.clearSearchBtn.classList.add("hidden");
  applyFilterAndSort();
});

// Filter chips
els.filterChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    els.filterChips.forEach((c) => {
      c.classList.remove("active");
      c.setAttribute("aria-selected", "false");
    });
    chip.classList.add("active");
    chip.setAttribute("aria-selected", "true");
    state.filter = chip.getAttribute("data-filter") || "all";
    applyFilterAndSort();
  });
});

els.resetFilterBtn.addEventListener("click", () => {
  els.searchInput.value = "";
  state.query = "";
  state.filter = "all";
  els.clearSearchBtn.classList.add("hidden");
  els.filterChips.forEach((c) => {
    const isAll = c.getAttribute("data-filter") === "all";
    c.classList.toggle("active", isAll);
    c.setAttribute("aria-selected", String(isAll));
  });
  applyFilterAndSort();
});

// Bottom navigation active state
els.navItems.forEach((item) => {
  item.addEventListener("click", () => {
    els.navItems.forEach((n) => n.classList.remove("active"));
    item.classList.add("active");
  });
});

// Sheet controls
els.closeSheetBtn.addEventListener("click", closeDetailsSheet);
els.sheetBackdrop.addEventListener("click", (e) => {
  if (e.target === els.sheetBackdrop) closeDetailsSheet();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeDetailsSheet();
});

syncDownloadedBadges();
applyFilterAndSort();
