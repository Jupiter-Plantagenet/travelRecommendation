/*
  Task 6: Fetch JSON via fetch() and console.log it
  Task 7: Keyword variations (case-insensitive): beach/beaches, temple/temples; also supports country/city text
  Task 8: Render at least 2 recommendations when available
  Task 9: Reset clears results
  Task 10 (optional): Show local time if timeZone exists on a result
*/

let travelData = null;

function $(id) {
  return document.getElementById(id);
}

function normalizeKeyword(raw) {
  return String(raw || "").trim().toLowerCase();
}

function normalizeCategoryKeyword(k) {
  if (k === "beach" || k === "beaches") return "beaches";
  if (k === "temple" || k === "temples") return "temples";
  if (k === "country" || k === "countries") return "countries";
  return k;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function ensureArray(value) {
  return Array.isArray(value) ? value : [];
}

function formatLocalTime(timeZone) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone,
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(new Date());
  } catch (e) {
    return null;
  }
}

function setMeta(text) {
  const meta = $("resultsMeta");
  if (meta) meta.textContent = text;
}

function showEmpty(show) {
  const empty = $("emptyState");
  if (!empty) return;
  empty.hidden = !show;
}

function clearResults() {
  const container = $("resultsContainer");
  if (container) container.innerHTML = "";
  setMeta("");
  showEmpty(true);
}

function createCard(item, categoryLabel) {
  const title = item && item.name ? item.name : "Untitled";
  const desc = item && item.description ? item.description : "";
  const imageUrl = item && item.imageUrl ? item.imageUrl : "assets/images/placeholder.jpg";

  const tz = item && (item.timeZone || item.timezone) ? (item.timeZone || item.timezone) : null;
  const localTime = tz ? formatLocalTime(tz) : null;

  const safeUrl = String(imageUrl).replace(/'/g, "\\'");

  return (
    "<article class=\"card\">" +
    "<div class=\"card__img\" style=\"background-image: url('" + safeUrl + "');\"></div>" +
    "<div class=\"card__body\">" +
    "<div class=\"card__title\">" + escapeHtml(title) + "</div>" +
    "<p class=\"card__desc\">" + escapeHtml(desc) + "</p>" +
    "<div class=\"card__meta\">" +
    "<span class=\"pill\">" + escapeHtml(categoryLabel) + "</span>" +
    (localTime ? "<span class=\"pill\">Local time: " + escapeHtml(localTime) + "</span>" : "") +
    "</div>" +
    "</div>" +
    "</article>"
  );
}

async function fetchRecommendations() {
  const res = await fetch("travel_recommendation_api.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch JSON: " + res.status);
  const data = await res.json();

  // Task 6: verify data access in console
  console.log("TravelBloom data:", data);

  return data;
}

function findCountryMatches(data, keyword) {
  const countries = ensureArray(data && data.countries);
  if (!keyword) return [];

  const k = keyword.toLowerCase();

  const countryMatches = countries
    .filter((c) => String((c && c.name) || "").toLowerCase().includes(k))
    .map((c) => ({
      name: c && c.name,
      description: c && c.description,
      imageUrl: c && c.imageUrl,
      timeZone: c && c.timeZone,
    }));

  const cityMatches = [];
  for (const c of countries) {
    const cities = ensureArray(c && c.cities);
    for (const city of cities) {
      if (String((city && city.name) || "").toLowerCase().includes(k)) {
        cityMatches.push({
          name: c && c.name ? `${city.name} · ${c.name}` : city.name,
          description: city && city.description,
          imageUrl: city && city.imageUrl,
          timeZone: (city && city.timeZone) || (c && c.timeZone) || null,
        });
      }
    }
  }

  return [...cityMatches, ...countryMatches];
}

function getRecommendationsForKeyword(data, rawKeyword) {
  const keyword = normalizeCategoryKeyword(normalizeKeyword(rawKeyword));
  if (!keyword) return { label: "", results: [] };

  if (keyword === "beaches") return { label: "Beaches", results: ensureArray(data && data.beaches) };
  if (keyword === "temples") return { label: "Temples", results: ensureArray(data && data.temples) };

  return { label: "Countries & Cities", results: findCountryMatches(data, keyword) };
}

function renderResults(label, results, keyword) {
  const container = $("resultsContainer");
  if (!container) return;

  container.innerHTML = "";
  const items = ensureArray(results);

  if (items.length === 0) {
    setMeta(`No matches for \"${keyword}\"`);
    showEmpty(true);
    return;
  }

  const shownCount = items.length >= 2 ? Math.min(items.length, 12) : items.length;
  const shown = items.slice(0, shownCount);

  container.innerHTML = shown.map((x) => createCard(x, label)).join("");
  setMeta(`Showing ${shown.length} result(s) for \"${keyword}\"`);
  showEmpty(false);
}

function setupContactForm() {
  const form = $("contactForm");
  const toast = $("toast");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    form.reset();

    if (toast) {
      toast.hidden = false;
      window.setTimeout(() => (toast.hidden = true), 2600);
    }
  });
}

async function init() {
  const year = $("year");
  if (year) year.textContent = String(new Date().getFullYear());

  setupContactForm();

  const searchInput = $("searchInput");
  const searchBtn = $("searchBtn");
  const resetBtn = $("resetBtn");

  if ($("resultsContainer")) clearResults();
  if (!searchInput || !searchBtn || !resetBtn) return;

  try {
    travelData = await fetchRecommendations();
  } catch (err) {
    console.error(err);
    setMeta("Failed to load recommendations. Check the JSON path.");
    return;
  }

  // Task 7: show results only after Search click
  searchBtn.addEventListener("click", () => {
    const keyword = normalizeKeyword(searchInput.value);
    const { label, results } = getRecommendationsForKeyword(travelData, keyword);
    renderResults(label, results, keyword);
  });

  // Task 9: Reset/Clear
  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearResults();
  });
}

document.addEventListener("DOMContentLoaded", init);