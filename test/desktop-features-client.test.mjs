import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

let activeRenderer = null;

function dependenciesEqual(left, right) {
  return (
    Array.isArray(left) &&
    Array.isArray(right) &&
    left.length === right.length &&
    left.every((value, index) => Object.is(value, right[index]))
  );
}

function createRenderer(component, props) {
  const states = [];
  const effects = [];
  let stateIndex = 0;
  let effectIndex = 0;
  let pendingEffects = [];

  const renderer = {
    useState(initial) {
      const index = stateIndex++;
      if (!(index in states)) {
        states[index] = typeof initial === "function" ? initial() : initial;
      }
      return [
        states[index],
        (next) => {
          states[index] =
            typeof next === "function" ? next(states[index]) : next;
        },
      ];
    },
    useEffect(effect, dependencies) {
      const index = effectIndex++;
      if (dependenciesEqual(effects[index]?.dependencies, dependencies)) return;
      pendingEffects.push({ index, effect, dependencies });
    },
    render() {
      stateIndex = 0;
      effectIndex = 0;
      pendingEffects = [];
      activeRenderer = renderer;
      const tree = component(props);
      activeRenderer = null;
      for (const pending of pendingEffects) {
        effects[pending.index]?.dispose?.();
        effects[pending.index] = {
          dependencies: pending.dependencies,
          dispose: pending.effect(),
        };
      }
      return tree;
    },
    unmount() {
      for (const effect of effects) effect?.dispose?.();
      effects.length = 0;
    },
  };
  return renderer;
}

const reactStub = {
  useState: (...args) => activeRenderer.useState(...args),
  useEffect: (...args) => activeRenderer.useEffect(...args),
};

function makeElement(type, props, key) {
  return { type, key, props: props ?? {} };
}

function descendants(node) {
  const result = [];
  const visit = (value) => {
    if (value === null || value === undefined || typeof value === "boolean")
      return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (typeof value !== "object") return;
    result.push(value);
    visit(value.props?.children);
  };
  visit(node);
  return result;
}

function findByClass(tree, className) {
  return descendants(tree).find((node) => node.props?.className === className);
}

function findInput(tree, id) {
  return descendants(tree).find(
    (node) => node.type === "input" && node.props?.id === id,
  );
}

function flushPromises() {
  return new Promise((resolve) => setImmediate(resolve));
}

