const downloadButton = document.getElementById("downloadButton");
const toast = document.getElementById("toast");
const apkFilenameGuide = document.getElementById("apkFilenameGuide");
let apkConfigurationReady = false;

const scrollToTopImmediately = () => {
  const previousBehavior = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo({ left: 0, top: 0, behavior: "instant" });
  document.documentElement.style.scrollBehavior = previousBehavior;
};

const configureApkDownload = async () => {
  try {
    const response = await fetch("./apk-manifest.json", { cache: "no-store" });
    if (!response.ok) return;

    const manifest = await response.json();
    if (typeof manifest.name !== "string" || !/^[^/\\]+\.apk$/i.test(manifest.name)) return;

    downloadButton.href = encodeURIComponent(manifest.name);
    downloadButton.download = manifest.name;
    downloadButton.setAttribute("aria-label", `Download ${manifest.name}`);
    if (apkFilenameGuide) apkFilenameGuide.textContent = manifest.name;
  } catch {
  } finally {
    apkConfigurationReady = true;
  }
};

configureApkDownload();

downloadButton.addEventListener("click", (event) => {
  if (!apkConfigurationReady) {
    event.preventDefault();
    toast.textContent = "Checking the APK file...";
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 2600);
    return;
  }

  toast.textContent = "Download started";
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2600);
});

const observed = document.querySelectorAll(".feature-card, .step, .download-row");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  observed.forEach((element, index) => {
    element.style.opacity = "0";
    element.style.transform = "translateY(14px)";
    element.style.transition = `opacity .55s ease ${index * 50}ms, transform .55s ease ${index * 50}ms`;
    observer.observe(element);
  });

  document.documentElement.classList.add("js-ready");
}

const revealStyle = document.createElement("style");
revealStyle.textContent = ".revealed { opacity: 1 !important; transform: translateY(0) !important; }";
document.head.appendChild(revealStyle);

const viewer = document.getElementById("imageViewer");
const viewerImage = document.getElementById("viewerImage");
const viewerTitle = document.getElementById("viewerTitle");
const viewerCounter = document.getElementById("viewerCounter");
const viewerStage = document.getElementById("viewerStage");
const guideLinks = Array.from(document.querySelectorAll(".guide-shot-link"));

