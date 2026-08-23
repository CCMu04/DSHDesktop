/**
 * dsh-desktop-context-menu — browser half.
 *
 * 「右键菜单」功能增强：输入框剪切 / 复制 / 粘贴 / 全选、选中内容复制。
 * 工作区与会话菜单交给官方实现。开关由 host 持久化
 * （/api/desktop-context-menu/config），开关项注册进「功能增强」卡片。
 */
window.__ModuleLoader__.load({
  id: "dsh-desktop-context-menu",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    let react_jsx_runtime = require("react/jsx-runtime");
    let _deepseek_ai_dsh_client_runtime_client = require("@deepseek-ai/dsh-client-runtime/client");
    let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

    //#region 配置工具
    /** 功能开关默认值。 */
    const dduDefaultConfig = { enabled: true };
    /** 读取生效配置；任何失败回退默认（全开）。 */
    function loadConfig() {
      return fetch("/api/desktop-context-menu/config", {
        headers: { accept: "application/json" },
        cache: "no-store",
      })
        .then((res) =>
          res.ok
            ? res.json()
            : Promise.reject(new Error("config-http-" + res.status)),
        )
        .then((body) => ({
          enabled: typeof body?.enabled === "boolean" ? body.enabled : true,
        }))
        .catch(() => ({ ...dduDefaultConfig }));
    }
    /** 写入开关；返回是否被接受。 */
    function saveConfig(config) {
      return fetch("/api/desktop-context-menu/config", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(config),
      }).then((res) => res.ok);
    }
    //#endregion

    //#region 官方 Toast
    /** Single-slot toast state: the newest message replaces the previous one. */
    const dshToastStore = (0,
    _deepseek_ai_dsh_client_runtime_client.createSnapshotStore)({
      toast: null,
    });
    /** Monotonic toast sequence so re-showing the same text restarts the timer. */
    let dshToastSeq = 0;
    /** Show one lightweight toast (kind: "success" | "error"). */
    function showDesktopToast(kind, text) {
      dshToastStore.update((state) => {
        state.toast = {
          id: ++dshToastSeq,
          kind,
          text,
        };
      });
    }
    /** Toast host: reuses the official primitive in the frame-wide overlay seat. */
    function DesktopUiToastHost({ useToastState }) {
      const toast = useToastState((state) => state.toast);
      if (toast === null) return null;
      const Icon =
        toast.kind === "error"
          ? _deepseek_ai_dsh_client_ui_primitives.IconWarningOutline16
          : _deepseek_ai_dsh_client_ui_primitives.IconCheckOutline16;
      return (0, react_jsx_runtime.jsx)(
        _deepseek_ai_dsh_client_ui_primitives.Toast,
        {
          text: toast.text,
          icon: (0, react_jsx_runtime.jsx)(Icon, { size: 14 }),
          onDone: () => {
            dshToastStore.update((state) => {
              if (state.toast?.id === toast.id) state.toast = null;
            });
          },
        },
        toast.id,
      );
    }
    //#endregion

    //#region 官方 Menu 右键表面
    /** Floating surface state: the right-click menu (with its copy payload). */
    const dshFloatStore = (0,
    _deepseek_ai_dsh_client_runtime_client.createSnapshotStore)({
      menu: null,
    });
    /** 动作时刻的词典（apply 时绑定）：toast 反馈文案随活动语言。 */
    let dduiT = null;
    /** Show the official Menu at a viewport point; the primitive clamps to the viewport. */
    function showFloatingMenu(x, y, items, target, payload) {
      dshFloatStore.update((state) => {
        state.menu = { x, y, items, target, payload };
      });
    }
    /** Hide the right-click menu (if any). */
    function hideFloatingMenu() {
      dshFloatStore.update((state) => {
        state.menu = null;
      });
    }
    /** The floating host: renders the right-click menu above everything. */
    function DesktopUiFloatHost({ useFloatState }) {
      const { menu } = useFloatState((state) => state);
      if (menu === null) return null;
      const items = menu.items.map((item, index) =>
        item.sep === true
          ? { type: "separator", id: "separator-" + index }
          : { id: item.id, label: item.label, disabled: item.disabled === true },
      );
      const anchorRect = () => ({
        x: menu.x,
        y: menu.y,
        left: menu.x,
        right: menu.x,
        top: menu.y,
        bottom: menu.y,
        width: 0,
        height: 0,
        toJSON: () => ({}),
      });
      return (0, react_jsx_runtime.jsx)(
        _deepseek_ai_dsh_client_ui_primitives.Menu,
        {
          open: true,
          anchor: (0, react_jsx_runtime.jsx)("span", { "aria-hidden": true }),
          items,
          portal: true,
          compact: true,
          getAnchorRect: anchorRect,
          onSelect: runContextAction,
          onClose: hideFloatingMenu,
        },
      );
    }
    /** Paste the clipboard text into any input: the composer uses the app pipeline, others insert directly. */
    async function pasteIntoField(field) {
      if (typeof navigator === "undefined" || navigator.clipboard === void 0) {
        showDesktopToast("error", dduiT?.("toast.clipboardUnavailable") ?? "无法访问剪贴板");
        return;
      }
      let text;
      try {
        text = await navigator.clipboard.readText();
      } catch (error) {
        showDesktopToast("error", dduiT?.("toast.clipboardDenied") ?? "无法读取剪贴板（权限被拒绝）");
        return;
      }
      if (text === "") {
        showDesktopToast("error", dduiT?.("toast.clipboardEmpty") ?? "剪贴板为空");
        return;
      }
      field.focus();
      const start = typeof field.selectionStart === "number" ? field.selectionStart : field.value.length;
      const end = typeof field.selectionEnd === "number" ? field.selectionEnd : field.value.length;
      const before = String(field.value ?? "");
      // 先派发标准 paste，让官方组合器有机会走自己的 chip-aware 管线。
      const dataTransfer = new DataTransfer();
      dataTransfer.setData("text/plain", text);
      field.dispatchEvent(
        new ClipboardEvent("paste", {
          clipboardData: dataTransfer,
          bubbles: true,
          cancelable: true,
        }),
      );
      if (String(field.value ?? "") !== before) return;
      // 普通输入没有 paste 处理器时，使用标准 setRangeText 兜底。
      if (typeof field.setRangeText === "function") {
        field.setRangeText(text, start, end, "end");
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    /** Execute one context-menu action against its target field. */
    function runContextAction(id) {
      const snapshot = dshFloatStore.getSnapshot();
      const menu = snapshot.menu;
      hideFloatingMenu();
      if (id === "copySel") {
        const payload =
          menu !== null && menu.payload !== void 0 ? menu.payload : null;
        if (payload === null) return;
        if (
          payload.imageSrc !== null &&
          payload.imageSrc !== void 0 &&
          payload.imageSrc !== ""
        ) {
          void copyImageSource(payload.imageSrc).then((kind) => {
            if (kind === "image")
              showDesktopToast("success", dduiT?.("toast.imageCopied") ?? "已复制图片");
            else if (kind === "url")
              showDesktopToast("success", dduiT?.("toast.imageUrlCopied") ?? "已复制图片地址");
          });
          return;
        }
        if (
          payload.text !== null &&
          payload.text !== void 0 &&
          payload.text.trim() !== ""
        ) {
          (0, _deepseek_ai_dsh_client_ui_primitives.writeClipboard)(
            payload.text,
          ).then((ok) => {
            if (ok)
              showDesktopToast("success", dduiT?.("toast.copied") ?? "已复制");
          });
        }
        return;
      }
      const field =
        menu !== null && menu.target !== void 0
          ? menu.target
          : null;
      if (field === null || typeof field.focus !== "function") return;
      field.focus();
      if (id === "selectAll") {
        field.select();
        return;
      }
      if (id === "paste") {
        void pasteIntoField(field);
        return;
      }
      const start = typeof field.selectionStart === "number" ? field.selectionStart : 0;
      const end = typeof field.selectionEnd === "number" ? field.selectionEnd : 0;
      const selected = typeof field.value === "string" ? field.value.slice(start, end) : "";
      if (id === "cut") {
        // 替代已废弃的 execCommand("cut")：先写剪贴板成功，再移除选区并
        // 派发 input 事件（组合器的草稿镜像依赖 input 事件同步）。
        if (selected !== "") {
          void (0, _deepseek_ai_dsh_client_ui_primitives.writeClipboard)(selected).then((ok) => {
            if (!ok) return;
            if (typeof field.setRangeText === "function") {
              field.setRangeText("", start, end, "end");
              field.dispatchEvent(new Event("input", { bubbles: true }));
            }
            showDesktopToast("success", dduiT?.("toast.cut") ?? "已剪切");
          });
        }
        return;
      }
      if (id === "copy") {
        // 替代已废弃的 execCommand("copy")：选中文本直接写剪贴板。
        if (selected !== "") {
          void (0, _deepseek_ai_dsh_client_ui_primitives.writeClipboard)(selected);
        }
        showDesktopToast("success", dduiT?.("toast.copied") ?? "已复制");
      }
    }
    /** Copy an image: bitmap when the clipboard API allows it, otherwise its URL. */
    async function copyImageSource(src) {
      if (
        typeof ClipboardItem !== "undefined" &&
        typeof navigator !== "undefined" &&
        navigator.clipboard !== void 0
      ) {
        try {
          const response = await fetch(src);
          if (response.ok) {
            const blob = await response.blob();
            await navigator.clipboard.write([
              new ClipboardItem({ "image/png": blob }),
            ]);
            return "image";
          }
        } catch (error) {
          /* fall through to the URL copy */
        }
      }
      const ok = await (0,
      _deepseek_ai_dsh_client_ui_primitives.writeClipboard)(src);
      return ok ? "url" : "";
    }
    /**
     * Install the right-click behaviors.
     * @param options.t - bound locale lookup for the workspace row's menu labels.
     * Official workspace/session rows already own their menus in DSH rc.2;
     * this plugin deliberately leaves those events untouched.
     */
    function installChatContextMenu({
      t,
    } = {}) {
      const FIELD_SELECTOR =
        'textarea, input[type="text"], input[type="search"], input:not([type])';
      const onContextMenu = (event) => {
        const target = event.target;
        if (typeof target?.closest !== "function") return;
        // 官方 React 处理器先运行；它已接管的工作区/会话菜单不再处理。
        if (event.defaultPrevented) return;
        const field = target.closest(FIELD_SELECTOR);
        if (field !== null) {
          event.preventDefault();
          event.stopImmediatePropagation();
          const readOnly = field.readOnly === true || field.disabled === true;
          const start =
            typeof field.selectionStart === "number" ? field.selectionStart : 0;
          const end =
            typeof field.selectionEnd === "number" ? field.selectionEnd : 0;
          const selected = start !== end;
          const hasText = String(field.value ?? "").length > 0;
          showFloatingMenu(
            event.clientX,
            event.clientY,
            [
              { id: "cut", label: t("cut"), disabled: !selected || readOnly },
              { id: "copy", label: t("copy"), disabled: !selected },
              { id: "paste", label: t("paste"), disabled: readOnly },
              { id: "selectAll", label: t("selectAll"), disabled: !hasText },
            ],
            field,
          );
          return;
        }
        let copyText = "";
        const selection = window.getSelection();
        if (
          selection !== null &&
          !selection.isCollapsed &&
          selection.rangeCount > 0
        ) {
          const text = selection.toString();
          if (text.trim() !== "") copyText = text;
        }
        let copyImageSrc = "";
        const imageEl = target.closest("img");
        if (imageEl !== null)
          copyImageSrc = imageEl.currentSrc || imageEl.src || "";
        const canCopy = copyText !== "" || copyImageSrc !== "";
        if (!canCopy) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        showFloatingMenu(
          event.clientX,
          event.clientY,
          [
            { id: "copySel", label: t("copy"), disabled: false },
          ],
          void 0,
          { text: copyText, imageSrc: copyImageSrc },
        );
      };
      document.addEventListener("contextmenu", onContextMenu);
      return () => {
        document.removeEventListener("contextmenu", onContextMenu);
        hideFloatingMenu();
      };
    }
    //#endregion

    //#region 功能增强数据接口
    /**
     * 「功能增强」卡片中的「右键菜单」数据接口（desktop.features.item）：
     * 只提供 load/save/title/description，开关渲染与保存由功能增强卡片统一完成。
     */
    function contextMenuFeatureFace(t, applyConfig) {
      return {
        load: () => loadConfig().then((config) => config.enabled),
        save: async (enabled) => {
          const accepted = await saveConfig({ enabled });
          if (accepted) applyConfig({ enabled });
          return accepted;
        },
        title: t("feature.title"),
        description: t("feature.description"),
      };
    }
    //#endregion

    //#region 词典
    const NS = "desktop-context-menu";
    const zh = {
      "feature.title": "右键菜单",
      "feature.description": "右键输入框可剪切 / 复制 / 粘贴 / 全选，并可复制选中的文字或图片；工作区与会话菜单由官方实现处理",
      "cut": "剪切",
      "copy": "复制",
      "paste": "粘贴",
      "selectAll": "全选",
      "toast.cut": "已剪切",
      "toast.copied": "已复制",
      "toast.imageCopied": "已复制图片",
      "toast.imageUrlCopied": "已复制图片地址",
      "toast.clipboardUnavailable": "无法访问剪贴板",
      "toast.clipboardDenied": "无法读取剪贴板（权限被拒绝）",
      "toast.clipboardEmpty": "剪贴板为空",
    };
    const en = {
      "feature.title": "Context menu",
      "feature.description": "Right-click inputs for cut / copy / paste / select-all and copy selected text or images; official workspace and session menus pass through unchanged",
      "cut": "Cut",
      "copy": "Copy",
      "paste": "Paste",
      "selectAll": "Select all",
      "toast.cut": "Cut",
      "toast.copied": "Copied",
      "toast.imageCopied": "Image copied",
      "toast.imageUrlCopied": "Image URL copied",
      "toast.clipboardUnavailable": "Clipboard unavailable",
      "toast.clipboardDenied": "Could not read the clipboard (permission denied)",
      "toast.clipboardEmpty": "Clipboard is empty",
    };
    //#endregion

    //#region 入口
    /** 所需客户端服务。 */
    const inject = ["slots", "locale"];
    /**
     * 插件入口：
     *   - 「功能增强」卡片开关项（desktop.features.item）始终注册；
     *   - toast + 浮层 + 右键事件按 enabled 开关安装/移除。
     */
    function apply(ctx) {
      const t = ctx.locale.bind(NS);
      dduiT = t;
      ctx.effect(
        () =>
          ctx.locale.register(NS, {
            zh,
            en,
          }),
        "dsh-desktop-context-menu: dictionaries",
      );
      // 功能增强卡片子项（always-on：数据接口永远可调）。
      ctx.slots.inject("desktop.features.item", () =>
        ctx.slots.register(
          {
            name: "desktop.features.item",
            id: "context-menu",
            order: 30,
            locale: NS,
            inject: () => contextMenuFeatureFace(t, applyConfig),
          },
          // 该槽位由「功能增强」卡片消费数据接口，不渲染组件。
          () => null,
        ),
      );
      const installFeature = (config) => {
        const disposers = [];
        const install = (fn) => {
          const dispose = fn();
          if (typeof dispose === "function") disposers.push(dispose);
        };
        if (config.enabled) {
          install(() =>
            ctx.slots.inject("shell.overlay", () =>
              ctx.slots.register(
                {
                  name: "shell.overlay",
                  id: "dsh-desktop-context-menu-toast",
                  inject: () => ({ hooks: { toastState: dshToastStore } }),
                },
                DesktopUiToastHost,
              ),
            ),
          );
          install(() =>
            ctx.slots.inject("shell.overlay", () =>
              ctx.slots.register(
                {
                  name: "shell.overlay",
                  id: "dsh-desktop-context-menu-float",
                  inject: () => ({ hooks: { floatState: dshFloatStore } }),
                },
                DesktopUiFloatHost,
              ),
            ),
          );
          install(() =>
            ctx.effect(
              () =>
                installChatContextMenu({ t }),
              "dsh-desktop-context-menu: chat context menu",
            ),
          );
        }
        return disposers;
      };
      let active = [];
      const applyConfig = (config) => {
        for (const dispose of active) dispose();
        active = installFeature(config);
      };
      applyConfig({ ...dduDefaultConfig });
      void loadConfig().then((config) => {
        applyConfig(config);
      });
    }
    //#endregion

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  },
});