function createFixture(featureEntries = []) {
  const loaded = [];
  const registrations = [];
  const resources = [];
  const listeners = new Set();
  let entries = featureEntries;
  let localeDisposed = false;
  let reloadCount = 0;

  globalThis.window = {
    __ModuleLoader__: {
      load(entry) {
        loaded.push(entry);
      },
    },
    setTimeout,
    clearTimeout,
  };
  globalThis.document = {
    querySelector() {
      return null;
    },
    createElement() {
      return { dataset: {}, textContent: "" };
    },
    head: { appendChild() {} },
  };
  globalThis.location = {
    reload() {
      reloadCount += 1;
    },
  };

  const requireStub = (name) => {
    if (name === "react") return reactStub;
    if (name === "react/jsx-runtime") {
      return {
        jsx: makeElement,
        jsxs: makeElement,
        Fragment: Symbol("Fragment"),
      };
    }
    if (name === "@deepseek-ai/dsh-client-ui-primitives") {
      return { IconChevronDownOutline14: () => null };
    }
    throw new Error(`unexpected require: ${name}`);
  };

  const ctx = {
    locale: {
      bind: () => (key) => key,
      register() {
        return () => {
          localeDisposed = true;
        };
      },
    },
    slots: {
      register(options, component) {
        return { options, component };
      },
      inject(name, factory) {
        const entry = factory();
        const registration = { name, entry };
        registrations.push(registration);
        const dispose = () => {
          const index = registrations.indexOf(registration);
          if (index >= 0) registrations.splice(index, 1);
        };
        resources.push(dispose);
        return dispose;
      },
      entriesOfSlot(name) {
        assert.equal(name, "desktop.features.item");
        return entries;
      },
      subscribe(name, listener) {
        assert.equal(name, "desktop.features.item");
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
    effect(effect) {
      const dispose = effect();
      if (typeof dispose === "function") resources.push(dispose);
      return dispose;
    },
  };

  const source = readFileSync(
    new URL("../plugins/dsh-desktop-features/lib/client.js", import.meta.url),
    "utf8",
  );
  (0, eval)(source);
  assert.equal(loaded.length, 1);
  const client = loaded[0].factory(requireStub);
  client.apply(ctx);

  return {
    client,
    registrations,
    setEntries(nextEntries) {
      entries = nextEntries;
    },
    emitEntriesChanged() {
      for (const listener of [...listeners]) listener();
    },
    listenerCount: () => listeners.size,
    reloadCount: () => reloadCount,
    localeDisposed: () => localeDisposed,
    dispose() {
      for (const dispose of resources.splice(0).reverse()) dispose();
    },
  };
}

function featureEntry(id, face) {
  return { options: { id }, inject: () => face };
}

test("registers the keyed settings card and desktop feature collection", () => {
  const entries = [featureEntry("one", {})];
  const fixture = createFixture(entries);

  assert.deepEqual(fixture.client.inject, ["slots", "locale"]);
  assert.equal(fixture.registrations.length, 1);
  const registration = fixture.registrations[0];
  assert.equal(registration.name, "settings.plugin.item");
  assert.equal(registration.entry.options.key, "desktop-features");
  assert.equal(registration.entry.options.id, "dsh-desktop-features");
  assert.equal(registration.entry.options.locale, "desktop-features");
  assert.deepEqual(registration.entry.options.children, {
    "desktop.features.item": { kind: "list", scope: "root" },
  });

  const features = registration.entry.options.inject().features;
  assert.equal(features.entries(), entries);
  const listener = () => {};
  const unsubscribe = features.subscribe(listener);
  assert.equal(fixture.listenerCount(), 1);
  unsubscribe();
  assert.equal(fixture.listenerCount(), 0);

  fixture.dispose();
  assert.equal(fixture.registrations.length, 0);
  assert.equal(fixture.localeDisposed(), true);
});

test("loads faces, saves draft values, and reloads after success", async () => {
  const saved = [];
  const fixture = createFixture([
    featureEntry("alpha", {
      load: async () => true,
      save: async (enabled) => saved.push(["alpha", enabled]),
      title: "Alpha",
      description: "First feature",
    }),
    featureEntry("beta", {
      load: async () => false,
      save: async (enabled) => saved.push(["beta", enabled]),
      title: "Beta",
      description: "Second feature",
    }),
  ]);
  const registration = fixture.registrations[0].entry;
  const renderer = createRenderer(registration.component, {
    t: (key) => key,
    ...registration.options.inject(),
  });

  let tree = renderer.render();
  findByClass(tree, "dduiFg_header").props.onClick();
  await flushPromises();
  tree = renderer.render();

  assert.equal(
    findInput(tree, "dsh-desktop-feature-alpha").props.checked,
    true,
  );
  assert.equal(
    findInput(tree, "dsh-desktop-feature-beta").props.checked,
    false,
  );

  findInput(tree, "dsh-desktop-feature-beta").props.onChange();
  tree = renderer.render();
  assert.equal(findByClass(tree, "dduiFg_save").props.disabled, false);
  findByClass(tree, "dduiFg_save").props.onClick();
  await flushPromises();

  assert.deepEqual(saved, [
    ["alpha", true],
    ["beta", true],
  ]);
  assert.equal(fixture.reloadCount(), 1);
  renderer.unmount();
});

test("reloads feature faces on subscription changes and disposes cleanly", async () => {
  let loads = 0;
  const first = featureEntry("first", {
    load: async () => {
      loads += 1;
      return true;
    },
  });
  const second = featureEntry("second", { load: async () => false });
  const fixture = createFixture([first]);
  const registration = fixture.registrations[0].entry;
  const renderer = createRenderer(registration.component, {
    t: (key) => key,
    ...registration.options.inject(),
  });

  let tree = renderer.render();
  findByClass(tree, "dduiFg_header").props.onClick();
  await flushPromises();
  tree = renderer.render();
  assert.ok(findInput(tree, "dsh-desktop-feature-first"));
  assert.equal(fixture.listenerCount(), 1);

  fixture.setEntries([second]);
  fixture.emitEntriesChanged();
  await new Promise((resolve) => setTimeout(resolve, 120));
  await flushPromises();
  tree = renderer.render();
  assert.ok(findInput(tree, "dsh-desktop-feature-second"));

  fixture.setEntries([first]);
  fixture.emitEntriesChanged();
  renderer.unmount();
  await new Promise((resolve) => setTimeout(resolve, 120));
  assert.equal(fixture.listenerCount(), 0);
  assert.equal(loads, 1);
});

test("shows load and save failures without reloading", async () => {
  const loadFailure = createFixture([
    featureEntry("broken", {
      load: async () => {
        throw new Error("load failed");
      },
    }),
  ]);
  const loadRegistration = loadFailure.registrations[0].entry;
  const loadRenderer = createRenderer(loadRegistration.component, {
    t: (key) => key,
    ...loadRegistration.options.inject(),
  });
  let tree = loadRenderer.render();
  findByClass(tree, "dduiFg_header").props.onClick();
  await flushPromises();
  const failedLoadTree = loadRenderer.render();
  assert.equal(
    findByClass(failedLoadTree, "dduiFg_hint").props.children,
    "loadFailed",
  );
  loadRenderer.unmount();

  const saveFailure = createFixture([
    featureEntry("broken-save", {
      load: async () => false,
      save: async () => {
        throw new Error("save failed");
      },
    }),
  ]);
  const saveRegistration = saveFailure.registrations[0].entry;
  const saveRenderer = createRenderer(saveRegistration.component, {
    t: (key) => key,
    ...saveRegistration.options.inject(),
  });
  tree = saveRenderer.render();
  findByClass(tree, "dduiFg_header").props.onClick();
  await flushPromises();
  tree = saveRenderer.render();
  findInput(tree, "dsh-desktop-feature-broken-save").props.onChange();
  tree = saveRenderer.render();
  findByClass(tree, "dduiFg_save").props.onClick();
  await flushPromises();
  tree = saveRenderer.render();

  assert.equal(findByClass(tree, "dduiFg_failed").props.children, "saveFailed");
  assert.equal(saveFailure.reloadCount(), 0);
  saveRenderer.unmount();
});
