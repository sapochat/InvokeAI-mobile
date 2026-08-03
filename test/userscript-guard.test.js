const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const scriptPath = path.join(__dirname, "..", "invokeai-mobile.user.js");
const source = fs.readFileSync(scriptPath, "utf8");
const invokeAISelector =
  '#app-panel-group, #invoke-app-tabs, .chakra-image[alt="invoke-logo"], .chakra-button[data-testid="Canvas"]';

function createElement(tagName = "div") {
  return {
    tagName: tagName.toUpperCase(),
    dataset: {},
    style: {},
    appendChild(child) {
      this.children = this.children || [];
      this.children.push(child);
    },
    click() {
      this.clicked = true;
    },
    closest() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    setAttribute(name, value) {
      this.attributes = this.attributes || {};
      this.attributes[name] = value;
    },
  };
}

function createHarness({ isInvokeAI = false, isMobile = true } = {}) {
  const listeners = {};
  const observers = [];
  const head = {
    children: [],
    appendChild(child) {
      this.children.push(child);
    },
  };
  const elements = {
    appPanelGroup: createElement(),
  };

  class MutationObserver {
    constructor(callback) {
      this.callback = callback;
      observers.push(this);
    }

    disconnect() {
      this.disconnected = true;
    }

    observe(target, options) {
      this.target = target;
      this.options = options;
    }
  }

  const document = {
    body: createElement("body"),
    head,
    title: isInvokeAI ? "InvokeAI" : "Example",
    addEventListener(event, callback) {
      listeners[event] = callback;
    },
    createElement,
    querySelector(selector) {
      if (!this.isInvokeAI) {
        return null;
      }

      if (
        selector === invokeAISelector ||
        selector === "#app-panel-group" ||
        selector === "#app-panel-group[data-panel-group]"
      ) {
        return elements.appPanelGroup;
      }

      return null;
    },
    querySelectorAll() {
      return [];
    },
    isInvokeAI,
  };

  const context = {
    console: {
      error() {},
      log() {},
    },
    document,
    MutationObserver,
    navigator: {
      userAgent: isMobile ? "iPhone" : "Macintosh",
    },
  };

  vm.runInNewContext(source, context);

  return { document, elements, listeners, observers };
}

async function flushPromises() {
  await Promise.resolve();
  await Promise.resolve();
}

test("waits to add mobile styles until an InvokeAI app appears", async () => {
  const harness = createHarness({ isInvokeAI: false, isMobile: true });

  harness.listeners.DOMContentLoaded();
  await flushPromises();

  assert.equal(harness.document.head.children.length, 0);
  assert.equal(harness.observers[0].disconnected, undefined);

  harness.document.isInvokeAI = true;
  harness.observers[0].callback();
  await flushPromises();

  assert.equal(harness.observers[0].disconnected, true);
  assert.equal(harness.document.head.children.length, 1);
  assert.match(harness.document.head.children[0].textContent, /textarea/);
});

test("adds mobile styles after detecting an InvokeAI app", async () => {
  const harness = createHarness({ isInvokeAI: true, isMobile: true });

  harness.listeners.DOMContentLoaded();
  await flushPromises();

  assert.equal(harness.document.head.children.length, 1);
  assert.match(harness.document.head.children[0].textContent, /textarea/);
});
