// Remembers which promotion channel brought the visitor (the utm_source on
// the link they arrived by: line / ig / web / flyer ...) for the length of the
// visit, so an inquiry sent several pages later still records its origin.

const KEY = "f31-source";

export function captureSource() {
  try {
    const params = new URLSearchParams(window.location.search);
    const source = (params.get("utm_source") || "").trim().slice(0, 60);
    if (!source) return;
    const detail = ["utm_medium", "utm_campaign", "utm_content"]
      .map((name) => (params.get(name) || "").trim().slice(0, 60))
      .filter(Boolean);
    window.sessionStorage.setItem(KEY, [source, ...detail].join(" / "));
  } catch {
    // Storage can be unavailable (private mode); the inquiry is sent without a source.
  }
}

export function readSource() {
  try {
    return window.sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}
