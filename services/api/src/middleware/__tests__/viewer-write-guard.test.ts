/**
 * Run:  pnpm exec tsx --test services/api/src/middleware/__tests__/viewer-write-guard.test.ts
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isViewOnly, needsWriteCheck } from "../viewer-write-guard.js";

describe("isViewOnly", () => {
  it("never limits workspace members", () => {
    assert.equal(isViewOnly({ workspaceMember: true, collaboratorRole: "viewer", isPublic: true }), false);
  });
  it("limits viewer collaborators, not editors", () => {
    assert.equal(isViewOnly({ workspaceMember: false, collaboratorRole: "viewer", isPublic: false }), true);
    assert.equal(isViewOnly({ workspaceMember: false, collaboratorRole: "editor", isPublic: true }), false);
  });
  it("limits link-sharing visitors with no collaborator row", () => {
    assert.equal(isViewOnly({ workspaceMember: false, collaboratorRole: null, isPublic: true }), true);
    assert.equal(isViewOnly({ workspaceMember: false, collaboratorRole: null, isPublic: false }), false);
  });
});

describe("needsWriteCheck", () => {
  const id = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
  it("skips safe methods", () => {
    assert.equal(needsWriteCheck("GET", `/projects/${id}/files/src/App.tsx`, id), false);
  });
  it("checks writes", () => {
    assert.equal(needsWriteCheck("PUT", `/projects/${id}/files/src/App.tsx`, id), true);
    assert.equal(needsWriteCheck("POST", `/projects/${id}/chat`, id), true);
    assert.equal(needsWriteCheck("PATCH", `/projects/${id}`, id), true);
    assert.equal(needsWriteCheck("POST", `/projects/${id}/versions/v1/restore`, id), true);
  });
  it("lets viewers open and run the app", () => {
    for (const p of ["view", "star", "scaffold", "download", "connector-proxy-token", "dev-server/restart"]) {
      assert.equal(needsWriteCheck("POST", `/projects/${id}/${p}`, id), false, p);
    }
    assert.equal(needsWriteCheck("POST", `/projects/${id}/files/view`, id), true);
    assert.equal(needsWriteCheck("PUT", `/projects/${id}/files/projects/${id}/view`, id), true);
  });
});
