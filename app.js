const state = {
  hotTopics: [],
  relatedTopics: [],
  selectedTopicId: null,
};

const chartState = {
  trustRadar: null,
  pastVirality: null,
  futureForecast: null,
};

const keywordInput = document.getElementById("keywordInput");
const platformSelect = document.getElementById("platformSelect");
const searchBtn = document.getElementById("searchBtn");
const hotContainer = document.getElementById("hotTopics");
const relatedContainer = document.getElementById("relatedTopics");
const detailPanel = document.getElementById("detailPanel");
const expansionInfo = document.getElementById("expansionInfo");
const platformInfo = document.getElementById("platformInfo");
const metaSummary = document.getElementById("metaSummary");
const tabButtons = document.querySelectorAll(".tab-btn");

searchBtn.addEventListener("click", runSearch);
keywordInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    runSearch();
  }
});
tabButtons.forEach((button) => {
  button.addEventListener("click", () => setActiveTab(button.dataset.tab));
});

async function runSearch() {
  const keyword = keywordInput.value.trim();
  if (!keyword) return;

  setLoading(true);

  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keyword,
        platform: platformSelect.value,
        limit: 16,
      }),
    });

    const payload = await response.json();
    if (!payload.ok) {
      throw new Error(payload.error || "Search failed");
    }

    state.hotTopics = payload.hotTopics || [];
    state.relatedTopics = payload.relatedTopics || [];
    state.selectedTopicId = state.hotTopics[0]?.id || state.relatedTopics[0]?.id || null;

    updateStatus(payload);
    renderTopics();
    renderDetail();
  } catch (error) {
    detailPanel.innerHTML = `<div class="detail-empty">${escapeHtml(error.message)}</div>`;
  } finally {
    setLoading(false);
  }
}

function setLoading(flag) {
  searchBtn.disabled = flag;
  searchBtn.textContent = flag ? "SCANNING..." : "SCAN";
}

function updateStatus(payload) {
  const queries = (payload.queriesUsed || []).slice(0, 6).join(" | ");
  expansionInfo.textContent = `Expansion: ${payload.aiExpansion.reason} | ${queries}`;

  const platformParts = Object.entries(payload.platformStatus || {}).map(
    ([name, info]) => `${name}:${info.count}${info.disabled ? "(off)" : ""}${info.timeout ? "(timeout)" : ""}`,
  );
  platformInfo.textContent = `Platforms: ${platformParts.join("  ")}`;

  metaSummary.textContent = `TOPICS ${payload.meta.topicCount || 0} | SOURCES ${payload.meta.totalSources || 0} | ${String(payload.modeUsed || "live").toUpperCase()}`;
}

function renderTopics() {
  hotContainer.innerHTML = renderTopicCards(state.hotTopics);
  relatedContainer.innerHTML = renderTopicCards(state.relatedTopics);

  document.querySelectorAll(".topic-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.selectedTopicId = card.dataset.topicId;
      renderDetail();
      highlightSelected();
    });
  });

  highlightSelected();
}

function setActiveTab(tab) {
  tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  hotContainer.classList.toggle("active", tab === "hot");
  relatedContainer.classList.toggle("active", tab === "related");
}

