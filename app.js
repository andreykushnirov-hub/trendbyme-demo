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
const summary = document.getElementById("summary");
const form = document.getElementById("personalize");
const recipient = document.getElementById("recipient");
const wishes = document.getElementById("wishes");
const wishesError = document.getElementById("wishes-error");
const photo = document.getElementById("photo");
const photoError = document.getElementById("photo-error");
const photoPreview = document.getElementById("photo-preview");
const durationOptions = document.getElementById("duration-options");
const drafts = new Map();
const prices = new Map([[10, 299], [20, 499], [30, 699]]);
const rubles = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 });
let activeScene = null;
let galleryScroll = 0;
let photoUrl = null;
let pendingPhoto = 0;

const playIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';
const photoIcon = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="3" width="14" height="12" rx="2"/><circle cx="6" cy="7" r="1"/><path d="M3 13l4-3 2 2 3-4 3 3"/></svg>';

for (const [key, scene] of Object.entries(scenes)) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "card";
  card.dataset.scene = key;
  card.setAttribute("aria-label", `Открыть сюжет: ${scene.title}`);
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

function draftFor(key) {
  if (!drafts.has(key)) drafts.set(key, { name: "", wishes: "", minimum: null, seconds: null });
  return drafts.get(key);
}

function saveDraft() {
  const draft = draftFor(activeScene);
  draft.name = recipient.value;
  draft.wishes = wishes.value;
  draft.minimum = null;
}

function togglePhotoPreview() {
  const visible = Boolean(photoUrl && activeScene === "portrait");
  if (visible) photoPreview.src = photoUrl;
  else photoPreview.removeAttribute("src");
  document.getElementById("photo-selection").hidden = !visible;
}

function stopVideo() {
  if (!video.hasAttribute("src")) return;
  video.pause();
  video.removeAttribute("src");
  video.load();
}

function showForm(key) {
  const scene = scenes[key];
  const draft = draftFor(key);
  preview.hidden = false;
  summary.hidden = true;
  errorNotice.hidden = true;
  wishesError.hidden = true;
  photoError.hidden = true;
  recipient.setCustomValidity("");
  recipient.value = draft.name;
  wishes.value = draft.wishes;
  photo.value = "";
  document.getElementById("photo-fields").hidden = key !== "portrait";
  togglePhotoPreview();
  frame.style.setProperty("--position", scene.position);
  document.getElementById("preview-title").textContent = scene.title;
  video.src = `media/${key}.mp4`;
}

function renderDuration(draft) {
  document.getElementById("duration").textContent = `${draft.seconds} сек`;
  document.getElementById("price").textContent = rubles.format(prices.get(draft.seconds));
  document.getElementById("edit").textContent = draft.minimum === 10
    ? "Изменить пожелания"
    : "Сократить пожелания";
  document.getElementById("confirmed").hidden = true;
  document.getElementById("confirm-demo").disabled = false;
}

function showSummary(key) {
  const draft = draftFor(key);
  preview.hidden = true;
  summary.hidden = false;
  stopVideo();
  const poster = document.getElementById("summary-poster");
  const chosenPhoto = document.getElementById("summary-photo");
  const showPhoto = Boolean(key === "portrait" && photoUrl);
  poster.style.setProperty("--position", scenes[key].position);
  poster.classList.toggle("has-upload", showPhoto);
  chosenPhoto.hidden = !showPhoto;
  if (showPhoto) chosenPhoto.src = photoUrl;
  else chosenPhoto.removeAttribute("src");
  document.getElementById("summary-scene").textContent = scenes[key].title;
  document.getElementById("summary-recipient").textContent = `Кого поздравляем: ${draft.name.trim()}`;
  const notice = document.getElementById("extended-notice");
  notice.hidden = draft.minimum === 10;
  notice.textContent = draft.minimum > 10
    ? `Для этих пожеланий нужно не меньше ${draft.minimum} секунд.`
    : "";
  durationOptions.replaceChildren();
  for (const [seconds, price] of prices) {
    const option = document.createElement("label");
    const radio = document.createElement("input");
    const labels = document.createElement("span");
    const labelSeconds = document.createElement("strong");
    const labelPrice = document.createElement("span");
    radio.type = "radio";
    radio.name = "duration-choice";
    radio.value = String(seconds);
    radio.checked = seconds === draft.seconds;
    radio.disabled = seconds < draft.minimum;
    labelSeconds.textContent = `${seconds} сек`;
    labelPrice.textContent = rubles.format(price);
    labels.append(labelSeconds, labelPrice);
    option.append(radio, labels);
    durationOptions.append(option);
  }
  renderDuration(draft);
}

