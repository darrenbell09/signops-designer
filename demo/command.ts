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
  let opener: HTMLElement | null = null;
  let listEl: HTMLElement | null = null;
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
    listEl = null;
    opener?.focus();
    opener = null;
  };

  const runItem = (item: CommandItem): void => {
    close();
    item.run();
    if (document.activeElement === document.body || !document.activeElement) {
      document.querySelector<HTMLElement>(".cmd-launch")?.focus();
    }
  };

  const markActive = (): void => {
    if (!listEl) return;
    const buttons = Array.from(listEl.querySelectorAll<HTMLElement>(".cmd-item"));
    buttons.forEach((btn, index) => {
      const on = index === active;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    buttons[active]?.scrollIntoView({ block: "nearest" });
  };

  const paintList = (): void => {
    if (!listEl) return;
    const items = filtered();
    if (active >= items.length) active = Math.max(0, items.length - 1);
    listEl.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "cmd-empty";
      empty.textContent = "No matching commands";
      listEl.append(empty);
      return;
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
        markActive();
      });
      btn.addEventListener("click", () => {
        runItem(item);
      });
      listEl?.append(btn);
    });
    markActive();
  };

  const paint = (): void => {
    root.replaceChildren();
    const panel = document.createElement("div");
    panel.className = "cmd-panel cmd-enter";
    const input = document.createElement("input");
    input.className = "cmd-input";
    input.placeholder = "Jump to a signature or action";
    input.setAttribute("aria-label", "Filter commands");
    input.value = query;
    input.addEventListener("input", () => {
      query = input.value;
      active = 0;
      paintList();
    });
    const list = document.createElement("div");
    list.className = "cmd-list";
    list.setAttribute("role", "listbox");
    listEl = list;
    const foot = document.createElement("div");
    foot.className = "cmd-foot";
    foot.textContent = "↑↓ to move · Enter to open · Esc to close";
    panel.append(input, list, foot);
    root.append(panel);
    paintList();
    input.focus();
    input.setSelectionRange(query.length, query.length);
  };

  const show = (): void => {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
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
        const nodes = Array.from(root.querySelectorAll<HTMLElement>("input, button"));
        if (!nodes.length) return;
        const index = nodes.indexOf(document.activeElement as HTMLElement);
        const next = event.shiftKey
          ? index <= 0
            ? nodes.length - 1
            : index - 1
          : index < 0 || index === nodes.length - 1
            ? 0
            : index + 1;
        nodes[next]?.focus();
        return;
      }
      const items = filtered();
      if (event.key === "ArrowDown") {
        event.preventDefault();
        active = Math.min(items.length - 1, active + 1);
        markActive();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        active = Math.max(0, active - 1);
        markActive();
      } else if (event.key === "Enter") {
        event.preventDefault();
        const item = items[active];
        if (!item) return;
        runItem(item);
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
