import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pinLoginSchema } from "../../src/modules/auth/schema/auth.schema.js";
import { generateSlug } from "../../src/utils/slug.js";

describe("BUG-PIN-001: Device & User Slug Validation for PIN Login", () => {
  it("generateSlug always produces valid pinLoginSchema slugs across 1,000 samples", () => {
    for (let i = 0; i < 1000; i += 1) {
      const deviceSlug = generateSlug("dev", "Front Counter Web POS");
      const userSlug = generateSlug("usr", "Owner Demo");
      const parsed = pinLoginSchema.safeParse({
        userSlug,
        deviceSlug,
        pin: "1234",
      });
      assert.equal(parsed.success, true, `Failed slug pair: ${userSlug} / ${deviceSlug}`);
    }
  });

  it("pinLoginSchema accepts legacy underscore/hyphen slugs while rejecting invalid characters", () => {
    assert.equal(
      pinLoginSchema.safeParse({
        userSlug: "usr_owner-01",
        deviceSlug: "dev-front-counter-a1b2_c3d4",
        pin: "1234",
      }).success,
      true,
    );
    assert.equal(
      pinLoginSchema.safeParse({
        userSlug: "../bad/slug",
        deviceSlug: "dev-valid-01",
        pin: "1234",
      }).success,
      false,
    );
  });
});
