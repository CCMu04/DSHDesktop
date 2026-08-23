import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function fakeElement() {
  return {
    dataset: {},
    style: {},
    children: [],
    appendChild() {},
    remove() {},
    classList: { add() {}, remove() {} },
  };
}

function installBrowserEnvironment(loaded) {
  globalThis.window = {
    __ModuleLoader__: {
      load(entry) {
        loaded.push(entry);
      },
    },
    innerWidth: 1280,
    innerHeight: 800,
    open() {},
  };
  globalThis.document = {
    addEventListener() {},
    removeEventListener() {},
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    createElement: fakeElement,
    head: { appendChild() {} },
    body: { appendChild() {} },
    dispatchEvent() {},
    createEvent() {
      return {};
    },
  };
  globalThis.MutationObserver = class {
    observe() {}
    disconnect() {}
  };
  globalThis.KeyboardEvent = class {};
  globalThis.MouseEvent = class {};
  globalThis.DataTransfer = class {};
  globalThis.ClipboardEvent = class {};
  globalThis.location = { reload() {} };
}

function makeElement(type, props) {
  return { type, props: props ?? {} };
}

const stubReact = {
  useState(initial) {
    let value = initial;
    return [
      value,
      (next) => {
        value = typeof next === "function" ? next(value) : next;
      },
    ];
  },
  useEffect() {},
  useMemo: (factory) => factory(),
  useId: () => "context-menu-test-id",
  useRef: (initial) => ({ current: initial }),
  useSyncExternalStore: () => null,
};

function requireStub(name) {
  if (name === "react") return stubReact;
  if (name === "react/jsx-runtime") {
    return {
      jsx: makeElement,
      jsxs: makeElement,
      Fragment: Symbol("Fragment"),
    };
  }
  if (name === "react-dom") return { createPortal: (node) => node };
  if (name === "@deepseek-ai/dsh-client-runtime/client") {
    return {
      createSnapshotStore: (initial) => ({
        snapshot: { ...initial },
        update(update) {
          update(this.snapshot);
        },
        getSnapshot: () => ({}),
      }),
    };
  }
  if (name === "@deepseek-ai/dsh-client-ui-primitives") return {};
  throw new Error(`unexpected require: ${name}`);
}

async function loadContextMenu(enabled) {
  const loaded = [];
  const registered = [];
  installBrowserEnvironment(loaded);
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ enabled }),
  });

  const ctx = {
    locale: { bind: () => (key) => key, register() {} },
    slots: {
      register(options, component) {
        return { options, component };
      },
      inject(name, factory) {
        const entry = factory();
        registered.push({ name, entry });
        return () => {
          const index = registered.findIndex(
            (registration) => registration.entry === entry,
          );
          if (index >= 0) registered.splice(index, 1);
        };
      },
    },
    effect(effect) {
      const dispose = effect();
      return typeof dispose === "function" ? dispose : () => {};
    },
    get() {
      return undefined;
    },
    on() {},
    provide() {},
  };

  const source = readFileSync(
    new URL(
      "../plugins/dsh-desktop-context-menu/lib/client.js",
      import.meta.url,
    ),
    "utf8",
  );
  (0, eval)(source);
  assert.equal(loaded.length, 1);
  const client = loaded[0].factory(requireStub);
  client.apply(ctx);
  await new Promise((resolve) => setTimeout(resolve, 10));
  return { client, registered };
}

test("context-menu client registers its feature face and enabled surfaces", async () => {
  const { client, registered } = await loadContextMenu(true);
  assert.deepEqual(client.inject, ["slots", "locale"]);

  const cards = registered.filter(
    (registration) =>
      registration.name === "desktop.features.item" &&
      registration.entry.options?.id === "context-menu",
  );
  assert.equal(cards.length, 1);

  const face = cards[0].entry.options.inject();
  assert.equal(typeof face.load, "function");
  assert.equal(typeof face.save, "function");
  assert.equal(typeof face.title, "string");
  assert.equal(typeof face.description, "string");
  assert.equal(
    registered.filter((registration) => registration.name === "shell.overlay")
      .length,
    2,
  );
});

test("context-menu client keeps only its switch face when disabled", async () => {
  const { registered } = await loadContextMenu(false);
  assert.deepEqual(
    registered
      .map(
        (registration) =>
          `${registration.name}:${registration.entry.options?.id}`,
      )
      .sort(),
    ["desktop.features.item:context-menu"],
  );
});
