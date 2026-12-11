const chatsFixture = require("../fixtures/chats.json");

const SELF_ID = "cccccccccccccccccccccccc";
const FAKE_TOKEN = [
  Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url"),
  Buffer.from(
    JSON.stringify({
      iat: Math.floor(Date.now() / 1000),
      aud: SELF_ID,
      iss: "e2e",
      exp: Math.floor(Date.now() / 1000) + 60 * 60,
    })
  ).toString("base64url"),
  "e2e",
].join(".");

function profileFor(id) {
  const thread = chatsFixture.Messages[id];
  const name = thread?.name || "Unknown";
  return {
    user: {
      _id: thread?.id || id,
      id: thread?.id || id,
      email: `${name.toLowerCase()}@example.com`,
      name,
      username: name.toLowerCase(),
      age: "2000-01-01",
      budget: [{ min: 1200, max: 2200 }],
      expectedMoveIn: "2026-01-01",
      expectedMoveOut: "2027-01-01",
      bio: "E2E fixture profile",
      prompts: [],
      hobbies: ["coffee", "hiking"],
      cleanlinessPreferences: "tidy",
      smokerPreferences: "never",
      petPreferences: "love",
      guestPreferences: "sometimes",
    },
    images: [
      {
        image:
          thread?.Pfp ||
          "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
      },
    ],
  };
}

/**
 * Deterministic API mocks so CI does not depend on Render uptime.
 * @param {import('@playwright/test').Page} page
 */
async function installMockApi(page) {
  await page.route("**/auth/login", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        accessToken: FAKE_TOKEN,
        refreshToken: FAKE_TOKEN,
        gender: "Woman",
        id: SELF_ID,
      }),
    });
  });

  await page.route("**/auth/refreshToken", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ accessToken: FAKE_TOKEN }),
    });
  });

  await page.route("**/chat/getChats", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(chatsFixture),
    });
  });

  await page.route("**/feed/getUser", async (route) => {
    let id = SELF_ID;
    try {
      const body = route.request().postDataJSON();
      if (body?.id) id = String(body.id);
    } catch {
      /* empty body */
    }
    const payload =
      id === SELF_ID
        ? {
            user: {
              _id: SELF_ID,
              id: SELF_ID,
              email: "heyabw@example.com",
              name: "Heyab",
              username: "heyab",
            },
            images: [{ image: chatsFixture.Messages.aaaaaaaaaaaaaaaaaaaaaaaa.Pfp }],
          }
        : profileFor(id);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(payload),
    });
  });

  await page.route("**/feed/", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ compatibleUsers: {}, images: {} }),
    });
  });
}

module.exports = { installMockApi, chatsFixture, SELF_ID };
