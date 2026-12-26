const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("BibTeX link value classification", () => {
  let editor;
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-bibtex");
    editor = await lumine.workspace.open("links.bib");
  });
  afterEach(() => editor.destroy());

  it("classifies quoted and braced URL or DOI fields without treating titles as links", async () => {
    editor.setText(
      '@article{example,\nURL = {https://example.org/article},\ndoi = "10.1000/example",\nurl = "https://example.org/other",\nDOI = {10.1000/other},\ntitle = {https://example.org/title}\n}',
    );
    assert.equal(await editor.whenGrammarSettled(), true);
    assert.equal(editor.languageMode.tree.rootNode.hasError, false);
    for (const row of [1, 2, 3, 4]) {
      const col = editor.lineTextForBufferRow(row).indexOf("/");
      assert.ok(
        editor
          .scopeDescriptorForBufferPosition([row, col])
          .getScopesArray()
          .includes("string.other.link.bibtex"),
      );
    }
    assert.ok(
      !editor
        .scopeDescriptorForBufferPosition([5, 17])
        .getScopesArray()
        .includes("string.other.link.bibtex"),
    );
  });
});
