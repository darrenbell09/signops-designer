export type CommandItem = {
  id: string;
  label: string;
  hint: string;
  run: () => void;
};

export function filterCommands(items: CommandItem[], query: string): CommandItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  return items.filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(needle));
}

export function installCommandMenu(getItems: () => CommandItem[]): { toggle: () => void } {
  let open = false;
  let active = 0;
  let query = "";
  const root = document.createElement("div");
  root.className = "cmd";
  root.hidden = true;
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", "Command menu");
  document.body.append(root);

  const filtered = (): CommandItem[] => filterCommands(getItems(), query);

  const close = (): void => {
    open = false;
    query = "";
    active = 0;
    root.hidden = true;
    root.replaceChildren();
  };

  const paint = (): void => {
    const items = filtered();
    if (active >= items.length) active = Math.max(0, items.length - 1);
    root.replaceChildren();
    const panel = document.createElement("div");
    panel.className = "cmd-panel";
    const input = document.createElement("input");
    input.className = "cmd-input";
    input.placeholder = "Jump to a signature or action";
    input.setAttribute("aria-label", "Filter commands");
    input.value = query;
    input.addEventListener("input", () => {
      query = input.value;
      active = 0;
      paint();
    });
    const list = document.createElement("div");
    list.className = "cmd-list";
    list.setAttribute("role", "listbox");
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "cmd-empty";
      empty.textContent = "No matching commands";
      list.append(empty);
    }
    items.forEach((item, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cmd-item${index === active ? " active" : ""}`;
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", index === active ? "true" : "false");
      const label = document.createElement("span");
      label.textContent = item.label;
      const hint = document.createElement("span");
      hint.className = "cmd-hint";
      hint.textContent = item.hint;
      btn.append(label, hint);
      btn.addEventListener("mouseenter", () => {
        active = index;
        for (const node of Array.from(list.querySelectorAll(".cmd-item"))) {
          node.classList.remove("active");
          node.setAttribute("aria-selected", "false");
        }
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
      });
      btn.addEventListener("click", () => {
        close();
        item.run();
      });
      list.append(btn);
    });
    const foot = document.createElement("div");
    foot.className = "cmd-foot";
    foot.textContent = "↑↓ to move · Enter to open · Esc to close";
    panel.append(input, list, foot);
    root.append(panel);
    input.focus();
    input.setSelectionRange(query.length, query.length);
  };

  const show = (): void => {
    open = true;
    root.hidden = false;
    paint();
  };

  root.addEventListener("click", (event) => {
    if (event.target === root) close();
  });

  window.addEventListener(
    "keydown",
    (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) close();
        else show();
        return;
      }
      if (!open) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
        return;
      }
      if (event.key === "Tab") {
        event.preventDefault();
        root.querySelector<HTMLInputElement>(".cmd-input")?.focus();
        return;
      }
      const items = filtered();
      if (event.key === "ArrowDown") {
        event.preventDefault();
        active = Math.min(items.length - 1, active + 1);
        paint();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        active = Math.max(0, active - 1);
        paint();
      } else if (event.key === "Enter") {
        event.preventDefault();
        const item = items[active];
        if (!item) return;
        close();
        item.run();
      }
    },
    true,
  );

  return {
    toggle: () => {
      if (open) close();
      else show();
    },
  };
}
