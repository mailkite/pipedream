// Tests for the List Domains action — the companion that makes the domain ID discoverable
// outside the async-options picker.
import assert from "node:assert/strict";
import {
  describe, it,
} from "node:test";

import action from "../components/mailkite/actions/list-domains/list-domains.mjs";

/**
 * Bind `run()` to a `this` whose app method returns fixed rows.
 *
 * @param {object} [opts] - Harness options.
 * @param {object[]} [opts.domains] - Rows from `GET /api/domains`.
 * @param {boolean} [opts.mxVerifiedOnly] - The action prop.
 * @returns {object} The run result plus the exported summary and the calls made.
 */
async function run({
  domains = [], mxVerifiedOnly = undefined,
} = {}) {
  const calls = [];
  let summary;
  const ctx = {
    mxVerifiedOnly,
    mailkite: {
      listDomains: async ({
        $: _$,
        ...args
      }) => {
        calls.push(args);
        return domains;
      },
    },
    $: {
      export: (name, value) => {
        if (name === "$summary") summary = value;
      },
    },
  };
  const result = await action.run.call(ctx, {
    $: ctx.$,
  });
  return {
    result,
    summary,
    calls,
  };
}

describe("List Domains", () => {
  it("returns every domain by default", async () => {
    const domains = [
      {
        id: "dom_1",
        domain: "myapp.ai",
        mx_verified: true,
      },
      {
        id: "dom_2",
        domain: "other.dev",
        mx_verified: false,
      },
    ];
    const h = await run({
      domains,
    });

    assert.deepEqual(h.result, domains);
    assert.equal(h.summary, "Found 2 domains");
    assert.deepEqual(h.calls, [
      {},
    ]);
  });

  it("filters to MX-verified domains when asked", async () => {
    const h = await run({
      mxVerifiedOnly: true,
      domains: [
        {
          id: "dom_1",
          domain: "myapp.ai",
          mx_verified: true,
        },
        {
          id: "dom_2",
          domain: "other.dev",
          mx_verified: false,
        },
      ],
    });

    assert.deepEqual(h.result.map((d) => d.id), [
      "dom_1",
    ]);
    assert.equal(h.summary, "Found 1 domain");
  });

  it("tolerates an empty account", async () => {
    const h = await run();
    assert.deepEqual(h.result, []);
    assert.equal(h.summary, "Found 0 domains");
  });
});
