const CACHE_NAME = "jellytube-offline-v1";
const OFFLINE_ITEMS_KEY = "jellytubeOfflineItems";

function cacheKey(itemId, kind = "media") {
  return `https://offline.jellytube.local/${kind}/${encodeURIComponent(itemId)}`;
}

async function readItems() {
  const stored = await chrome.storage.local.get(OFFLINE_ITEMS_KEY);
  return stored[OFFLINE_ITEMS_KEY] || {};
}

async function writeItems(items) {
  await chrome.storage.local.set({ [OFFLINE_ITEMS_KEY]: items });
}

async function fetchRequired(url, authorization) {
  const response = await fetch(url, {
    headers: authorization ? { Authorization: authorization } : {}
  });

  if (!response.ok) {
    throw new Error(`Download failed with HTTP ${response.status}`);
  }

  return response;
}

async function saveOffline(payload) {
  const cache = await caches.open(CACHE_NAME);
  const mediaResponse = await fetchRequired(
    payload.mediaUrl,
    payload.authorization
  );

  await cache.put(cacheKey(payload.item.id), mediaResponse);

  let hasImage = false;
  if (payload.imageUrl) {
    try {
      const imageResponse = await fetchRequired(
        payload.imageUrl,
        payload.authorization
      );
      await cache.put(cacheKey(payload.item.id, "image"), imageResponse);
      hasImage = true;
    } catch {
      hasImage = false;
    }
  }

  const items = await readItems();
  items[payload.item.id] = {
    ...payload.item,
    hasImage,
    savedAt: new Date().toISOString()
  };
  await writeItems(items);
  return items[payload.item.id];
}

async function removeOffline(itemId) {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all([
    cache.delete(cacheKey(itemId)),
    cache.delete(cacheKey(itemId, "image"))
  ]);

  const items = await readItems();
  delete items[itemId];
  await writeItems(items);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.type) {
    return false;
  }

  if (message.type === "SAVE_OFFLINE") {
    saveOffline(message.payload)
      .then((item) => sendResponse({ ok: true, item }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "REMOVE_OFFLINE") {
    removeOffline(message.itemId)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "OPEN_OFFLINE") {
    chrome.tabs.create({ url: chrome.runtime.getURL("offline.html") });
    sendResponse({ ok: true });
    return false;
  }

  return false;
});
