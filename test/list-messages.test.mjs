// Tests for the List Messages action — the companion that exposes `threadId` for Send Email's
// In-Reply-To without requiring an inbound event.
import assert from "node:assert/strict";
import {
  describe, it,
} from "node:test";

import action from "../components/mailkite/actions/list-messages/list-messages.mjs";

/**
 * Bind `run()` to a `this` whose app method returns fixed rows.
 *
 * @param {object} [opts] - Harness options.
 * @param {object[]} [opts.rows] - Rows from `GET /api/messages`.
 * @param {object} [opts.props] - Action prop values (limit, before, search).
 * @returns {object} The run result plus the exported summary and the calls made.
 */
async function run({
  rows = [], props = {},
} = {}) {
  const calls = [];
  let summary;
  const ctx = {
    ...props,
    mailkite: {
      listMessages: async ({
        $: _$,
        ...args
      }) => {
        calls.push(args);
        return rows;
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

describe("List Messages", () => {
  it("forwards the paging and search props", async () => {
    const h = await run({
      props: {
        limit: 50,
        before: 1794000000000,
        search: "@myapp.ai",
      },
    });

    assert.deepEqual(h.calls, [
      {
        limit: 50,
        before: 1794000000000,
        search: "@myapp.ai",
      },
    ]);
  });

  it("omits props that were not set", async () => {
    const h = await run();
    assert.deepEqual(h.calls, [
      {
        limit: undefined,
        before: undefined,
        search: undefined,
      },
    ]);
    assert.equal(h.summary, "Found 0 messages");
  });

  it("exposes the thread identifier, preserving null when there is none", async () => {
    const h = await run({
      rows: [
        {
          id: "msg_1",
          thread_id: "<root@mail.example.com>",
          subject: "Re: invoice",
        },
        {
          id: "msg_2",
          thread_id: null,
          subject: "standalone",
        },
      ],
    });

    assert.equal(h.result[0].threadId, "<root@mail.example.com>");
    assert.equal(h.result[0].thread_id, "<root@mail.example.com>");
    assert.equal(h.result[1].threadId, null);
    assert.equal(h.result[1].thread_id, null);
    assert.equal(h.summary, "Found 2 messages");
  });
});
