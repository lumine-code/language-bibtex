const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Literal recovery in bibtex", () => {
  let editor;
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-bibtex");
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("text.bibtex"));
    editor.update({ tabLength: 4, softTabs: true });
    await editor.whenGrammarSettled();
  });
  afterEach(() => editor?.destroy());

  async function enterAfter(source, columns) {
    editor.setText(source);
    await editor.whenGrammarSettled();
    const row = editor.getLastBufferRow();
    editor.setCursorBufferPosition([row, Infinity]);
    editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
    await editor.whenGrammarSettled();
    assert.equal(editor.lineTextForBufferRow(row + 1), " ".repeat(columns), source);
    assert.equal(editor.getCursorBufferPosition().column, columns, source);
  }

  for (const [source, columns] of [
    ['@book{key, title = "{', 0],
    ['@book{key,\n    title = "{', 4],
  ]) {
    it("keeps the literal margin for " + JSON.stringify(source), async () => {
      await enterAfter(source, columns);
    });
  }

  for (const source of [
    "@book{key,",
    "@book{key, title = {Text (",
    '@book{key, title = "ok", publisher = {',
  ]) {
    it("still indents a real container in " + JSON.stringify(source), async () => {
      await enterAfter(source, 4);
    });
  }
});
