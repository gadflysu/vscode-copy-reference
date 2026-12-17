const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');

let command, clipboard, format;
const vscode = {
  window: { activeTextEditor: undefined },
  workspace: {
    name: 'project',
    workspaceFolders: [{ uri: { fsPath: '/workspace' } }],
    getConfiguration: () => ({ get: (key) => ({
      format,
      customSimple: '{project}/{path}:{line}',
      customBlock: '{project}/{path}:{line}{n}{selected}',
      disableCopyConfirmation: true,
    })[key] }),
  },
  commands: { registerCommand: (_, handler) => { command = handler; return { dispose() {} }; } },
  env: { clipboard: { writeText: (text) => { clipboard = text; return Promise.resolve(); } } },
};
const load = Module._load;
const stub = mock.method(Module, '_load', function (id, ...args) {
  return id === 'vscode' ? vscode : load.call(this, id, ...args);
});
try {
  require('../out/extension').activate({ subscriptions: [] });
} finally {
  stub.mock.restore();
}

for (const name of ['Markdown', 'Plain Text', 'Custom']) {
  for (const line of [0, 99]) {
    for (const selected of [false, true]) {
      test(`${name}: ${selected ? 'selection' : 'cursor'} at line ${line + 1}`, () => {
        format = name;
        clipboard = undefined;
        vscode.window.activeTextEditor = {
          selection: { start: { line, character: 0 }, end: { line, character: selected ? 4 : 0 }, isEmpty: !selected },
          document: { fileName: '/workspace/file.c', isDirty: false, lineAt: () => ({ text: 'code', firstNonWhitespaceCharacterIndex: 0 }) },
        };
        command();
        const header = `project/file.c:${line + 1}`;
        const expected = name === 'Markdown'
          ? '`' + header + '`' + (selected ? '\n```c\ncode\n```' : '')
          : header + (selected ? '\ncode' : '');
        assert.equal(clipboard, expected);
      });
    }
  }
}
