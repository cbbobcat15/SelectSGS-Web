// Scales the whole page (text, boxes, spacing) with the window width, like the desktop program does. The page is laid out
// as if the window were designReferenceWidth wide and then zoomed to fit, so a smaller window shows the same layout with
// everything proportionally smaller and a larger window shows it larger. Below stackWidth the page switches to its normal
// stacked responsive layout at full size.
(function () {
    const designReferenceWidth = 1600;
    const stackWidth = 1100;
    const minScale = 0.7;
    const maxScale = 1.5;
    const root = document.documentElement;

    function applyScale() {
        const width = window.innerWidth;
        const scale = width <= stackWidth
            ? 1
            : Math.min(maxScale, Math.max(minScale, width / designReferenceWidth));
        const rounded = Math.round(scale * 1000) / 1000;
        root.style.zoom = rounded === 1 ? "" : String(rounded);
        // Viewport units are not zoomed, so CSS that uses them divides by this to stay within the window.
        root.style.setProperty("--page-zoom", String(rounded));
    }

    applyScale();
    window.addEventListener("resize", applyScale);
})();
