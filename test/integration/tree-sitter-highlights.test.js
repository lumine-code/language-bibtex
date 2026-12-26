const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { Point } = require("lumine");

const HIGHLIGHTS_PATH = path.join(__dirname, "../..", "grammars", "bibtex-highlights.scm");

describe("BibTeX Tree-sitter highlights", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-bibtex");
  });

  afterEach(() => editor?.destroy());

  it("keeps a large entry leaf-rooted with local tile captures", async () => {
    const lines = ["@article{benchmark,"];
    for (let index = 0; index < 6000; index++) {
      lines.push(`  field_${index} = "value"${index < 5999 ? "," : ""}`);
    }
    lines.push("}");

    editor = await lumine.workspace.open("benchmark.bib");
    editor.setText(lines.join("\r\n"));
    await editor.getBuffer().languageMode.ready;
    const delimiterColumn = editor.lineTextForBufferRow(3000).lastIndexOf(",");
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([3000, delimiterColumn])
        .getScopesArray()
        .includes("punctuation.separator.delimiter.bibtex"),
    );
    const queryCaptures = (await editor.getGrammar().getQuery("highlightsQuery")).captures(
      editor.languageMode.tree.rootNode,
      {
        startPosition: new Point(3000, 0),
        endPosition: new Point(3006, 0),
      },
    );
    const captures = queryCaptures;

    assert.ok(captures.length <= 100);
    assert.equal(
      captures.every(
        (capture) =>
          capture.node.startPosition.row >= 3000 && capture.node.startPosition.row < 3006,
      ),
      true,
    );
    assert.equal(
      captures.some(
        (capture) =>
          capture.name === "punctuation.separator.delimiter.bibtex" &&
          capture.node.startPosition.row === 3000,
      ),
      true,
    );

    const query = fs.readFileSync(HIGHLIGHTS_PATH, "utf8");
    assert.ok(query.includes("(#is? test.childOfType entry)"));
    assert.doesNotMatch(query, /\(entry\s+[",{(]/);
  });

  it("keeps command braces local inside a 6000-word command", async () => {
    const lines = ["@article{benchmark,", "  title = {\\decorate{"];
    for (let index = 0; index < 6000; index++) lines.push(`    word_${index}`);
    lines.push("}}", "}");

    editor = await lumine.workspace.open("large-command.bib");
    editor.setText(lines.join("\r\n"));
    await editor.getBuffer().languageMode.ready;
    assert.equal(editor.languageMode.tree.rootNode.hasError, false);

    const openingColumn = editor.lineTextForBufferRow(1).lastIndexOf("{");
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([1, openingColumn])
        .getScopesArray()
        .includes("punctuation.definition.arguments.begin.bracket.curly.bibtex"),
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([6002, 0])
        .getScopesArray()
        .includes("punctuation.definition.arguments.end.bracket.curly.bibtex"),
    );

    const startRow = 2998;
    const endRow = startRow + 6;
    const queryCaptures = (await editor.getGrammar().getQuery("highlightsQuery")).captures(
      editor.languageMode.tree.rootNode,
      {
        startPosition: new Point(startRow, 0),
        endPosition: new Point(endRow, 0),
      },
    );
    const captures = queryCaptures;
    assert.ok(captures.length <= 24);
    assert.equal(
      captures.every(
        ({ node }) => node.startPosition.row >= startRow && node.startPosition.row < endRow,
      ),
      true,
    );

    const query = fs.readFileSync(HIGHLIGHTS_PATH, "utf8");
    assert.doesNotMatch(query, /\(command\s+"\{"/);
    assert.equal(query.match(/#is\? test\.childOfType command/g)?.length, 2);
  });
});
