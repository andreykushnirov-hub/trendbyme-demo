"use strict";

const scenes = {
  frost: { title: "Дед Мороз", position: "left top" },
  "snow-maiden": { title: "Снегурочка", position: "right top" },
  snowman: { title: "Снеговик", position: "left bottom" },
  portrait: { title: "Со своим фото", position: "right bottom" },
};

const telegram = window.Telegram?.WebApp;
const gallery = document.getElementById("gallery");
const cards = document.getElementById("cards");
const preview = document.getElementById("preview");
const frame = document.getElementById("frame");
const video = document.getElementById("video");
const errorNotice = document.getElementById("video-error");
let activeScene = null;
let galleryScroll = 0;

const playIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';
const photoIcon = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="3" width="14" height="12" rx="2"/><circle cx="6" cy="7" r="1"/><path d="M3 13l4-3 2 2 3-4 3 3"/></svg>';

for (const [key, scene] of Object.entries(scenes)) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "card";
  card.dataset.scene = key;
  card.setAttribute("aria-label", `Смотреть пример: ${scene.title}`);
  const poster = document.createElement("span");
  poster.className = "poster";
  poster.style.setProperty("--position", scene.position);
  poster.innerHTML = `<span class="poster-image" aria-hidden="true"></span><span class="play" aria-hidden="true">${playIcon}</span>`;
  const caption = document.createElement("span");
  caption.className = "caption";
  if (key === "portrait") caption.innerHTML = photoIcon;
  caption.append(scene.title);
  card.append(poster, caption);
  card.addEventListener("click", () => {
    galleryScroll = window.scrollY;
    history.pushState({ trendPreview: true }, "", `#${key}`);
    renderRoute();
  });
  cards.append(card);
}

function renderRoute() {
  const key = location.hash.slice(1);
  if (Object.hasOwn(scenes, key)) {
    const scene = scenes[key];
    activeScene = key;
    gallery.hidden = true;
    preview.hidden = false;
    errorNotice.hidden = true;
    frame.style.setProperty("--position", scene.position);
    document.getElementById("preview-title").textContent = scene.title;
    document.getElementById("preview-detail").textContent = key === "portrait"
      ? "Деморолик с примером персонального героя."
      : "Деморолик с выбранным персонажем.";
    video.src = `media/${key}.mp4`;
    telegram?.BackButton?.show();
    window.scrollTo(0, 0);
    document.getElementById("back").focus({ preventScroll: true });
    return;
  }

  const previous = activeScene;
  activeScene = null;
  if (video.hasAttribute("src")) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
  preview.hidden = true;
  gallery.hidden = false;
  telegram?.BackButton?.hide();
  if (previous) {
    cards.querySelector(`[data-scene="${previous}"]`)?.focus({ preventScroll: true });
    window.scrollTo(0, galleryScroll);
  }
}

function goBack() {
  if (!activeScene) return;
  if (history.state?.trendPreview) {
    history.back();
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    renderRoute();
  }
}

window.addEventListener("popstate", renderRoute);
document.getElementById("back").addEventListener("click", goBack);
document.getElementById("retry").addEventListener("click", () => {
  if (!activeScene) return;
  errorNotice.hidden = true;
  video.load();
});
video.addEventListener("error", () => {
  if (activeScene) errorNotice.hidden = false;
});

const initialKey = location.hash.slice(1);
if (Object.hasOwn(scenes, initialKey)) renderRoute();
telegram?.BackButton?.onClick(goBack);
telegram?.ready();
telegram?.expand();
