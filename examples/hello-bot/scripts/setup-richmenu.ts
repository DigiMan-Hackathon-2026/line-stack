/**
 * Creates a one-button rich menu (postback action=ping), uploads its image and makes it the default.
 * Older menus created by this script (same name) are deleted afterwards so reruns don't pile up.
 *
 *   npm run setup-richmenu
 */
import { LineBotClient, type messagingApi } from "@line/bot-sdk";
import { loadConfig } from "../src/config.js";
import { fail } from "./lib/args.js";
import { renderLabelImage } from "./lib/label-image.js";
import { encodePng } from "./lib/png.js";

const WIDTH = 2500;
const HEIGHT = 843;
const MAX_IMAGE_BYTES = 1024 * 1024;
const MENU_NAME = "hello-bot-ping";

const MENU: messagingApi.RichMenuRequest = {
  size: { width: WIDTH, height: HEIGHT },
  selected: true,
  name: MENU_NAME,
  chatBarText: "Menu",
  areas: [
    {
      bounds: { x: 0, y: 0, width: WIDTH, height: HEIGHT },
      action: { type: "postback", label: "ping", data: "action=ping", displayText: "ping" },
    },
  ],
};

function buildImage(): Buffer {
  const pixels = renderLabelImage({
    width: WIDTH,
    height: HEIGHT,
    text: "PING",
    cell: 60,
    background: [6, 199, 85],
    foreground: [255, 255, 255],
  });
  const png = encodePng(WIDTH, HEIGHT, pixels);
  if (png.length > MAX_IMAGE_BYTES) fail(`Rich menu image is ${png.length} bytes (max ${MAX_IMAGE_BYTES})`);
  return png;
}

async function main(): Promise<void> {
  const config = loadConfig();
  const client = LineBotClient.fromChannelAccessToken({ channelAccessToken: config.channelAccessToken });
  const image = buildImage();

  await client.validateRichMenuObject(MENU);
  const { richMenuId } = await client.createRichMenu(MENU);
  console.info(`created rich menu ${richMenuId}`);

  await client.setRichMenuImage(richMenuId, new Blob([new Uint8Array(image)], { type: "image/png" }));
  console.info(`uploaded image (${image.length} bytes)`);

  await client.setDefaultRichMenu(richMenuId);
  console.info("set as default rich menu (reopen the chat on the phone to see it; may take up to 1 minute)");

  const { richmenus } = await client.getRichMenuList();
  const stale = richmenus.filter((menu) => menu.name === MENU_NAME && menu.richMenuId !== richMenuId);
  for (const menu of stale) {
    await client.deleteRichMenu(menu.richMenuId);
    console.info(`deleted old rich menu ${menu.richMenuId}`);
  }
}

main().catch((error: unknown) => {
  const body = error && typeof error === "object" && "body" in error ? ` ${String(error.body)}` : "";
  fail(`setup-richmenu failed: ${error instanceof Error ? error.message : String(error)}${body}`);
});
