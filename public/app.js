(function () {
    // Theme Toggle
    const themeToggle = document.getElementById("themeToggle");
    if (themeToggle) {
        themeToggle.addEventListener("click", () => {
            const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
            const next = current === "dark" ? "light" : "dark";
            document.documentElement.setAttribute("data-theme", next);
            localStorage.setItem("snaplink-theme", next);
        });
    }

    // Toast notification helper
    const toastEl = document.getElementById("toast");
    let toastTimer = null;
    function showToast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
    }

    // Copy to clipboard buttons
    async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
        } else {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            document.execCommand("copy");
            ta.remove();
        }
    }

    document.addEventListener("click", async (e) => {
        const copyBtn = e.target.closest("[data-copy]");
        if (copyBtn) {
            const value = copyBtn.getAttribute("data-copy");
            if (!value) return;
            try {
                await copyText(value);
                showToast("Copied link to clipboard");
                const originalTitle = copyBtn.getAttribute("title");
                copyBtn.setAttribute("title", "Copied!");
                setTimeout(() => {
                    if (originalTitle) copyBtn.setAttribute("title", originalTitle);
                }, 1500);
            } catch {
                showToast("Could not copy automatically");
            }
        }
    });

    // Show / Hide Password toggle
    document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const input = btn.parentElement?.querySelector("input");
            if (!input) return;
            const isHidden = input.type === "password";
            input.type = isHidden ? "text" : "password";
            btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
        });
    });

    // Search & Sort links table
    const searchInput = document.getElementById("searchLinks");
    const sortSelect = document.getElementById("sortLinks");
    const tableBody = document.getElementById("linksTableBody");
    const noMatchRow = document.getElementById("noMatchRow");

    function filterAndSortLinks() {
        if (!tableBody) return;
        const query = (searchInput?.value || "").trim().toLowerCase();
        const sortBy = sortSelect?.value || "newest";
        const rows = Array.from(tableBody.querySelectorAll("tr[data-link-row]"));

        let visibleCount = 0;
        rows.forEach((row) => {
            const haystack = (row.getAttribute("data-search") || "").toLowerCase();
            const match = !query || haystack.includes(query);
            row.style.display = match ? "" : "none";
            if (match) visibleCount++;
        });

        rows.sort((a, b) => {
            if (sortBy === "clicks") {
                return Number(b.getAttribute("data-clicks")) - Number(a.getAttribute("data-clicks"));
            }
            if (sortBy === "alpha") {
                return (a.getAttribute("data-short") || "").localeCompare(b.getAttribute("data-short") || "");
            }
            return Number(b.getAttribute("data-created")) - Number(a.getAttribute("data-created"));
        });

        rows.forEach((row) => tableBody.appendChild(row));
        if (noMatchRow) {
            noMatchRow.style.display = visibleCount === 0 && rows.length > 0 ? "" : "none";
        }
    }

    if (searchInput) searchInput.addEventListener("input", filterAndSortLinks);
    if (sortSelect) sortSelect.addEventListener("change", filterAndSortLinks);

    // Modals helper
    function openModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.add("open");
    }

    function closeModal(el) {
        if (el) el.classList.remove("open");
    }

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
        backdrop.addEventListener("click", (e) => {
            if (e.target === backdrop) closeModal(backdrop);
        });
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => closeModal(btn.closest(".modal-backdrop")));
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            document.querySelectorAll(".modal-backdrop.open").forEach(closeModal);
        }
    });

    // QR Code Modal
    const qrImage = document.getElementById("qrImage");
    const qrUrlText = document.getElementById("qrUrlText");
    const qrCopyBtn = document.getElementById("qrCopyBtn");
    const qrFallback = document.getElementById("qrFallback");

    document.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-qr-url]");
        if (!btn) return;
        const shortUrl = btn.getAttribute("data-qr-url");
        if (!shortUrl || !qrImage) return;

        qrFallback.style.display = "none";
        qrImage.style.display = "block";
        qrImage.onerror = () => {
            qrImage.style.display = "none";
            qrFallback.style.display = "block";
        };
        qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(shortUrl)}`;
        qrUrlText.textContent = shortUrl;
        qrCopyBtn.setAttribute("data-copy", shortUrl);
        openModal("qrModal");
    });

    // Analytics Modal
    const analyticsShort = document.getElementById("analyticsShort");
    const analyticsTotal = document.getElementById("analyticsTotal");
    const analyticsLast = document.getElementById("analyticsLast");
    const analyticsDest = document.getElementById("analyticsDest");
    const analyticsChart = document.getElementById("analyticsChart");
    const analyticsCopyBtn = document.getElementById("analyticsCopyBtn");

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    document.addEventListener("click", async (e) => {
        const btn = e.target.closest("[data-analytics]");
        if (!btn) return;
        const shortId = btn.getAttribute("data-analytics");
        if (!shortId) return;

        analyticsShort.textContent = shortId;
        analyticsTotal.textContent = "—";
        analyticsLast.textContent = "Loading...";
        analyticsDest.textContent = "Fetching destination...";
        analyticsChart.innerHTML = "";
        openModal("analyticsModal");

        try {
            const res = await fetch(`/url/analytics/${encodeURIComponent(shortId)}`, {
                headers: { Accept: "application/json" },
            });
            if (!res.ok) throw new Error("Failed to load analytics");
            const data = await res.json();

            analyticsShort.textContent = data.title ? `${data.title} (${data.shortId})` : `/url/${data.shortId}`;
            analyticsTotal.textContent = data.totalClicks.toLocaleString();
            analyticsLast.textContent = data.lastClickedAt
                ? new Date(data.lastClickedAt).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                })
                : "No clicks yet";
            analyticsDest.innerHTML = `<strong>Destination:</strong> <a href="${escapeHtml(data.redirectURL)}" target="_blank" rel="noopener noreferrer" style="color:var(--primary-text);">${escapeHtml(data.redirectURL)}</a>`;
            analyticsCopyBtn.setAttribute("data-copy", data.shortUrl);

            const maxCount = Math.max(1, ...data.daily.map((d) => d.count));
            analyticsChart.innerHTML = data.daily
                .map((d) => {
                    const heightPct = d.count === 0 ? 4 : Math.max(12, Math.round((d.count / maxCount) * 100));
                    return `
                        <div class="bar-col" title="${escapeHtml(d.date)}: ${d.count} click${d.count === 1 ? "" : "s"}">
                            <span class="bar-count">${d.count}</span>
                            <div class="bar-track">
                                <div class="bar-fill ${d.count === 0 ? "zero" : ""}" style="height: ${heightPct}%;"></div>
                            </div>
                            <span class="bar-label">${escapeHtml(d.label)}</span>
                        </div>
                    `;
                })
                .join("");
        } catch {
            analyticsLast.textContent = "Error";
            analyticsDest.textContent = "Could not load analytics for this link.";
        }
    });

    // Confirm delete
    document.querySelectorAll("form[data-confirm-delete]").forEach((form) => {
        form.addEventListener("submit", (e) => {
            const alias = form.getAttribute("data-confirm-delete");
            if (!confirm(`Delete short link "${alias}"? Existing visitors will see a 404 page.`)) {
                e.preventDefault();
            }
        });
    });

    // Auto-scroll/focus clean URL param check for feedback
    if (window.location.search.includes("deleted=1")) {
        showToast("Short link deleted");
    }
})();
