(() => {
  "use strict";

  const VERSION = "0.2.0";
  const WATCH_LATER_NAME = "Watch Later";
  const state = {
    auth: null,
    currentItemId: null,
    currentRating: null,
    observer: null
  };

  function parseJson(value) {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  function normalizeAddress(address) {
    return String(address || location.origin).replace(/\/+$/, "");
  }

  function getAuthContext() {
    const candidates = [];

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !/credential|server|connect/i.test(key)) {
        continue;
      }

      const value = parseJson(localStorage.getItem(key));
      if (!value) {
        continue;
      }

      if (Array.isArray(value.Servers)) {
        candidates.push(...value.Servers);
      } else if (Array.isArray(value.servers)) {
        candidates.push(...value.servers);
      } else {
        candidates.push(value);
      }
    }

    const active = candidates.find((server) => {
      const token = server.AccessToken || server.accessToken;
      const address = normalizeAddress(
        server.ManualAddress ||
          server.manualAddress ||
          server.Address ||
          server.address
      );
      return token && location.href.startsWith(address);
    }) || candidates.find((server) => server.AccessToken || server.accessToken);

    if (!active) {
      return null;
    }

    const token = active.AccessToken || active.accessToken;
    const userId = active.UserId || active.userId || active.LocalUserId;
    const serverUrl = normalizeAddress(
      active.ManualAddress ||
        active.manualAddress ||
        active.Address ||
        active.address ||
        location.origin
    );

    if (!token || !userId) {
      return null;
    }

    let deviceId = localStorage.getItem("jellytubeDeviceId");
    if (!deviceId) {
      deviceId = crypto.randomUUID();
      localStorage.setItem("jellytubeDeviceId", deviceId);
    }

    return {
      token,
      userId,
      serverUrl,
      authorization:
        `MediaBrowser Client="JellyTube", Device="Browser", ` +
        `DeviceId="${deviceId}", Version="${VERSION}", Token="${token}"`
    };
  }

  function isJellyfinPage() {
    if (document.querySelector(".skinBody, #indexPage, .mainDrawer")) {
      return true;
    }

    return /jellyfin/i.test(document.title) && Boolean(getAuthContext());
  }

  function buildUrl(path, params = {}) {
    const url = new URL(
      `${state.auth.serverUrl}/${String(path).replace(/^\/+/, "")}`
    );
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, value);
      }
    });
    return url;
  }

  async function apiFetch(path, options = {}) {
    const response = await fetch(buildUrl(path, options.params), {
      method: options.method || "GET",
      headers: {
        Authorization: state.auth.authorization,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(
        `Jellyfin returned HTTP ${response.status}${detail ? `: ${detail}` : ""}`
      );
    }

    if (response.status === 204 || response.headers.get("content-length") === "0") {
      return null;
    }

    const type = response.headers.get("content-type") || "";
    return type.includes("json") ? response.json() : response.text();
  }

  function getItemId() {
    const match = location.href.match(
      /[?&#](?:id|itemId)=([0-9a-fA-F-]{32,36})(?:[&#]|$)/
    );
    return match ? match[1] : null;
  }

  function itemImageUrl(item, width = 640) {
    if (!item || !item.Id) {
      return "";
    }

    const tag = item.ImageTags && item.ImageTags.Primary;
    return buildUrl(`/Items/${item.Id}/Images/Primary`, {
      maxWidth: width,
      quality: 90,
      tag
    }).toString();
  }

  function toast(message, type = "info") {
    let container = document.querySelector(".jellytube-toast-stack");
    if (!container) {
      container = document.createElement("div");
      container.className = "jellytube-toast-stack";
      document.body.append(container);
    }

    const node = document.createElement("div");
    node.className = `jellytube-toast jellytube-toast-${type}`;
    node.textContent = message;
    container.append(node);
    requestAnimationFrame(() => node.classList.add("is-visible"));
    setTimeout(() => {
      node.classList.remove("is-visible");
      setTimeout(() => node.remove(), 220);
    }, 3200);
  }

  function createButton(label, icon, action, extraClass = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `jellytube-action ${extraClass}`.trim();
    button.dataset.action = action;
    button.innerHTML =
      `<span class="jellytube-action-icon" aria-hidden="true">${icon}</span>` +
      `<span>${label}</span>`;
    return button;
  }

  function normalizeTag(tag) {
    return String(tag || "")
      .trim()
      .replace(/^#+/, "");
  }

  function extractTags(item) {
    const tags = Array.isArray(item?.Tags) ? [...item.Tags] : [];
    const overview = String(item?.Overview || "");
    const matches = overview.matchAll(/(?:^|\s)#([\p{L}\p{N}_-]+)/gu);

    for (const match of matches) {
      tags.push(match[1]);
    }

    const unique = new Map();
    tags.forEach((tag) => {
      const clean = normalizeTag(tag);
      if (clean) {
        unique.set(clean.toLocaleLowerCase(), clean);
      }
    });
    return [...unique.values()];
  }

  function createTagButton(tag) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jellytube-hashtag";
    button.textContent = `#${normalizeTag(tag).replace(/\s+/g, "")}`;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openTag(tag);
    });
    return button;
  }

  function createTagRow(item, extraClass = "") {
    const tags = extractTags(item);
    if (!tags.length) {
      return null;
    }

    const row = document.createElement("div");
    row.className = `jellytube-hashtags ${extraClass}`.trim();
    row.append(...tags.map(createTagButton));
    return row;
  }

  async function getRating(itemId) {
    const data = await apiFetch(`/UserItems/${itemId}/UserData`, {
      params: { UserId: state.auth.userId }
    });
    state.currentRating = data ? data.Likes : null;
    return state.currentRating;
  }

  async function setRating(itemId, likes) {
    if (state.currentRating === likes) {
      await apiFetch(`/UserItems/${itemId}/Rating`, {
        method: "DELETE",
        params: { UserId: state.auth.userId }
      });
      state.currentRating = null;
    } else {
      await apiFetch(`/UserItems/${itemId}/Rating`, {
        method: "POST",
        params: {
          UserId: state.auth.userId,
          likes: String(likes)
        }
      });
      state.currentRating = likes;
    }
  }

  function paintRating(toolbar) {
    toolbar
      .querySelector('[data-action="like"]')
      ?.classList.toggle("is-active", state.currentRating === true);
    toolbar
      .querySelector('[data-action="dislike"]')
      ?.classList.toggle("is-active", state.currentRating === false);
  }

  async function findWatchLater() {
    const result = await apiFetch("/Items", {
      params: {
        UserId: state.auth.userId,
        IncludeItemTypes: "Playlist",
        Recursive: "true",
        SearchTerm: WATCH_LATER_NAME,
        Fields: "DateCreated"
      }
    });

    return (result.Items || []).find(
      (item) => item.Name?.toLowerCase() === WATCH_LATER_NAME.toLowerCase()
    );
  }

  async function addToWatchLater(itemId) {
    let playlist = await findWatchLater();

    if (!playlist) {
      playlist = await apiFetch("/Playlists", {
        method: "POST",
        params: {
          Name: WATCH_LATER_NAME,
          Ids: itemId,
          UserId: state.auth.userId,
          MediaType: "Video"
        }
      });
    } else {
      await apiFetch(`/Playlists/${playlist.Id}/Items`, {
        method: "POST",
        params: {
          Ids: itemId,
          UserId: state.auth.userId
        }
      });
    }

    toast("Added to Watch Later", "success");
  }

  async function saveOffline(itemId, button) {
    const item = await apiFetch(`/Items/${itemId}`, {
      params: {
        UserId: state.auth.userId,
        Fields: "MediaSources,Overview,DateCreated"
      }
    });

    button.disabled = true;
    button.classList.add("is-busy");
    const originalLabel = button.querySelector("span:last-child").textContent;
    button.querySelector("span:last-child").textContent = "Saving…";

    const response = await chrome.runtime.sendMessage({
      type: "SAVE_OFFLINE",
      payload: {
        authorization: state.auth.authorization,
        mediaUrl: buildUrl(`/Items/${itemId}/Download`).toString(),
        imageUrl: itemImageUrl(item, 960),
        item: {
          id: item.Id,
          name: item.Name || "Untitled",
          type: item.Type || "Video",
          overview: item.Overview || "",
          runtimeTicks: item.RunTimeTicks || null
        }
      }
    });

    button.disabled = false;
    button.classList.remove("is-busy");
    button.querySelector("span:last-child").textContent = originalLabel;

    if (!response?.ok) {
      throw new Error(response?.error || "Offline save failed");
    }

    toast("Saved to the offline library", "success");
  }

  async function handleToolbarAction(event, toolbar, itemId) {
    const button = event.target.closest("[data-action]");
    if (!button) {
      return;
    }

    try {
      if (button.dataset.action === "like") {
        await setRating(itemId, true);
        paintRating(toolbar);
      } else if (button.dataset.action === "dislike") {
        await setRating(itemId, false);
        paintRating(toolbar);
      } else if (button.dataset.action === "watch-later") {
        await addToWatchLater(itemId);
      } else if (button.dataset.action === "offline") {
        await saveOffline(itemId, button);
      }
    } catch (error) {
      toast(error.message, "error");
    }
  }

  async function injectDetailActions() {
    const itemId = getItemId();
    const detailPage = document.querySelector(
      "#itemDetailPage:not(.hide), .itemDetailPage:not(.hide)"
    );
    if (!itemId || !detailPage) {
      return;
    }

    const existing = detailPage.querySelector(".jellytube-detail-actions");
    if (existing?.dataset.itemId === itemId) {
      return;
    }
    existing?.remove();
    detailPage
      .querySelectorAll(".jellytube-detail-tags")
      .forEach((node) => node.remove());

    const target =
      detailPage.querySelector(".mainDetailButtons") ||
      detailPage.querySelector(".detailButtons") ||
      detailPage.querySelector(".detailPagePrimaryContent");
    if (!target) {
      return;
    }

    const toolbar = document.createElement("div");
    toolbar.className = "jellytube-detail-actions";
    toolbar.dataset.itemId = itemId;
    toolbar.append(
      createButton("Like", "👍", "like"),
      createButton("Dislike", "👎", "dislike"),
      createButton("Watch later", "＋", "watch-later"),
      createButton("Offline", "↓", "offline")
    );
    toolbar.addEventListener("click", (event) =>
      handleToolbarAction(event, toolbar, itemId)
    );
    target.insertAdjacentElement("afterend", toolbar);

    state.currentItemId = itemId;
    try {
      const [item] = await Promise.all([
        apiFetch(`/Items/${itemId}`, {
          params: {
            UserId: state.auth.userId,
            Fields: "Overview,Tags"
          }
        }),
        getRating(itemId)
      ]);
      paintRating(toolbar);

      const tags = createTagRow(item, "jellytube-detail-tags");
      if (tags) {
        toolbar.insertAdjacentElement("afterend", tags);
      }
    } catch {
      state.currentRating = null;
    }
  }

  function createBrand() {
    if (document.querySelector(".jellytube-brand")) {
      return;
    }

    const header =
      document.querySelector(".headerLeft") ||
      document.querySelector(".skinHeader .flex");
    if (!header) {
      return;
    }

    const brand = document.createElement("button");
    brand.type = "button";
    brand.className = "jellytube-brand";
    brand.setAttribute("aria-label", "JellyTube home");
    brand.innerHTML =
      '<span class="jellytube-brand-mark" aria-hidden="true">▶</span>' +
      '<span class="jellytube-brand-name">JellyTube</span>';
    brand.addEventListener("click", () => {
      location.hash = "#/home.html";
    });
    header.append(brand);
  }

  function createLaunchers() {
    if (document.querySelector(".jellytube-launchers")) {
      return;
    }

    const launchers = document.createElement("nav");
    launchers.className = "jellytube-launchers";
    launchers.setAttribute("aria-label", "JellyTube features");

    const shorts = createButton("Shorts", "▯", "open-shorts", "jellytube-launch");
    const offline = createButton(
      "Offline",
      "↓",
      "open-offline",
      "jellytube-launch"
    );
    launchers.append(shorts, offline);
    launchers.addEventListener("click", async (event) => {
      const action = event.target.closest("[data-action]")?.dataset.action;
      if (action === "open-shorts") {
        await openShorts();
      } else if (action === "open-offline") {
        chrome.runtime.sendMessage({ type: "OPEN_OFFLINE" });
      }
    });
    document.body.append(launchers);
  }

  async function getShorts() {
    const common = {
      UserId: state.auth.userId,
      Recursive: "true",
      IncludeItemTypes: "Movie,Video,Episode",
      Fields: "MediaSources,Overview,Tags,DateCreated,PrimaryImageAspectRatio",
      SortBy: "DateCreated",
      SortOrder: "Descending",
      Limit: "50",
      EnableUserData: "true"
    };

    const tagged = await apiFetch("/Items", {
      params: { ...common, Tags: "Shorts" }
    });
    if (tagged.Items?.length) {
      return tagged.Items;
    }

    const views = await apiFetch("/UserViews", {
      params: { UserId: state.auth.userId }
    });
    const shortsView = (views.Items || []).find(
      (item) => item.Name?.toLowerCase() === "shorts"
    );
    if (!shortsView) {
      return [];
    }

    const fromLibrary = await apiFetch("/Items", {
      params: { ...common, ParentId: shortsView.Id }
    });
    return fromLibrary.Items || [];
  }

  function directMediaUrl(item) {
    return buildUrl(`/Items/${item.Id}/Download`, {
      api_key: state.auth.token
    }).toString();
  }

  function renderShort(item) {
    const article = document.createElement("article");
    article.className = "jellytube-short";
    article.dataset.itemId = item.Id;

    const video = document.createElement("video");
    video.className = "jellytube-short-video";
    video.src = directMediaUrl(item);
    video.poster = itemImageUrl(item, 960);
    video.preload = "metadata";
    video.playsInline = true;
    video.loop = true;
    video.controls = true;

    const meta = document.createElement("div");
    meta.className = "jellytube-short-meta";
    const title = document.createElement("h2");
    title.textContent = item.Name || "Untitled";
    const overview = document.createElement("p");
    overview.textContent = item.Overview || "";
    const tags = createTagRow(item, "jellytube-short-tags");
    meta.append(title);
    if (tags) {
      meta.append(tags);
    }
    meta.append(overview);

    const actions = document.createElement("div");
    actions.className = "jellytube-short-actions";
    actions.append(
      createButton("Like", "👍", "like"),
      createButton("Dislike", "👎", "dislike"),
      createButton("Later", "＋", "watch-later"),
      createButton("Offline", "↓", "offline")
    );
    actions.addEventListener("click", (event) =>
      handleToolbarAction(event, actions, item.Id)
    );

    article.append(video, meta, actions);
    return article;
  }

  async function getItemsForTag(tag) {
    const params = {
      UserId: state.auth.userId,
      Recursive: "true",
      IncludeItemTypes: "Movie,Series,Episode,Video",
      Fields: "Overview,Tags,DateCreated,PrimaryImageAspectRatio",
      SortBy: "DateCreated",
      SortOrder: "Descending",
      Limit: "500",
      EnableUserData: "true"
    };

    const [tagged, recent] = await Promise.all([
      apiFetch("/Items", {
        params: { ...params, Tags: normalizeTag(tag), Limit: "100" }
      }),
      apiFetch("/Items", { params })
    ]);

    const wanted = normalizeTag(tag).toLocaleLowerCase();
    const combined = new Map();
    (tagged.Items || []).forEach((item) => combined.set(item.Id, item));
    (recent.Items || [])
      .filter((item) =>
        extractTags(item).some(
          (itemTag) => normalizeTag(itemTag).toLocaleLowerCase() === wanted
        )
      )
      .forEach((item) => combined.set(item.Id, item));
    return [...combined.values()];
  }

  function renderTagCard(item, overlay) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "jellytube-tag-card";
    card.setAttribute("aria-label", `Open ${item.Name || "video"}`);

    const thumbnail = document.createElement("span");
    thumbnail.className = "jellytube-tag-thumbnail";
    const imageUrl = itemImageUrl(item, 640);
    if (imageUrl) {
      thumbnail.style.backgroundImage = `url("${imageUrl}")`;
    }
    const title = document.createElement("strong");
    title.textContent = item.Name || "Untitled";
    const type = document.createElement("small");
    type.textContent = item.Type || "Video";
    card.append(thumbnail, title, type);
    card.addEventListener("click", () => {
      overlay.remove();
      document.body.classList.remove("jellytube-modal-open");
      location.hash = `#/details?id=${encodeURIComponent(item.Id)}`;
    });
    return card;
  }

  async function openTag(tag) {
    document
      .querySelectorAll(".jellytube-shorts-overlay, .jellytube-tag-overlay")
      .forEach((node) => node.remove());

    const cleanTag = normalizeTag(tag);
    const overlay = document.createElement("section");
    overlay.className = "jellytube-tag-overlay";
    overlay.innerHTML =
      '<header class="jellytube-tag-header">' +
      `<div><span class="jellytube-tag-heading">#${cleanTag.replace(/\s+/g, "")}</span>` +
      "<small>Tagged videos</small></div>" +
      '<button type="button" class="jellytube-close" aria-label="Close tags">×</button>' +
      "</header>" +
      '<div class="jellytube-tag-results">' +
      '<div class="jellytube-tag-status">Finding tagged videos…</div>' +
      "</div>";
    document.body.append(overlay);
    document.body.classList.add("jellytube-modal-open");

    overlay.querySelector(".jellytube-close").addEventListener("click", () => {
      overlay.remove();
      document.body.classList.remove("jellytube-modal-open");
    });

    const results = overlay.querySelector(".jellytube-tag-results");
    try {
      const items = await getItemsForTag(cleanTag);
      results.replaceChildren();
      if (!items.length) {
        results.innerHTML =
          '<div class="jellytube-tag-status">' +
          `<h2>No videos found for #${cleanTag.replace(/\s+/g, "")}</h2>` +
          "<p>Add this value to the item's Jellyfin Tags field.</p>" +
          "</div>";
        return;
      }

      results.append(...items.map((item) => renderTagCard(item, overlay)));
    } catch (error) {
      results.innerHTML =
        '<div class="jellytube-tag-status">' +
        "<h2>Could not load this tag</h2>" +
        `<p>${error.message}</p></div>`;
    }
  }

  async function openShorts() {
    if (document.querySelector(".jellytube-shorts-overlay")) {
      return;
    }

    const overlay = document.createElement("section");
    overlay.className = "jellytube-shorts-overlay";
    overlay.innerHTML =
      '<header class="jellytube-shorts-header">' +
      '<div><span class="jellytube-brand-mark">▶</span>' +
      "<strong>Shorts</strong></div>" +
      '<button type="button" class="jellytube-close" aria-label="Close Shorts">×</button>' +
      "</header>" +
      '<div class="jellytube-shorts-feed">' +
      '<div class="jellytube-shorts-status">Loading Shorts…</div>' +
      "</div>";
    document.body.append(overlay);
    document.body.classList.add("jellytube-modal-open");
    overlay.querySelector(".jellytube-close").addEventListener("click", () => {
      overlay.remove();
      document.body.classList.remove("jellytube-modal-open");
    });

    const feed = overlay.querySelector(".jellytube-shorts-feed");
    try {
      const items = await getShorts();
      feed.replaceChildren();

      if (!items.length) {
        feed.innerHTML =
          '<div class="jellytube-shorts-empty">' +
          "<h2>Your Shorts shelf is empty</h2>" +
          "<p>Add the tag <strong>Shorts</strong> to vertical videos, " +
          "or create a Jellyfin library named <strong>Shorts</strong>.</p>" +
          "</div>";
        return;
      }

      const nodes = items.map(renderShort);
      feed.append(...nodes);
      const playerObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const player = entry.target.querySelector("video");
            if (entry.isIntersecting && entry.intersectionRatio > 0.7) {
              player.play().catch(() => {});
            } else {
              player.pause();
            }
          });
        },
        { root: feed, threshold: [0.7] }
      );
      nodes.forEach((node) => playerObserver.observe(node));
    } catch (error) {
      feed.innerHTML =
        `<div class="jellytube-shorts-empty"><h2>Could not load Shorts</h2>` +
        `<p>${error.message}</p></div>`;
    }
  }

  function onPageChange() {
    state.auth = getAuthContext();
    if (!state.auth || !isJellyfinPage()) {
      return;
    }

    document.body.classList.add("jellytube-enabled");
    createBrand();
    createLaunchers();
    injectDetailActions();
  }

  function start() {
    onPageChange();
    state.observer = new MutationObserver(() => {
      window.clearTimeout(state.mutationTimer);
      state.mutationTimer = window.setTimeout(onPageChange, 120);
    });
    state.observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    window.addEventListener("hashchange", () => setTimeout(onPageChange, 80));
  }

  start();
})();
