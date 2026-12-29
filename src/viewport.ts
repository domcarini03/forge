// A soft keyboard can shrink the visual viewport without resizing the page.
const viewport = window.visualViewport;
if (viewport) {
  const update = () => {
    if (viewport.scale !== 1) return;
    const root = document.documentElement;
    root.style.setProperty("--visible-height", viewport.height + "px");
    root.style.setProperty("--visible-top", viewport.offsetTop + "px");
    const reduced = window.innerHeight - viewport.height > 100;
    root.classList.toggle("keyboard", reduced);
  };
  let frame = 0;
  function resize() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      update();
      const target = document.activeElement;
      if (
        target instanceof HTMLElement &&
        target.matches("input,textarea,select") &&
        viewport
      ) {
        const box = target.getBoundingClientRect();
        if (
          box.bottom > viewport.offsetTop + viewport.height - 72 ||
          box.top < viewport.offsetTop + 56
        )
          target.scrollIntoView({ block: "center" });
      }
    });
  }
  viewport.addEventListener("resize", resize);
  viewport.addEventListener("scroll", update);
  update();
}
export {};
