import test from "node:test";
import assert from "node:assert/strict";

import { isRemote, looksRemote } from "../lib/remote.js";

test("an explicit true hint wins over an onsite-looking location", () => {
  assert.equal(isRemote({ remoteHint: true, location: "San Francisco, CA" }), true);
});

test("an explicit false hint wins over a remote-looking location", () => {
  assert.equal(isRemote({ remoteHint: false, location: "Remote - Europe" }), false);
});

test("a null hint falls back to the location string", () => {
  assert.equal(isRemote({ remoteHint: null, location: "Remote - Argentina" }), true);
});

test("plain remote wording is remote", () => {
  for (const location of ["Remote", "Worldwide", "Anywhere", "Work from home", "Distributed team"]) {
    assert.equal(looksRemote(location), true, location);
  }
});

test("a city plus country is not remote", () => {
  for (const location of ["Buenos Aires, Argentina", "Bogota, Colombia", "Berlin, Germany"]) {
    assert.equal(looksRemote(location), false, location);
  }
});

test("an empty location is not remote", () => {
  assert.equal(looksRemote(""), false);
  assert.equal(looksRemote(undefined), false);
});
