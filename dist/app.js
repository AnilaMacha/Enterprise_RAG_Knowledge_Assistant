import { search } from "./search.mjs";
const $ = (s) => document.querySelector(s),
  el = (t, v = "") => {
    let e = document.createElement(t);
    e.textContent = v;
    return e;
  };
function icon(b) {
  let i = el("img");
  i.src = "i/" + b.dataset.icon + ".svg";
  i.alt = "";
  b.prepend(i);
}
document.querySelectorAll("[data-icon]").forEach(icon);
function btn(parent, label, fn, image) {
  let b = el("button", label);
  if (image) {
    b.dataset.icon = image;
    icon(b);
  }
  b.onclick = fn;
  parent.append(b);
  return b;
}
const dialog = $("dialog"),
  body = $("#body"),
  input = $("textarea"),
  thread = $("#thread");
function show(title, txt = "") {
  $("h2").textContent = title;
  body.textContent = txt;
  dialog.showModal();
}
$("#closeDialog").onclick = () => dialog.close();
const api = location.pathname.startsWith("/app/");
let docs = await (await fetch(api ? "/documents" : "data.json")).json(),
  scope = "",
  current = null,
  chats = [],
  saved = [];
if (api) $("#mode").textContent = "Azure RAG";
function sync() {
  $("#count").textContent = docs.length;
  $("#scope span").textContent = scope || "All sources";
}
sync();
function view(d) {
  show(
    d.name,
    d.pages.map((p, i) => "Page " + (i + 1) + "\n" + p).join("\n\n"),
  );
}
$("#library").onclick = () => {
  show(
    "Knowledge base",
    api ? "Indexed documents" : "Sample documents and files added in this tab.",
  );
  docs.forEach((d) =>
    btn(body, d.name, () => (d.pages ? view(d) : choose(d.name)), "file-text"),
  );
  btn(body, "Add documents", () => $("#files").click(), "plus");
};
function choose(s) {
  scope = s;
  sync();
  dialog.close();
}
$("#scope").onclick = () => {
  show("Search in");
  ["", ...docs.map((d) => d.name)].forEach(
    (s) =>
      (btn(
        body,
        s || "All sources",
        () => choose(s),
        scope === s ? "check" : "file-text",
      ).className = scope === s ? "selected" : ""),
  );
};
$("#attach").onclick = () => $("#files").click();
$("#files").onchange = async (e) => {
  try {
    for (let f of e.target.files) {
      show("Reading document", f.name);
      if (f.size > 12000000 || docs.some((d) => d.name === f.name))
        throw Error("Choose a unique filename under 12 MB.");
      if (api) {
        let form = new FormData();
        form.append("file", f);
        let res = await fetch("/documents", { method: "POST", body: form });
        if (!res.ok)
          throw Error(
            "Could not index document. Check the format and server configuration.",
          );
        docs.push({ name: f.name });
      } else {
        let pages = [];
        if (/\.pdf$/i.test(f.name)) {
          let pdf = await import("./pdf.min.mjs");
          pdf.GlobalWorkerOptions.workerSrc = "./pdf.worker.min.mjs";
          let doc = await pdf.getDocument({
            data: await f.arrayBuffer(),
            isEvalSupported: false,
          }).promise;
          for (let i = 1; i <= doc.numPages; i++)
            pages.push(
              (await (await doc.getPage(i)).getTextContent()).items
                .map((t) => t.str)
                .join(" "),
            );
        } else if (/\.(txt|md)$/i.test(f.name)) pages = [await f.text()];
        if (!pages.join("").trim())
          throw Error(
            "No readable text. Use a searchable PDF, TXT or Markdown file.",
          );
        docs.push({ name: f.name, pages });
      }
      sync();
    }
    choose(e.target.files.length === 1 ? docs.at(-1).name : "");
  } catch (err) {
    show("Upload issue", err.message);
  } finally {
    e.target.value = "";
  }
};
const prompts = [
  "What is our remote work policy?",
  "What are the equipment calibration steps?",
  "How do I request software access?",
];
function render() {
  document.body.classList.toggle("talk", !!current);
  thread.replaceChildren();
  for (let item of current?.items || []) {
    let q = el("div", item.q);
    q.className = "question";
    thread.append(q);
    let a = el("div", item.answer);
    a.className = "answer";
    thread.append(a);
    item.sources.forEach(
      (s, i) =>
        (btn(
          a,
          "[" + (i + 1) + "] " + s.name + " · p. " + s.page,
          () => {
            show(s.name, "Page " + s.page + "\n\n" + s.excerpt);
            if (s.url && s.url.startsWith("https://")) {
              let link = el("a", "Open in SharePoint");
              link.href = s.url;
              link.target = "_blank";
              body.append(el("br"), link);
            }
          },
          "file-text",
        ).className = "cite"),
    );
    if (item.sources.length) {
      let actions = el("div");
      actions.className = "actions";
      a.append(actions);
      btn(
        actions,
        saved.includes(item) ? "Saved" : "Save",
        () => {
          saved = saved.includes(item)
            ? saved.filter((x) => x !== item)
            : [item, ...saved];
          render();
        },
        "bookmark",
      );
      btn(
        actions,
        "Copy",
        async (e) => {
          let b = e.currentTarget;
          try {
            await navigator.clipboard.writeText(
              item.answer +
                "\n" +
                item.sources
                  .map(
                    (s, i) => "[" + (i + 1) + "] " + s.name + " p. " + s.page,
                  )
                  .join("\n"),
            );
            b.textContent = "Copied";
          } catch {
            show("Copy answer", item.answer);
          }
        },
        "copy",
      );
    }
  }
  let list = $("#historyList");
  list.replaceChildren();
  chats.forEach((c) => btn(list, c.title, () => openChat(c)));
  if (!api)
    prompts.forEach((q, i) => {
      if (!chats.some((c) => c.title === q))
        btn(
          list,
          [
            "Remote work policy",
            "Equipment calibration",
            "Software access request",
          ][i],
          () => {
            openChat(null);
            ask(q);
          },
        );
    });
  $("main").scrollTop = current ? $("main").scrollHeight : 0;
}
function openChat(c) {
  current = c;
  choose("");
  input.value = "";
  if (innerWidth <= 800) document.body.classList.remove("hide");
  render();
}
async function ask(q) {
  if (!q.trim()) return;
  if (!current) {
    current = { items: [], title: q };
    chats.unshift(current);
  }
  let item = { q, answer: "Searching documents…", sources: [] };
  current.items.push(item);
  input.value = "";
  render();
  try {
    if (api) {
      let r = await fetch("/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, scope }),
      });
      if (!r.ok) throw Error();
      Object.assign(item, await r.json());
    } else Object.assign(item, search(docs, q, scope));
  } catch {
    item.answer =
      "Search unavailable. Check your connection or server settings and try again.";
  }
  render();
}
$("#saved").onclick = () => {
  show(
    "Saved answers",
    saved.length
      ? ""
      : "Use Save under an answer to keep it here for this session.",
  );
  saved.forEach((i) =>
    btn(
      body,
      i.q,
      () => openChat(chats.find((c) => c.items.includes(i))),
      "bookmark",
    ),
  );
};
$("#help").onclick = () =>
  show(
    "About Atlas",
    (api
      ? "Azure hybrid search uses the shared index. Uploaded files are indexed for all workspace users."
      : "Local search ranks matching passages from six fictional samples and your uploaded files in this browser. It quotes the text directly. Select a source below the question box to narrow your search.") +
      "\n\nOpen a citation to check its source. Chats and bookmarks last until reload. Upload searchable PDFs, TXT or Markdown up to 12 MB.",
  );
$("#fresh").onclick = () => openChat(null);
$("#chat").onclick = () => openChat(current);
document
  .querySelectorAll(".toggle")
  .forEach((b) => (b.onclick = () => document.body.classList.toggle("hide")));
$("form").onsubmit = (e) => {
  e.preventDefault();
  ask(input.value);
};
input.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $("form").requestSubmit();
  }
};
prompts.forEach((q, i) =>
  btn(
    $("#cards"),
    q,
    () => ask(q),
    ["book-open", "clipboard-list", "layers"][i],
  ),
);
render();
