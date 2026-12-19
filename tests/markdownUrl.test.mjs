import assert from "node:assert/strict";
import test from "node:test";
import { isSafeMarkdownHref } from "../lib/markdownUrl.ts";

test("allows http, https, and single-slash relative URLs only", () => {
  assert.equal(isSafeMarkdownHref("https://example.com/a"), true);
  assert.equal(isSafeMarkdownHref("http://example.com"), true);
  assert.equal(isSafeMarkdownHref("/memories"), true);
  assert.equal(isSafeMarkdownHref("//evil.com/phish"), false);
  assert.equal(isSafeMarkdownHref("/\\evil.com"), false);
  assert.equal(isSafeMarkdownHref("/\t/evil.com"), false);
  assert.equal(isSafeMarkdownHref("/\n/evil.com"), false);
  assert.equal(isSafeMarkdownHref("/\r/evil.com"), false);
  assert.equal(isSafeMarkdownHref("javascript:alert(1)"), false);
  assert.equal(isSafeMarkdownHref("data:text/html,<script>"), false);
});