function renderRoute() {
  const [key, page] = location.hash.slice(1).split("/");
  if (Object.hasOwn(scenes, key)) {
    activeScene = key;
    gallery.hidden = true;
    const showReview = page === "summary" && draftFor(key).minimum && (key !== "portrait" || photoUrl);
    if (showReview) {
      showSummary(key);
    } else {
      if (page) history.replaceState(history.state, "", `#${key}`);
      showForm(key);
    }
    telegram?.BackButton?.show();
    window.scrollTo(0, 0);
    document.getElementById(showReview ? "summary-title" : "preview-title").focus({ preventScroll: true });
    return;
  }

  const previous = activeScene;
  activeScene = null;
  preview.hidden = true;
  summary.hidden = true;
  gallery.hidden = false;
  stopVideo();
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
document.getElementById("summary-back").addEventListener("click", goBack);
document.getElementById("edit").addEventListener("click", goBack);
durationOptions.addEventListener("change", (event) => {
  const radio = event.target;
  if (!activeScene || radio.name !== "duration-choice" || radio.disabled) return;
  const draft = draftFor(activeScene);
  draft.seconds = Number(radio.value);
  renderDuration(draft);
});
document.getElementById("confirm-demo").addEventListener("click", (event) => {
  document.getElementById("confirmed").hidden = false;
  event.currentTarget.disabled = true;
});
form.addEventListener("input", () => {
  recipient.setCustomValidity("");
  wishesError.hidden = true;
  saveDraft();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  saveDraft();
  const draft = draftFor(activeScene);
  if (!draft.name.trim()) {
    recipient.setCustomValidity("Введи имя получателя.");
    recipient.reportValidity();
    return;
  }
  if (activeScene === "portrait" && !photoUrl) {
    photoError.textContent = "Выбери фото, чтобы продолжить.";
    photoError.hidden = false;
    photo.focus();
    return;
  }
  const words = draft.wishes.trim().split(/\s+/u).filter(Boolean).length;
  const estimated = words ? 4 + Math.ceil(words / 2) : 10;
  draft.minimum = [...prices.keys()].find((duration) => duration >= estimated);
  if (!draft.minimum) {
    wishesError.hidden = false;
    wishes.focus();
    return;
  }
  if (!draft.seconds || draft.seconds < draft.minimum) draft.seconds = draft.minimum;
  history.pushState({ trendPreview: true }, "", `#${activeScene}/summary`);
  renderRoute();
});
photo.addEventListener("change", () => {
  const version = ++pendingPhoto;
  const file = photo.files[0];
  photoError.hidden = true;
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    photoError.textContent = "Выбери JPG, PNG или WebP до 10 МБ.";
    photoError.hidden = false;
    photo.value = "";
    return;
  }
  const candidate = URL.createObjectURL(file);
  const check = new Image();
  check.onload = () => {
    if (version !== pendingPhoto) {
      URL.revokeObjectURL(candidate);
      return;
    }
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = candidate;
    togglePhotoPreview();
  };
  check.onerror = () => {
    URL.revokeObjectURL(candidate);
    if (version !== pendingPhoto) return;
    photoError.textContent = "Не удалось открыть фото. Выбери другой файл.";
    photoError.hidden = false;
    photo.value = "";
  };
  check.src = candidate;
});
document.getElementById("remove-photo").addEventListener("click", () => {
  ++pendingPhoto;
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = null;
  photo.value = "";
  togglePhotoPreview();
  photo.focus();
});
document.getElementById("retry").addEventListener("click", () => {
  if (!activeScene) return;
  errorNotice.hidden = true;
  video.load();
});
video.addEventListener("error", () => {
  if (activeScene && !preview.hidden) errorNotice.hidden = false;
});

renderRoute();
telegram?.BackButton?.onClick(goBack);
telegram?.ready();
telegram?.expand();
