const CACHE_NAME = "jellytube-offline-v1";
const OFFLINE_ITEMS_KEY = "jellytubeOfflineItems";

const grid = document.querySelector("#offlineGrid");
const emptyState = document.querySelector("#emptyState");
const dialog = document.querySelector("#playerDialog");
const player = document.querySelector("#offlinePlayer");
const playerTitle = document.querySelector("#playerTitle");
const playerOverview = document.querySelector("#playerOverview");

let activeObjectUrl = null;
const imageObjectUrls = [];

function cacheKey(itemId, kind = "media") {
  return `https://offline.jellytube.local/${kind}/${encodeURIComponent(itemId)}`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium"
  }).format(new Date(value));
}

function revokePlayerUrl() {
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

async function playItem(item) {
  const cache = await caches.open(CACHE_NAME);
  const response = await cache.match(cacheKey(item.id));
  if (!response) {
    return;
  }

  revokePlayerUrl();
  const blob = await response.blob();
  activeObjectUrl = URL.createObjectURL(blob);
  player.src = activeObjectUrl;
  playerTitle.textContent = item.name;
  playerOverview.textContent = item.overview || "";
  dialog.showModal();
  player.play().catch(() => {});
}

async function removeItem(itemId) {
  const result = await chrome.runtime.sendMessage({
    type: "REMOVE_OFFLINE",
    itemId
  });
  if (result?.ok) {
    await render();
  }
}

async function createCard(item) {
  const article = document.createElement("article");
  article.className = "offline-card";

  const thumbnail = document.createElement("button");
  thumbnail.type = "button";
  thumbnail.className = "offline-thumbnail";
  thumbnail.setAttribute("aria-label", `Play ${item.name}`);
  thumbnail.addEventListener("click", () => playItem(item));

  if (item.hasImage) {
    const cache = await caches.open(CACHE_NAME);
    const imageResponse = await cache.match(cacheKey(item.id, "image"));
    if (imageResponse) {
      const imageUrl = URL.createObjectURL(await imageResponse.blob());
      imageObjectUrls.push(imageUrl);
      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = "";
      thumbnail.append(image);
    }
  }

  const title = document.createElement("h2");
  title.textContent = item.name;

  const footer = document.createElement("footer");
  const saved = document.createElement("span");
  saved.textContent = `Saved ${formatDate(item.savedAt)}`;
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove-offline";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => removeItem(item.id));
  footer.append(saved, remove);

  article.append(thumbnail, title, footer);
  return article;
}

async function render() {
  imageObjectUrls.splice(0).forEach((url) => URL.revokeObjectURL(url));
  const stored = await chrome.storage.local.get(OFFLINE_ITEMS_KEY);
  const items = Object.values(stored[OFFLINE_ITEMS_KEY] || {}).sort((a, b) =>
    b.savedAt.localeCompare(a.savedAt)
  );

  grid.replaceChildren();
  emptyState.hidden = items.length > 0;
  grid.hidden = items.length === 0;
  const cards = await Promise.all(items.map(createCard));
  grid.append(...cards);
}

document.querySelector("#closePlayer").addEventListener("click", () => {
  dialog.close();
});

dialog.addEventListener("close", () => {
  player.pause();
  player.removeAttribute("src");
  player.load();
  revokePlayerUrl();
});

window.addEventListener("beforeunload", () => {
  revokePlayerUrl();
  imageObjectUrls.forEach((url) => URL.revokeObjectURL(url));
});

render();