if (viewer && viewerImage && viewerStage && guideLinks.length) {
  const viewerClose = document.getElementById("viewerClose");
  const viewerPrevious = document.getElementById("viewerPrevious");
  const viewerNext = document.getElementById("viewerNext");
  const viewerZoomIn = document.getElementById("viewerZoomIn");
  const viewerZoomOut = document.getElementById("viewerZoomOut");
  const viewerZoomReset = document.getElementById("viewerZoomReset");
  const activePointers = new Map();
  let activeIndex = 0;
  let zoom = 1;
  let offsetX = 0;
  let offsetY = 0;
  let dragStart = null;
  let pinchStartDistance = 0;
  let pinchStartZoom = 1;
  const viewerStateKey = "quantamnetpro-install-viewer-v1";
  let stateSaveScheduled = false;

  const persistViewerState = () => {
    try {
      sessionStorage.setItem(viewerStateKey, JSON.stringify({
        open: viewer.open,
        index: activeIndex,
        zoom,
        offsetX,
        offsetY,
      }));
    } catch {
    }
  };

  const scheduleViewerStateSave = () => {
    if (stateSaveScheduled) return;
    stateSaveScheduled = true;
    requestAnimationFrame(() => {
      stateSaveScheduled = false;
      persistViewerState();
    });
  };

  const updateTransform = () => {
    viewerImage.style.setProperty("--viewer-scale", zoom);
    viewerImage.style.setProperty("--viewer-x", `${offsetX}px`);
    viewerImage.style.setProperty("--viewer-y", `${offsetY}px`);
    viewerZoomReset.textContent = `${Math.round(zoom * 100)}%`;
    viewerStage.classList.toggle("is-zoomed", zoom > 1);
    scheduleViewerStateSave();
  };

  const setZoom = (value) => {
    zoom = Math.min(4, Math.max(1, value));
    if (zoom === 1) {
      offsetX = 0;
      offsetY = 0;
    }
    updateTransform();
  };

  const showImage = (index) => {
    activeIndex = (index + guideLinks.length) % guideLinks.length;
    const link = guideLinks[activeIndex];
    const thumbnail = link.querySelector("img");
    const title = link.closest(".guide-card").querySelector("h3");
    viewerImage.src = link.href;
    viewerImage.alt = thumbnail.alt;
    viewerTitle.textContent = title.textContent;
    viewerCounter.textContent = `${activeIndex + 1} / ${guideLinks.length}`;
    setZoom(1);
  };

  const openViewer = (index) => {
    showImage(index);
    viewer.showModal();
    document.body.classList.add("viewer-open");
    persistViewerState();
    viewerClose.focus({ preventScroll: true });
  };

  const closeViewer = () => {
    if (viewer.open) viewer.close();
  };

  guideLinks.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openViewer(index);
    });
  });

  viewerClose.addEventListener("click", closeViewer);
  viewerPrevious.addEventListener("click", () => showImage(activeIndex - 1));
  viewerNext.addEventListener("click", () => showImage(activeIndex + 1));
  viewerZoomIn.addEventListener("click", () => setZoom(zoom + 0.25));
  viewerZoomOut.addEventListener("click", () => setZoom(zoom - 0.25));
  viewerZoomReset.addEventListener("click", () => setZoom(1));

  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) closeViewer();
  });

  viewer.addEventListener("close", () => {
    document.body.classList.remove("viewer-open");
    activePointers.clear();
    dragStart = null;
    setZoom(1);
    persistViewerState();
  });

  window.addEventListener("pagehide", persistViewerState);

  viewer.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeViewer();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      showImage(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showImage(activeIndex + 1);
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      setZoom(zoom + 0.25);
    } else if (event.key === "-") {
      event.preventDefault();
      setZoom(zoom - 0.25);
    } else if (event.key === "0") {
      setZoom(1);
    }
  });

  viewerStage.addEventListener("wheel", (event) => {
    event.preventDefault();
    setZoom(zoom * Math.exp(-event.deltaY * 0.002));
  }, { passive: false });

  viewerStage.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    try {
      viewerStage.setPointerCapture(event.pointerId);
    } catch {
    }
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointers.size === 1) {
      dragStart = { pointerX: event.clientX, pointerY: event.clientY, offsetX, offsetY };
    } else if (activePointers.size === 2) {
      const points = Array.from(activePointers.values());
      pinchStartDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      pinchStartZoom = zoom;
      dragStart = null;
    }
  });

  viewerStage.addEventListener("pointermove", (event) => {
    if (!activePointers.has(event.pointerId)) return;
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointers.size >= 2 && pinchStartDistance > 0) {
      const points = Array.from(activePointers.values());
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      setZoom(pinchStartZoom * distance / pinchStartDistance);
    } else if (zoom > 1 && dragStart) {
      offsetX = dragStart.offsetX + event.clientX - dragStart.pointerX;
      offsetY = dragStart.offsetY + event.clientY - dragStart.pointerY;
      updateTransform();
    }
  });

  const finishPointer = (event) => {
    activePointers.delete(event.pointerId);
    if (activePointers.size === 1) {
      const [[, point]] = activePointers;
      dragStart = { pointerX: point.x, pointerY: point.y, offsetX, offsetY };
      pinchStartDistance = 0;
    } else {
      dragStart = null;
      pinchStartDistance = 0;
    }
  };

  viewerStage.addEventListener("pointerup", finishPointer);
  viewerStage.addEventListener("pointercancel", finishPointer);

  let savedViewerState = null;
  try {
    savedViewerState = JSON.parse(sessionStorage.getItem(viewerStateKey) || "null");
  } catch {
  }

  const navigationEntry = performance.getEntriesByType("navigation")[0];
  if (navigationEntry?.type === "reload") {
    history.scrollRestoration = "manual";
    scrollToTopImmediately();
  }

  if (savedViewerState) {
    requestAnimationFrame(() => {
      if (!savedViewerState.open || !Number.isInteger(savedViewerState.index)) return;

      showImage(savedViewerState.index);
      viewer.showModal();
      document.body.classList.add("viewer-open");
      setZoom(savedViewerState.zoom);
      offsetX = Number.isFinite(savedViewerState.offsetX) ? savedViewerState.offsetX : 0;
      offsetY = Number.isFinite(savedViewerState.offsetY) ? savedViewerState.offsetY : 0;
      updateTransform();
      persistViewerState();
      viewerClose.focus({ preventScroll: true });
      if (navigationEntry?.type === "reload") scrollToTopImmediately();
    });
  }
}
