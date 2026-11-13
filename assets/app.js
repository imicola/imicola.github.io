/**
 * Client runtime (MD3 Expressive v2):
 * Tactile ink ripples & pointer-tracked tonal spotlights, radial ink-flood
 * theme switch, cross-document View Transitions (persistent rail + shared
 * hero titles), global instant search (Ctrl+K / /), Vault Index Sheet (B),
 * Focus Mode (F), Floating Scroll Context Pill, 1-hop local constellation
 * graph, TOC scrollspy, codeblock controls, callout fold, lightbox, & filter.
 */
;(() => {
  const doc = document.documentElement
  const $ = (sel, root = document) => root.querySelector(sel)
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches
  const THEME_KEY = "garden-theme"
  const VT_KEY = "garden-vt"
  const FOCUS_KEY = "garden-focus"

  const escapeHtml = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")

  const hrefOf = (slug) =>
    "/" +
    String(slug || "")
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/") +
    ".html"

  const isTypingTarget = (el) => {
    const tag = el?.tagName
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(el?.isContentEditable)
  }

  /* --------------------------------------------------- ripple & ptr spotlight */

  const RIPPLE_SEL =
    ".subfolder, .btn, .rail-brand, .rail-fab, .rail-dest, .rail-icon-btn, .bottom-dest, .mobile-search-btn, .float-btn, .chip, .sub-chip, .fab, .to-top, .rail-focus-btn, .icon-btn, .search-result, .conn-link, .year > summary, .code-copy, .code-wrap, .spotlight-cta"
  const SPOT_SEL = ".folder-card, .hero-spotlight, .subfolder, .rail-fab"

  function spawnRipple(target, clientX, clientY) {
    if (reduce() || !target) return
    const rect = target.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    if (!target.classList.contains("md-ripple")) {
      target.classList.add("md-ripple")
    }

    const x = clientX ? clientX - rect.left : rect.width / 2
    const y = clientY ? clientY - rect.top : rect.height / 2
    const maxR = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y))
    const size = Math.ceil(maxR * 2.15)

    const wave = document.createElement("span")
    wave.className = "md-ripple-wave"
    wave.setAttribute("aria-hidden", "true")
    wave.style.left = `${x}px`
    wave.style.top = `${y}px`
    wave.style.width = `${size}px`
    wave.style.height = `${size}px`
    target.appendChild(wave)

    const clean = () => wave.remove()
    wave.addEventListener("animationend", clean, { once: true })
    setTimeout(clean, 620)
  }

  function initPointerEffects() {
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0 || reduce()) return
        const target = e.target.closest?.(RIPPLE_SEL)
        if (!target || target.disabled) return
        spawnRipple(target, e.clientX, e.clientY)
      },
      { passive: true },
    )

    document.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch" || reduce()) return
        const card = e.target.closest?.(SPOT_SEL)
        if (!card) return
        const rect = card.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        card.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`)
        card.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`)
      },
      { passive: true },
    )
  }

  /* ------------------------------------------------------------------- theme */

  function paintTheme(next) {
    doc.dataset.theme = next
    for (const b of $$("[data-theme-set]")) {
      b.setAttribute("aria-pressed", String(b.dataset.themeSet === next))
    }
    for (const b of $$("[data-theme-toggle]")) {
      b.setAttribute("aria-pressed", String(next === "dark"))
      b.setAttribute("aria-label", next === "dark" ? "切换到浅色主题" : "切换到深色主题")
    }
    let meta = $('meta[name="theme-color"]:not([media])')
    if (!meta) {
      meta = document.createElement("meta")
      meta.name = "theme-color"
      document.head.appendChild(meta)
    }
    meta.content = next === "dark" ? "#101217" : "#FAF8F5"
  }

  function storeTheme(next) {
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      /* private mode */
    }
  }

  function switchTheme(next, origin, clientX, clientY) {
    const paint = () => {
      paintTheme(next)
      storeTheme(next)
    }
    if (!document.startViewTransition || reduce()) {
      paint()
      return
    }
    const r = origin?.getBoundingClientRect?.() ?? { left: innerWidth / 2, top: 0, width: 0, height: 0 }
    const x = clientX && clientY ? clientX : r.left + r.width / 2
    const y = clientX && clientY ? clientY : r.top + r.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))

    doc.classList.add("theming")
    const vt = document.startViewTransition(paint)
    vt.ready
      .then(() => {
        doc.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
          },
          {
            duration: 520,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        ).finished.finally(() => doc.classList.remove("theming"))
      })
      .catch(() => doc.classList.remove("theming"))
  }

  function initTheme() {
    const current = doc.dataset.theme === "dark" ? "dark" : "light"
    paintTheme(current)
    for (const btn of $$("[data-theme-set]")) {
      btn.addEventListener("click", (e) => {
        const next = btn.dataset.themeSet
        if (next === doc.dataset.theme) return
        switchTheme(next, e.currentTarget, e.clientX, e.clientY)
      })
    }
    for (const btn of $$("[data-theme-toggle]")) {
      btn.addEventListener("click", (e) => {
        const next = doc.dataset.theme === "dark" ? "light" : "dark"
        switchTheme(next, e.currentTarget, e.clientX, e.clientY)
      })
    }
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
      if (localStorage.getItem(THEME_KEY)) return
      paintTheme(e.matches ? "dark" : "light")
    })
  }

  /* ------------------------------------------------ cross-doc view transitions */

  function vtTargetFor(el) {
    if (!el) return null
    if (el.classList.contains("folder-card")) return $(".fc-title", el) || el
    if (el.classList.contains("subfolder")) return $(".subfolder-name", el) || el
    return el
  }

  function clearVtHero() {
    for (const el of $$("[style*='vt-hero']")) {
      el.style.viewTransitionName = ""
    }
  }

  function initViewTransitions() {
    if (reduce()) return

    document.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
      const host = e.target.closest?.("[data-vt]")
      if (!host) return
      const id = host.dataset.vt
      if (!id) return
      clearVtHero()
      const target = vtTargetFor(host)
      if (target) target.style.viewTransitionName = "vt-hero"
      try {
        sessionStorage.setItem(VT_KEY, id)
      } catch {
        /* ignore */
      }
    })

    addEventListener("pageswap", (e) => {
      if (!e.viewTransition) return
      let id = ""
      try {
        id = sessionStorage.getItem(VT_KEY) || ""
      } catch {
        /* ignore */
      }
      if (!id) return
      const host = document.querySelector(`[data-vt="${CSS.escape(id)}"]`)
      const target = vtTargetFor(host)
      if (target) target.style.viewTransitionName = "vt-hero"
    })

    addEventListener("pagereveal", (e) => {
      let id = ""
      try {
        id = sessionStorage.getItem(VT_KEY) || ""
        sessionStorage.removeItem(VT_KEY)
      } catch {
        /* ignore */
      }
      if (!id || !e.viewTransition) return
      const host = document.querySelector(`[data-vt="${CSS.escape(id)}"]`)
      const target = vtTargetFor(host)
      if (!target) return
      target.style.viewTransitionName = "vt-hero"
      e.viewTransition.finished
        .catch(() => {})
        .finally(() => {
          target.style.viewTransitionName = ""
        })
    })
  }

  /* -------------------------------------------------------------- scroll bus */

  const subs = []
  let queued = false
  const onScroll = (fn) => subs.push(fn)
  addEventListener(
    "scroll",
    () => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        const y = scrollY
        for (const fn of subs) fn(y)
      })
    },
    { passive: true },
  )

  function initScrollChrome() {
    const floatBar = $("#float-bar")
    const mobileBar = $("#mobile-bar")
    if (!floatBar && !mobileBar) return
    let lastScrolled = -1
    let lastTitled = -1
    let lastFloat = -1
    const update = (y) => {
      const floatOn = y > 180 ? 1 : 0
      if (floatBar && floatOn !== lastFloat) {
        lastFloat = floatOn
        floatBar.classList.toggle("is-visible", floatOn === 1)
      }
      if (mobileBar) {
        const scrolled = y > 8 ? 1 : 0
        if (scrolled !== lastScrolled) {
          lastScrolled = scrolled
          mobileBar.classList.toggle("is-scrolled", scrolled === 1)
        }
        if (mobileBar.classList.contains("has-title")) {
          const titled = y > 150 ? 1 : 0
          if (titled !== lastTitled) {
            lastTitled = titled
            mobileBar.classList.toggle("is-titled", titled === 1)
          }
        }
      }
    }
    onScroll(update)
    update(scrollY)
  }

  function initProgress() {
    const bar = $("#progress-bar")
    if (!bar) return
    const article = $(".note")
    const update = (y) => {
      let p = 0
      if (article) {
        const total = Math.max(1, article.offsetHeight - innerHeight + 140)
        p = Math.min(1, Math.max(0, (y - article.offsetTop + 140) / total))
      } else {
        const total = Math.max(1, doc.scrollHeight - innerHeight)
        p = Math.min(1, Math.max(0, y / total))
      }
      bar.style.setProperty("--scroll", p.toFixed(4))
    }
    onScroll(update)
    update(scrollY)
  }

  function initFab() {
    const fab = $("#fab")
    const alt = $("#to-top")
    if (!fab && !alt) return
    if (fab) {
      let visible = false
      const update = (y) => {
        const next = y > 540
        if (next !== visible) {
          visible = next
          fab.classList.toggle("is-visible", next)
        }
      }
      onScroll(update)
      update(scrollY)
    }
    const go = () => scrollTo({ top: 0, behavior: reduce() ? "auto" : "smooth" })
    fab?.addEventListener("click", go)
    alt?.addEventListener("click", go)
  }

  /* --------------------------------------------------------------- focus mode */

  function initFocusMode() {
    const btns = $$("[data-focus-toggle]")
    if (!btns.length) return

    const apply = (on, persist = true) => {
      document.body.classList.toggle("is-focus", on)
      for (const b of btns) {
        b.setAttribute("aria-pressed", String(on))
        b.setAttribute("aria-label", on ? "退出专注" : "专注阅读")
        b.setAttribute("title", on ? "退出专注 (F)" : "专注阅读 (F)")
        const span = $("span", b)
        if (span) span.textContent = on ? "退出专注" : "专注阅读"
      }
      if (persist) {
        try {
          if (on) sessionStorage.setItem(FOCUS_KEY, "1")
          else sessionStorage.removeItem(FOCUS_KEY)
        } catch {
          /* ignore */
        }
      }
      if (!on) {
        requestAnimationFrame(() => dispatchEvent(new Event("resize")))
      }
    }

    try {
      if (sessionStorage.getItem(FOCUS_KEY) === "1") apply(true, false)
    } catch {
      /* ignore */
    }

    for (const b of btns) {
      b.addEventListener("click", () => {
        apply(!document.body.classList.contains("is-focus"))
      })
    }

    addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.toLowerCase() !== "f") return
      if (isTypingTarget(document.activeElement)) return
      const dialog = $("#search-dialog")
      if (dialog && !dialog.hidden) return
      e.preventDefault()
      apply(!document.body.classList.contains("is-focus"))
    })
  }

  /* --------------------------------------------------------------------- toc */

  function initToc() {
    const toc = $("#toc")
    const marker = $("#toc-marker")
    if (!toc || !marker) return
    const items = $$("a", toc)
      .map((a) => ({
        link: a,
        el: document.getElementById(decodeURIComponent((a.getAttribute("href") || "").slice(1))),
      }))
      .filter((it) => it.el)
    if (!items.length) return

    const groups = $$(".g", toc)
    const markerHeight = () => Math.max(14, Math.min(26, (items[0].link.offsetHeight || 28) - 4))
    let active = -1

    const place = () => {
      const it = items[active]
      if (!it || !it.link.offsetParent) return
      const h = markerHeight()
      marker.style.height = h + "px"
      marker.style.transform = `translateY(${it.link.offsetTop + (it.link.offsetHeight - h) / 2}px)`
      marker.classList.add("is-active")
    }

    const moveTo = (i) => {
      if (i === active) return
      active = i
      items.forEach((it, n) => it.link.classList.toggle("is-active", n === i))
      const group = items[i]?.link.closest(".g")
      for (const g of groups) {
        const open = g === group
        if (g.classList.contains("is-open") !== open) g.classList.toggle("is-open", open)
      }
      place()
    }

    const spy = () => {
      const line = 140
      let idx = 0
      for (let i = 0; i < items.length; i++) {
        if (items[i].el.getBoundingClientRect().top - line <= 0) idx = i
        else break
      }
      moveTo(idx)
    }

    onScroll(spy)
    addEventListener(
      "resize",
      () => {
        spy()
        place()
      },
      { passive: true },
    )
    spy()

    for (const it of items) {
      it.link.addEventListener("click", () => {
        if (reduce()) return
        it.el.animate(
          [
            { backgroundColor: "transparent" },
            { backgroundColor: "color-mix(in srgb, var(--cat-tone, var(--primary)) 18%, transparent)" },
            { backgroundColor: "transparent" },
          ],
          { duration: 760, easing: "cubic-bezier(.2,0,0,1)" },
        )
      })
    }
  }

  /* -------------------------------------------------------------- codeblocks */

  function initCodeBlocks() {
    const live = document.createElement("div")
    live.className = "visually-hidden"
    live.setAttribute("aria-live", "polite")
    document.body.appendChild(live)

    const setCopyLabel = (btn, text) => {
      const span = $(".code-copy-label", btn)
      if (span) span.textContent = text
      else btn.textContent = text
    }

    document.addEventListener("click", async (e) => {
      const wrapBtn = e.target.closest?.(".code-wrap")
      if (wrapBtn) {
        const block = wrapBtn.closest(".codeblock")
        if (!block) return
        const wrapped = block.classList.toggle("is-wrap")
        wrapBtn.setAttribute("aria-pressed", String(wrapped))
        wrapBtn.textContent = wrapped ? "已换行" : "换行"
        return
      }

      const copyBtn = e.target.closest?.(".code-copy")
      if (!copyBtn) return
      const pre = copyBtn.closest(".codeblock")?.querySelector("pre")
      if (!pre) return
      const prevText = $(".code-copy-label", copyBtn)?.textContent || copyBtn.textContent || "复制"
      try {
        await navigator.clipboard.writeText(pre.innerText)
        copyBtn.dataset.copied = "true"
        setCopyLabel(copyBtn, "已复制")
        live.textContent = "代码已复制"
      } catch {
        setCopyLabel(copyBtn, "复制失败")
      }
      setTimeout(() => {
        delete copyBtn.dataset.copied
        setCopyLabel(copyBtn, prevText === "已复制" || prevText === "复制失败" ? "复制" : prevText)
      }, 1600)
    })
  }

  /* ----------------------------------------------------------- callout folds */

  function initCallouts() {
    document.addEventListener("click", (e) => {
      const title = e.target.closest?.(".callout[data-fold] .callout-title")
      if (!title) return
      const box = title.closest(".callout[data-fold]")
      if (!box) return
      box.dataset.fold = box.dataset.fold === "closed" ? "open" : "closed"
    })
  }

  /* --------------------------------------------------------------- global search */

  function initSearch() {
    const dialog = $("#search-dialog")
    const scrim = $("#search-scrim")
    const input = $("#search-input")
    const clearBtn = $("#search-clear")
    const closeBtn = $("#search-close")
    const chipsWrap = $("#search-chips")
    const resultsEl = $("#search-results")
    const countEl = $("#search-count")
    const emptyEl = $("#search-empty")
    const appTrigger = $("#search-trigger")
    const mobileTrigger = $("#mobile-search-trigger")
    if (!dialog || !scrim || !input || !resultsEl) return

    let indexPromise = null
    let notes = []
    let activeCat = ""
    let activeIdx = -1
    let currentHits = []
    let isOpen = false
    let lastFocus = null
    let vtOrigin = null
    let filterTimer = 0

    const normalizeNote = (raw) => {
      const slug = String(raw.slug || "")
      const cat = String(raw.cat || (slug.includes("/") ? slug.split("/")[0] : "未分类"))
      const topCat = cat.includes("/") ? cat.split("/")[0] : cat
      const heads = Array.isArray(raw.heads)
        ? raw.heads.map((h) => (typeof h === "string" ? h : String(h?.text || ""))).filter(Boolean)
        : []
      const tags = Array.isArray(raw.tags) ? raw.tags.map(String) : []
      return {
        slug,
        href: hrefOf(slug),
        title: String(raw.title || slug),
        cat,
        topCat,
        tags,
        date: String(raw.date || ""),
        words: Number(raw.words || 0),
        excerpt: String(raw.excerpt || ""),
        heads,
        _titleLow: String(raw.title || "").toLowerCase(),
        _catLow: cat.toLowerCase(),
        _tagsLow: tags.map((t) => t.toLowerCase()),
        _headsLow: heads.map((h) => h.toLowerCase()),
        _excerptLow: String(raw.excerpt || "").toLowerCase(),
      }
    }

    const loadIndex = () => {
      if (indexPromise) return indexPromise
      indexPromise = fetch("/assets/search.json")
        .then((r) => {
          if (!r.ok) throw new Error("search.json " + r.status)
          return r.json()
        })
        .then((data) => {
          const arr = Array.isArray(data) ? data : data?.notes || []
          notes = arr.map(normalizeNote)
          return notes
        })
        .catch(() => {
          notes = []
          return notes
        })
      return indexPromise
    }

    const highlightText = (text, terms) => {
      const s = String(text || "")
      if (!terms.length || !s) return escapeHtml(s)
      const escapedTerms = terms
        .filter((t) => t.length >= 1)
        .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      if (!escapedTerms.length) return escapeHtml(s)
      const re = new RegExp(`(${escapedTerms.join("|")})`, "gi")
      let out = ""
      let last = 0
      let m
      while ((m = re.exec(s))) {
        out += escapeHtml(s.slice(last, m.index))
        out += `<mark>${escapeHtml(m[0])}</mark>`
        last = m.index + m[0].length
        if (m[0].length === 0) break
      }
      out += escapeHtml(s.slice(last))
      return out
    }

    const scoreNote = (n, terms) => {
      if (activeCat && n.topCat !== activeCat && n.cat !== activeCat && !n.slug.startsWith(activeCat + "/")) {
        return -1
      }
      if (!terms.length) return 1

      let total = 0
      for (const term of terms) {
        let best = 0
        if (n._titleLow.includes(term)) {
          best = n._titleLow === term ? 120 : n._titleLow.startsWith(term) ? 95 : 70
        }
        if (n._tagsLow.some((t) => t.includes(term))) {
          best = Math.max(best, 52)
        }
        if (n._headsLow.some((h) => h.includes(term))) {
          best = Math.max(best, 38)
        }
        if (n._catLow.includes(term)) {
          best = Math.max(best, 28)
        }
        if (n._excerptLow.includes(term)) {
          best = Math.max(best, 18)
        }
        if (best === 0) return -1
        total += best
      }
      return total
    }

    const setActiveResult = (idx, scroll = true) => {
      const items = $$(".search-result", resultsEl)
      if (!items.length) {
        activeIdx = -1
        return
      }
      activeIdx = ((idx % items.length) + items.length) % items.length
      items.forEach((el, i) => {
        const on = i === activeIdx
        el.classList.toggle("is-active", on)
        el.setAttribute("aria-selected", String(on))
        if (on && scroll) el.scrollIntoView({ block: "nearest" })
      })
    }

    const renderResults = () => {
      const rawQ = input.value.trim()
      const terms = rawQ ? rawQ.toLowerCase().split(/\s+/).filter(Boolean) : []
      if (clearBtn) clearBtn.hidden = !rawQ

      const scored = []
      for (const n of notes) {
        const s = scoreNote(n, terms)
        if (s > 0) scored.push({ note: n, score: s })
      }
      if (terms.length) {
        scored.sort((a, b) => b.score - a.score || b.note.date.localeCompare(a.note.date))
      } else {
        scored.sort((a, b) => b.note.date.localeCompare(a.note.date) || a.note.title.localeCompare(b.note.title, "zh"))
      }

      currentHits = scored.slice(0, 32).map((x) => x.note)

      if (countEl) {
        if (rawQ || activeCat) {
          countEl.textContent = `${scored.length} 个结果${activeCat ? ` · ${activeCat}` : ""}`
        } else {
          countEl.textContent = `输入关键词开始检索 · 共 ${notes.length} 篇`
        }
      }

      if (!currentHits.length) {
        resultsEl.innerHTML = ""
        if (emptyEl) emptyEl.hidden = false
        activeIdx = -1
        return
      }
      if (emptyEl) emptyEl.hidden = true

      resultsEl.innerHTML = currentHits
        .map((n, i) => {
          const matchedHead = terms.length
            ? n.heads.find((h) => terms.some((t) => h.toLowerCase().includes(t)))
            : ""
          const subParts = []
          if (n.date) subParts.push(escapeHtml(n.date.slice(0, 10)))
          if (n.words) subParts.push(`${n.words} 字`)
          if (matchedHead) subParts.push(`# ${highlightText(matchedHead, terms)}`)
          else if (n.tags.length) subParts.push(n.tags.slice(0, 3).map((t) => `#${highlightText(t, terms)}`).join(" "))

          return `<a class="search-result${i === 0 ? " is-active" : ""}" href="${n.href}" role="option" aria-selected="${i === 0 ? "true" : "false"}" style="--i:${i}">
  <div class="search-result-top">
    <span class="search-result-title">${highlightText(n.title, terms)}</span>
    <span class="search-result-cat">${highlightText(n.cat, terms)}</span>
  </div>
  ${n.excerpt ? `<p class="search-result-snippet">${highlightText(n.excerpt, terms)}</p>` : ""}
  ${subParts.length ? `<div class="search-result-meta">${subParts.map((p) => `<span>${p}</span>`).join("")}</div>` : ""}
</a>`
        })
        .join("")
      activeIdx = 0
    }

    const defaultTrigger = () => {
      if (appTrigger && appTrigger.getBoundingClientRect().width > 0) return appTrigger
      if (mobileTrigger && mobileTrigger.getBoundingClientRect().width > 0) return mobileTrigger
      return appTrigger || mobileTrigger
    }

    const pickTriggerForVt = (el) => {
      const cand = el && el.isConnected ? el : defaultTrigger()
      if (!cand) return null
      const r = cand.getBoundingClientRect()
      if (r.width > 0 && r.height > 0 && r.top >= -20 && r.bottom <= innerHeight + 20) return cand
      const fallback = defaultTrigger()
      return fallback && fallback.getBoundingClientRect().width > 0 ? fallback : null
    }

    const open = (trigger) => {
      if (isOpen) return
      isOpen = true
      lastFocus = document.activeElement
      vtOrigin = trigger || defaultTrigger()
      document.body.style.overflow = "hidden"

      const showDom = () => {
        scrim.hidden = false
        dialog.hidden = false
        scrim.classList.add("is-open")
        dialog.classList.add("is-open")
      }

      const vtHost = !reduce() && document.startViewTransition ? pickTriggerForVt(vtOrigin) : null
      if (vtHost) {
        doc.classList.add("searching")
        vtHost.style.viewTransitionName = "search-sheet"
        const vt = document.startViewTransition(() => {
          vtHost.style.viewTransitionName = ""
          showDom()
        })
        vt.finished
          .catch(() => {})
          .finally(() => {
            vtHost.style.viewTransitionName = ""
            doc.classList.remove("searching")
            input.focus({ preventScroll: true })
            input.select()
          })
      } else {
        dialog.classList.add("is-pop")
        showDom()
        requestAnimationFrame(() => {
          input.focus({ preventScroll: true })
          input.select()
        })
      }

      loadIndex().then(() => {
        if (isOpen) renderResults()
      })
    }

    const close = () => {
      if (!isOpen) return
      isOpen = false
      document.body.style.overflow = ""

      const hideDom = () => {
        scrim.classList.remove("is-open")
        dialog.classList.remove("is-open", "is-pop")
        scrim.hidden = true
        dialog.hidden = true
      }

      const vtHost = !reduce() && document.startViewTransition ? pickTriggerForVt(vtOrigin) : null
      if (vtHost) {
        doc.classList.add("searching")
        const vt = document.startViewTransition(() => {
          hideDom()
          vtHost.style.viewTransitionName = "search-sheet"
        })
        vt.finished
          .catch(() => {})
          .finally(() => {
            vtHost.style.viewTransitionName = ""
            doc.classList.remove("searching")
            lastFocus?.focus?.()
          })
      } else {
        hideDom()
        lastFocus?.focus?.()
      }
    }

    for (const trig of [appTrigger, mobileTrigger]) {
      if (!trig) continue
      trig.addEventListener("pointerenter", loadIndex, { once: true, passive: true })
      trig.addEventListener("focus", loadIndex, { once: true })
      trig.addEventListener("click", () => open(trig))
    }
    for (const btn of $$("[data-open-search]")) {
      btn.addEventListener("pointerenter", loadIndex, { once: true, passive: true })
      btn.addEventListener("click", () => open(btn))
    }

    scrim.addEventListener("click", close)
    closeBtn?.addEventListener("click", close)
    clearBtn?.addEventListener("click", () => {
      input.value = ""
      renderResults()
      input.focus()
    })

    chipsWrap?.addEventListener("click", (e) => {
      const chip = e.target.closest?.(".search-chip")
      if (!chip) return
      const scope = chip.dataset.scope
      const cat = chip.dataset.cat || ""
      activeCat = scope === "all" ? "" : activeCat === cat ? "" : cat
      for (const c of $$(".search-chip", chipsWrap)) {
        const active = activeCat ? c.dataset.cat === activeCat : c.dataset.scope === "all"
        c.classList.toggle("is-active", active)
      }
      renderResults()
      input.focus()
    })

    input.addEventListener("input", () => {
      clearTimeout(filterTimer)
      filterTimer = setTimeout(renderResults, 45)
    })

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault()
        setActiveResult(activeIdx + 1)
      } else if (e.key === "ArrowUp") {
        e.preventDefault()
        setActiveResult(activeIdx - 1)
      } else if (e.key === "Enter") {
        const items = $$(".search-result", resultsEl)
        const target = items[activeIdx] || items[0]
        if (target?.href) {
          e.preventDefault()
          location.href = target.href
        }
      }
    })

    resultsEl.addEventListener("mousemove", (e) => {
      const item = e.target.closest?.(".search-result")
      if (!item) return
      const items = $$(".search-result", resultsEl)
      const idx = items.indexOf(item)
      if (idx !== -1 && idx !== activeIdx) setActiveResult(idx, false)
    })

    addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        if (isOpen) close()
        else open(defaultTrigger())
        return
      }
      if (e.key === "Escape" && isOpen) {
        e.preventDefault()
        close()
        return
      }
      if (e.key === "/" && !isOpen && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (isTypingTarget(document.activeElement)) return
        e.preventDefault()
        open(defaultTrigger())
      }
    })
  }

  /* ------------------------------------------------------ 1-hop local graph */

  function initLocalGraph() {
    const wrap = $("#local-graph")
    const canvas = $("#local-graph-canvas")
    if (!wrap || !canvas) return

    let data
    try {
      data = JSON.parse(wrap.dataset.graph || "null")
    } catch {
      return
    }
    if (!data?.center || !Array.isArray(data.nodes)) return

    const W = 640
    const H = 280
    const cx = W / 2
    const cy = H / 2
    const nodes = data.nodes
    const backNodes = nodes.filter((n) => n.kind === "backlink")
    const outNodes = nodes.filter((n) => n.kind === "outlink")
    const bothNodes = nodes.filter((n) => n.kind === "both")

    const pos = new Map()
    pos.set(data.center.slug, { x: cx, y: cy })

    const distributeArc = (list, startDeg, endDeg, multiRing) => {
      const n = list.length
      if (!n) return
      list.forEach((node, i) => {
        const t = n === 1 ? 0.5 : i / (n - 1)
        const angle = ((startDeg + (endDeg - startDeg) * t) * Math.PI) / 180
        const outer = !multiRing || i % 2 === 0
        const rx = outer ? 220 : 150
        const ry = outer ? 104 : 70
        const x = Math.max(82, Math.min(W - 82, cx + Math.cos(angle) * rx))
        const y = Math.max(30, Math.min(H - 30, cy + Math.sin(angle) * ry))
        pos.set(node.slug, { x, y })
      })
    }

    const dense = nodes.length > 10
    if (backNodes.length && outNodes.length) {
      distributeArc(backNodes, 128, 232, dense)
      distributeArc(outNodes, -52, 52, dense)
      bothNodes.forEach((node, i) => {
        const topSide = i % 2 === 0
        const spread = Math.ceil(bothNodes.length / 2)
        const idx = Math.floor(i / 2)
        const t = spread <= 1 ? 0.5 : idx / (spread - 1)
        const deg = topSide ? -115 + t * 50 : 65 + t * 50
        const angle = (deg * Math.PI) / 180
        pos.set(node.slug, {
          x: Math.max(82, Math.min(W - 82, cx + Math.cos(angle) * 185)),
          y: Math.max(30, Math.min(H - 30, cy + Math.sin(angle) * 102)),
        })
      })
    } else {
      const all = [...backNodes, ...bothNodes, ...outNodes]
      all.forEach((node, i) => {
        const angle = (i / Math.max(1, all.length)) * Math.PI * 2 - Math.PI / 2
        const outer = !dense || i % 2 === 0
        const rx = outer ? 215 : 145
        const ry = outer ? 100 : 68
        pos.set(node.slug, {
          x: Math.max(82, Math.min(W - 82, cx + Math.cos(angle) * rx)),
          y: Math.max(30, Math.min(H - 30, cy + Math.sin(angle) * ry)),
        })
      })
    }

    const trimLabel = (s, max = 14) => (s.length > max ? s.slice(0, max - 1) + "…" : s)
    const toneColor = (t) => `var(--tone-${Math.min(6, Math.max(1, Number(t) || 1))})`
    const toneBg = (t) => `var(--tone-${Math.min(6, Math.max(1, Number(t) || 1))}-bg)`

    const NS = "http://www.w3.org/2000/svg"
    const svgEl = (tag, attrs = {}) => {
      const el = document.createElementNS(NS, tag)
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
      return el
    }

    const svg = svgEl("svg", {
      class: "local-graph-svg",
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      "aria-label": `${data.center.title} 的局部关系图谱`,
    })

    const defs = svgEl("defs")
    const mkArrow = (id, cls) => {
      const marker = svgEl("marker", {
        id,
        viewBox: "0 0 10 10",
        refX: "8",
        refY: "5",
        markerWidth: "5",
        markerHeight: "5",
        orient: "auto-start-reverse",
      })
      marker.appendChild(svgEl("path", { d: "M 1 2 L 8 5 L 1 8 z", class: cls }))
      return marker
    }
    defs.appendChild(mkArrow("lg-arrow-out", "lg-arrow-fill"))
    defs.appendChild(mkArrow("lg-arrow-back", "lg-arrow-fill"))
    svg.appendChild(defs)

    const edgeLayer = svgEl("g", { class: "lg-edges" })
    const nodeLayer = svgEl("g", { class: "lg-nodes" })
    svg.appendChild(edgeLayer)
    svg.appendChild(nodeLayer)

    const edgeEls = []
    for (const e of data.edges || []) {
      const a = pos.get(e.from)
      const b = pos.get(e.to)
      if (!a || !b) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.hypot(dx, dy) || 1
      const padStart = e.from === data.center.slug ? 15 : 10
      const padEnd = e.to === data.center.slug ? 17 : 12
      const x1 = a.x + (dx / dist) * padStart
      const y1 = a.y + (dy / dist) * padStart
      const x2 = b.x - (dx / dist) * padEnd
      const y2 = b.y - (dy / dist) * padEnd
      const mx = (x1 + x2) / 2 - (dy / dist) * 14
      const my = (y1 + y2) / 2 + (dx / dist) * 14

      const path = svgEl("path", {
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        class: `graph-edge is-${e.type}`,
        fill: "none",
        "stroke-dasharray": e.type === "backlink" ? "4 3" : "none",
        "marker-end": e.type === "backlink" ? "url(#lg-arrow-back)" : "url(#lg-arrow-out)",
        "data-from": e.from,
        "data-to": e.to,
      })
      edgeLayer.appendChild(path)
      edgeEls.push(path)
    }

    const nodeEls = []
    nodes.forEach((n, i) => {
      const p = pos.get(n.slug)
      if (!p) return
      const link = svgEl("a", {
        href: n.href || hrefOf(n.slug),
        class: `graph-node is-entered is-${n.kind}`,
        "data-slug": n.slug,
        style: `--i:${i + 1}`,
      })
      const tip = svgEl("title")
      tip.textContent = `${n.title}（${n.cat}）`
      link.appendChild(tip)

      const g = svgEl("g", { transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})` })
      const halo = svgEl("circle", {
        class: "gn-halo",
        r: n.kind === "both" ? 13 : 11,
        fill: toneBg(n.tone),
        stroke: toneColor(n.tone),
        "stroke-width": n.kind === "both" ? 1.5 : 1,
        "stroke-opacity": 0.42,
      })
      const core = svgEl("circle", {
        class: "gn-core",
        r: n.kind === "both" ? 7.5 : 6.5,
        fill: toneColor(n.tone),
        stroke: "var(--surface-container-lowest)",
        "stroke-width": 1.8,
      })

      const dx = p.x - cx
      const anchor = Math.abs(dx) < 28 ? "middle" : dx < 0 ? "end" : "start"
      const tx = anchor === "middle" ? 0 : dx < 0 ? -13 : 13
      const ty = anchor === "middle" ? (p.y < cy ? -15 : 22) : 4

      const label = svgEl("text", {
        class: "graph-node-label",
        x: tx,
        y: ty,
        "text-anchor": anchor,
      })
      label.textContent = trimLabel(n.title)

      g.appendChild(halo)
      g.appendChild(core)
      g.appendChild(label)
      link.appendChild(g)
      nodeLayer.appendChild(link)
      nodeEls.push(link)
    })

    // Center node (outer <g> owns animation transform; inner <g> owns position translate)
    const centerGroup = svgEl("g", {
      class: "graph-node is-center is-entered",
      "data-slug": data.center.slug,
      style: "--i:0",
    })
    const cTitle = svgEl("title")
    cTitle.textContent = data.center.title
    centerGroup.appendChild(cTitle)
    const cPos = svgEl("g", { transform: `translate(${cx}, ${cy})` })
    cPos.appendChild(
      svgEl("circle", {
        class: "gn-halo",
        r: 20,
        fill: toneBg(data.center.tone),
        stroke: toneColor(data.center.tone),
        "stroke-width": 1.5,
        "stroke-opacity": 0.55,
      }),
    )
    cPos.appendChild(
      svgEl("circle", {
        class: "gn-core",
        r: 11,
        fill: toneColor(data.center.tone),
        stroke: "var(--surface-container-lowest)",
        "stroke-width": 2.4,
      }),
    )
    const cLabel = svgEl("text", {
      class: "graph-node-label",
      x: 0,
      y: 33,
      "text-anchor": "middle",
    })
    cLabel.textContent = trimLabel(data.center.title, 18)
    cPos.appendChild(cLabel)
    centerGroup.appendChild(cPos)
    nodeLayer.appendChild(centerGroup)

    const style = svgEl("style")
    style.textContent = `.lg-arrow-fill{fill:var(--outline);opacity:.72}.graph-edge.is-hl{stroke:var(--cat-tone,var(--primary));opacity:1}`
    svg.prepend(style)

    canvas.replaceChildren(svg)

    const highlightSlug = (slug) => {
      if (!slug) {
        centerGroup.classList.remove("is-dim", "is-hl")
        for (const n of nodeEls) n.classList.remove("is-dim", "is-hl")
        for (const e of edgeEls) e.classList.remove("is-dim", "is-hl")
        return
      }
      if (slug === data.center.slug) {
        centerGroup.classList.add("is-hl")
        for (const n of nodeEls) n.classList.remove("is-dim")
        for (const e of edgeEls) e.classList.add("is-hl")
        return
      }
      centerGroup.classList.add("is-hl")
      for (const n of nodeEls) {
        const hit = n.dataset.slug === slug
        n.classList.toggle("is-hl", hit)
        n.classList.toggle("is-dim", !hit)
      }
      for (const e of edgeEls) {
        const hit = e.dataset.from === slug || e.dataset.to === slug
        e.classList.toggle("is-hl", hit)
        e.classList.toggle("is-dim", !hit)
      }
    }

    for (const n of nodeEls) {
      n.addEventListener("pointerenter", () => highlightSlug(n.dataset.slug))
      n.addEventListener("pointerleave", () => highlightSlug(""))
      n.addEventListener("focus", () => highlightSlug(n.dataset.slug))
      n.addEventListener("blur", () => highlightSlug(""))
    }

    const byHref = new Map(nodes.map((n) => [n.href || hrefOf(n.slug), n.slug]))
    for (const a of $$(".connections .conn-link")) {
      const slug = byHref.get(a.getAttribute("href") || "")
      if (!slug) continue
      a.addEventListener("pointerenter", () => highlightSlug(slug))
      a.addEventListener("pointerleave", () => highlightSlug(""))
      a.addEventListener("focus", () => highlightSlug(slug))
      a.addEventListener("blur", () => highlightSlug(""))
    }
  }

  /* ---------------------------------------------------------------- lightbox */

  function initLightbox() {
    const imgs = $$(".prose img")
    if (!imgs.length) return

    const box = document.createElement("div")
    box.className = "lightbox"
    box.hidden = true
    box.setAttribute("role", "dialog")
    box.setAttribute("aria-modal", "true")
    box.innerHTML =
      '<img alt=""><div class="lightbox-bar"><span class="lb-caption"></span><button type="button">关闭 Esc</button></div>'
    document.body.appendChild(box)
    const big = $("img", box)
    let origin = null
    let lastFocus = null

    const meaningful = (alt) =>
      Boolean(alt) && !/^(image[-_ ]|img$|image$|在这里插入图片描述|图片)/i.test(alt)

    const open = (img) => {
      if (!img.naturalWidth) return
      lastFocus = document.activeElement
      origin = img
      big.src = img.currentSrc || img.src
      big.alt = img.alt || ""
      $(".lb-caption", box).textContent = meaningful(img.alt) ? img.alt : ""

      if (!document.startViewTransition || reduce()) {
        box.hidden = false
        box.classList.add("is-open")
        $("button", box).focus()
        return
      }
      big.style.viewTransitionName = ""
      img.style.viewTransitionName = "lb-img"
      doc.classList.add("lightboxing")
      const vt = document.startViewTransition(() => {
        img.style.viewTransitionName = ""
        box.hidden = false
        box.classList.add("is-open")
        big.style.viewTransitionName = "lb-img"
      })
      vt.finished
        .catch(() => {})
        .finally(() => {
          doc.classList.remove("lightboxing")
          img.style.viewTransitionName = ""
          big.style.viewTransitionName = ""
          $("button", box)?.focus()
        })
    }

    const close = () => {
      if (box.hidden) return
      const done = () => {
        box.hidden = true
        box.classList.remove("is-open")
        big.removeAttribute("src")
        lastFocus?.focus?.()
      }
      if (!document.startViewTransition || reduce()) {
        done()
        return
      }
      if (origin) origin.style.viewTransitionName = ""
      big.style.viewTransitionName = "lb-img"
      doc.classList.add("lightboxing")
      const vt = document.startViewTransition(() => {
        big.style.viewTransitionName = ""
        box.classList.remove("is-open")
        box.hidden = true
        if (origin) origin.style.viewTransitionName = "lb-img"
      })
      vt.finished
        .catch(() => {})
        .finally(() => {
          doc.classList.remove("lightboxing")
          if (origin) origin.style.viewTransitionName = ""
          big.style.viewTransitionName = ""
          big.removeAttribute("src")
          lastFocus?.focus?.()
        })
    }

    for (const img of imgs) {
      img.addEventListener("click", () => open(img))
      img.setAttribute("tabindex", "0")
      img.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          open(img)
        }
      })
    }
    box.addEventListener("click", (e) => {
      if (e.target === box || e.target.tagName === "IMG" || e.target.tagName === "BUTTON") close()
    })
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !box.hidden) close()
    })
  }

  /* -------------------------------------------------------- vault sheet/drawer */

  function initDrawer() {
    const drawer = $("#drawer")
    const scrim = $("#scrim")
    const toggles = $$("#drawer-toggle, #mobile-drawer-toggle, #menu-btn")
    const closeBtn = $("#drawer-close")
    if (!drawer || !scrim || !toggles.length) return

    let lastTrigger = null
    const set = (open) => {
      drawer.classList.toggle("is-open", open)
      drawer.setAttribute("aria-hidden", String(!open))
      for (const b of toggles) b.setAttribute("aria-expanded", String(open))
      document.body.style.overflow = open && innerWidth < 1024 ? "hidden" : ""
      if (open) {
        lastTrigger = document.activeElement
        scrim.hidden = false
        requestAnimationFrame(() => scrim.classList.add("is-open"))
        drawer.setAttribute("tabindex", "-1")
        drawer.focus({ preventScroll: true })
      } else {
        scrim.classList.remove("is-open")
        setTimeout(() => {
          if (!drawer.classList.contains("is-open")) scrim.hidden = true
        }, 280)
        if (lastTrigger?.isConnected && drawer.contains(document.activeElement)) {
          lastTrigger.focus({ preventScroll: true })
        }
        lastTrigger = null
      }
    }

    for (const b of toggles) {
      b.addEventListener("click", () => set(!drawer.classList.contains("is-open")))
    }
    closeBtn?.addEventListener("click", () => set(false))
    scrim.addEventListener("click", () => set(false))
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        set(false)
        return
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === "b") {
        if (isTypingTarget(document.activeElement)) return
        const search = $("#search-dialog")
        if (search && !search.hidden) return
        e.preventDefault()
        set(!drawer.classList.contains("is-open"))
      }
    })
    return () => set(false)
  }

  /* -------------------------------------------------------------------- tree */

  function initTree() {
    document.addEventListener("click", (e) => {
      const caret = e.target.closest?.(".caret")
      if (!caret || caret.classList.contains("is-leaf")) return
      const node = caret.closest(".tree-node")
      if (!node) return
      const open = node.dataset.open !== "true"
      node.dataset.open = String(open)
      caret.setAttribute("aria-expanded", String(open))
    })
  }

  /* ------------------------------------------------------------------ filter */

  function initFilter() {
    const openYearFromHash = () => {
      if (!location.hash.startsWith("#year-")) return
      try {
        const el = document.getElementById(decodeURIComponent(location.hash.slice(1)))
        if (el?.tagName === "DETAILS") el.open = true
      } catch {
        /* ignore */
      }
    }
    openYearFromHash()
    addEventListener("hashchange", openYearFromHash)

    const input = $("#filter")
    if (!input) return
    const items = $$("#archive-list li")
    const years = $$(".year")
    const hint = $("#filter-hint")
    const wrap = $("#filter-wrap")
    const empty = $("#filter-empty")
    let timer = 0

    const run = () => {
      const q = input.value.trim().toLowerCase()
      let hits = 0
      for (const li of items) {
        const hit = !q || (li.dataset.title || "").includes(q) || (li.dataset.cat || "").includes(q)
        li.hidden = !hit
        if (hit) hits++
      }
      for (const y of years) {
        const any = [...y.querySelectorAll("li")].some((li) => !li.hidden)
        y.hidden = !any
        if (q && any) y.open = true
      }
      if (hint) hint.textContent = q ? `${hits} 篇` : ""
      wrap?.classList.toggle("is-active", Boolean(q))
      if (empty) empty.hidden = !q || hits > 0
    }

    input.addEventListener("input", () => {
      clearTimeout(timer)
      timer = setTimeout(run, 65)
    })
  }

  /* --------------------------------------------------------------- rail fade */

  function initRailFade() {
    for (const el of $$(".rail, .vault-sheet-body")) {
      const check = () => {
        const more = el.scrollHeight - el.scrollTop - el.clientHeight > 6
        el.classList.toggle("has-more", more)
      }
      check()
      addEventListener("resize", check, { passive: true })
      el.addEventListener("scroll", check, { passive: true })
      document.fonts?.ready.then(check)
    }
  }

  /* -------------------------------------------------------------------- boot */

  function boot() {
    initTheme()
    initPointerEffects()
    initScrollChrome()
    initProgress()
    initFab()
    initFocusMode()
    initToc()
    initCodeBlocks()
    initCallouts()
    initSearch()
    initLocalGraph()
    initLightbox()
    const closeDrawer = initDrawer()
    initTree()
    initFilter()
    initRailFade()

    addEventListener("pageshow", (e) => {
      if (!e.persisted) return
      closeDrawer?.()
      document.body.style.overflow = ""
      dispatchEvent(new Event("scroll"))
    })
  }

  initViewTransitions()
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot, { once: true })
  else boot()
})()
