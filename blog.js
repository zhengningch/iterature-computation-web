// 博客版:目录高亮当前章节 + 字体失败时回退
(() => {
  const tocLinks = document.querySelectorAll("#post-toc a[href^='#']");
  const sections = Array.from(tocLinks)
    .map((a) => {
      const id = a.getAttribute("href").slice(1);
      return document.getElementById(id);
    })
    .filter(Boolean);

  if (!sections.length) return;

  function update() {
    const top = window.scrollY + 120;
    let active = sections[0];
    for (const s of sections) {
      if (s.offsetTop <= top) active = s;
    }
    tocLinks.forEach((a) => {
      const id = a.getAttribute("href").slice(1);
      a.classList.toggle("active", id === active.id);
    });
  }

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  }, { passive: true });
  update();
})();
