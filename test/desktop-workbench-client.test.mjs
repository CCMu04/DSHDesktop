/** Smoke test for the workbench client contract on DSH rc.2 slots. */
import { readFileSync } from "node:fs";

const loaded = [];
const registered = [];
const provided = new Map();
const appended = [];

globalThis.window = {
  __ModuleLoader__: { load: (entry) => loaded.push(entry) },
  addEventListener() {},
  removeEventListener() {},
};
globalThis.document = {
  querySelector: () => null,
  createElement: () => ({ dataset: {}, style: {}, remove() {} }),
  head: { appendChild: (node) => appended.push(node) },
};

const makeElement = (type, props, ...children) => ({
  type,
  props: {
    ...(props ?? {}),
    children: children.length > 0 ? children : undefined,
  },
});
const react = {
  Component: class Component {
    constructor(props) {
      this.props = props;
    }
  },
  createElement: makeElement,
  useState: (initial) => [
    typeof initial === "function" ? initial() : initial,
    () => {},
  ],
  useEffect: () => {},
  useRef: (initial) => ({ current: initial }),
};
const jsxRuntime = {
  jsx: makeElement,
  jsxs: makeElement,
  Fragment: Symbol("Fragment"),
};
const requireStub = (name) => {
  if (name === "react") return react;
  if (name === "react/jsx-runtime") return jsxRuntime;
  if (name === "@deepseek-ai/dsh-client-ui-primitives") {
    return { IconPanelLeftOutline16: () => null };
  }
  throw new Error(`unexpected require: ${name}`);
};

let servedConfig = { enabled: true };
globalThis.fetch = async (url, options) => {
  const path = String(url).split("?")[0];
  if (path === "/api/desktop-workbench/config") {
    if (options?.method === "POST") return { ok: true };
    return { ok: true, json: async () => servedConfig };
  }
  if (path === "/api/desktop-workbench/layout") {
    return { ok: true, json: async () => ({ session: "s1", layout: null }) };
  }
  throw new Error(`unexpected fetch: ${url}`);
};

const ctx = {
  locale: { bind: () => (key) => key, register: () => () => {} },
  slots: {
    register(options, component) {
      return { options, component, inject: () => options.inject() };
    },
    inject(name, factory) {
      const record = { name, entry: factory() };
      registered.push(record);
      return () => {
        const index = registered.indexOf(record);
        if (index >= 0) registered.splice(index, 1);
      };
    },
  },
  effect(fn) {
    const dispose = fn();
    return typeof dispose === "function" ? dispose : () => {};
  },
  provide(name, value) {
    provided.set(name, value);
    return () => provided.delete(name);
  },
  get() {
    return undefined;
  },
};

const source = readFileSync(
  new URL("../plugins/dsh-desktop-workbench/lib/client.js", import.meta.url),
  "utf8",
);
if (
  /data-phase|data-chat-flow|data-conversation-scroll|react-dom\/client/.test(
    source,
  )
) {
  throw new Error(
    "workbench must not depend on or mutate the official conversation DOM",
  );
}

(0, eval)(source);
if (loaded.length !== 1)
  throw new Error(`expected one module, got ${loaded.length}`);
const moduleExports = loaded[0].factory(requireStub);
moduleExports.apply(ctx);
await new Promise((resolve) => setTimeout(resolve, 10));

const service = provided.get("desktop.workbench");
if (!service) throw new Error("desktop.workbench service missing");
for (const method of [
  "registerTab",
  "registerViewer",
  "activateTab",
  "updateTab",
  "openFile",
  "closeFile",
  "collapse",
  "toggle",
  "setOpen",
  "setSurfaceActive",
  "getSnapshot",
  "subscribe",
  "onAction",
]) {
  if (typeof service[method] !== "function")
    throw new Error(`service method missing: ${method}`);
}

const feature = registered.find(
  (record) => record.name === "desktop.features.item",
);
if (feature?.entry.options?.id !== "workbench")
  throw new Error("feature face missing");
if (feature.entry.options.order !== 5)
  throw new Error("feature order must be 5");
const face = feature.entry.inject();
if ((await face.load()) !== true)
  throw new Error("feature load should be enabled");

const overlay = registered.find((record) => record.name === "shell.overlay");
if (overlay?.entry.options?.id !== "dsh-desktop-workbench") {
  throw new Error("official shell.overlay registration missing");
}
const toggle = registered.find(
  (record) => record.name === "conversation.session.header.utilities",
);
if (toggle?.entry.options?.id !== "workbench-toggle") {
  throw new Error("header utilities toggle missing");
}
if (toggle.entry.options.order !== 35)
  throw new Error("toggle order must be 35");
if (appended.length !== 1)
  throw new Error("only the plugin-owned style tag may be appended");

const openStates = [];
const openOff = service.onOpenChange((value) => openStates.push(value));
service.toggle();
service.toggle();
service.setOpen(true);
if (JSON.stringify(openStates) !== JSON.stringify([true, false, true])) {
  throw new Error(`open notifications wrong: ${JSON.stringify(openStates)}`);
}
openOff();

const surfaceStates = [];
const surfaceOff = service.onSurfaceActiveChange((value) =>
  surfaceStates.push(value),
);
service.setSurfaceActive(true);
service.setSurfaceActive(false);
if (JSON.stringify(surfaceStates) !== JSON.stringify([true, false])) {
  throw new Error(
    `surface notifications wrong: ${JSON.stringify(surfaceStates)}`,
  );
}
surfaceOff();

const actions = [];
const actionOff = service.onAction((action) => actions.push(action));
const tabOff = service.registerTab({
  id: "files",
  title: "Files",
  order: 10,
  component: () => null,
});
let duplicateRejected = false;
try {
  service.registerTab({ id: "files", title: "duplicate" });
} catch {
  duplicateRejected = true;
}
if (!duplicateRejected) throw new Error("duplicate tab must be rejected");
service.activateTab("files");
if (actions[0]?.type !== "activateTab")
  throw new Error("activateTab action missing");
service.updateTab("files", { badge: 2 });
if (service.getSnapshot().tabs[0]?.badge !== 2)
  throw new Error("tab update missing");
tabOff();

const viewerOff = service.registerViewer({
  id: "markdown",
  extensions: [".md"],
  component: () => null,
});
service.openFile("README.md");
service.openFile("archive.bin");
if (actions[1]?.viewerId !== "markdown" || actions[2]?.viewerId !== null) {
  throw new Error(`viewer routing wrong: ${JSON.stringify(actions)}`);
}
viewerOff();
service.closeFile();
service.collapse();
if (
  actions.at(-2)?.type !== "closeFile" ||
  actions.at(-1)?.type !== "collapsePanel"
) {
  throw new Error(`close/collapse actions wrong: ${JSON.stringify(actions)}`);
}
actionOff();

servedConfig = { enabled: false };
if ((await face.save(false)) !== true)
  throw new Error("feature save should succeed");
if (registered.some((record) => record.name === "shell.overlay")) {
  throw new Error("disabled workbench must remove overlay");
}
if (
  registered.some(
    (record) => record.name === "conversation.session.header.utilities",
  )
) {
  throw new Error("disabled workbench must remove toggle");
}

console.log("workbench client smoke test: all assertions passed");
