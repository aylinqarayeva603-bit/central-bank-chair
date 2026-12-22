document.addEventListener("DOMContentLoaded", function () {
  var tr = document.querySelector('meta[name="title-ru"]'), en = document.title;
  function title() { if (tr) document.title = document.documentElement.lang === "ru" ? tr.content : en; }
  title();
  var b = document.querySelector(".menu-btn"), n = document.querySelector(".nav");
  if (b) b.addEventListener("click", function () { var o = n.classList.toggle("open"); b.setAttribute("aria-expanded", o); });
  var lb = document.querySelector(".lang-btn");
  if (lb) lb.addEventListener("click", function () {
    var l = document.documentElement.lang === "en" ? "ru" : "en";
    document.documentElement.lang = l;
    try { localStorage.setItem("kc-lang", l); } catch (e) {}
    try { var u = new URL(location.href); if (u.searchParams.has("lang")) { u.searchParams.delete("lang"); history.replaceState(null, "", u.pathname + u.search + u.hash); } } catch (e) {}
    title();
    document.dispatchEvent(new Event("kc-lang"));
  });
});
