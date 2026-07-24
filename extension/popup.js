document.querySelector("#openOffline").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "OPEN_OFFLINE" });
  window.close();
});