function renderTopicCards(items) {
  if (!items.length) {
    return `<div class="detail-empty">No topics available.</div>`;
  }

  return items
    .map((topic) => {
      const platform = formatPlatform(topic.primaryPlatform);
      return `
        <article class="topic-card" data-topic-id="${topic.id}">
          <span class="platform-badge">${platform}</span>
          <h3>${escapeHtml(topic.title)}</h3>
          <p class="topic-snippet">${escapeHtml(topic.summary)}</p>
          <div class="topic-meta">
            <span>${escapeHtml(topic.time)}</span>
            <span>Viral ${Math.round(topic.virality.score)}</span>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderDetail() {
  destroyCharts();

  const topic = [...state.hotTopics, ...state.relatedTopics].find((item) => item.id === state.selectedTopicId);
  if (!topic) {
    detailPanel.innerHTML = `<div class="detail-empty">Select a topic to inspect source verification.</div>`;
    return;
  }

  const youtubeEmbed = topic.detail.youtubeEmbedId
    ? `
      <div class="video-embed">
        <iframe src="https://www.youtube.com/embed/${escapeHtml(topic.detail.youtubeEmbedId)}" allowfullscreen loading="lazy"></iframe>
      </div>
    `
    : "";

  const youtubeFallback = `https://www.youtube.com/results?search_query=${encodeURIComponent(topic.title)}`;
  const youtubeLink = topic.detail.youtubeSource?.link || youtubeFallback;
  const youtubeButton = `<a class="cta-link" href="${escapeHtml(youtubeLink)}" target="_blank" rel="noreferrer">Open YouTube Video</a>`;

  detailPanel.innerHTML = `
    <h3 class="panel-title">${escapeHtml(topic.title)}</h3>
    <p class="kv"><b>Summary:</b> ${escapeHtml(topic.summary)}</p>
    <p class="kv"><b>Why Trending:</b> ${escapeHtml(topic.whyTrending)}</p>
    <p class="kv"><b>First Source:</b> ${escapeHtml(topic.detail.firstSource.account)} | ${new Date(topic.detail.firstSource.time).toLocaleString()} | ${formatPlatform(topic.detail.firstSource.platform)}</p>
    <p class="kv"><b>Primary Platform:</b> ${formatPlatform(topic.primaryPlatform)}</p>
    <p class="kv"><b>Trust Percentage:</b> ${Math.round(topic.trustPercentage || topic.verification.score)}%</p>
    <p class="kv"><b>Verification Score:</b> ${topic.verification.score}/100</p>
    <p class="kv"><b>Source Signals:</b></p>
    <div class="signals">
      <span class="signal">Cross-platform: ${topic.verification.signals.crossPlatform ? "yes" : "no"}</span>
      <span class="signal">Repeated mentions: ${topic.verification.signals.repeatedMentions ? "yes" : "no"}</span>
      <span class="signal">Credibility: ${topic.verification.signals.avgCredibility}</span>
      <span class="signal">Freshness: ${topic.verification.signals.freshness}</span>
      <span class="signal">Total similar sources: ${topic.sourceCount}</span>
    </div>

    <a class="cta-link" href="${escapeHtml(topic.detail.directSource)}" target="_blank" rel="noreferrer">Open Primary Source</a>
    ${youtubeButton}

    ${youtubeEmbed}

    <div class="graph-grid">
      <div class="graph-card">
        <h4>Trust Spider Graph</h4>
        <canvas id="trustRadar"></canvas>
      </div>
      <div class="graph-card">
        <h4>Past Virality Trend</h4>
        <canvas id="pastVirality"></canvas>
      </div>
      <div class="graph-card">
        <h4>Future Virality Estimation (AI Momentum)</h4>
        <canvas id="futureForecast"></canvas>
      </div>
    </div>

    <p class="kv"><b>Top Sources:</b></p>
    <div class="signals">
      ${(topic.detail.topSourceLinks || [])
        .map(
          (source) =>
            `<a class="signal" href="${escapeHtml(source.link)}" target="_blank" rel="noreferrer">${escapeHtml(formatPlatform(source.platform))}</a>`,
        )
        .join("")}
    </div>

    <p class="kv"><b>Original analyzed content:</b> ${escapeHtml(topic.detail.originalContent || "N/A")}</p>

    <button class="sources-toggle" id="sourcesToggle">
      <span>Source Timeline (chronological)</span>
      <span id="toggleArrow">▼</span>
    </button>

    <div class="sources-list" id="sourcesList">
      ${topic.detail.sourcesChronological
        .map(
          (source) => `
            <div class="source-item">
              <div><b>${escapeHtml(source.account)}</b> (${formatPlatform(source.platform)})</div>
              <div>${new Date(source.time).toLocaleString()}</div>
              <div><a href="${escapeHtml(source.link)}" target="_blank" rel="noreferrer">${escapeHtml(source.title || "Open source")}</a></div>
            </div>
          `,
        )
        .join("")}
    </div>
  `;

  wireSourceToggle();
  renderCharts(topic);
}

function wireSourceToggle() {
  const sourcesToggle = document.getElementById("sourcesToggle");
  const sourcesList = document.getElementById("sourcesList");
  const toggleArrow = document.getElementById("toggleArrow");

  if (!sourcesToggle || !sourcesList || !toggleArrow) {
    return;
  }

  sourcesToggle.addEventListener("click", () => {
    sourcesList.classList.toggle("open");
    toggleArrow.textContent = sourcesList.classList.contains("open") ? "▲" : "▼";
  });
}

function renderCharts(topic) {
  if (typeof Chart === "undefined") {
    return;
  }

  const trustData = topic.detail.analytics?.trustRadar || [];
  const pastData = topic.detail.analytics?.pastVirality || [];
  const futureData = topic.detail.analytics?.futureForecast || [];

  const trustCtx = document.getElementById("trustRadar")?.getContext("2d");
  const pastCtx = document.getElementById("pastVirality")?.getContext("2d");
  const futureCtx = document.getElementById("futureForecast")?.getContext("2d");

  if (trustCtx) {
    chartState.trustRadar = new Chart(trustCtx, {
      type: "radar",
      data: {
        labels: trustData.map((p) => p.label),
        datasets: [
          {
            label: "Trust Signals",
            data: trustData.map((p) => p.value),
            backgroundColor: "rgba(46, 249, 160, 0.18)",
            borderColor: "#2ef9a0",
            borderWidth: 1.5,
          },
        ],
      },
      options: {
        responsive: true,
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: { backdropColor: "transparent", color: "#9cc7dc", stepSize: 20 },
            grid: { color: "rgba(80, 130, 170, 0.35)" },
            pointLabels: { color: "#cfeeff" },
          },
        },
        plugins: { legend: { labels: { color: "#cfeeff" } } },
      },
    });
  }

  if (pastCtx) {
    chartState.pastVirality = new Chart(pastCtx, {
      type: "line",
      data: {
        labels: pastData.map((p) => p.label),
        datasets: [
          {
            label: "Past Virality",
            data: pastData.map((p) => p.value),
            borderColor: "#14d2ff",
            backgroundColor: "rgba(20, 210, 255, 0.15)",
            fill: true,
            tension: 0.25,
          },
        ],
      },
      options: chartOptions(),
    });
  }

  if (futureCtx) {
    chartState.futureForecast = new Chart(futureCtx, {
      type: "line",
      data: {
        labels: futureData.map((p) => p.label),
        datasets: [
          {
            label: "Forecast",
            data: futureData.map((p) => p.value),
            borderColor: "#ffd166",
            backgroundColor: "rgba(255, 209, 102, 0.2)",
            fill: true,
            borderDash: [5, 4],
            tension: 0.3,
          },
        ],
      },
      options: chartOptions(),
    });
  }
}

function chartOptions() {
  return {
    responsive: true,
    plugins: {
      legend: { labels: { color: "#cfeeff" } },
    },
    scales: {
      x: { ticks: { color: "#a9d2e8" }, grid: { color: "rgba(80, 130, 170, 0.25)" } },
      y: { ticks: { color: "#a9d2e8" }, grid: { color: "rgba(80, 130, 170, 0.25)" } },
    },
  };
}

function destroyCharts() {
  Object.keys(chartState).forEach((key) => {
    if (chartState[key]) {
      chartState[key].destroy();
      chartState[key] = null;
    }
  });
}

function highlightSelected() {
  document.querySelectorAll(".topic-card").forEach((card) => {
    card.style.borderColor = card.dataset.topicId === state.selectedTopicId ? "#2ef9a0" : "#1c446d";
  });
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPlatform(platform) {
  if (platform === "youtube") return "YouTube";
  if (platform === "twitter") return "Twitter/X";
  if (platform === "news") return "News API";
  if (platform === "reddit") return "Reddit";
  if (platform === "wikipedia") return "Wikipedia";
  if (platform === "gdelt") return "GDELT";
  return "Mixed";
}

keywordInput.value = "Ram Charan";
setActiveTab("hot");
