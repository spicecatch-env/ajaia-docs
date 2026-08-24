import test from "node:test";
import assert from "node:assert/strict";

const canAccess = (doc, userId) => doc.ownerId === userId || doc.sharedWith.some((share) => share.userId === userId);
test("owners and explicitly shared teammates can access a document", () => {
  const document = { ownerId: "maya", sharedWith: [{ userId: "alex", permission: "edit" }] };
  assert.equal(canAccess(document, "maya"), true);
  assert.equal(canAccess(document, "alex"), true);
  assert.equal(canAccess(document, "sam"), false);
});
